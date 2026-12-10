import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserRound, GraduationCap, FileStack, ArrowRight, Save } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { Alert, StatusBadge, initials } from "../../components/ui";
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

/** Label + control. Defined outside the page so inputs keep focus while typing. */
function F({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return <div className="field"><label className="label" htmlFor={id}>{label}</label>{children}</div>;
}

export default function MyProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [apps, setApps] = useState<App[]>([]);
  const [p, setP] = useState({ full_name: "", phone: "", cnic: "" });
  const [a, setA] = useState({ highest_education: "intermediate", inter_group: "pre_engineering", matric_marks_obtained: "", matric_total_marks: "1100", inter_marks_obtained: "", inter_total_marks: "1100" });
  const [pct, setPct] = useState<{ matric: number | null; inter: number | null }>({ matric: null, inter: null });
  const [msgP, setMsgP] = useState<{ ok: boolean; text: string } | null>(null);
  const [msgA, setMsgA] = useState<{ ok: boolean; text: string } | null>(null);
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
    if (p.full_name.trim().length < 3) { setMsgP({ ok: false, text: "Please enter your full name." }); return; }
    setBusy("p");
    try {
      await api("/auth/me", { method: "PATCH", json: { full_name: p.full_name.trim(), phone: p.phone.trim() || null, cnic: p.cnic.trim() || null } });
      const s = getSession();
      if (s) saveSession({ ...s, name: p.full_name.trim() }, !!localStorage.getItem("indus_session"));
      setMsgP({ ok: true, text: "Profile saved." });
      void load();
    } catch (e) { setMsgP({ ok: false, text: (e as Error).message }); }
    setBusy("");
  };

  const isMatric = a.highest_education === "matric";
  const saveAcademics = async () => {
    setMsgA(null);
    const mo = Number(a.matric_marks_obtained), mt = Number(a.matric_total_marks);
    if (!a.matric_marks_obtained || !(mt > 0) || mo < 0 || mo > mt) { setMsgA({ ok: false, text: "Matric marks must be between 0 and the total." }); return; }
    if (!isMatric) {
      const io = Number(a.inter_marks_obtained), it = Number(a.inter_total_marks);
      if (!a.inter_marks_obtained || !(it > 0) || io < 0 || io > it) { setMsgA({ ok: false, text: "Inter / DAE / A-Level marks must be between 0 and the total." }); return; }
    }
    const n = (v: string) => (v === "" ? null : Number(v));
    setBusy("a");
    try {
      await api("/auth/me/academics", { method: "PUT", json: {
        highest_education: a.highest_education, inter_group: isMatric ? null : a.inter_group,
        matric_marks_obtained: n(a.matric_marks_obtained), matric_total_marks: n(a.matric_total_marks),
        inter_marks_obtained: isMatric ? null : n(a.inter_marks_obtained), inter_total_marks: isMatric ? null : n(a.inter_total_marks),
      } });
      setMsgA({ ok: true, text: "Marks saved. You can now check your eligibility." });
      void load();
    } catch (e) { setMsgA({ ok: false, text: (e as Error).message }); }
    setBusy("");
  };

  const setPF = (k: keyof typeof p) => (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value });
  const setAF = (k: keyof typeof a) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value });
  const missing = [!p.phone && "phone", !p.cnic && "CNIC", pct.matric == null && "marks"].filter(Boolean) as string[];

  return (
    <StudentLayout title="My Profile">
      <div className="page page-narrow">
        <section className="banner row" style={{ marginBottom: 16, flexWrap: "wrap" }}>
          <span className="avatar avatar-lg" aria-hidden>{initials(profile?.full_name, "ST")}</span>
          <div className="grow" style={{ minWidth: 200 }}>
            <span className="eyebrow">My profile</span>
            <h1 style={{ fontSize: 24, marginTop: 4 }}>{profile?.full_name ?? (loadErr ? "Profile" : "Loading...")}</h1>
            <div className="small muted" style={{ overflowWrap: "anywhere", marginTop: 2 }}>
              {profile?.email}{profile ? ` · Student since ${formatDate(profile.created_at)}` : ""}
            </div>
          </div>
          {pct.inter != null && (
            <div className="row" style={{ gap: 18 }}>
              <div className="stat"><span className="stat-label">Inter</span><span className="stat-value" style={{ fontSize: 22 }}>{pct.inter}%</span></div>
              <div className="stat"><span className="stat-label">Matric</span><span className="stat-value" style={{ fontSize: 22 }}>{pct.matric}%</span></div>
            </div>
          )}
        </section>

        {loadErr && <div style={{ marginBottom: 16 }}><Alert tone="error">{loadErr}</Alert></div>}
        {profile && missing.length > 0 && (
          <div style={{ marginBottom: 16 }}><Alert tone="warning">Please add your {missing.join(", ")} below. Your marks are needed to check eligibility and apply.</Alert></div>
        )}

        <form className="card" style={{ marginBottom: 16 }} noValidate onSubmit={(e) => { e.preventDefault(); void saveProfile(); }}>
          <h2 className="row" style={{ fontSize: 17, gap: 10, marginBottom: 16 }}><span className="icon-tile icon-tile-sm" aria-hidden><UserRound size={16} /></span> Personal information</h2>
          <div className="grid-2">
            <F id="pf-name" label="Full name"><input id="pf-name" className="input" value={p.full_name} onChange={setPF("full_name")} autoComplete="name" /></F>
            <F id="pf-email" label="Email (cannot be changed)"><input id="pf-email" className="input" value={profile?.email ?? ""} disabled /></F>
            <F id="pf-phone" label="Mobile number"><input id="pf-phone" className="input" value={p.phone} onChange={setPF("phone")} placeholder="03XX-XXXXXXX" type="tel" autoComplete="tel" /></F>
            <F id="pf-cnic" label="CNIC / B-Form"><input id="pf-cnic" className="input" value={p.cnic} onChange={setPF("cnic")} placeholder="42101-1234567-1" /></F>
          </div>
          <div className="row-wrap" style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={busy === "p"}><Save size={15} aria-hidden /> {busy === "p" ? "Saving..." : "Save profile"}</button>
          </div>
          {msgP && <div style={{ marginTop: 12 }}><Alert tone={msgP.ok ? "success" : "error"}>{msgP.text}</Alert></div>}
        </form>

        <form className="card" style={{ marginBottom: 16 }} noValidate onSubmit={(e) => { e.preventDefault(); void saveAcademics(); }}>
          <h2 className="row" style={{ fontSize: 17, gap: 10, marginBottom: 16 }}><span className="icon-tile icon-tile-sm icon-tile-gold" aria-hidden><GraduationCap size={16} /></span> Education and marks</h2>
          <div className="grid-2">
            <F id="ac-level" label="Highest education">
              <select id="ac-level" className="select" value={a.highest_education} onChange={setAF("highest_education")}>
                <option value="matric">Matric</option>
                <option value="intermediate">Intermediate (FA/FSc/ICS/ICom) or DAE</option>
                <option value="a_levels">A-Levels</option>
              </select>
            </F>
            {!isMatric && <F id="ac-group" label={a.highest_education === "a_levels" ? "A-Levels group" : "Inter group"}>
              <select id="ac-group" className="select" value={a.inter_group} onChange={setAF("inter_group")}>
                {GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </F>}
            <F id="ac-mo" label="Matric marks obtained"><input id="ac-mo" className="input" type="number" inputMode="numeric" min={0} value={a.matric_marks_obtained} onChange={setAF("matric_marks_obtained")} placeholder="e.g. 950" /></F>
            <F id="ac-mt" label="Matric total marks"><input id="ac-mt" className="input" type="number" inputMode="numeric" min={1} value={a.matric_total_marks} onChange={setAF("matric_total_marks")} /></F>
            {!isMatric && <>
              <F id="ac-io" label={a.highest_education === "a_levels" ? "A-Level marks (IBCC equivalence)" : "Inter / DAE marks obtained"}><input id="ac-io" className="input" type="number" inputMode="numeric" min={0} value={a.inter_marks_obtained} onChange={setAF("inter_marks_obtained")} placeholder="e.g. 820" /></F>
              <F id="ac-it" label="Total marks"><input id="ac-it" className="input" type="number" inputMode="numeric" min={1} value={a.inter_total_marks} onChange={setAF("inter_total_marks")} /></F>
            </>}
          </div>
          <div className="row-wrap" style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={busy === "a"}><Save size={15} aria-hidden /> {busy === "a" ? "Saving..." : "Save marks"}</button>
            <button type="button" className="btn" onClick={() => navigate("/student/eligibility")}>Check eligibility <ArrowRight size={14} /></button>
          </div>
          {msgA && <div style={{ marginTop: 12 }}><Alert tone={msgA.ok ? "success" : "error"}>{msgA.text}</Alert></div>}
        </form>

        <section className="card">
          <div className="row-between" style={{ marginBottom: 6 }}>
            <h2 className="row" style={{ fontSize: 17, gap: 10 }}><span className="icon-tile icon-tile-sm icon-tile-ink" aria-hidden><FileStack size={16} /></span> My applications</h2>
            {apps.length > 0 && <button type="button" className="btn btn-sm" onClick={() => navigate("/student/applications")}>Open <ArrowRight size={14} /></button>}
          </div>
          {apps.length === 0 ? <p className="small muted">No applications yet. Check your eligibility and apply to a program.</p> : (
            <ul className="list">
              {apps.map((x) => (
                <li key={x.id}>
                  <span className="grow small strong">{x.program?.name ?? "Program"}</span>
                  <StatusBadge status={x.status === "pending" ? "submitted" : x.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </StudentLayout>
  );
}
