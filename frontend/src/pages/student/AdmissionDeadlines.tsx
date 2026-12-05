import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi, formatDate } from "@/lib/useApi";

type ApiDeadline = { id: string; title: string; event_date: string; description: string | null; program: { name: string } | null };

function typeOf(title: string) {
  const t = title.toLowerCase();
  if (/test|exam|interview/.test(t)) return "Entry Test";
  if (/scholar/.test(t)) return "Scholarship";
  return "Application";
}

function groupByMonth(rows: ApiDeadline[]) {
  const out: { month: string; items: { title: string; date: string; daysLeft: number; type: string; color: string; status: string }[] }[] = [];
  for (const r of rows) {
    const d = new Date(r.event_date);
    const month = d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
    const daysLeft = Math.ceil((d.getTime() - Date.now()) / 86400000);
    const status = daysLeft < 0 ? "Closed" : daysLeft <= 7 ? "Closing Soon" : daysLeft <= 60 ? "Open" : "Upcoming";
    const color = daysLeft < 0 ? "#ef4444" : daysLeft <= 7 ? "#f59e0b" : daysLeft <= 60 ? "#3b82f6" : "#059669";
    const title = r.program ? `${r.title} (${r.program.name})` : r.title;
    let g = out.find((x) => x.month === month);
    if (!g) { g = { month, items: [] }; out.push(g); }
    g.items.push({ title, date: formatDate(r.event_date), daysLeft, type: typeOf(r.title), color, status });
  }
  return out;
}

const statusColor: Record<string, { bg: string; text: string }> = {
  "Closed": { bg: "#fee2e2", text: "#b91c1c" },
  "Closing Soon": { bg: "#fff7ed", text: "#c2410c" },
  "Open": { bg: "#eff6ff", text: "#1d4ed8" },
  "Upcoming": { bg: "#f0fdf4", text: "#15803d" },
};

const typeIcon: Record<string, string> = {
  "Entry Test": "📝",
  "Application": "📋",
  "Medical": "🏥",
  "Scholarship": "🏆",
};

export default function AdmissionDeadlines() {
  const navigate = useNavigate();
  const { data, loading, error } = useApi<ApiDeadline[]>("/deadlines?upcoming_only=false", []);
  const deadlines = groupByMonth(data);

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Admission Deadlines</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,30px)", color: "#1e293b", margin: "0 0 8px" }}>
          Admission <span style={{ color: "#2563eb" }}>Deadlines</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 28px" }}>
          Smart calendar tracking all important dates for 2025 admissions cycle.
        </p>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "28px" }}>
          {[
            { label: "Total Deadlines", value: "24", icon: "📅", color: "#2563eb" },
            { label: "Closing Soon", value: "3", icon: "⚡", color: "#f59e0b" },
            { label: "Open Now", value: "8", icon: "✅", color: "#059669" },
            { label: "Upcoming", value: "13", icon: "🔮", color: "#7c3aed" },
          ].map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "16px",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
              textAlign: "center",
            }}>
              <div style={{ fontSize: "22px", marginBottom: "4px" }}>{s.icon}</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "11px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Timeline */}
        {deadlines.length === 0 && (
          <p style={{ color: "#64748b", fontSize: "14px" }}>
            {loading ? "Loading deadlines..." : error ? `⚠️ ${error}` : "No deadlines have been announced yet."}
          </p>
        )}
        {deadlines.map((month) => (
          <div key={month.month} style={{ marginBottom: "24px" }}>
            <h3 style={{
              fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px",
              color: "#2563eb", margin: "0 0 12px",
              borderLeft: "4px solid #2563eb", paddingLeft: "12px",
            }}>{month.month}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {month.items.map((item) => {
                const sc = statusColor[item.status] || { bg: "#f8faff", text: "#475569" };
                return (
                  <div key={item.title} style={{
                    background: "#fff", borderRadius: "12px",
                    border: "1.5px solid #e5eaf5", padding: "16px 20px",
                    display: "flex", alignItems: "center", gap: "16px",
                    boxShadow: "0 2px 8px rgba(37,99,235,0.04)",
                    transition: "all 0.2s",
                  }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563eb"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5eaf5"; }}
                  >
                    <div style={{
                      width: 44, height: 44, borderRadius: "12px",
                      background: "#eff6ff", display: "flex",
                      alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0,
                    }}>{typeIcon[item.type] || "📅"}</div>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b", marginBottom: "4px" }}>
                        {item.title}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>📅 {item.date}</span>
                        <span style={{
                          background: sc.bg, color: sc.text,
                          fontSize: "11px", fontWeight: 600,
                          padding: "2px 8px", borderRadius: "20px",
                        }}>{item.status}</span>
                      </div>
                    </div>

                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{
                        fontFamily: "'Poppins', sans-serif", fontWeight: 700,
                        fontSize: "20px", color: item.daysLeft < 0 ? "#94a3b8" : item.color,
                      }}>
                        {item.daysLeft < 0 ? "—" : `${item.daysLeft}d`}
                      </div>
                      <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                        {item.daysLeft < 0 ? "Passed" : "remaining"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{
          padding: "16px 20px", background: "#eff6ff",
          border: "1px solid #bfdbfe", borderRadius: "12px",
          fontSize: "13px", color: "#1d4ed8",
        }}>
          💡 Dates are announced by the Indus University admissions office. All times are in PKT (Pakistan Standard Time).
        </div>
      </div>
    </div>
  );
}
