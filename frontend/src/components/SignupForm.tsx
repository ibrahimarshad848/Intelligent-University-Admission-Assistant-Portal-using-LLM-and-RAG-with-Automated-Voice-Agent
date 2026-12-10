import { useState } from "react";
import { api } from "@/lib/api";

type Props = {
  onDone: (message: string) => void;
  onBack: () => void;
  onError: (message: string | null) => void;
};

/** Quick student signup: only what is needed to create the account.
 *  Marks, CNIC and phone are added later in My Profile (needed before applying). */
export default function SignupForm({ onDone, onBack, onError }: Props) {
  const [f, setF] = useState({ full_name: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const field = (k: keyof typeof f, label: string, type = "text", placeholder = "", auto?: string) => (
    <div className="field">
      <label className="label" htmlFor={`su-${k}`}>{label}</label>
      <input id={`su-${k}`} className="input" type={type} placeholder={placeholder} value={f[k]} onChange={set(k)}
        autoComplete={auto ?? (type === "password" ? "new-password" : undefined)} />
    </div>
  );

  const submit = async () => {
    onError(null);
    if (busy) return;
    if (f.full_name.trim().length < 3) { onError("Please enter your full name"); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) { onError("Please enter a valid email address"); return; }
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) {
      onError("Password must be at least 8 characters with letters and numbers"); return;
    }
    if (f.password !== f.confirm) { onError("Passwords do not match"); return; }
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/auth/signup/student", {
        method: "POST",
        json: { full_name: f.full_name.trim(), email: f.email.trim(), password: f.password },
      });
      onDone(res.message);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      {field("full_name", "Full name", "text", "As on your CNIC / B-Form", "name")}
      {field("email", "Email address", "email", "you@example.com", "email")}
      <div className="grid-2" style={{ gap: 12 }}>
        {field("password", "Password", "password", "8+ letters and numbers")}
        {field("confirm", "Confirm password", "password")}
      </div>
      <p className="hint">You can add your marks, CNIC and phone later in My Profile, before you apply.</p>
      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
        {busy ? "Creating account..." : "Create student account"}
      </button>
      <p className="center small muted">
        Already have an account?{" "}
        <button type="button" className="btn btn-link small" onClick={onBack}>Sign in</button>
      </p>
    </form>
  );
}
