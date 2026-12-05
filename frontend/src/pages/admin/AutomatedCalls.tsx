import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";

const campaigns = [
  { name: "Deadline Reminder Batch", type: "Outbound", total: 500, completed: 423, failed: 12, pending: 65, status: "Running" },
  { name: "Interview Invitations", type: "Outbound", total: 150, completed: 150, failed: 0, pending: 0, status: "Completed" },
  { name: "Enrollment Confirmations", type: "Outbound", total: 300, completed: 210, failed: 25, pending: 65, status: "Paused" },
  { name: "Welcome Calls – Admitted", type: "Outbound", total: 200, completed: 0, failed: 0, pending: 200, status: "Scheduled" },
];

const recentCalls = [
  { time: "10:24 AM", name: "Ahmed Ali Hassan", phone: "+60 12-345 6789", duration: "2m 14s", outcome: "Answered", campaign: "Deadline Reminder" },
  { time: "10:30 AM", name: "Priya Nair", phone: "+60 11-987 6543", duration: "—", outcome: "No Answer", campaign: "Interview Invite" },
  { time: "10:41 AM", name: "Chen Wei", phone: "+60 16-222 3344", duration: "3m 02s", outcome: "Answered", campaign: "Deadline Reminder" },
  { time: "11:00 AM", name: "Fatimah Zahra", phone: "+60 17-555 0012", duration: "0m 34s", outcome: "Voicemail", campaign: "Interview Invite" },
  { time: "11:15 AM", name: "Omar Abdullah", phone: "+60 12-777 3456", duration: "—", outcome: "Failed", campaign: "Enrollment Confirm" },
];

const outcomeStyle: Record<string, { bg: string; color: string }> = {
  "Answered": { bg: "#f0fdf4", color: "#15803d" },
  "No Answer": { bg: "#fffbeb", color: "#92400e" },
  "Voicemail": { bg: "#eff6ff", color: "#1d4ed8" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
};

const campaignStatus: Record<string, { bg: string; color: string }> = {
  "Running": { bg: "#f0fdf4", color: "#15803d" },
  "Completed": { bg: "#eff6ff", color: "#1d4ed8" },
  "Paused": { bg: "#fffbeb", color: "#92400e" },
  "Scheduled": { bg: "#f5f3ff", color: "#6d28d9" },
};

export default function AutomatedCalls() {
  const [tab, setTab] = useState<"campaigns" | "logs">("campaigns");

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: 0 }}>
            Automated Calls
          </h1>
          <button style={{
            padding: "10px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "10px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: "8px",
          }}>📞 New Campaign</button>
        </div>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Manage AI-powered outbound call campaigns for applicants.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Calls Today", value: "1,187", icon: "📞", color: "#2563eb" },
            { label: "Answered", value: "892", icon: "✅", color: "#059669" },
            { label: "Failed / No Answer", value: "183", icon: "❌", color: "#ef4444" },
            { label: "Avg Duration", value: "2m 48s", icon: "⏱️", color: "#7c3aed" },
          ].map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "16px 20px",
            }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "24px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", marginBottom: "16px", background: "#f1f5f9", borderRadius: "10px", padding: "3px", width: "fit-content" }}>
          {[["campaigns", "📋 Campaigns"], ["logs", "📞 Call Logs"]].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key as "campaigns" | "logs")} style={{
              padding: "7px 18px", borderRadius: "8px", border: "none",
              background: tab === key ? "#fff" : "none",
              color: tab === key ? "#2563eb" : "#64748b",
              fontSize: "13px", fontWeight: tab === key ? 600 : 400,
              cursor: "pointer", fontFamily: "'Inter', sans-serif",
              boxShadow: tab === key ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
              transition: "all 0.15s",
            }}>{label}</button>
          ))}
        </div>

        {tab === "campaigns" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {campaigns.map(c => {
              const cs = campaignStatus[c.status] || { bg: "#f8faff", color: "#475569" };
              const pct = Math.round((c.completed / c.total) * 100);
              return (
                <div key={c.name} style={{
                  background: "#fff", borderRadius: "14px",
                  border: "1px solid #e5eaf5", padding: "20px 24px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                    <div>
                      <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a" }}>{c.name}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{c.type} · {c.total} contacts</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{
                        background: cs.bg, color: cs.color,
                        fontSize: "12px", fontWeight: 600,
                        padding: "4px 12px", borderRadius: "20px",
                      }}>{c.status}</span>
                      {c.status === "Running" && (
                        <button style={{
                          padding: "6px 14px", background: "#fffbeb",
                          border: "1px solid #fde68a", borderRadius: "8px",
                          color: "#92400e", fontSize: "12px", fontWeight: 500, cursor: "pointer",
                        }}>Pause</button>
                      )}
                      {c.status === "Paused" && (
                        <button style={{
                          padding: "6px 14px", background: "#eff6ff",
                          border: "1px solid #bfdbfe", borderRadius: "8px",
                          color: "#2563eb", fontSize: "12px", fontWeight: 500, cursor: "pointer",
                        }}>Resume</button>
                      )}
                    </div>
                  </div>

                  <div style={{ marginBottom: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>Progress</span>
                      <span style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>{pct}%</span>
                    </div>
                    <div style={{ height: "6px", background: "#f1f5f9", borderRadius: "3px" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg,#2563eb,#7c3aed)", borderRadius: "3px" }} />
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "20px" }}>
                    {[["Completed", c.completed, "#059669"], ["Failed", c.failed, "#ef4444"], ["Pending", c.pending, "#94a3b8"]].map(([k, v, col]) => (
                      <div key={k as string}>
                        <div style={{ fontSize: "20px", fontWeight: 700, color: col as string, fontFamily: "'Poppins', sans-serif" }}>{v}</div>
                        <div style={{ fontSize: "11px", color: "#94a3b8" }}>{k}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "logs" && (
          <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8faff" }}>
                  {["Time", "Name", "Phone", "Duration", "Outcome", "Campaign"].map(h => (
                    <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: "11px", fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em", borderBottom: "1px solid #e5eaf5" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentCalls.map((r, i) => {
                  const os = outcomeStyle[r.outcome] || { bg: "#f8faff", color: "#475569" };
                  return (
                    <tr key={i}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                    >
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>{r.time}</td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", fontWeight: 500, color: "#1e293b", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>{r.name}</td>
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>{r.phone}</td>
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#334155", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>{r.duration}</td>
                      <td style={{ padding: "12px 16px", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                        <span style={{ background: os.bg, color: os.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{r.outcome}</span>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < recentCalls.length - 1 ? "1px solid #f1f5f9" : "none" }}>{r.campaign}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
