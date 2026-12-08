import { useEffect, useRef, useState } from "react";
import { RetellWebClient } from "retell-client-js-sdk";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

type Student = { id: string; full_name: string | null; email: string; phone: string | null };
type CallLog = { id: string; status: string; purpose: string | null; duration_seconds: number | null; summary: string | null;
  created_at: string; student: { full_name: string | null; phone: string | null } | null };
const OUTCOME: Record<string, string> = { completed: "Answered", failed: "Failed", in_progress: "Voicemail", queued: "No Answer" };
const OUTCOME_LABEL: Record<string, string> = { Answered: "Completed", Failed: "Failed", Voicemail: "In progress", "No Answer": "Queued" };

const outcomeStyle: Record<string, { bg: string; color: string }> = {
  "Answered": { bg: "#f0fdf4", color: "#15803d" },
  "No Answer": { bg: "#fffbeb", color: "#92400e" },
  "Voicemail": { bg: "#eff6ff", color: "#1d4ed8" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
};

export default function AutomatedCalls() {
  const [tab, setTab] = useState<"campaigns" | "logs">("campaigns");
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState("application_status");
  const [active, setActive] = useState<{ name: string; status: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const clientRef = useRef<RetellWebClient | null>(null);
  // Leaving the page must end a running call, or the microphone stays open.
  useEffect(() => () => { clientRef.current?.stopCall(); }, []);
  const { data: students } = useApi<Student[]>("/admin/students", []);
  const { data: logs, reload } = useApi<CallLog[]>("/admin/call-logs", []);
  const recentCalls = logs.map((c) => ({
    time: `${formatDate(c.created_at)} ${new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    name: c.student?.full_name ?? "Student", phone: c.student?.phone ?? "-",
    duration: c.duration_seconds ? `${Math.floor(c.duration_seconds / 60)}m ${c.duration_seconds % 60}s` : "—",
    outcome: OUTCOME[c.status] ?? "Failed", campaign: (c.purpose ?? "").replace("_", " "),
  }));
  const done = logs.filter((c) => c.status === "completed");
  const avg = done.length ? Math.round(done.reduce((n, c) => n + (c.duration_seconds ?? 0), 0) / done.length) : 0;
  const shown = students.filter((x) => !search || `${x.full_name} ${x.email} ${x.phone}`.toLowerCase().includes(search.toLowerCase()));

  const startCall = async (st: Student) => {
    setMsg(null);
    try {
      const r = await api<{ access_token: string }>("/admin/calls/web-call", { method: "POST", json: { student_id: st.id, purpose } });
      const client = new RetellWebClient();
      clientRef.current = client;
      client.on("call_ended", () => { setActive(null); setTimeout(() => void reload(), 4000); });
      client.on("error", (e: unknown) => { setMsg(`⚠️ Call error: ${String(e)}`); setActive(null); client.stopCall(); });
      setActive({ name: st.full_name ?? st.email, status: "Connecting..." });
      await client.startCall({ accessToken: r.access_token });
      setActive({ name: st.full_name ?? st.email, status: "On call (speak into your microphone)" });
    } catch (e) {
      setActive(null);
      setMsg(`⚠️ ${(e as Error).message}`);
    }
  };

  const hangUp = () => { clientRef.current?.stopCall(); setActive(null); setTimeout(() => void reload(), 4000); };

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: 0 }}>
            Automated Calls
          </h1>
          <button onClick={() => setTab("campaigns")} style={{
            padding: "10px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "10px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: "8px",
          }}>📞 New Call</button>
        </div>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Start AI voice calls with students and review the results.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Calls", value: String(logs.length), icon: "📞", color: "#2563eb" },
            { label: "Completed", value: String(done.length), icon: "✅", color: "#059669" },
            { label: "Failed", value: String(logs.filter((c) => c.status === "failed").length), icon: "❌", color: "#ef4444" },
            { label: "Avg Duration", value: `${Math.floor(avg / 60)}m ${avg % 60}s`, icon: "⏱️", color: "#7c3aed" },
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
          {[["campaigns", "📋 Start a Call"], ["logs", "📞 Call Logs"]].map(([key, label]) => (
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
          <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "20px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "14px" }}>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student by name, email or phone"
                style={{ flex: 1, minWidth: 220, padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px" }} />
              <select value={purpose} onChange={(e) => setPurpose(e.target.value)}
                style={{ padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px" }}>
                <option value="application_status">Application status update</option>
                <option value="deadline_reminder">Deadline reminder</option>
                <option value="general_help">General help</option>
              </select>
            </div>
            {active && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f0fdf4",
                border: "1px solid #bbf7d0", borderRadius: "10px", padding: "10px 14px", marginBottom: "14px" }}>
                <span style={{ fontSize: "13px", color: "#15803d" }}>📞 {active.name}: {active.status}</span>
                <button onClick={hangUp} style={{ padding: "6px 14px", background: "#dc2626", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: 600 }}>Hang up</button>
              </div>
            )}
            {msg && <div style={{ fontSize: "13px", color: "#b91c1c", marginBottom: "12px" }}>{msg}</div>}
            {shown.length === 0 && <div style={{ fontSize: "13px", color: "#94a3b8" }}>No students found.</div>}
            {shown.slice(0, 50).map((st) => (
              <div key={st.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                <div>
                  <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#1e293b" }}>{st.full_name ?? st.email}</div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>{st.email} · {st.phone ?? "no phone"}</div>
                </div>
                <button disabled={!!active} onClick={() => void startCall(st)} style={{
                  padding: "7px 14px", background: active ? "#e2e8f0" : "linear-gradient(135deg,#2563eb,#1d4ed8)", color: active ? "#94a3b8" : "#fff",
                  border: "none", borderRadius: "8px", fontSize: "12.5px", fontWeight: 600, cursor: active ? "not-allowed" : "pointer" }}>📞 Call (demo)</button>
              </div>
            ))}
            <p style={{ fontSize: "11.5px", color: "#94a3b8", margin: "12px 0 0" }}>
              Demo mode: the AI agent talks through this browser (web call) using Retell free credit. Real phone calls come after project approval.
            </p>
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
                {recentCalls.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: "16px", fontSize: "13px", color: "#94a3b8" }}>No calls yet.</td></tr>
                )}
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
                        <span style={{ background: os.bg, color: os.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{OUTCOME_LABEL[r.outcome] ?? r.outcome}</span>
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
