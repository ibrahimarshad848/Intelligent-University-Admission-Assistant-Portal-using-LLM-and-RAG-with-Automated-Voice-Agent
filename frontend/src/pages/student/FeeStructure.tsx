import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Receipt, ScrollText, Award, MessageSquareText, Wallet } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Empty, LoadError, Loading, Alert } from "../../components/ui";
import { BRAND } from "@/brand";
import { useApi } from "@/lib/useApi";

type ApiFee = { id: string; academic_year: string; admission_fee: number; semester_fee: number; total_fee: number | null;
  currency: string; notes: string | null; program: { id: string; name: string; department: string } | null };

export default function FeeStructure() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(0);
  const { data, loading, error, reload } = useApi<ApiFee[]>("/fees", []);
  const programs = [...data].sort((a, b) => (a.program?.name ?? "").localeCompare(b.program?.name ?? "")).map((f) => ({
    name: f.program?.name ?? "Program", level: `${f.program?.department ?? ""} · ${f.academic_year}`,
    semester: Number(f.semester_fee), registration: Number(f.admission_fee), degree: Number(f.total_fee ?? 0),
    total: Number(f.admission_fee) + Number(f.semester_fee), notes: f.notes, currency: f.currency || "PKR",
  }));
  const prog = programs[selected] ?? programs[0];
  const header = <PageHeader eyebrow="University info" title="Fee structure"
    subtitle="Choose a program to see its first semester cost and the approximate cost of the whole degree." />;
  if (!prog) {
    return (
      <StudentLayout title="Fee Structure">
        <div className="page page-narrow">
          {header}
          {loading ? <Loading label="Loading fee structure..." /> : error ? <LoadError message={error} onRetry={reload} /> : (
            <div className="card"><Empty icon={Wallet} title="Fees not published yet">The fee structure has not been added yet. Please check back soon.</Empty></div>
          )}
        </div>
      </StudentLayout>
    );
  }

  const money = (cur: string, n: number) => n === 0 ? "Not set" : `${cur} ${n.toLocaleString("en-PK")}`;
  const fmt = (n: number) => money(prog.currency, n);

  return (
    <StudentLayout title="Fee Structure">
      <div className="page page-narrow">
        {header}

        <div className="field" style={{ maxWidth: 480, marginBottom: 20 }}>
          <label className="label" htmlFor="fee-program">Program</label>
          <select id="fee-program" className="select" value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
            {programs.map((p, i) => <option key={p.name + i} value={i}>{p.name}</option>)}
          </select>
        </div>

        <div className="grid-3" style={{ marginBottom: 16 }}>
          {[
            { label: "1st semester tuition", value: prog.semester, icon: GraduationCap, tone: "", sub: "Credit hours of the first semester" },
            { label: "Registration fee", value: prog.registration, icon: Receipt, tone: "icon-tile-gold", sub: "Paid every semester" },
            { label: "Whole degree tuition", value: prog.degree, icon: ScrollText, tone: "icon-tile-green", sub: "Approximate, all credit hours" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="card stat">
                <div className="row" style={{ gap: 10 }}>
                  <span className={`icon-tile icon-tile-sm ${item.tone}`} aria-hidden><Icon size={16} /></span>
                  <span className="stat-label">{item.label}</span>
                </div>
                <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>{fmt(item.value)}</div>
                <div className="stat-note">{item.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Total: a receipt-like card */}
        <div className="card card-accent row-between" style={{ marginBottom: 16, background: "var(--c-surface)" }}>
          <div>
            <div className="stat-label">First semester total (tuition + registration)</div>
            <div className="serif" style={{ fontWeight: 700, fontSize: "clamp(24px, 4vw, 32px)", color: "var(--c-primary)", marginTop: 4 }}>
              {prog.currency} {prog.total.toLocaleString("en-PK")}
            </div>
            <div className="xsmall muted" style={{ marginTop: 2 }}>{prog.name} · {prog.level}</div>
          </div>
          <div className="row-wrap">
            <button type="button" className="btn" onClick={() => navigate("/student/scholarships")}><Award size={16} aria-hidden /> View scholarships</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate("/student/chat", { state: { question: `What is the complete fee for ${prog.name}?` } })}>
              <MessageSquareText size={16} aria-hidden /> Ask AI
            </button>
          </div>
        </div>

        <Alert tone="warning">
          {prog.notes && <div style={{ marginBottom: 4 }}>{prog.notes}</div>}
          Fees can change every semester. Always confirm with the {BRAND.university} admissions office before paying.
        </Alert>

        <div className="section-title"><h2>All programs at a glance</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Program</th><th className="num">1st semester</th><th className="num">Registration</th><th className="num">Whole degree</th></tr></thead>
            <tbody>
              {programs.map((p, i) => (
                <tr key={p.name + i} onClick={() => setSelected(i)} style={{ cursor: "pointer", background: i === selected ? "var(--c-primary-soft)" : undefined }}>
                  <td><span className="strong">{p.name}</span><div className="xsmall muted">{p.level}</div></td>
                  <td className="num nowrap">{money(p.currency, p.semester)}</td>
                  <td className="num nowrap">{money(p.currency, p.registration)}</td>
                  <td className="num nowrap">{money(p.currency, p.degree)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StudentLayout>
  );
}
