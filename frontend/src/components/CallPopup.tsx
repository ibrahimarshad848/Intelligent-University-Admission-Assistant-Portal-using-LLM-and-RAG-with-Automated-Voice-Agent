import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Lock, X, Mic, MicOff } from "lucide-react";
import { clock, type useVoiceCall } from "@/lib/useVoiceCall";
import { BRAND } from "@/brand";

type Call = ReturnType<typeof useVoiceCall>;

const STATUS_TEXT: Record<string, string> = {
  idle: "Choose a language to start the call",
  mic: "Checking your microphone...",
  connecting: "Calling...",
  live: "",
  ended: "Call ended",
  error: "Call failed",
};

/** Phone-style call screen shown on top of the page while a student (or admin) talks to the AI agent. */
export type CallLang = "ur" | "en";

export default function CallPopup({ call, onClose, onRetry, onChoose, subtitle }: {
  call: Call; onClose: () => void; onRetry: () => void; onChoose: (lang: CallLang) => void; subtitle?: string;
}) {
  const { status, error, muted, agentTalking, lines, seconds, info } = call;
  const name = info?.agent?.name ?? "Ayesha";
  const role = info?.agent?.role ?? "Indus University admission assistant";
  const choosing = status === "idle";
  const active = status === "mic" || status === "connecting" || status === "live";
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [lines]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !active) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [active, onClose]);

  const Phone = ({ size = 26 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" />
    </svg>
  );

  return createPortal(
    <div className="call-backdrop" role="dialog" aria-modal="true" aria-label={`Call with ${name}`}>
      <div className="call fade-up">
        <div className="call-top">
          <span className="row" style={{ gap: 6 }}><Lock size={12} aria-hidden /> {BRAND.university} · Admissions line</span>
          {!active && <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button>}
        </div>

        <div className="call-agent">
          <div className="call-avatar">
            {(status === "connecting" || agentTalking) && [0, 0.6].map((d) => (
              <span key={d} className="ring" style={{ animationDelay: `${d}s` }} />
            ))}
            <div className="face">{name.slice(0, 1).toUpperCase()}</div>
            <span className="ai" title="AI voice agent">AI</span>
          </div>
          <div className="call-name">{name}</div>
          <div className="call-role">{role}</div>
          {subtitle && <div className="call-role" style={{ marginTop: 2, opacity: 0.8 }}>{subtitle}</div>}
          <div className={`call-status${status === "error" ? " err" : ""}`} role="status">
            {status === "live" ? (
              <>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#4CBB7A" }} />
                {clock(seconds)}
                <span style={{ fontWeight: 400, color: "var(--c-on-ink-2)" }}>
                  {agentTalking ? `· ${name} is speaking` : muted ? "· you are muted" : "· listening"}
                </span>
              </>
            ) : status === "ended" ? `${STATUS_TEXT.ended}${seconds ? ` · ${clock(seconds)}` : ""}` : STATUS_TEXT[status]}
            {info?.language && !choosing && status !== "error" && (
              <span className={`call-pill${info.language === "ur" ? " urdu" : ""}`}>{info.language === "ur" ? "اردو" : "English"}</span>
            )}
          </div>
          {status === "live" && (
            <div aria-hidden style={{ display: "flex", gap: 4, justifyContent: "center", alignItems: "center", height: 24, marginTop: 6 }}>
              {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
                <span key={d} style={{ width: 4, height: 6, borderRadius: 2, background: agentTalking ? "#E8636B" : "rgba(255,255,255,0.25)",
                  animation: agentTalking ? `call-bar 0.9s ease-in-out ${d}s infinite` : "none" }} />
              ))}
            </div>
          )}
        </div>

        {choosing && (
          <div style={{ padding: "8px 20px 22px" }}>
            <div className="center" style={{ fontSize: 13, color: "var(--c-on-ink-2)", marginBottom: 12 }}>
              <span className="urdu" dir="rtl" lang="ur">آپ کس زبان میں بات کرنا چاہتے ہیں؟</span>
              <br />Which language do you want to talk in?
            </div>
            <div className="call-lang">
              {([["ur", "اردو", "Urdu"], ["en", "English", "انگریزی"]] as const).map(([k, big, small]) => (
                <button key={k} type="button" onClick={() => onChoose(k)}>
                  <div className={`big${k === "ur" ? " urdu" : ""}`} lang={k}>{big}</div>
                  <div className={`small-l${k === "en" ? " urdu" : ""}`}>{small}</div>
                </button>
              ))}
            </div>
            <div className="center" style={{ fontSize: 11, color: "#8E827A", marginTop: 10 }}>
              {name} will speak only this language for the whole call.
            </div>
            <div className="center" style={{ marginTop: 14 }}>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: "var(--c-on-ink-2)" }} onClick={onClose}>Cancel</button>
            </div>
          </div>
        )}

        {!choosing && <>
          <div ref={box} className="call-captions" aria-live="polite">
            {status === "error" ? (
              <div style={{ color: "#F5A3A8" }}>{error}</div>
            ) : lines.length === 0 ? (
              <div className="center" style={{ color: "#8E827A", marginTop: 44 }}>
                {status === "live" ? `Say "Hello" to ${name}. Live captions show here.`
                  : status === "ended" ? "No conversation recorded." : "Live captions will show here."}
              </div>
            ) : lines.map((l, i) => (
              <div key={i} className={`call-line${l.role === "user" ? " user" : ""}`}>
                <span><b>{l.role === "user" ? "You" : name}</b>{l.text}</span>
              </div>
            ))}
          </div>

          <div className="call-controls">
            {active ? (
              <>
                <div className="call-ctl">
                  <button type="button" className={`call-btn${muted ? " on" : ""}`} onClick={call.toggleMute} disabled={status !== "live"}
                    aria-pressed={muted} aria-label={muted ? "Unmute" : "Mute"}>
                    {muted ? <MicOff size={24} /> : <Mic size={24} />}
                  </button>
                  <div>{muted ? "Unmute" : "Mute"}</div>
                </div>
                <div className="call-ctl">
                  <button type="button" className="call-btn red" onClick={call.hangUp} aria-label="End call">
                    <span style={{ display: "flex", transform: "rotate(135deg)" }}><Phone /></span>
                  </button>
                  <div>End</div>
                </div>
              </>
            ) : (
              <>
                <div className="call-ctl">
                  <button type="button" className="call-btn green" onClick={onRetry} aria-label="Call again"><Phone /></button>
                  <div>Call again</div>
                </div>
                <div className="call-ctl">
                  <button type="button" className="call-btn" onClick={onClose} aria-label="Close"><X size={24} /></button>
                  <div>Close</div>
                </div>
              </>
            )}
          </div>
        </>}
        <div className="call-foot">You are talking to an AI voice agent. This call is recorded for the admissions office.</div>
      </div>
    </div>,
    document.body,
  );
}
