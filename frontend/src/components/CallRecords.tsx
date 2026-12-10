import { Fragment, useState } from "react";
import { useApi, formatDate } from "@/lib/useApi";

export type CallRecord = {
  id: string; status: string; purpose: string | null; duration_seconds: number | null; summary: string | null;
  transcript: string | null; recording_url: string | null; disconnection_reason: string | null;
  started_by_role: string | null; agent_name: string | null; language: string | null; created_at: string; started_at: string | null;
  student: { full_name: string | null; email: string | null; phone: string | null } | null;
};

const STATUS: Record<string, { label: string; bg: string; color: string }> = {
  completed: { label: "Completed", bg: "#f0fdf4", color: "#15803d" },
  in_progress: { label: "In progress", bg: "#eff6ff", color: "#1d4ed8" },
  queued: { label: "Started", bg: "#fffbeb", color: "#92400e" },
  failed: { label: "Failed", bg: "#fef2f2", color: "#b91c1c" },
};
const dur = (s: number | null) => (s ? `${Math.floor(s / 60)}m ${s % 60}s` : "—");
const when = (v: string) => `${formatDate(v)} ${new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
const reason = (r: string | null) => (r ? r.replace(/_/g, " ") : "");

/** Every AI voice call (started by students or admins) with transcript, recording and summary. */
export default function CallRecords() {
  const { data, loading, error, reload } = useApi<CallRecord[]>("/admin/call-logs", []);
  const [who, setWho] = useState<"all" | "student" | "admin">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = data.filter((c) => who === "all" || (c.started_by_role ?? "admin") === who);
  const th = { padding: "11px 14px", textAlign: "left" as const, fontSize: "11px", fontWeight: 700, color: "#94a3b8",
    letterSpacing: "0.06em", borderBottom: "1px solid #e5eaf5" };
  const td = { padding: "11px 14px", fontSize: "12.5px", color: "#334155", borderBottom: "1px solid #f1f5f9", verticalAlign: "top" as const };

  return (
    <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div style={{ display: "flex", gap: "8px", alignItems: "center", padding: "12px 14px", borderBottom: "1px solid #eef2f7", flexWrap: "wrap" }}>
        <b style={{ fontSize: "13.5px", color: "#0f172a", marginRight: "auto" }}>📞 Call records ({rows.length})</b>
        {(["all", "student", "admin"] as const).map((k) => (
          <button key={k} onClick={() => setWho(k)} style={{ padding: "5px 12px", borderRadius: "8px", fontSize: "12px", cursor: "pointer",
            border: "1.5px solid", borderColor: who === k ? "#2563eb" : "#e2e8f0", background: who === k ? "#2563eb" : "#fff",
            color: who === k ? "#fff" : "#475569" }}>{k === "all" ? "All" : k === "student" ? "By students" : "By admins"}</button>
        ))}
        <button onClick={() => void reload()} style={{ padding: "5px 12px", borderRadius: "8px", fontSize: "12px", cursor: "pointer",
          border: "1.5px solid #e2e8f0", background: "#fff", color: "#475569" }}>↻ Refresh</button>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ background: "#f8faff" }}>
          {["Date & time", "Student", "Started by", "Agent", "Duration", "Status", ""].map((h) => <th key={h} style={th}>{h}</th>)}
        </tr></thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={7} style={{ ...td, color: "#94a3b8" }}>{loading ? "Loading..." : error ? `⚠️ ${error}` : "No calls yet."}</td></tr>
          )}
          {rows.map((c) => {
            const st = STATUS[c.status] ?? { label: c.status, bg: "#f8faff", color: "#475569" };
            const open = openId === c.id;
            return (
              <Fragment key={c.id}>
                <tr onClick={() => setOpenId(open ? null : c.id)} style={{ cursor: "pointer", background: open ? "#f8faff" : undefined }}>
                  <td style={td}>{when(c.created_at)}</td>
                  <td style={td}><b>{c.student?.full_name ?? "Student"}</b><div style={{ fontSize: "11.5px", color: "#64748b" }}>{c.student?.email ?? ""}</div></td>
                  <td style={td}>{c.started_by_role === "student" ? "🎓 Student" : "🛡️ Admin"}</td>
                  <td style={td}>{c.agent_name ?? "AI agent"}</td>
                  <td style={td}>{dur(c.duration_seconds)}</td>
                  <td style={td}><span style={{ background: st.bg, color: st.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{st.label}</span></td>
                  <td style={{ ...td, color: "#2563eb", whiteSpace: "nowrap" }}>{open ? "Hide ▲" : "Details ▼"}</td>
                </tr>
                {open && (
                  <tr><td colSpan={7} style={{ ...td, background: "#fbfcff", whiteSpace: "normal" }}>
                    <div style={{ display: "grid", gap: "10px", maxWidth: 900 }}>
                      <div><b>Purpose:</b> {(c.purpose ?? "general help").replace(/_/g, " ")}
                        {c.language && <> · <b>Language:</b> {c.language === "ur" ? "Urdu" : "English"}</>}
                        {c.disconnection_reason && <> · <b>Ended because:</b> {reason(c.disconnection_reason)}</>}</div>
                      {c.summary && <div><b>Summary:</b> {c.summary}</div>}
                      {c.recording_url && <div><b>Recording:</b><br /><audio controls preload="none" src={c.recording_url} style={{ width: "100%", maxWidth: 420 }} /></div>}
                      <div><b>Transcript:</b>
                        <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", background: "#fff", border: "1px solid #e5eaf5",
                          borderRadius: "8px", padding: "10px", margin: "4px 0 0", maxHeight: 300, overflowY: "auto" }}>
                          {c.transcript || (c.status === "failed" ? "The call did not connect, so there is no transcript." : "Transcript appears a minute after the call ends.")}
                        </pre>
                      </div>
                    </div>
                  </td></tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
