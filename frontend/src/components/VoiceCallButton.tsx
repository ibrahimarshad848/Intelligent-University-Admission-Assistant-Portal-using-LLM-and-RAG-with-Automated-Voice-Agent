import { useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "@/lib/api";

/** Student talks to the Retell AI voice agent from the browser (needs a microphone). */
export default function VoiceCallButton({ style, compact }: { style?: CSSProperties; compact?: boolean }) {
  const [state, setState] = useState<"idle" | "connecting" | "live">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const client = useRef<{ stopCall: () => void } | null>(null);

  useEffect(() => () => client.current?.stopCall(), []);

  const start = async () => {
    setMsg(null);
    setState("connecting");
    try {
      const { RetellWebClient } = await import("retell-client-js-sdk"); // loaded only when needed
      const r = await api<{ access_token: string }>("/student/voice-call", { method: "POST" });
      const c = new RetellWebClient();
      client.current = c;
      c.on("call_ended", () => setState("idle"));
      c.on("error", (e: unknown) => { setMsg(`Call error: ${String(e)}`); setState("idle"); c.stopCall(); });
      await c.startCall({ accessToken: r.access_token });
      setState("live");
    } catch (e) {
      setState("idle");
      const m = (e as Error).message;
      setMsg(/permission|notallowed/i.test(m) ? "Please allow microphone access in your browser and try again." : m);
    }
  };
  const stop = () => { client.current?.stopCall(); setState("idle"); };

  const live = state === "live";
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: "6px" }}>
      <button type="button" onClick={live ? stop : () => void start()} disabled={state === "connecting"} style={{
        display: "flex", alignItems: "center", gap: "8px", justifyContent: "center",
        padding: compact ? "6px 12px" : "11px 22px", borderRadius: "10px", border: "none", cursor: "pointer",
        background: live ? "#dc2626" : "rgba(255,255,255,0.18)", color: "#fff",
        fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: compact ? "12.5px" : "14px",
        ...(live ? {} : style),
      }}>
        {state === "connecting" ? "⏳ Connecting..." : live ? "⏹ End voice call" : "🎙️ Talk to Voice Agent"}
      </button>
      {live && <span style={{ fontSize: "12px", color: compact ? "#15803d" : "rgba(255,255,255,0.9)" }}>On call: speak now, the AI will answer.</span>}
      {msg && <span style={{ fontSize: "12px", color: compact ? "#b91c1c" : "#fee2e2" }}>⚠️ {msg}</span>}
    </div>
  );
}
