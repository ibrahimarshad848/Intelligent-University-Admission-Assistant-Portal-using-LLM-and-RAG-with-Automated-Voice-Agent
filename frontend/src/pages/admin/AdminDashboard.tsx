import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { useApi } from "@/lib/useApi";

type Dash = { students: number; applications: number; pending: number; under_review: number; approved: number;
  rejected: number; programs: number; rag_sources_ready: number; calls: number };
type CallLog = { id: string; status: string; purpose: string | null; created_at: string;
  student: { full_name: string | null; phone: string | null } | null };
type TopQ = { question: string; count: number };

const notifColor: Record<string, { bg: string; border: string; dot: string }> = {
  error: { bg: "#fef2f2", border: "#fecaca", dot: "#ef4444" },
  warning: { bg: "#fffbeb", border: "#fde68a", dot: "#f59e0b" },
  info: { bg: "#eff6ff", border: "#bfdbfe", dot: "#3b82f6" },
  success: { bg: "#f0fdf4", border: "#bbf7d0", dot: "#22c55e" },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { data: d } = useApi<Dash | null>("/admin/dashboard", null);
  const { data: calls } = useApi<CallLog[]>("/admin/call-logs", []);
  const { data: topQ } = useApi<TopQ[]>("/admin/top-questions", []);
  const n = (x: number | undefined) => (x ?? 0).toLocaleString();
  const stats = [
    { label: "Students", value: n(d?.students), change: `${n(d?.programs)} programs`, icon: "🎓", color: "#2563eb" },
    { label: "Applications", value: n(d?.applications), change: `${n(d?.pending)} pending`, icon: "📄", color: "#7c3aed" },
    { label: "Automated Calls", value: n(d?.calls), change: "demo agent", icon: "📞", color: "#059669" },
    { label: "RAG Sources Ready", value: n(d?.rag_sources_ready), change: "knowledge base", icon: "📈", color: "#f59e0b" },
  ];
  const logs = calls.slice(0, 7).map((c) => ({
    id: c.id.slice(0, 6).toUpperCase(), type: "Call",
    recipient: c.student?.full_name ?? c.student?.phone ?? "Student", subject: `${(c.purpose ?? "call").replace("_", " ")} · ${c.status}`,
  }));
  const trendingQ = topQ.map((q) => ({ q: q.question, hits: `${q.count} asks`, change: "" }));
  const notifications = [
    d && d.pending > 0 ? { msg: `${d.pending} applications waiting for review`, time: "now", type: "warning" } : null,
    d && d.rag_sources_ready === 0 ? { msg: "No RAG data uploaded yet: the AI chat cannot answer questions", time: "now", type: "error" } : null,
    d && d.programs === 0 ? { msg: "No programs added yet: add programs so students can check eligibility", time: "now", type: "error" } : null,
    d ? { msg: `${n(d.approved)} approved · ${n(d.rejected)} rejected · ${n(d.under_review)} under review`, time: "today", type: "info" } : null,
  ].filter(Boolean) as { msg: string; time: string; type: string }[];

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
              Admin Dashboard
            </h1>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Indus University AI Admissions System
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ position: "relative" }}>
              <input
                placeholder="Search..."
                style={{
                  padding: "8px 14px 8px 36px", border: "1px solid #e2e8f0",
                  borderRadius: "9px", fontSize: "13px", color: "#475569",
                  background: "#fff", outline: "none", width: 180,
                  fontFamily: "'Inter', sans-serif",
                }}
              />
              <svg style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <button style={{ background: "none", border: "none", cursor: "pointer", position: "relative", padding: "6px" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
              </svg>
            </button>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontWeight: 700, fontSize: "13px",
              cursor: "pointer",
            }}>AD</div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" }}>
          {stats.map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "18px 20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontSize: "20px" }}>{s.icon}</span>
                <span style={{
                  fontSize: "11px", fontWeight: 700, color: "#22c55e",
                  background: "#f0fdf4", padding: "2px 7px", borderRadius: "6px",
                }}>{s.change}</span>
              </div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "24px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Middle row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
          {/* Logs */}
          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1px solid #e5eaf5", padding: "20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
              <div>
                <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: 0 }}>
                  Automated Calls / Emails Logs
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>Recent outbound communications</p>
              </div>
              <div style={{ display: "flex", gap: "4px" }}>
                {["All", "Email", "Call"].map(tab => (
                  <button key={tab} style={{
                    padding: "4px 10px", borderRadius: "6px", border: "1px solid #e2e8f0",
                    background: tab === "All" ? "#2563eb" : "#fff",
                    color: tab === "All" ? "#fff" : "#475569",
                    fontSize: "11.5px", fontWeight: 500, cursor: "pointer",
                    fontFamily: "'Inter', sans-serif",
                  }}>{tab}</button>
                ))}
              </div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "12px" }}>
              <thead>
                <tr>
                  {["ID", "TYPE", "RECIPIENT", "SUBJECT"].map(h => (
                    <th key={h} style={{
                      fontSize: "10px", fontWeight: 700, color: "#94a3b8",
                      letterSpacing: "0.06em", textAlign: "left",
                      padding: "6px 8px", borderBottom: "1px solid #f1f5f9",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map(row => (
                  <tr key={row.id} style={{ cursor: "pointer" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                    onClick={() => navigate("/admin/communication")}
                  >
                    <td style={{ padding: "7px 8px", fontSize: "12px", color: "#64748b", borderBottom: "1px solid #f8faff" }}>{row.id}</td>
                    <td style={{ padding: "7px 8px", borderBottom: "1px solid #f8faff" }}>
                      <span style={{
                        padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 600,
                        background: row.type === "Email" ? "#eff6ff" : "#f0fdf4",
                        color: row.type === "Email" ? "#2563eb" : "#15803d",
                      }}>{row.type === "Email" ? "✉️ Email" : "📞 Call"}</span>
                    </td>
                    <td style={{ padding: "7px 8px", fontSize: "12px", color: "#334155", borderBottom: "1px solid #f8faff" }}>{row.recipient}</td>
                    <td style={{ padding: "7px 8px", fontSize: "12px", color: "#64748b", borderBottom: "1px solid #f8faff" }}>{row.subject}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* RAG Trending */}
          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1px solid #e5eaf5", padding: "20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 4px" }}>
              RAG Trending Questions
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>Top queries from AI knowledge base</p>
            {trendingQ.map((q, i) => (
              <div
                key={i}
                onClick={() => navigate("/admin/rag")}
                style={{
                  display: "flex", gap: "10px", alignItems: "center",
                  padding: "10px 0", borderBottom: i < trendingQ.length - 1 ? "1px solid #f1f5f9" : "none",
                  cursor: "pointer",
                }}
              >
                <span style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: "#eff6ff", color: "#2563eb",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "11px", fontWeight: 700, flexShrink: 0,
                }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "12.5px", color: "#334155", lineHeight: 1.4 }}>{q.q}</div>
                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                    {q.hits} <span style={{ color: q.change.startsWith("+") ? "#22c55e" : "#ef4444" }}>{q.change}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* Notifications */}
          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1px solid #e5eaf5", padding: "20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <div>
                <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: 0 }}>Notification Center</h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>System alerts and status updates</p>
              </div>
              <button style={{
                background: "none", border: "none", cursor: "pointer",
                color: "#2563eb", fontSize: "12px", fontWeight: 500,
              }}>Mark all read</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {notifications.map((n, i) => {
                const nc = notifColor[n.type];
                return (
                  <div key={i} style={{
                    background: nc.bg, border: `1px solid ${nc.border}`,
                    borderRadius: "10px", padding: "10px 14px",
                    display: "flex", gap: "10px", alignItems: "flex-start",
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: nc.dot, marginTop: 4, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: "12.5px", color: "#334155", lineHeight: 1.4 }}>{n.msg}</div>
                      <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>{n.time}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1px solid #e5eaf5", padding: "20px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 4px" }}>
              Quick Actions
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>Frequently used admin operations</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
              {[
                { label: "Send Bulk Email", icon: "✉️", route: "/admin/communication" },
                { label: "Trigger Call Campaign", icon: "📞", route: "/admin/calls" },
                { label: "Sync RAG Sources", icon: "🔄", route: "/admin/rag" },
                { label: "Export Analytics", icon: "📥", route: "/admin/dashboard" },
              ].map(a => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.route)}
                  style={{
                    padding: "14px 12px", background: "#f8faff",
                    border: "1.5px solid #e5eaf5", borderRadius: "12px",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: "6px",
                    cursor: "pointer", transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563eb"; e.currentTarget.style.background = "#eff6ff"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5eaf5"; e.currentTarget.style.background = "#f8faff"; }}
                >
                  <span style={{ fontSize: "22px" }}>{a.icon}</span>
                  <span style={{ fontSize: "12px", color: "#334155", fontWeight: 500, textAlign: "center" }}>{a.label}</span>
                </button>
              ))}
            </div>
            {/* System status */}
            <div style={{
              background: "#f8faff", borderRadius: "10px",
              border: "1px solid #e5eaf5", padding: "12px 14px",
            }}>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, marginBottom: "8px" }}>System Status</div>
              {[
                { label: "AI Engine", status: "Operational", ok: true },
                { label: "Email Service", status: "Operational", ok: true },
                { label: "Call Gateway", status: "Degraded", ok: false },
              ].map(s => (
                <div key={s.label} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0" }}>
                  <span style={{ fontSize: "12.5px", color: "#475569" }}>{s.label}</span>
                  <span style={{
                    fontSize: "12px", fontWeight: 600,
                    color: s.ok ? "#22c55e" : "#f59e0b",
                  }}>● {s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
