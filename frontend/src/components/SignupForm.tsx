import { useState, type CSSProperties } from "react";
import { api } from "@/lib/api";

type Props = {
  inputStyle: (field: string) => CSSProperties;
  labelStyle: CSSProperties;
  setFocusedField: (f: string | null) => void;
  onDone: (message: string) => void;
  onBack: () => void;
  onError: (message: string | null) => void;
};

/** Quick student signup: only what is needed to create the account.
 *  Marks, CNIC and phone are added later in My Profile (needed before applying). */
export default function SignupForm({ inputStyle, labelStyle, setFocusedField, onDone, onBack, onError }: Props) {
  const [f, setF] = useState({ full_name: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const field = (k: keyof typeof f, label: string, type = "text", placeholder = "") => (
    <div>
      <label style={labelStyle}>{label}</label>
      <input type={type} placeholder={placeholder} value={f[k]} onChange={set(k)} autoComplete={type === "password" ? "new-password" : undefined}
        onFocus={() => setFocusedField(k)} onBlur={() => setFocusedField(null)} style={inputStyle(k)} />
    </div>
  );
  const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" };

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
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {field("full_name", "Full Name", "text", "As on your CNIC / B-Form")}
      {field("email", "Email Address", "email", "you@example.com")}
      <div style={row}>
        {field("password", "Password", "password", "8+ letters & numbers")}
        {field("confirm", "Confirm Password", "password")}
      </div>
      <p style={{ fontFamily: "'Inter'", fontSize: "12px", color: "rgba(148,197,255,0.7)", margin: 0 }}>
        You can add your marks, CNIC and phone later in My Profile, before you apply.
      </p>
      <button type="button" onClick={submit} disabled={busy} style={{
        width: "100%", padding: "13px", background: "linear-gradient(135deg,#2563eb 0%,#1d4ed8 50%,#1e40af 100%)",
        border: "none", borderRadius: "11px", color: "#fff", fontSize: "14.5px", fontWeight: 600,
        fontFamily: "'Poppins'", cursor: busy ? "wait" : "pointer",
      }}>
        {busy ? "Creating account..." : "Create Student Account"}
      </button>
      <p style={{ fontFamily: "'Inter'", fontSize: "12.5px", color: "rgba(148,197,255,0.6)", textAlign: "center", margin: 0 }}>
        Already have an account?{" "}
        <a href="#" onClick={(e) => { e.preventDefault(); onBack(); }} style={{ color: "rgba(96,165,250,0.9)", fontWeight: 600, textDecoration: "none" }}>
          Sign in
        </a>
      </p>
    </div>
  );
}
