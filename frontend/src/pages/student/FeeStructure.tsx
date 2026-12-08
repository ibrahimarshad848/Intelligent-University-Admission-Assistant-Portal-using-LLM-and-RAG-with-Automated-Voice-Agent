import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";

type ApiFee = { id: string; academic_year: string; admission_fee: number; semester_fee: number; total_fee: number | null;
  currency: string; notes: string | null; program: { id: string; name: string; department: string } | null };

export default function FeeStructure() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(0);
  const { data, loading, error } = useApi<ApiFee[]>("/fees", []);
  const programs = data.map((f) => ({
    name: f.program?.name ?? "Program", level: `${f.program?.department ?? ""} · ${f.academic_year}`, icon: "🎓",
    tuition: Number(f.semester_fee), hostel: Number(f.admission_fee), semester: Number(f.total_fee ?? 0), lab: 0,
    total: Number(f.admission_fee) + Number(f.semester_fee),
  }));
  const prog = programs[selected] ?? programs[0];
  if (!prog) {
    return (
      <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
        <StudentNavbar />
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 20px", color: "#64748b", fontSize: "14px" }}>
          {loading ? "Loading fee structure..." : error ? `⚠️ ${error}` : "Fee structure has not been added yet. Please check back soon."}
        </div>
      </div>
    );
  }

  const fmt = (n: number) => n === 0 ? "N/A" : `PKR ${n.toLocaleString()}`;

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Fee Structure</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,30px)", color: "#1e293b", margin: "0 0 8px" }}>
          Fee <span style={{ color: "#2563eb" }}>Structure</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 28px" }}>
          Detailed tuition, hostel & semester fee breakdown per program.
        </p>

        {/* Program tabs */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "28px" }}>
          {programs.map((p, i) => (
            <button
              key={p.name}
              onClick={() => setSelected(i)}
              style={{
                display: "flex", alignItems: "center", gap: "8px",
                padding: "10px 18px", borderRadius: "10px", border: "1.5px solid",
                borderColor: selected === i ? "#2563eb" : "#e2e8f0",
                background: selected === i ? "#eff6ff" : "#fff",
                cursor: "pointer", fontFamily: "'Inter', sans-serif",
                fontSize: "13.5px", fontWeight: selected === i ? 600 : 400,
                color: selected === i ? "#2563eb" : "#475569",
                transition: "all 0.2s",
              }}
            >
              <span>{p.icon}</span> {p.name}
            </button>
          ))}
        </div>

        {/* Fee breakdown */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
          {[
            { label: "Semester Fee", value: prog.tuition, icon: "🎓", color: "#2563eb", bg: "#eff6ff" },
            { label: "Admission Fee (one time)", value: prog.hostel, icon: "🏠", color: "#7c3aed", bg: "#f5f3ff" },
            { label: "Total Degree Fee", value: prog.semester, icon: "📋", color: "#059669", bg: "#f0fdf4" },
            { label: "Other Charges", value: prog.lab, icon: "🔬", color: "#d97706", bg: "#fffbeb" },
          ].map((item) => (
            <div key={item.label} style={{
              background: "#fff", borderRadius: "14px",
              border: "1.5px solid #e5eaf5", padding: "20px",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                <div style={{
                  width: 38, height: 38, borderRadius: "10px",
                  background: item.bg, display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: "18px",
                }}>{item.icon}</div>
                <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b" }}>
                  {item.label}
                </span>
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: item.color }}>
                {fmt(item.value)}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>Per semester</div>
            </div>
          ))}
        </div>

        {/* Total */}
        <div style={{
          background: "linear-gradient(135deg, #1d4ed8, #7c3aed)",
          borderRadius: "14px", padding: "24px 28px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          boxShadow: "0 8px 24px rgba(37,99,235,0.3)",
          flexWrap: "wrap", gap: "16px",
        }}>
          <div>
            <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px", fontWeight: 500, marginBottom: "4px" }}>
              First Semester Total (Admission + Semester)
            </div>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(24px,4vw,34px)", color: "#fff" }}>
              PKR {prog.total.toLocaleString()}
            </div>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "12px", marginTop: "4px" }}>
              {prog.name} · {prog.level}
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => navigate("/student/scholarships")}
              style={{
                background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.3)",
                color: "#fff", borderRadius: "10px", padding: "10px 18px",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                transition: "all 0.2s",
              }}
            >View Scholarships</button>
            <button
              onClick={() => navigate("/student/chat")}
              style={{
                background: "#fff", color: "#2563eb",
                border: "none", borderRadius: "10px", padding: "10px 18px",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                transition: "all 0.2s",
              }}
            >✨ Ask AI</button>
          </div>
        </div>

        {/* Note */}
        <div style={{
          marginTop: "20px", padding: "14px 18px",
          background: "#fffbeb", border: "1px solid #fde68a",
          borderRadius: "10px", fontSize: "13px", color: "#92400e",
        }}>
          ⚠️ Fee structures are approximate and subject to change. Always verify with the university's official admissions office before applying.
        </div>
      </div>
    </div>
  );
}
