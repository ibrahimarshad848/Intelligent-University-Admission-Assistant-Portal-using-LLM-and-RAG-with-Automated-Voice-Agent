import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { clock, type useVoiceCall } from "@/lib/useVoiceCall";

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

  const btn = (bg: string, size = 60) => ({
    width: size, height: size, borderRadius: "50%", border: "none", cursor: "pointer", background: bg, color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
    transition: "transform 0.15s",
  } as const);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Call with ${name}`} style={{
      position: "fixed", inset: 0, zIndex: 1000, background: "rgba(2,6,23,0.72)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", overflowY: "auto",
    }}>
      <style>{`
        @keyframes call-ring { 0% { transform: scale(1); opacity: .55 } 100% { transform: scale(1.55); opacity: 0 } }
        @keyframes call-bar { 0%,100% { height: 6px } 50% { height: 22px } }
      `}</style>
      <div style={{
        width: "100%", maxWidth: 380, borderRadius: 28, overflow: "hidden", color: "#fff",
        background: "linear-gradient(180deg,#0f2a4a 0%,#0b1b31 55%,#08121f 100%)",
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.08)",
        fontFamily: "'Poppins','Inter',sans-serif", margin: "auto",
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px 0",
          fontSize: 11.5, color: "rgba(255,255,255,0.6)" }}>
          <span>🔒 Indus University · Admissions line</span>
          {!active && <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: "#fff",
            fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>}
        </div>

        {/* Agent */}
        <div style={{ textAlign: "center", padding: "22px 20px 10px" }}>
          <div style={{ position: "relative", width: 104, height: 104, margin: "0 auto 14px" }}>
            {(status === "connecting" || agentTalking) && [0, 0.6].map((d) => (
              <span key={d} style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid #60a5fa",
                animation: `call-ring 1.4s ease-out ${d}s infinite` }} />
            ))}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 40, fontWeight: 700,
              background: "linear-gradient(135deg,#f59e0b,#d97706)", border: "3px solid rgba(255,255,255,0.85)" }}>
              {name.slice(0, 1).toUpperCase()}
            </div>
            <span title="AI voice agent" style={{ position: "absolute", right: -2, bottom: 2, background: "#1d4ed8",
              borderRadius: 999, fontSize: 10, padding: "2px 7px", border: "2px solid #0b1b31" }}>AI</span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{name}</div>
          <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.7)" }}>{role}</div>
          {subtitle && <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", marginTop: 2 }}>{subtitle}</div>}
          <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600, color: status === "error" ? "#fca5a5" : "#93c5fd",
            minHeight: 22, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            {status === "live" ? (
              <>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
                {clock(seconds)}
                <span style={{ fontWeight: 400, color: "rgba(255,255,255,0.6)" }}>
                  {agentTalking ? `· ${name} is speaking` : muted ? "· you are muted" : "· listening"}
                </span>
              </>
            ) : status === "ended" ? `${STATUS_TEXT.ended}${seconds ? ` · ${clock(seconds)}` : ""}` : STATUS_TEXT[status]}
            {info?.language && !choosing && status !== "error" && (
              <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999,
                background: "rgba(255,255,255,0.12)", color: "#fff" }}>{info.language === "ur" ? "اردو" : "English"}</span>
            )}
          </div>
          {status === "live" && (
            <div aria-hidden style={{ display: "flex", gap: 4, justifyContent: "center", alignItems: "center", height: 24, marginTop: 6 }}>
              {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
                <span key={d} style={{ width: 4, height: 6, borderRadius: 2, background: agentTalking ? "#60a5fa" : "rgba(255,255,255,0.25)",
                  animation: agentTalking ? `call-bar 0.9s ease-in-out ${d}s infinite` : "none" }} />
              ))}
            </div>
          )}
        </div>

        {choosing && (
          <div style={{ padding: "8px 20px 22px" }}>
            <div style={{ textAlign: "center", fontSize: 13, color: "rgba(255,255,255,0.75)", marginBottom: 12 }}>
              آپ کس زبان میں بات کرنا چاہتے ہیں؟ · Which language do you want to talk in?
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {([["ur", "اردو", "Urdu"], ["en", "English", "انگریزی"]] as const).map(([k, big, small]) => (
                <button key={k} onClick={() => onChoose(k)} style={{
                  padding: "16px 10px", borderRadius: 16, cursor: "pointer", color: "#fff",
                  border: "1.5px solid rgba(255,255,255,0.25)", background: k === "ur" ? "#15803d" : "#1d4ed8",
                  fontFamily: "inherit", boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                }}>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{big}</div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{small}</div>
                </button>
              ))}
            </div>
            <div style={{ textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 10 }}>
              {name} will speak only this language for the whole call.
            </div>
            <div style={{ textAlign: "center", marginTop: 14 }}>
              <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.7)",
                cursor: "pointer", fontSize: 13, textDecoration: "underline" }}>Cancel</button>
            </div>
          </div>
        )}

        {!choosing && <>
        {/* Live captions */}
        <div ref={box} style={{ margin: "6px 16px 0", height: 150, overflowY: "auto", background: "rgba(255,255,255,0.05)",
          borderRadius: 14, padding: "10px 12px", fontSize: 13, lineHeight: 1.45 }}>
          {status === "error" ? (
            <div style={{ color: "#fecaca" }}>⚠️ {error}</div>
          ) : lines.length === 0 ? (
            <div style={{ color: "rgba(255,255,255,0.45)", textAlign: "center", marginTop: 44 }}>
              {status === "live" ? `Say "Hello" to ${name}. Live captions show here.`
                : status === "ended" ? "No conversation recorded." : "Live captions will show here."}
            </div>
          ) : lines.map((l, i) => (
            <div key={i} style={{ marginBottom: 6, textAlign: l.role === "user" ? "right" : "left" }}>
              <span style={{ display: "inline-block", maxWidth: "88%", padding: "6px 10px", borderRadius: 12,
                background: l.role === "user" ? "#2563eb" : "rgba(255,255,255,0.12)" }}>
                <b style={{ fontSize: 10.5, opacity: 0.7, display: "block" }}>{l.role === "user" ? "You" : name}</b>
                {l.text}
              </span>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", gap: 28, padding: "20px 16px 24px" }}>
          {active ? (
            <>
              <div style={{ textAlign: "center" }}>
                <button onClick={call.toggleMute} disabled={status !== "live"} aria-pressed={muted}
                  aria-label={muted ? "Unmute" : "Mute"} style={{ ...btn(muted ? "#f8fafc" : "rgba(255,255,255,0.16)"),
                    color: muted ? "#0f172a" : "#fff", opacity: status === "live" ? 1 : 0.5 }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" />
                    {muted && <path d="M4 4l16 16" />}
                  </svg>
                </button>
                <div style={{ fontSize: 11.5, marginTop: 6, color: "rgba(255,255,255,0.7)" }}>{muted ? "Unmute" : "Mute"}</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <button onClick={call.hangUp} aria-label="End call" style={btn("#dc2626")}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" style={{ transform: "rotate(135deg)" }}>
                    <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" />
                  </svg>
                </button>
                <div style={{ fontSize: 11.5, marginTop: 6, color: "rgba(255,255,255,0.7)" }}>End</div>
              </div>
            </>
          ) : (
            <>
              <div style={{ textAlign: "center" }}>
                <button onClick={onRetry} aria-label="Call again" style={btn("#16a34a")}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" />
                  </svg>
                </button>
                <div style={{ fontSize: 11.5, marginTop: 6, color: "rgba(255,255,255,0.7)" }}>Call again</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <button onClick={onClose} aria-label="Close" style={btn("rgba(255,255,255,0.16)")}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
                <div style={{ fontSize: 11.5, marginTop: 6, color: "rgba(255,255,255,0.7)" }}>Close</div>
              </div>
            </>
          )}
        </div>
        </>}
        <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.4)", textAlign: "center", padding: "0 16px 14px" }}>
          You are talking to an AI voice agent. This call is recorded for the admissions office.
        </div>
      </div>
    </div>,
    document.body,
  );
}
