import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { useApi } from "@/lib/useApi";
import { api } from "@/lib/api";

type Dash = { students: number; applications: number; pending: number; under_review: number; approved: number;
  rejected: number; programs: number; rag_sources_ready: number; calls: number };
type CallLog = { id: string; status: string; purpose: string | null; created_at: string;
  student: { full_name: string | null; phone: string | null } | null };
type TopQ = { question: string; count: number };
type Status = { label: string; ok: boolean; detail: string }[];

async function exportApplications() {
  type Row = { status: string; created_at: string; admin_remarks: string | null;
    student: { full_name: string | null; email: string; phone: string | null; cnic: string | null } | null;
    program: { name: string } | null };
  const rows = await api<Row[]>("/admin/applications");
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["Student", "Email", "Phone", "CNIC", "Program", "Status", "Applied on", "Remarks"].map(esc).join(",")];
  for (const r of rows) {
    lines.push([r.student?.full_name, r.student?.email, r.student?.phone, r.student?.cnic, r.program?.name,
      r.status, r.created_at.slice(0, 10), r.admin_remarks].map(esc).join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `applications-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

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
  const { data: status } = useApi<Status>("/admin/system-status", []);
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
          <button onClick={() => void exportApplications()}
            style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "9px", padding: "8px 14px", fontSize: "13px", color: "#334155", cursor: "pointer", fontWeight: 500 }}>
            📥 Export applications (CSV)
          </button>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "16px", marginBottom: "24px" }}>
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
                  Recent Automated Calls
                </h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>Latest calls made by the AI voice agent</p>
              </div>
              <button onClick={() => navigate("/admin/calls")} style={{ background: "none", border: "none", color: "#2563eb", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>Open →</button>
            </div>
            {logs.length === 0 && <p style={{ fontSize: "12.5px", color: "#94a3b8", margin: "14px 0 0" }}>No calls yet. Start a demo call from Automated Calls.</p>}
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
              Most Asked Questions
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>What students ask the AI chat most often</p>
            {trendingQ.length === 0 && <p style={{ fontSize: "12.5px", color: "#94a3b8", margin: 0 }}>No student questions yet.</p>}
            {trendingQ.map((q, i) => (
              <div
                key={i}
                onClick={() => navigate("/admin/ai")}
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
                { label: "Review Applications", icon: "📄", route: "/admin/applications" },
                { label: "Start a Demo Call", icon: "📞", route: "/admin/calls" },
                { label: "Add AI Knowledge", icon: "🗄️", route: "/admin/rag" },
                { label: "Test the AI", icon: "🤖", route: "/admin/ai" },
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
              {status.length === 0 && <div style={{ fontSize: "12px", color: "#94a3b8" }}>Checking...</div>}
              {status.map(s => (
                <div key={s.label} style={{ display: "flex", justifyContent: "space-between", gap: "8px", padding: "3px 0" }}>
                  <span style={{ fontSize: "12.5px", color: "#475569" }}>{s.label}</span>
                  <span title={s.detail} style={{
                    fontSize: "12px", fontWeight: 600, textAlign: "right",
                    color: s.ok ? "#22c55e" : "#f59e0b",
                  }}>● {s.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
