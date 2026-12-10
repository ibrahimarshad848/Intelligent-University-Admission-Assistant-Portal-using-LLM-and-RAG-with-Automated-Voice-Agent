import { useState } from "react";
import { PhoneCall } from "lucide-react";
import CallPopup from "./CallPopup";
import { useVoiceCall } from "@/lib/useVoiceCall";

/** Student talks to the Retell AI voice agent from the browser (needs a microphone). Opens a phone-style popup. */
export default function VoiceCallButton({ className = "btn", label = "Call admission agent" }: { className?: string; label?: string }) {
  const call = useVoiceCall("/student/voice-call");
  const [open, setOpen] = useState(false);
  const begin = () => { call.reset(); setOpen(true); };
  const close = () => { call.hangUp(); call.reset(); setOpen(false); };

  return (
    <>
      <button type="button" onClick={begin} className={className}>
        <PhoneCall size={16} aria-hidden /> {label}
      </button>
      {open && <CallPopup call={call} onClose={close} onRetry={call.reset}
        onChoose={(language) => void call.start({ language })}
        subtitle="Ask about programs, fees, eligibility, deadlines or your application" />}
    </>
  );
}
