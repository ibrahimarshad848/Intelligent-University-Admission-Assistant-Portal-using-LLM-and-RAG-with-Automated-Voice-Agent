import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";

type ApiScholarship = { id: string; name: string; criteria: string; amount: number | null;
  coverage_percentage: number | null; description: string | null };

function typeOf(x: ApiScholarship) {
  const t = `${x.name} ${x.criteria}`.toLowerCase();
  if (/need|financ|zakat/.test(t)) return "Need-Based";
  if (/sport/.test(t)) return "Leadership";
  if (/merit|percent|marks|position|topper/.test(t)) return "Merit";
  return "Merit";
}

function toCard(x: ApiScholarship) {
  const type = typeOf(x);
  const coverage = Number(x.coverage_percentage ?? 0);
  return {
    id: x.id, name: x.name, org: "Indus University", type, match: coverage, level: "Undergraduate",
    amount: x.amount ? `PKR ${Number(x.amount).toLocaleString("en-PK")}` : coverage ? `${coverage}% fee waiver` : "See criteria",
    coverage, coverageLabel: coverage ? `${coverage}% of tuition` : "Varies",
    gpa: x.criteria, major: x.description ?? "", tags: [type.toUpperCase(), "Open"],
    deadline: "See deadlines", applicants: 0, urgent: false, urgent2: false,
  };
}

const filters = ["All", "Merit", "Need-Based", "STEM", "Research", "Leadership", "International"];

const tagColor: Record<string, { bg: string; text: string }> = {
  "MERIT": { bg: "#fef3c7", text: "#92400e" },
  "NEED-BASED": { bg: "#f0fdf4", text: "#15803d" },
  "STEM": { bg: "#eff6ff", text: "#1d4ed8" },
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
  const fullCount = scholarships.filter((x) => x.coverage >= 100).length;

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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "28px" }}>
          {[
            { label: "Available Scholarships", value: String(scholarships.length), sub: "At Indus University", icon: "🏆", color: "#2563eb" },
            { label: "Merit Scholarships", value: String(scholarships.filter((x) => x.type === "Merit").length), sub: "Based on marks", icon: "🎯", color: "#7c3aed" },
            { label: "Full Fee Waivers", value: String(fullCount), sub: "100% tuition covered", icon: "💰", color: "#059669" },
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
                    }}>{s.match ? `${s.match}% waiver` : "Open"}</span>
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
                    <div>📌 Eligibility: {s.gpa} · {s.major}</div>
                    <div>🗓️ Deadline: {s.deadline}</div>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button style={{
                      flex: 1, padding: "9px",
                      background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                      color: "#fff", border: "none", borderRadius: "9px",
                      fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "12.5px", cursor: "pointer",
                    }}>Apply Now</button>
                    <button style={{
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

          {/* Right: AI Scholar Assistant */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{
              background: "linear-gradient(135deg,#2563eb,#7c3aed)",
              borderRadius: "14px", padding: "18px",
              boxShadow: "0 6px 20px rgba(37,99,235,0.25)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <div style={{
                  width: 36, height: 36, borderRadius: "50%",
                  background: "rgba(255,255,255,0.2)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px",
                }}>🤖</div>
                <div>
                  <div style={{ color: "#fff", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px" }}>AI Scholar Assistant</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
                    <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.8)" }}>Analyzing your profile</span>
                  </div>
                </div>
              </div>

              <div style={{
                background: "rgba(255,255,255,0.95)", borderRadius: "10px",
                padding: "12px", marginBottom: "12px",
              }}>
                <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600, letterSpacing: "0.04em", marginBottom: "6px" }}>STUDENT PROFILE</div>
                {[["Name", "Omar Abdullah"], ["Major", "Computer Science"], ["GPA", "3.8 / 4.0"], ["Year", "Year 3"], ["Financial Need", "Medium"]].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: "1px solid #f1f5f9" }}>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>{k}</span>
                    <span style={{ fontSize: "12px", color: "#1e293b", fontWeight: 500 }}>{v}</span>
                  </div>
                ))}
              </div>

              <div style={{
                background: "rgba(255,255,255,0.12)", borderRadius: "10px",
                padding: "12px", fontSize: "12.5px", color: "rgba(255,255,255,0.9)",
                lineHeight: 1.6, marginBottom: "12px",
              }}>
                Based on your GPA 3.8 and CS major, I've identified 37 scholarships you qualify for. The Al-Faisal Excellence Award is your strongest match at 96%.
              </div>

              <input
                placeholder="Ask about scholarships..."
                style={{
                  width: "100%", padding: "9px 12px",
                  background: "rgba(255,255,255,0.95)", border: "none",
                  borderRadius: "8px", fontSize: "13px", color: "#1e293b",
                  fontFamily: "'Inter', sans-serif", outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {/* Top Picks */}
            <div style={{
              background: "#fff", borderRadius: "14px",
              border: "1.5px solid #e5eaf5", padding: "16px",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            }}>
              <h4 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                ⭐ Top Picks For You
              </h4>
              {[
                { name: "Al-Faisal Excellence Award", pct: 96, amt: "$18,000/yr", urgent: true },
                { name: "Global Tech Leaders Grant", pct: 91, amt: "$22,000/yr", urgent: false },
                { name: "Zakat Education Fund", pct: 88, amt: "$12,000/yr", urgent: false },
              ].map((p, i) => (
                <div key={p.name} style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  padding: "8px 0", borderBottom: i < 2 ? "1px solid #f1f5f9" : "none",
                }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: "50%",
                    background: "#eff6ff", color: "#2563eb",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "11px", fontWeight: 700, flexShrink: 0,
                  }}>{i + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "12.5px", color: "#1e293b", fontWeight: 500 }}>{p.name}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{p.amt}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "11px", color: "#2563eb", fontWeight: 700 }}>{p.pct}%</span>
                    {p.urgent && <div style={{ fontSize: "10px", color: "#ef4444", fontWeight: 700 }}>URGENT</div>}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div style={{
              background: "#fff", borderRadius: "14px",
              border: "1.5px solid #e5eaf5", padding: "16px",
            }}>
              <h4 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>Quick Actions</h4>
              {["📥 Download Scholarship Report", "✏️ Update Profile", "🔔 Set Deadline Reminders"].map(a => (
                <button key={a} style={{
                  width: "100%", padding: "9px 12px", marginBottom: "8px",
                  background: "#f8faff", border: "1px solid #e2e8f0",
                  borderRadius: "8px", textAlign: "left",
                  fontSize: "13px", color: "#334155", cursor: "pointer",
                  fontFamily: "'Inter', sans-serif", transition: "all 0.15s",
                }}>{a}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
