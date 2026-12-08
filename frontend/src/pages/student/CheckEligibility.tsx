import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";
import { api } from "@/lib/api";

type EligResult = { program_id: string; program_name: string; department: string; min_percentage: number;
  eligible: boolean; reasons: string[] };
type EligResponse = { academics: { matric_percentage: number | null; inter_percentage: number | null }; results: EligResult[] };

export default function CheckEligibility() {
  const navigate = useNavigate();
  const { data, error: loadError } = useApi<EligResponse | null>("/student/eligibility", null);
  const matric = data?.academics.matric_percentage != null ? String(data.academics.matric_percentage) : "";
  const inter = data?.academics.inter_percentage != null ? String(data.academics.inter_percentage) : "";
  const setMatric = (_: string) => {};
  const setInter = (_: string) => {};
  const [params] = useSearchParams();
  const programs = [...(data?.results ?? [])].sort((x, y) => x.program_name.localeCompare(y.program_name));
  const [program, setProgram] = useState(params.get("program") ?? "");
  const needsMarks = !!loadError && /marks|academic/i.test(loadError);
  const [applyMsg, setApplyMsg] = useState<string | null>(null);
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
    if (!result) return;
    try {
      await api("/student/applications", { method: "POST", json: { program_id: result.id } });
      setApplyMsg("✅ Application submitted! Open My Applications to upload your documents and track the status.");
    } catch (e) {
      setApplyMsg(`⚠️ ${(e as Error).message}`);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "11px 14px",
    border: "1.5px solid #e2e8f0", borderRadius: "10px",
    fontFamily: "'Inter', sans-serif", fontSize: "14px",
    color: "#1e293b", background: "#fff", outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px" }}>
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span
            onClick={() => navigate("/student/dashboard")}
            style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}
          >Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b", fontFamily: "monospace" }}>Eligibility Checker</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,32px)", color: "#1e293b", margin: "0 0 8px" }}>
          Check Your Admission <span style={{ color: "#2563eb" }}>Eligibility</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 32px", lineHeight: 1.6 }}>
          Your marks from My Profile are checked against each Indus University program's real admission rules.
        </p>

        {loadError && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", borderRadius: "10px", padding: "10px 14px", marginBottom: "16px", fontSize: "13px" }}>
            {needsMarks ? "Add your Matric and Inter / DAE / A-Level marks in My Profile first, then come back here." : loadError}
            {needsMarks && (
              <div style={{ marginTop: "10px" }}>
                <button onClick={() => navigate("/student/profile")} style={{ padding: "8px 16px", borderRadius: "9px", border: "none", cursor: "pointer",
                  background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", fontWeight: 600, fontSize: "13px" }}>Add my marks →</button>
              </div>
            )}
          </div>
        )}
        {/* Input cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
          {[
            {
              icon: "🏅", title: "Matric Percentage", sub: "Grade 10 / SSC",
              value: matric, setter: setMatric, placeholder: "From your profile", type: "number",
            },
            {
              icon: "📈", title: "Intermediate %", sub: "Grade 12 / HSSC",
              value: inter, setter: setInter, placeholder: "From your profile", type: "number",
            },
          ].map((field) => (
            <div key={field.title} style={{
              background: "#fff", borderRadius: "14px",
              border: "1.5px solid #e5eaf5",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                <div style={{
                  width: 40, height: 40, borderRadius: "10px",
                  background: "#eff6ff", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: "20px",
                }}>{field.icon}</div>
                <div>
                  <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b" }}>{field.title}</div>
                  <div style={{ fontSize: "12px", color: "#2563eb" }}>{field.sub}</div>
                </div>
              </div>
              <input
                type={field.type}
                placeholder={field.placeholder}
                value={field.value}
                onChange={(e) => field.setter(e.target.value)}
                readOnly
                title="Taken from your marks in My Profile"
                style={{ ...inputStyle, background: "#f8fafc" }}
                min={0} max={100}
              />
            </div>
          ))}

          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1.5px solid #e5eaf5",
            padding: "20px",
            boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <div style={{
                width: 40, height: 40, borderRadius: "10px",
                background: "#eff6ff", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: "20px",
              }}>🎓</div>
              <div>
                <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b" }}>Desired Program</div>
                <div style={{ fontSize: "12px", color: "#2563eb" }}>Undergraduate degree</div>
              </div>
            </div>
            <select
              value={program}
              onChange={(e) => { setProgram(e.target.value); setResult(null); setApplyMsg(null); }}
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              <option value="">Select</option>
              {programs.map(p => <option key={p.program_id} value={p.program_id}>{p.program_name}</option>)}
            </select>
          </div>
        </div>

        {/* Check button */}
        <button
          onClick={() => check()}
          disabled={!program}
          style={{
            width: "100%", padding: "16px",
            background: (!program)
              ? "#c7d7f7"
              : "linear-gradient(135deg, #2563eb, #7c3aed)",
            color: "#fff", border: "none", borderRadius: "12px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px",
            cursor: (!program) ? "not-allowed" : "pointer",
            boxShadow: (!program) ? "none" : "0 6px 20px rgba(37,99,235,0.35)",
            transition: "all 0.22s ease",
            display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
          }}
          onMouseEnter={(e) => { if (program) e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}
        >
          ✨ Check Eligibility
        </button>

        {/* Result */}
        {result && (
          <div style={{
            marginTop: "24px", padding: "24px",
            background: result.eligible ? "#f0fdf4" : "#fef2f2",
            border: `1.5px solid ${result.eligible ? "#86efac" : "#fca5a5"}`,
            borderRadius: "14px",
            animation: "fadeIn 0.3s ease",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
              <span style={{ fontSize: "28px" }}>{result.eligible ? "🎉" : "⚠️"}</span>
              <h3 style={{
                fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "18px",
                color: result.eligible ? "#15803d" : "#b91c1c", margin: 0,
              }}>
                {result.eligible ? "You're Eligible!" : "Not Eligible Yet"}
              </h3>
            </div>
            <p style={{ color: result.eligible ? "#166534" : "#991b1b", fontSize: "14px", margin: "0 0 12px" }}>
              {result.message}
            </p>
            {result.eligible && (
              <div style={{ margin: "0 0 14px" }}>
                <button type="button" onClick={apply} style={{
                  padding: "10px 20px", borderRadius: "10px", border: "none", cursor: "pointer",
                  background: "linear-gradient(135deg,#16a34a,#15803d)", color: "#fff", fontWeight: 600, fontSize: "14px",
                }}>Apply to this program</button>
                {applyMsg && <p style={{ fontSize: "13px", margin: "8px 0 0", color: "#334155" }}>{applyMsg}</p>}
              </div>
            )}
            {result.programs.length > 0 && (
              <div>
                <p style={{ fontSize: "13px", color: "#166534", fontWeight: 600, margin: "0 0 8px" }}>
                  You also qualify for:
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {result.programs.map(p => (
                    <span key={p} style={{
                      background: "#dcfce7", border: "1px solid #86efac",
                      borderRadius: "20px", padding: "4px 12px",
                      fontSize: "12px", color: "#15803d", fontWeight: 500,
                    }}>{p}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
