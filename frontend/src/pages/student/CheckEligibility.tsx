import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Medal, TrendingUp, GraduationCap, SearchCheck, CircleCheckBig, CircleAlert, ArrowRight, UserRound } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Alert, Badge, SkeletonRows } from "../../components/ui";
import { useApi } from "@/lib/useApi";
import { api } from "@/lib/api";

type EligResult = { program_id: string; program_name: string; department: string; min_percentage: number;
  eligible: boolean; reasons: string[] };
type EligResponse = { academics: { matric_percentage: number | null; inter_percentage: number | null }; results: EligResult[] };

export default function CheckEligibility() {
  const navigate = useNavigate();
  const { data, loading, error: loadError, reload } = useApi<EligResponse | null>("/student/eligibility", null);
  const matric = data?.academics.matric_percentage != null ? String(data.academics.matric_percentage) : "";
  const inter = data?.academics.inter_percentage != null ? String(data.academics.inter_percentage) : "";
  const [params] = useSearchParams();
  const programs = [...(data?.results ?? [])].sort((x, y) => x.program_name.localeCompare(y.program_name));
  const [program, setProgram] = useState(params.get("program") ?? "");
  const needsMarks = !!loadError && /marks|academic/i.test(loadError);
  const [applyMsg, setApplyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState<null | { eligible: boolean; message: string; programs: string[]; id: string }>(null);

  const check = (id = program) => {
    const r = data?.results.find((x) => x.program_id === id);
    if (!r) return;
    setApplyMsg(null);
    setResult({
      eligible: r.eligible,
      id: r.program_id,
      message: r.reasons.join(" "),
      programs: data!.results.filter((x) => x.eligible && x.program_id !== id).map((x) => x.program_name).slice(0, 6),
    });
  };

  // Coming from Explore Programs (?program=<id>): that program is already selected and checked.
  useEffect(() => {
    const id = params.get("program");
    if (data && id && data.results.some((x) => x.program_id === id)) { setProgram(id); check(id); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const apply = async () => {
    if (!result || applying) return;
    setApplying(true);
    try {
      await api("/student/applications", { method: "POST", json: { program_id: result.id } });
      setApplyMsg({ ok: true, text: "Application submitted! Open My Applications to upload your documents and track the status." });
    } catch (e) {
      setApplyMsg({ ok: false, text: (e as Error).message });
    } finally {
      setApplying(false);
    }
  };

  const pct = (v: string) => (v ? `${v}%` : "Not added");

  return (
    <StudentLayout title="Check Eligibility">
      <div className="page page-narrow">
        <PageHeader eyebrow="My admission" title="Check your eligibility"
          subtitle="Your marks from My Profile are checked against each program's real admission rules." />

        {loadError && (
          <div style={{ marginBottom: 16 }}>
            <Alert tone={needsMarks ? "warning" : "error"}>
              {needsMarks ? "Add your Matric and Inter / DAE / A-Level marks in My Profile first, then come back here." : loadError}
              <div style={{ marginTop: 10 }}>
                {needsMarks
                  ? <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate("/student/profile")}><UserRound size={14} /> Add my marks</button>
                  : <button type="button" className="btn btn-sm" onClick={() => void reload()}>Try again</button>}
              </div>
            </Alert>
          </div>
        )}

        <div className="card card-accent" style={{ marginBottom: 20 }}>
          <div className="grid-3">
            {[
              { icon: Medal, title: "Matric", sub: "Grade 10 / SSC", value: pct(matric) },
              { icon: TrendingUp, title: "Intermediate", sub: "Grade 12 / HSSC", value: pct(inter) },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="row" style={{ alignItems: "flex-start" }}>
                  <span className="icon-tile icon-tile-gold" aria-hidden><Icon size={18} /></span>
                  <div className="stat">
                    <span className="stat-label">{f.title}</span>
                    <span className="stat-value" style={{ fontSize: 22 }}>{loading && !data ? "..." : f.value}</span>
                    <span className="stat-note">{f.sub} · from My Profile</span>
                  </div>
                </div>
              );
            })}
            <div className="field">
              <label className="label row" htmlFor="elig-program" style={{ gap: 6 }}><GraduationCap size={15} aria-hidden /> Program</label>
              <select id="elig-program" className="select" value={program} disabled={!programs.length}
                onChange={(e) => { setProgram(e.target.value); setResult(null); setApplyMsg(null); }}>
                <option value="">Select a program</option>
                {programs.map(p => <option key={p.program_id} value={p.program_id}>{p.program_name}</option>)}
              </select>
            </div>
          </div>
          <div className="row-between" style={{ marginTop: 16, paddingTop: 16, borderTop: "1px dashed var(--c-border)" }}>
            <button type="button" className="btn btn-link small" onClick={() => navigate("/student/profile")}>Update my marks</button>
            <button type="button" className="btn btn-primary" onClick={() => check()} disabled={!program}>
              <SearchCheck size={16} aria-hidden /> Check eligibility
            </button>
          </div>
        </div>

        {result && (
          <section className="card fade-up" style={{ marginBottom: 20, borderLeft: `5px solid ${result.eligible ? "var(--c-success)" : "var(--c-danger)"}` }}>
            <div className="row" style={{ marginBottom: 8 }}>
              {result.eligible
                ? <CircleCheckBig size={26} style={{ color: "var(--c-success)" }} aria-hidden />
                : <CircleAlert size={26} style={{ color: "var(--c-danger)" }} aria-hidden />}
              <h2 style={{ fontSize: 20 }}>{result.eligible ? "You are eligible" : "Not eligible yet"}</h2>
              <Badge tone={result.eligible ? "success" : "danger"}>{result.eligible ? "Eligible" : "Not eligible"}</Badge>
            </div>
            <p className="muted" style={{ marginBottom: 14 }}>{result.message}</p>
            {result.eligible && (
              <div className="stack-sm" style={{ marginBottom: 14 }}>
                <div className="row-wrap">
                  <button type="button" className="btn btn-success" onClick={apply} disabled={applying || !!applyMsg?.ok}>
                    {applying ? "Submitting..." : applyMsg?.ok ? "Applied" : "Apply to this program"}
                  </button>
                  {applyMsg?.ok && <button type="button" className="btn" onClick={() => navigate("/student/applications")}>My applications <ArrowRight size={14} /></button>}
                </div>
                {applyMsg && <Alert tone={applyMsg.ok ? "success" : "error"}>{applyMsg.text}</Alert>}
              </div>
            )}
            {result.programs.length > 0 && (
              <div>
                <div className="stat-label" style={{ marginBottom: 8 }}>You also qualify for</div>
                <div className="row-wrap">
                  {result.programs.map(p => <span key={p} className="badge badge-success" style={{ textTransform: "none", letterSpacing: 0 }}>{p}</span>)}
                </div>
              </div>
            )}
          </section>
        )}

        {(programs.length > 0 || (loading && !data)) && (
          <>
            <div className="section-title"><h2>All programs</h2><span className="small muted">Click a row to check it</span></div>
            {loading && !data ? <div className="card"><SkeletonRows rows={5} /></div> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Program</th><th>Department</th><th className="num">Minimum</th><th>Result</th></tr></thead>
                  <tbody>
                    {programs.map((p) => (
                      <tr key={p.program_id} style={{ cursor: "pointer", background: p.program_id === program ? "var(--c-primary-soft)" : undefined }}
                        onClick={() => { setProgram(p.program_id); check(p.program_id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        <td className="strong">{p.program_name}</td>
                        <td className="muted">{p.department}</td>
                        <td className="num">{Number(p.min_percentage)}%</td>
                        <td><Badge tone={p.eligible ? "success" : "danger"}>{p.eligible ? "Eligible" : "Not eligible"}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </StudentLayout>
  );
}
