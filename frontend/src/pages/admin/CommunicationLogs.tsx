import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";

type CallLog = { id: string; status: string; purpose: string | null; summary: string | null; created_at: string;
  student: { full_name: string | null; phone: string | null } | null };
const STATUS: Record<string, string> = { completed: "Completed", failed: "Failed", in_progress: "In progress", queued: "Queued" };

const typeIcon: Record<string, string> = { Email: "✉️", Call: "📞", SMS: "💬", WhatsApp: "🟢" };
const statusStyle: Record<string, { bg: string; color: string }> = {
  "Delivered": { bg: "#f0fdf4", color: "#15803d" },
  "Completed": { bg: "#f0fdf4", color: "#15803d" },
  "In progress": { bg: "#eff6ff", color: "#1d4ed8" },
  "Queued": { bg: "#fffbeb", color: "#92400e" },
  "Read": { bg: "#f5f3ff", color: "#6d28d9" },
  "No Answer": { bg: "#fffbeb", color: "#92400e" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
};

export default function CommunicationLogs() {
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState("All");
  const { data, loading, error } = useApi<CallLog[]>("/admin/call-logs", []);
  const logs = data.map((c) => ({
    id: c.id.slice(0, 6).toUpperCase(), type: "Call",
    recipient: `${c.student?.full_name ?? "Student"} (${c.student?.phone ?? "web call"})`,
    subject: c.summary ?? (c.purpose ?? "call").replace("_", " "),
    date: `${formatDate(c.created_at)} ${new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    status: STATUS[c.status] ?? c.status,
  }));

  const filtered = logs.filter(l => typeFilter === "All" || l.status === typeFilter);

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          Communication Logs
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Every call made by the AI voice agent, with its result and summary.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Calls", value: String(logs.length), icon: "📤", color: "#2563eb" },
            { label: "Completed", value: String(logs.filter((l) => l.status === "Completed").length), icon: "✅", color: "#059669" },
            { label: "Failed", value: String(logs.filter((l) => l.status === "Failed").length), icon: "❌", color: "#ef4444" },
            { label: "In Progress / Queued", value: String(logs.filter((l) => l.status === "In progress" || l.status === "Queued").length), icon: "⏳", color: "#f59e0b" },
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
          <button onClick={() => navigate("/admin/calls")} style={{
            padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "9px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
          }}>📞 Start a Call</button>
          <div style={{ flex: 1 }} />
          {["All", "Completed", "In progress", "Failed"].map(f => (
            <button key={f} onClick={() => setTypeFilter(f)} style={{
              padding: "7px 14px", borderRadius: "8px",
              border: "1.5px solid",
              borderColor: typeFilter === f ? "#2563eb" : "#e2e8f0",
              background: typeFilter === f ? "#2563eb" : "#fff",
              color: typeFilter === f ? "#fff" : "#475569",
              fontSize: "12.5px", fontWeight: typeFilter === f ? 600 : 400,
              cursor: "pointer", fontFamily: "'Inter', sans-serif",
            }}>{f}</button>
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
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ padding: "16px", fontSize: "13px", color: "#94a3b8" }}>
                  {loading ? "Loading..." : error ? `⚠️ ${error}` : "No calls yet. Start one from Automated Calls."}
                </td></tr>
              )}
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
