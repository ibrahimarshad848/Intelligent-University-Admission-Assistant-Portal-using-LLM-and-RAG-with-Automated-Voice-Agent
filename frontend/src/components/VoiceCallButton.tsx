import { useState, type CSSProperties } from "react";
import CallPopup from "./CallPopup";
import { useVoiceCall } from "@/lib/useVoiceCall";

/** Student talks to the Retell AI voice agent from the browser (needs a microphone). Opens a phone-style popup. */
export default function VoiceCallButton({ style, compact }: { style?: CSSProperties; compact?: boolean }) {
  const call = useVoiceCall("/student/voice-call");
  const [open, setOpen] = useState(false);
  const begin = () => { call.reset(); setOpen(true); };
  const close = () => { call.hangUp(); call.reset(); setOpen(false); };

  return (
    <>
      <button type="button" onClick={begin} style={{
        display: "flex", alignItems: "center", gap: "8px", justifyContent: "center",
        padding: compact ? "6px 12px" : "10px 20px", borderRadius: "10px", border: "none", cursor: "pointer",
        background: "rgba(255,255,255,0.18)", color: "#fff",
        fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: compact ? "12.5px" : "14px",
        ...style,
      }}>
        📞 Call Admission Agent
      </button>
      {open && <CallPopup call={call} onClose={close} onRetry={call.reset}
        onChoose={(language) => void call.start({ language })}
        subtitle="Ask about programs, fees, eligibility, deadlines or your application" />}
    </>
  );
}
