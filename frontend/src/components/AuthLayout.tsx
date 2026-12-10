import type { ReactNode } from "react";
import { GraduationCap, MessageSquareText, PhoneCall, ShieldCheck } from "lucide-react";
import { BRAND } from "@/brand";

const POINTS = [
  { icon: GraduationCap, text: "Programs, fees, scholarships and deadlines in one place" },
  { icon: MessageSquareText, text: "Ask the admissions assistant anything, any time" },
  { icon: PhoneCall, text: "Talk to the voice agent in Urdu or English" },
  { icon: ShieldCheck, text: "Apply and track your application securely" },
];

/** Sign-in style pages: red university panel on the left (desktop), the form card on the right.
 *  On phones only the card shows, starting near the top, and the page scrolls. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <div className="row">
          <img className="auth-crest" src={BRAND.logo} alt="" />
          <div>
            <div className="brand-name">{BRAND.university}</div>
            <div className="brand-sub">{BRAND.product}</div>
          </div>
        </div>
        <div>
          <div className="gold-rule" />
          <h1>Your admission journey starts here.</h1>
          <p className="lead">
            Explore programs, check your eligibility, apply and follow your application, with an assistant that answers from official university information.
          </p>
          <ul className="auth-points">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text}><span className="icon-tile" aria-hidden><Icon size={18} /></span>{text}</li>
            ))}
          </ul>
        </div>
        <div className="auth-foot">© {new Date().getFullYear()} {BRAND.university}, Karachi</div>
      </aside>
      <main className="auth-main">
        <div className="auth-mobile-brand">
          <img src={BRAND.logo} alt="" />
          <div>
            <div className="brand-name">{BRAND.university}</div>
            <div className="brand-sub">{BRAND.product}</div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
