import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

/** What the backend returns when a web call is created (POST /student/voice-call or /admin/calls/web-call). */
export type WebCallStart = {
  call_log_id: string;
  call_id: string;
  access_token: string;
  transport?: "gateway" | "livekit" | null;
  ice_servers?: RTCIceServer[];
  language?: "ur" | "en";
  agent?: { name: string; role: string; student_name?: string };
};

export type CallStatus = "idle" | "mic" | "connecting" | "live" | "ended" | "error";
export type Line = { role: "agent" | "user"; text: string };

type Client = {
  on: (ev: string, fn: (...a: unknown[]) => void) => void;
  startCall: (c: Record<string, unknown>) => Promise<void>;
  stopCall: () => void;
  mute: () => void;
  unmute: () => void;
};

function readable(e: unknown): string {
  const raw = e instanceof Error ? e.message : typeof e === "string" ? e : JSON.stringify(e);
  // Browsers put the reason in the error name ("NotFoundError"), not always in the message.
  const probe = e instanceof Error ? `${e.name} ${raw}` : raw;
  if (/\b(permission|notallowed|denied)/i.test(probe)) return "Microphone is blocked. Allow the microphone for this site (lock icon in the address bar) and try again.";
  if (/\bnotfound|device not found|no (audio |input )?device/i.test(probe)) return "No microphone found. Connect a microphone or headset and try again.";
  if (/error starting call|\bice\b|webrtc|failed to fetch|networkerror/i.test(raw)) return "Could not connect the call. Check your internet and try again.";
  return raw || "The call stopped because of an error.";
}

/** Runs one Retell browser call: microphone check, start, timer, mute, live captions, hang up. */
export function useVoiceCall(endpoint: string) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [agentTalking, setAgentTalking] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [info, setInfo] = useState<WebCallStart | null>(null);
  const client = useRef<Client | null>(null);
  const timer = useRef<number | null>(null);
  const statusRef = useRef<CallStatus>("idle");
  const set = (s: CallStatus) => { statusRef.current = s; setStatus(s); };

  const stopTimer = () => { if (timer.current) { window.clearInterval(timer.current); timer.current = null; } };

  const start = useCallback(async (body?: unknown) => {
    setError(null); setLines([]); setSeconds(0); setMuted(false); setAgentTalking(false); setInfo(null);
    set("mic");
    try {
      // Ask for the microphone first, so a blocked mic does not use up a call.
      // Same clean-mic settings the Retell SDK uses for the call (noise suppression, echo cancel, auto gain).
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      s.getTracks().forEach((t) => t.stop());
    } catch (e) {
      setError(readable(e)); set("error"); return;
    }
    set("connecting");
    try {
      const { RetellWebClient } = await import("retell-client-js-sdk");
      const r = await api<WebCallStart>(endpoint, { method: "POST", ...(body ? { json: body } : {}) });
      setInfo(r);
      const c = new RetellWebClient() as unknown as Client;
      client.current = c;
      c.on("call_started", () => {
        set("live");
        stopTimer();
        timer.current = window.setInterval(() => setSeconds((n) => n + 1), 1000);
      });
      c.on("agent_start_talking", () => setAgentTalking(true));
      c.on("agent_stop_talking", () => setAgentTalking(false));
      c.on("update", (u: unknown) => {
        const t = (u as { transcript?: { role: string; content: string }[] })?.transcript;
        if (Array.isArray(t)) {
          setLines(t.filter((x) => x.content && (x.role === "agent" || x.role === "user"))
            .map((x) => ({ role: x.role as Line["role"], text: x.content })));
        }
      });
      c.on("call_ended", () => { stopTimer(); setAgentTalking(false); if (statusRef.current !== "error") set("ended"); });
      c.on("error", (e: unknown) => {
        stopTimer(); setError(readable(e)); set("error"); c.stopCall();
      });
      // If the agent has not picked up in 30 seconds, stop and say so (instead of "Calling..." forever).
      window.setTimeout(() => {
        if (statusRef.current === "connecting") {
          c.stopCall(); setError("The agent did not pick up. Please check your internet and try again."); set("error");
        }
      }, 30000);
      // Retell's newer "gateway" transport needs the call id and ICE servers, not just the token.
      await c.startCall({
        accessToken: r.access_token,
        callId: r.call_id,
        ...(r.transport ? { transport: r.transport } : {}),
        ...(r.ice_servers?.length ? { iceServers: r.ice_servers } : {}),
      });
    } catch (e) {
      stopTimer(); setError(readable(e)); set("error");
    }
  }, [endpoint]);

  const hangUp = useCallback(() => {
    client.current?.stopCall();
    stopTimer(); setAgentTalking(false);
    if (statusRef.current === "live" || statusRef.current === "connecting") set("ended");
  }, []);

  const toggleMute = useCallback(() => {
    const c = client.current;
    if (!c) return;
    setMuted((m) => { if (m) c.unmute(); else c.mute(); return !m; });
  }, []);

  const reset = useCallback(() => { set("idle"); setError(null); setLines([]); setSeconds(0); setInfo(null); }, []);

  // Leaving the page ends the call, so the microphone never stays open.
  useEffect(() => () => { client.current?.stopCall(); stopTimer(); }, []);

  return { status, error, muted, agentTalking, lines, seconds, info, start, hangUp, toggleMute, reset };
}

export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
