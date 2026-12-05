import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";

const logs = [
  { id: "UA-001", type: "Email", recipient: "ahmed.ali@university.edu", subject: "Application Confirmation", date: "Jul 15, 2025 10:24 AM", status: "Delivered" },
  { id: "UA-002", type: "Call", recipient: "+60 12-345 6789", subject: "Interview Invitation", date: "Jul 15, 2025 10:30 AM", status: "Answered" },
  { id: "UA-003", type: "Email", recipient: "priya.nair@gmail.com", subject: "Document Request", date: "Jul 15, 2025 11:05 AM", status: "Delivered" },
  { id: "UA-004", type: "Call", recipient: "+60 11-987 6543", subject: "Offer Letter Notification", date: "Jul 15, 2025 11:22 AM", status: "No Answer" },
  { id: "UA-005", type: "SMS", recipient: "+60 16-555 4321", subject: "Deadline Reminder", date: "Jul 15, 2025 12:00 PM", status: "Sent" },
  { id: "UA-006", type: "WhatsApp", recipient: "+60 17-333 8888", subject: "Enrollment Confirmation", date: "Jul 15, 2025 12:45 PM", status: "Read" },
  { id: "UA-007", type: "Email", recipient: "chen.wei@student.edu", subject: "Scholarship Update", date: "Jul 15, 2025 1:10 PM", status: "Delivered" },
  { id: "UA-008", type: "Call", recipient: "+60 16-222 3344", subject: "Campus Visit Invitation", date: "Jul 15, 2025 2:00 PM", status: "Failed" },
];

const typeIcon: Record<string, string> = { Email: "✉️", Call: "📞", SMS: "💬", WhatsApp: "🟢" };
const statusStyle: Record<string, { bg: string; color: string }> = {
  "Delivered": { bg: "#f0fdf4", color: "#15803d" },
  "Answered": { bg: "#f0fdf4", color: "#15803d" },
  "Sent": { bg: "#eff6ff", color: "#1d4ed8" },
  "Read": { bg: "#f5f3ff", color: "#6d28d9" },
  "No Answer": { bg: "#fffbeb", color: "#92400e" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
};

export default function CommunicationLogs() {
  const [typeFilter, setTypeFilter] = useState("All");

  const filtered = logs.filter(l => typeFilter === "All" || l.type === typeFilter);

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          Communication Logs
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Complete log of all outbound automated communications.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Sent", value: "4,679", icon: "📤", color: "#2563eb" },
            { label: "Delivered", value: "4,521", icon: "✅", color: "#059669" },
            { label: "Failed", value: "47", icon: "❌", color: "#ef4444" },
            { label: "Pending", value: "111", icon: "⏳", color: "#f59e0b" },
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

        {/* Compose button + filters */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
          <button style={{
            padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "9px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
          }}>+ Compose Message</button>
          <div style={{ flex: 1 }} />
          {["All", "Email", "Call", "SMS", "WhatsApp"].map(f => (
            <button key={f} onClick={() => setTypeFilter(f)} style={{
              padding: "7px 14px", borderRadius: "8px",
              border: "1.5px solid",
              borderColor: typeFilter === f ? "#2563eb" : "#e2e8f0",
              background: typeFilter === f ? "#2563eb" : "#fff",
              color: typeFilter === f ? "#fff" : "#475569",
              fontSize: "12.5px", fontWeight: typeFilter === f ? 600 : 400,
              cursor: "pointer", fontFamily: "'Inter', sans-serif",
            }}>{typeIcon[f] || "📋"} {f}</button>
          ))}
        </div>

        <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8faff" }}>
                {["ID", "Type", "Recipient", "Subject", "Date & Time", "Status"].map(h => (
                  <th key={h} style={{
                    padding: "12px 16px", textAlign: "left",
                    fontSize: "11px", fontWeight: 700, color: "#94a3b8",
                    letterSpacing: "0.06em", borderBottom: "1px solid #e5eaf5",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((l, i) => {
                const ss = statusStyle[l.status] || { bg: "#f8faff", color: "#475569" };
                return (
                  <tr key={l.id}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                  >
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{l.id}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <span style={{
                        padding: "3px 10px", borderRadius: "6px", fontSize: "12px",
                        background: "#f8faff", border: "1px solid #e5eaf5", fontWeight: 500,
                      }}>{typeIcon[l.type]} {l.type}</span>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#334155", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{l.recipient}</td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{l.subject}</td>
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{l.date}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <span style={{
                        background: ss.bg, color: ss.color,
                        fontSize: "11.5px", fontWeight: 600,
                        padding: "3px 10px", borderRadius: "20px",
                      }}>{l.status}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
