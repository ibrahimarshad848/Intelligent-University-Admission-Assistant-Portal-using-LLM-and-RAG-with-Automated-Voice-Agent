import { useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

type EmailRow = { id: string; to_email: string; subject: string; kind: string; status: string; attempts: number;
  last_error: string | null; created_at: string };
const KIND: Record<string, string> = { verify: "Email verification", signin: "Admin sign-in link", invite: "Admin invite",
  reset: "Password reset", decision: "Application decision", reminder: "Follow-up reminder" };
const STYLE: Record<string, { bg: string; color: string; label: string }> = {
  sent: { bg: "#f0fdf4", color: "#15803d", label: "Sent" },
  pending: { bg: "#fffbeb", color: "#92400e", label: "Sending" },
  failed: { bg: "#fef2f2", color: "#b91c1c", label: "Failed" },
};

/** Emails the portal sent, with a button to retry the failed ones. */
export default function EmailRecords() {
  const { data, loading, error, reload } = useApi<EmailRow[]>("/admin/email-logs", []);
  const [msg, setMsg] = useState<string | null>(null);
  const retry = async () => {
    setMsg(null);
    try {
      const r = await api<{ retried: number; sent: number }>("/admin/email-logs/retry", { method: "POST" });
      setMsg(`Retried ${r.retried}, sent ${r.sent}.`);
      void reload();
    } catch (e) { setMsg(`⚠️ ${(e as Error).message}`); }
  };
  const td = { padding: "10px 14px", fontSize: "12.5px", color: "#334155", borderBottom: "1px solid #f1f5f9" };
  return (
    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div style={{ display: "flex", gap: "8px", alignItems: "center", padding: "12px 14px", borderBottom: "1px solid #eef2f7", flexWrap: "wrap" }}>
        <b style={{ fontSize: "13.5px", color: "#0f172a", marginRight: "auto" }}>✉️ Emails ({data.length})</b>
        {msg && <span style={{ fontSize: "12px", color: "#475569" }}>{msg}</span>}
        <button onClick={() => void retry()} style={{ padding: "5px 12px", borderRadius: "8px", fontSize: "12px", cursor: "pointer",
          border: "1.5px solid #2563eb", background: "#2563eb", color: "#fff" }}>Retry failed emails</button>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ background: "#f8faff" }}>
          {["Date & time", "To", "Type", "Status", "Problem"].map((h) => (
            <th key={h} style={{ padding: "11px 14px", textAlign: "left", fontSize: "11px", fontWeight: 700, color: "#94a3b8", borderBottom: "1px solid #e5eaf5" }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {data.length === 0 && <tr><td colSpan={5} style={{ ...td, color: "#94a3b8" }}>{loading ? "Loading..." : error ? `⚠️ ${error}` : "No emails yet."}</td></tr>}
          {data.map((e) => {
            const s = STYLE[e.status] ?? STYLE.pending;
            return (
              <tr key={e.id}>
                <td style={td}>{new Date(e.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                <td style={td}>{e.to_email}</td>
                <td style={td}>{KIND[e.kind] ?? e.kind}</td>
                <td style={td}><span style={{ background: s.bg, color: s.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{s.label}</span></td>
                <td style={{ ...td, color: "#b91c1c", maxWidth: 280 }}>{e.status === "failed" ? e.last_error : ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
