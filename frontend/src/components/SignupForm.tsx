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

const GROUPS = [
  ["pre_engineering", "Pre-Engineering"],
  ["pre_medical", "Pre-Medical"],
  ["ics", "ICS (Computer Science)"],
  ["dae", "DAE (Diploma of Associate Engineering)"],
  ["commerce", "Commerce"],
  ["humanities", "Humanities / Arts"],
  ["other", "Other"],
];

/** Student signup with the real criteria checked by the backend. */
export default function SignupForm({ inputStyle, labelStyle, setFocusedField, onDone, onBack, onError }: Props) {
  const [f, setF] = useState({
    full_name: "", email: "", phone: "", cnic: "", password: "", confirm: "",
    highest_education: "intermediate", inter_group: "pre_engineering",
    matric_marks_obtained: "", matric_total_marks: "1100", inter_marks_obtained: "", inter_total_marks: "1100",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const field = (k: keyof typeof f, label: string, type = "text", placeholder = "") => (
    <div>
      <label style={labelStyle}>{label}</label>
      <input type={type} placeholder={placeholder} value={f[k]} onChange={set(k)}
        onFocus={() => setFocusedField(k)} onBlur={() => setFocusedField(null)} style={inputStyle(k)} />
    </div>
  );
  const select = (k: keyof typeof f, label: string, options: string[][]) => (
    <div>
      <label style={labelStyle}>{label}</label>
      <select value={f[k]} onChange={set(k)} style={{ ...inputStyle(k), appearance: "auto" }}>
        {options.map(([v, l]) => <option key={v} value={v} style={{ color: "#000" }}>{l}</option>)}
      </select>
    </div>
  );
  const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" };
  const isMatricOnly = f.highest_education === "matric";

  const submit = async () => {
    onError(null);
    if (busy) return;
    if (f.full_name.trim().length < 3) { onError("Please enter your full name"); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) { onError("Please enter a valid email address"); return; }
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) {
      onError("Password must be at least 8 characters with letters and numbers"); return;
    }
    if (f.password !== f.confirm) { onError("Passwords do not match"); return; }
    const mo = Number(f.matric_marks_obtained), mt = Number(f.matric_total_marks);
    if (!f.matric_marks_obtained || !(mt > 0) || mo < 0 || mo > mt) { onError("Matric marks must be between 0 and the total marks"); return; }
    if (!isMatricOnly) {
      const io = Number(f.inter_marks_obtained), it = Number(f.inter_total_marks);
      if (!f.inter_marks_obtained || !(it > 0) || io < 0 || io > it) { onError("Inter / A-Level marks must be between 0 and the total marks"); return; }
    }
    const num = (v: string) => (v === "" ? null : Number(v));
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/auth/signup/student", {
        method: "POST",
        json: {
          full_name: f.full_name.trim(), email: f.email.trim(), phone: f.phone, cnic: f.cnic, password: f.password,
          academics: {
            highest_education: f.highest_education,
            inter_group: isMatricOnly ? null : f.inter_group,
            matric_marks_obtained: num(f.matric_marks_obtained), matric_total_marks: num(f.matric_total_marks),
            inter_marks_obtained: isMatricOnly ? null : num(f.inter_marks_obtained),
            inter_total_marks: isMatricOnly ? null : num(f.inter_total_marks),
          },
        },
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
        {field("phone", "Mobile Number", "tel", "03XX-XXXXXXX")}
        {field("cnic", "CNIC / B-Form", "text", "42101-1234567-1")}
      </div>
      <div style={row}>
        {field("password", "Password", "password", "8+ letters & numbers")}
        {field("confirm", "Confirm Password", "password")}
      </div>
      {select("highest_education", "Highest Education", [["matric", "Matric"], ["intermediate", "Intermediate (FA/FSc/ICS/ICom) or DAE"], ["a_levels", "A-Levels"]])}
      <div style={row}>
        {field("matric_marks_obtained", "Matric Marks", "number", "e.g. 950")}
        {field("matric_total_marks", "Matric Total", "number")}
      </div>
      {!isMatricOnly && (
        <>
          {select("inter_group", f.highest_education === "a_levels" ? "A-Levels Group" : "Inter Group", GROUPS)}
          <div style={row}>
            {field("inter_marks_obtained", f.highest_education === "a_levels" ? "A-Level Marks (IBCC equivalence)" : "Inter / DAE Marks", "number", "e.g. 820")}
            {field("inter_total_marks", "Total", "number")}
          </div>
        </>
      )}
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
