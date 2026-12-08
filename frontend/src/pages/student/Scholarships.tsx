import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";

type ApiScholarship = { id: string; name: string; criteria: string; amount: number | null;
  coverage_percentage: number | null; description: string | null };

function typeOf(x: ApiScholarship) {
  const t = `${x.name} ${x.criteria}`.toLowerCase();
  if (/need|financ|zakat/.test(t)) return "Need-Based";
  if (/sport|hafiz|quran/.test(t)) return "Special";
  if (/early|sibling|discount|loyalty/.test(t)) return "Discount";
  return "Merit";
}

function toCard(x: ApiScholarship) {
  const type = typeOf(x);
  const coverage = Number(x.coverage_percentage ?? 0);
  return {
    id: x.id, name: x.name, org: "Indus University", type, match: coverage, level: "Undergraduate",
    amount: x.amount ? `PKR ${Number(x.amount).toLocaleString("en-PK")}` : coverage ? `Up to ${coverage}% waiver` : "See criteria",
    coverage, coverageLabel: coverage ? `Up to ${coverage}% of tuition` : "Varies",
    gpa: x.criteria, major: x.description ?? "", tags: [type.toUpperCase(), "Open"],
    deadline: "See deadlines", applicants: 0, urgent: false, urgent2: false,
  };
}

const filters = ["All", "Merit", "Need-Based", "Special", "Discount"];

const tagColor: Record<string, { bg: string; text: string }> = {
  "MERIT": { bg: "#fef3c7", text: "#92400e" },
  "NEED-BASED": { bg: "#f0fdf4", text: "#15803d" },
  "SPECIAL": { bg: "#eff6ff", text: "#1d4ed8" },
  "DISCOUNT": { bg: "#f5f3ff", text: "#6d28d9" },
  "RESEARCH": { bg: "#f5f3ff", text: "#6d28d9" },
  "LEADERSHIP": { bg: "#fff7ed", text: "#c2410c" },
  "INTERNATIONAL": { bg: "#f0f9ff", text: "#0369a1" },
  "Urgent": { bg: "#fee2e2", text: "#b91c1c" },
  "Closing Soon": { bg: "#fff7ed", text: "#c2410c" },
  "Open": { bg: "#f0fdf4", text: "#15803d" },
};

export default function Scholarships() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("All");
  const { data, loading, error } = useApi<ApiScholarship[]>("/scholarships", []);
  const scholarships = data.map(toCard);

  const filtered = scholarships.filter(s =>
    activeFilter === "All" || s.type === activeFilter
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Scholarships</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,30px)", color: "#1e293b", margin: "0 0 4px" }}>
          Scholarship <span style={{ color: "#2563eb" }}>Programme</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 24px" }}>
          Scholarships and fee waivers offered by Indus University.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "28px" }}>
          {[
            { label: "Available Scholarships", value: String(scholarships.length), sub: "At Indus University", icon: "🏆", color: "#2563eb" },
            { label: "Merit Scholarships", value: String(scholarships.filter((x) => x.type === "Merit").length), sub: "Based on marks", icon: "🎯", color: "#7c3aed" },
            { label: "Discounts & Special", value: String(scholarships.filter((x) => x.type === "Discount" || x.type === "Special").length), sub: "Early bird, sibling, sports, Hafiz", icon: "💰", color: "#059669" },
            { label: "Need-Based", value: String(scholarships.filter((x) => x.type === "Need-Based").length), sub: "For financial need", icon: "⏰", color: "#f59e0b" },
          ].map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "16px",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <span style={{ fontSize: "22px" }}>{s.icon}</span>
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>{s.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "20px", alignItems: "start" }}>
          {/* Left: scholarship list */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
              <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#1e293b", margin: 0 }}>
                Available Scholarships
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{loading ? "Loading..." : error ? `⚠️ ${error}` : `${filtered.length} scholarships found`}</span>
            </div>

            {/* Filter tabs */}
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
              {filters.map(f => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  style={{
                    padding: "5px 14px", borderRadius: "20px",
                    border: "1.5px solid",
                    borderColor: activeFilter === f ? "#2563eb" : "#e2e8f0",
                    background: activeFilter === f ? "#2563eb" : "#fff",
                    color: activeFilter === f ? "#fff" : "#475569",
                    fontSize: "12.5px", fontWeight: activeFilter === f ? 600 : 400,
                    cursor: "pointer", fontFamily: "'Inter', sans-serif",
                    transition: "all 0.15s",
                  }}
                >{f}</button>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
              {filtered.map(s => (
                <div key={s.id} style={{
                  background: "#fff", borderRadius: "14px",
                  border: "1.5px solid #e5eaf5", padding: "18px",
                  boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
                  transition: "all 0.2s",
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 6px 20px rgba(37,99,235,0.12)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(37,99,235,0.05)"; e.currentTarget.style.transform = "translateY(0)"; }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {s.tags.map(tag => {
                        const tc = tagColor[tag] || { bg: "#f8faff", text: "#475569" };
                        return (
                          <span key={tag} style={{
                            background: tc.bg, color: tc.text,
                            fontSize: "10px", fontWeight: 700, letterSpacing: "0.04em",
                            padding: "2px 8px", borderRadius: "6px",
                          }}>{tag}</span>
                        );
                      })}
                    </div>
                    <span style={{
                      background: "#eff6ff", color: "#2563eb",
                      fontSize: "11px", fontWeight: 700,
                      padding: "2px 8px", borderRadius: "10px",
                    }}>{s.match ? `Up to ${s.match}%` : "Open"}</span>
                  </div>

                  <h4 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b", margin: "0 0 3px" }}>
                    {s.name}
                  </h4>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px" }}>{s.org}</p>

                  <div style={{ marginBottom: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>Coverage</span>
                      <span style={{ fontSize: "12px", color: "#1e293b", fontWeight: 600 }}>{s.coverage}% {s.coverageLabel}</span>
                    </div>
                    <div style={{ height: "5px", background: "#f1f5f9", borderRadius: "3px" }}>
                      <div style={{ width: `${s.coverage}%`, height: "100%", background: "linear-gradient(90deg,#2563eb,#7c3aed)", borderRadius: "3px" }} />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "16px", marginBottom: "12px" }}>
                    <div>
                      <div style={{ fontSize: "10px", color: "#94a3b8", fontWeight: 600, letterSpacing: "0.04em" }}>AMOUNT</div>
                      <div style={{ fontSize: "13px", color: "#1e293b", fontWeight: 700 }}>{s.amount}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "10px", color: "#94a3b8", fontWeight: 600, letterSpacing: "0.04em" }}>LEVEL</div>
                      <div style={{ fontSize: "13px", color: "#1e293b", fontWeight: 600 }}>{s.level}</div>
                    </div>
                  </div>

                  <div style={{ fontSize: "11.5px", color: "#64748b", marginBottom: "12px" }}>
                    <div>📌 Who can get it: {s.gpa}</div>
                    {s.major && <div style={{ marginTop: 3 }}>ℹ️ {s.major}</div>}
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={() => navigate("/student/chat", { state: { question: `How do I apply for the ${s.name} and what are its conditions?` } })} style={{
                      flex: 1, padding: "9px",
                      background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                      color: "#fff", border: "none", borderRadius: "9px",
                      fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "12.5px", cursor: "pointer",
                    }}>Ask AI how to apply</button>
                    <button onClick={() => navigate("/student/eligibility")} style={{
                      flex: 1, padding: "9px",
                      background: "#f8faff", border: "1px solid #e2e8f0",
                      color: "#2563eb", borderRadius: "9px",
                      fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: "12.5px", cursor: "pointer",
                    }}>Check My Eligibility</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: how to apply */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "linear-gradient(135deg,#2563eb,#7c3aed)", borderRadius: "14px", padding: "18px", color: "#fff", boxShadow: "0 6px 20px rgba(37,99,235,0.25)" }}>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", marginBottom: "10px" }}>How to apply</div>
              <ol style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", lineHeight: 1.7, color: "rgba(255,255,255,0.92)" }}>
                <li>Get the scholarship form from the Information Desk at the campus.</li>
                <li>Attach your result and other proof (income papers for need-based).</li>
                <li>Submit it at least one month before the last fee date.</li>
                <li>Most awards need a GPA of 3.5 to 3.75 to continue next semester.</li>
              </ol>
              <button onClick={() => navigate("/student/chat", { state: { question: "Which scholarships can I get and how do I apply?" } })}
                style={{ marginTop: "14px", width: "100%", background: "#fff", color: "#2563eb", border: "none", borderRadius: "10px", padding: "10px", fontWeight: 600, cursor: "pointer" }}>
                ✨ Ask the AI assistant
              </button>
            </div>
            <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "12px", padding: "12px 14px", fontSize: "12.5px", color: "#92400e" }}>
              Amounts are the maximum allowed by the university policy. The final award is decided by the scholarship committee.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
