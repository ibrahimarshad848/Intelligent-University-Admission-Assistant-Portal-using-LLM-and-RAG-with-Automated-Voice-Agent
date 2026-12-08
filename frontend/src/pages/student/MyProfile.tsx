import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { api, getSession, saveSession } from "@/lib/api";
import { formatDate } from "@/lib/useApi";

type Profile = { full_name: string | null; email: string; phone: string | null; cnic: string | null; created_at: string };
type Academics = {
  highest_education: string; inter_group: string | null;
  matric_marks_obtained: number | null; matric_total_marks: number | null;
  inter_marks_obtained: number | null; inter_total_marks: number | null;
  matric_percentage: number | null; inter_percentage: number | null;
};
type App = { id: string; status: string; program: { name: string } | null };

const GROUPS = [
  ["pre_engineering", "Pre-Engineering"], ["pre_medical", "Pre-Medical"], ["ics", "ICS (Computer Science)"],
  ["dae", "DAE (Diploma of Associate Engineering)"], ["commerce", "Commerce"], ["humanities", "Humanities / Arts"],
  ["other", "Other"],
];
const STATUS: Record<string, string> = { pending: "Submitted", under_review: "Under Review", approved: "Accepted", rejected: "Not Accepted" };

const card: CSSProperties = { background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "20px", marginBottom: "16px", boxShadow: "0 2px 8px rgba(37,99,235,0.05)" };
const label: CSSProperties = { display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "5px" };
const input: CSSProperties = { width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "14px", color: "#1e293b", boxSizing: "border-box", background: "#fff", fontFamily: "'Inter', sans-serif" };
const btn: CSSProperties = { padding: "10px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", border: "none", borderRadius: "9px", fontWeight: 600, fontSize: "13.5px", cursor: "pointer" };
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" };
const h2: CSSProperties = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#1e293b", margin: "0 0 14px" };

export default function MyProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [apps, setApps] = useState<App[]>([]);
  const [p, setP] = useState({ full_name: "", phone: "", cnic: "" });
  const [a, setA] = useState({ highest_education: "intermediate", inter_group: "pre_engineering", matric_marks_obtained: "", matric_total_marks: "1100", inter_marks_obtained: "", inter_total_marks: "1100" });
  const [pct, setPct] = useState<{ matric: number | null; inter: number | null }>({ matric: null, inter: null });
  const [msgP, setMsgP] = useState<string | null>(null);
  const [msgA, setMsgA] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "p" | "a">("");
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await api<{ profile: Profile; academics: Academics | null }>("/auth/me");
      setProfile(r.profile);
      setP({ full_name: r.profile.full_name ?? "", phone: r.profile.phone ?? "", cnic: r.profile.cnic ?? "" });
      if (r.academics) {
        const x = r.academics;
        const s = (v: number | null) => (v == null ? "" : String(v));
        setA({
          highest_education: x.highest_education, inter_group: x.inter_group ?? "pre_engineering",
          matric_marks_obtained: s(x.matric_marks_obtained), matric_total_marks: s(x.matric_total_marks) || "1100",
          inter_marks_obtained: s(x.inter_marks_obtained), inter_total_marks: s(x.inter_total_marks) || "1100",
        });
        setPct({ matric: x.matric_percentage, inter: x.inter_percentage });
      }
    } catch (e) { setLoadErr((e as Error).message); }
    try { setApps(await api<App[]>("/student/applications")); } catch { /* shown on its own page */ }
  };
  useEffect(() => { void load(); }, []);

  const saveProfile = async () => {
    setMsgP(null);
    if (p.full_name.trim().length < 3) { setMsgP("⚠️ Please enter your full name."); return; }
    setBusy("p");
    try {
      await api("/auth/me", { method: "PATCH", json: { full_name: p.full_name.trim(), phone: p.phone.trim() || null, cnic: p.cnic.trim() || null } });
      const s = getSession();
      if (s) saveSession({ ...s, name: p.full_name.trim() }, !!localStorage.getItem("indus_session"));
      setMsgP("✅ Profile saved.");
      void load();
    } catch (e) { setMsgP(`⚠️ ${(e as Error).message}`); }
    setBusy("");
  };

  const isMatric = a.highest_education === "matric";
  const saveAcademics = async () => {
    setMsgA(null);
    const mo = Number(a.matric_marks_obtained), mt = Number(a.matric_total_marks);
    if (!a.matric_marks_obtained || !(mt > 0) || mo < 0 || mo > mt) { setMsgA("⚠️ Matric marks must be between 0 and the total."); return; }
    if (!isMatric) {
      const io = Number(a.inter_marks_obtained), it = Number(a.inter_total_marks);
      if (!a.inter_marks_obtained || !(it > 0) || io < 0 || io > it) { setMsgA("⚠️ Inter / DAE / A-Level marks must be between 0 and the total."); return; }
    }
    const n = (v: string) => (v === "" ? null : Number(v));
    setBusy("a");
    try {
      await api("/auth/me/academics", { method: "PUT", json: {
        highest_education: a.highest_education, inter_group: isMatric ? null : a.inter_group,
        matric_marks_obtained: n(a.matric_marks_obtained), matric_total_marks: n(a.matric_total_marks),
        inter_marks_obtained: isMatric ? null : n(a.inter_marks_obtained), inter_total_marks: isMatric ? null : n(a.inter_total_marks),
      } });
      setMsgA("✅ Marks saved. You can now check your eligibility.");
      void load();
    } catch (e) { setMsgA(`⚠️ ${(e as Error).message}`); }
    setBusy("");
  };

  const setPF = (k: keyof typeof p) => (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value });
  const setAF = (k: keyof typeof a) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value });
  const missing = [!p.phone && "phone", !p.cnic && "CNIC", pct.matric == null && "marks"].filter(Boolean) as string[];

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "clamp(16px, 4vw, 32px) clamp(12px, 3vw, 20px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "16px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>My Profile</span>
        </div>

        <div style={{ ...card, display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px" }}>
            {(profile?.full_name ?? "S").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "20px", color: "#1e293b" }}>{profile?.full_name ?? "Loading..."}</div>
            <div style={{ fontSize: "13px", color: "#64748b", overflowWrap: "anywhere" }}>{profile?.email}{profile ? ` · Student since ${formatDate(profile.created_at)}` : ""}</div>
            {pct.inter != null && <div style={{ fontSize: "13px", color: "#334155", marginTop: "4px" }}>Inter {pct.inter}% · Matric {pct.matric}%</div>}
          </div>
        </div>

        {loadErr && <div style={{ ...card, color: "#b91c1c" }}>⚠️ {loadErr}</div>}
        {profile && missing.length > 0 && (
          <div style={{ ...card, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: "13.5px" }}>
            Please add your {missing.join(", ")} below. Your marks are needed to check eligibility and apply.
          </div>
        )}

        <div style={card}>
          <h2 style={h2}>👤 Personal Information</h2>
          <div style={grid}>
            <div><label style={label}>Full Name</label><input style={input} value={p.full_name} onChange={setPF("full_name")} /></div>
            <div><label style={label}>Email (cannot be changed)</label><input style={{ ...input, background: "#f8fafc", color: "#64748b" }} value={profile?.email ?? ""} readOnly /></div>
            <div><label style={label}>Mobile Number</label><input style={input} value={p.phone} onChange={setPF("phone")} placeholder="03XX-XXXXXXX" type="tel" /></div>
            <div><label style={label}>CNIC / B-Form</label><input style={input} value={p.cnic} onChange={setPF("cnic")} placeholder="42101-1234567-1" /></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "14px", flexWrap: "wrap" }}>
            <button style={{ ...btn, opacity: busy === "p" ? 0.6 : 1 }} disabled={busy === "p"} onClick={() => void saveProfile()}>{busy === "p" ? "Saving..." : "Save Profile"}</button>
            {msgP && <span style={{ fontSize: "13px", color: "#334155" }}>{msgP}</span>}
          </div>
        </div>

        <div style={card}>
          <h2 style={h2}>🎓 Education & Marks</h2>
          <div style={grid}>
            <div><label style={label}>Highest Education</label>
              <select style={input} value={a.highest_education} onChange={setAF("highest_education")}>
                <option value="matric">Matric</option>
                <option value="intermediate">Intermediate (FA/FSc/ICS/ICom) or DAE</option>
                <option value="a_levels">A-Levels</option>
              </select>
            </div>
            {!isMatric && <div><label style={label}>{a.highest_education === "a_levels" ? "A-Levels Group" : "Inter Group"}</label>
              <select style={input} value={a.inter_group} onChange={setAF("inter_group")}>
                {GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>}
            <div><label style={label}>Matric Marks Obtained</label><input style={input} type="number" min={0} value={a.matric_marks_obtained} onChange={setAF("matric_marks_obtained")} placeholder="e.g. 950" /></div>
            <div><label style={label}>Matric Total Marks</label><input style={input} type="number" min={1} value={a.matric_total_marks} onChange={setAF("matric_total_marks")} /></div>
            {!isMatric && <>
              <div><label style={label}>{a.highest_education === "a_levels" ? "A-Level Marks (IBCC equivalence)" : "Inter / DAE Marks Obtained"}</label><input style={input} type="number" min={0} value={a.inter_marks_obtained} onChange={setAF("inter_marks_obtained")} placeholder="e.g. 820" /></div>
              <div><label style={label}>Total Marks</label><input style={input} type="number" min={1} value={a.inter_total_marks} onChange={setAF("inter_total_marks")} /></div>
            </>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "14px", flexWrap: "wrap" }}>
            <button style={{ ...btn, opacity: busy === "a" ? 0.6 : 1 }} disabled={busy === "a"} onClick={() => void saveAcademics()}>{busy === "a" ? "Saving..." : "Save Marks"}</button>
            <button style={{ ...btn, background: "#fff", color: "#2563eb", border: "1.5px solid #2563eb" }} onClick={() => navigate("/student/eligibility")}>Check Eligibility →</button>
            {msgA && <span style={{ fontSize: "13px", color: "#334155" }}>{msgA}</span>}
          </div>
        </div>

        <div style={card}>
          <h2 style={h2}>📄 My Applications</h2>
          {apps.length === 0 && <div style={{ fontSize: "13.5px", color: "#64748b" }}>No applications yet. Check your eligibility and apply to a program.</div>}
          {apps.map((x) => (
            <div key={x.id} style={{ display: "flex", justifyContent: "space-between", gap: "8px", padding: "8px 0", borderBottom: "1px solid #f1f5f9", fontSize: "13.5px" }}>
              <span style={{ color: "#1e293b" }}>{x.program?.name ?? "Program"}</span>
              <span style={{ color: "#475569", fontWeight: 600 }}>{STATUS[x.status] ?? x.status}</span>
            </div>
          ))}
          {apps.length > 0 && <button style={{ ...btn, marginTop: "12px" }} onClick={() => navigate("/student/applications")}>Open My Applications</button>}
        </div>
      </div>
    </div>
  );
}
