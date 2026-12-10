import { useNavigate } from "react-router-dom";
import {
  GraduationCap, FileStack, PhoneCall, Database, Download, ArrowRight, Bot, ClipboardCheck, Activity, Bell, MessageCircleQuestion,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Alert, LoadError, StatusBadge } from "../../components/ui";
import { BRAND } from "@/brand";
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

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { data: d, loading, error, reload } = useApi<Dash | null>("/admin/dashboard", null);
  const { data: calls } = useApi<CallLog[]>("/admin/call-logs", []);
  const { data: topQ } = useApi<TopQ[]>("/admin/top-questions", []);
  const { data: status } = useApi<Status>("/admin/system-status", []);
  const n = (x: number | undefined) => (x ?? 0).toLocaleString();
  const stats = [
    { label: "Students", value: n(d?.students), change: `${n(d?.programs)} programs`, icon: GraduationCap, tone: "" },
    { label: "Applications", value: n(d?.applications), change: `${n(d?.pending)} pending`, icon: FileStack, tone: "icon-tile-gold" },
    { label: "Automated Calls", value: n(d?.calls), change: "demo agent", icon: PhoneCall, tone: "icon-tile-green" },
    { label: "RAG Sources Ready", value: n(d?.rag_sources_ready), change: "knowledge base", icon: Database, tone: "icon-tile-ink" },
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

  const toneOf = { error: "error", warning: "warning", info: "info", success: "success" } as const;

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          title="Admin dashboard" subtitle={`${BRAND.university} admissions at a glance.`}
          actions={<button type="button" className="btn" onClick={() => void exportApplications()}><Download size={16} aria-hidden /> Export applications (CSV)</button>} />

        {error && <div style={{ marginBottom: 16 }}><LoadError message={error} onRetry={reload} /></div>}

        <div className="grid-4" style={{ marginBottom: 20 }}>
          {stats.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ alignItems: "flex-start" }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={19} /></span>
                <div className="stat">
                  <span className="stat-label">{s.label}</span>
                  <span className="stat-value">{loading && !d ? <span className="skeleton" style={{ display: "inline-block", width: 56, height: 26 }} /> : s.value}</span>
                  <span className="stat-note">{s.change}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid-2" style={{ marginBottom: 20, alignItems: "start" }}>
          <section className="card card-flush">
            <div className="card-head">
              <div>
                <h3 className="row" style={{ gap: 8 }}><PhoneCall size={17} className="faint" aria-hidden /> Recent automated calls</h3>
                <p className="xsmall muted" style={{ marginTop: 2 }}>Latest calls made by the AI voice agent</p>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => navigate("/admin/calls")}>Open <ArrowRight size={14} /></button>
            </div>
            {logs.length === 0 ? <p className="small muted card-body">No calls yet. Start a demo call from Automated Calls.</p> : (
              <div style={{ overflowX: "auto" }}>
                <table className="table">
                  <thead><tr><th>ID</th><th>Student</th><th>Purpose</th><th>Status</th></tr></thead>
                  <tbody>
                    {calls.slice(0, 7).map((c, i) => (
                      <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => navigate("/admin/communication")}>
                        <td className="muted xsmall" style={{ fontFamily: "ui-monospace, monospace" }}>{logs[i].id}</td>
                        <td className="strong small">{logs[i].recipient}</td>
                        <td className="small muted">{(c.purpose ?? "call").replace(/_/g, " ")}</td>
                        <td><StatusBadge status={c.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h3 className="row" style={{ gap: 8 }}><MessageCircleQuestion size={17} className="faint" aria-hidden /> Most asked questions</h3>
            <p className="xsmall muted" style={{ margin: "2px 0 10px" }}>What students ask the AI chat most often</p>
            {trendingQ.length === 0 ? <p className="small muted">No student questions yet.</p> : (
              <ul className="list">
                {trendingQ.map((q, i) => (
                  <li key={i}>
                    <button type="button" className="list-btn" onClick={() => navigate("/admin/ai")}>
                      <span className="avatar avatar-sm" style={{ width: 24, height: 24, fontSize: 11 }} aria-hidden>{i + 1}</span>
                      <span className="small grow">{q.q}</span>
                      <span className="badge badge-neutral">{q.hits}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="card">
            <h3 className="row" style={{ gap: 8 }}><Bell size={17} className="faint" aria-hidden /> Notification center</h3>
            <p className="xsmall muted" style={{ margin: "2px 0 12px" }}>System alerts and status updates</p>
            <div className="stack-sm">
              {notifications.length === 0 && <p className="small muted">{loading ? "Loading..." : "Nothing needs your attention."}</p>}
              {notifications.map((n, i) => (
                <Alert key={i} tone={toneOf[n.type as keyof typeof toneOf] ?? "info"}>{n.msg}<span className="xsmall" style={{ opacity: 0.7 }}> · {n.time}</span></Alert>
              ))}
            </div>
          </section>

          <section className="card">
            <h3>Quick actions</h3>
            <p className="xsmall muted" style={{ margin: "2px 0 12px" }}>Frequently used admin operations</p>
            <div className="grid-2 keep-cols" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 16 }}>
              {[
                { label: "Review applications", icon: ClipboardCheck, route: "/admin/applications" },
                { label: "Start a demo call", icon: PhoneCall, route: "/admin/calls" },
                { label: "Add AI knowledge", icon: Database, route: "/admin/rag" },
                { label: "Test the AI", icon: Bot, route: "/admin/ai" },
              ].map(a => {
                const Icon = a.icon;
                return (
                  <button key={a.label} type="button" className="card card-link stack-sm" style={{ padding: 14, alignItems: "center", textAlign: "center" }} onClick={() => navigate(a.route)}>
                    <span className="icon-tile icon-tile-sm" aria-hidden><Icon size={16} /></span>
                    <span className="small strong">{a.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="card card-sunken" style={{ padding: "12px 14px" }}>
              <div className="stat-label row" style={{ gap: 6, marginBottom: 8 }}><Activity size={13} aria-hidden /> System status</div>
              {status.length === 0 && <div className="small muted">Checking...</div>}
              {status.map(s => (
                <div key={s.label} className="row-between small" style={{ padding: "4px 0", flexWrap: "nowrap" }}>
                  <span>{s.label}</span>
                  <span className={`badge ${s.ok ? "badge-success" : "badge-warning"} badge-dot`} title={s.detail} style={{ textTransform: "none", letterSpacing: 0, maxWidth: "60%", overflow: "hidden", textOverflow: "ellipsis" }}>{s.detail}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
