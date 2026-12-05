import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";

const programs = ["Computer Science", "Electrical Engineering", "Business Administration", "Medicine (MBBS)", "Civil Engineering", "Data Science", "Psychology", "Artificial Intelligence"];

export default function CheckEligibility() {
  const navigate = useNavigate();
  const [matric, setMatric] = useState("");
  const [inter, setInter] = useState("");
  const [program, setProgram] = useState("");
  const [result, setResult] = useState<null | { eligible: boolean; message: string; programs: string[] }>(null);

  const check = () => {
    const m = parseFloat(matric);
    const i = parseFloat(inter);
    if (!m || !i || !program) return;
    const avg = (m + i) / 2;
    const eligible = avg >= 60;
    setResult({
      eligible,
      message: eligible
        ? `With a ${avg.toFixed(1)}% average, you qualify for ${program} admission!`
        : `Your ${avg.toFixed(1)}% average is below the minimum 60% required for ${program}.`,
      programs: eligible
        ? ["Computer Science", "Data Science", "Business Administration", "Artificial Intelligence"].filter(p => p !== program).slice(0, 3)
        : [],
    });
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
          Enter your academic scores to discover which programs you qualify for.
        </p>

        {/* Input cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
          {[
            {
              icon: "🏅", title: "Matric Percentage", sub: "Grade 10 / SSC",
              value: matric, setter: setMatric, placeholder: "e.g. 85", type: "number",
            },
            {
              icon: "📈", title: "Intermediate %", sub: "Grade 12 / HSSC",
              value: inter, setter: setInter, placeholder: "e.g. 78", type: "number",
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
                style={inputStyle}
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
              onChange={(e) => setProgram(e.target.value)}
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              <option value="">Select</option>
              {programs.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        {/* Check button */}
        <button
          onClick={check}
          disabled={!matric || !inter || !program}
          style={{
            width: "100%", padding: "16px",
            background: (!matric || !inter || !program)
              ? "#c7d7f7"
              : "linear-gradient(135deg, #2563eb, #7c3aed)",
            color: "#fff", border: "none", borderRadius: "12px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px",
            cursor: (!matric || !inter || !program) ? "not-allowed" : "pointer",
            boxShadow: (!matric || !inter || !program) ? "none" : "0 6px 20px rgba(37,99,235,0.35)",
            transition: "all 0.22s ease",
            display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
          }}
          onMouseEnter={(e) => { if (matric && inter && program) e.currentTarget.style.transform = "translateY(-1px)"; }}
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
