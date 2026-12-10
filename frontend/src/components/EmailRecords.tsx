import { useState } from "react";
import { Mail, RotateCw } from "lucide-react";
import { Badge, SkeletonRows } from "./ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

type EmailRow = { id: string; to_email: string; subject: string; kind: string; status: string; attempts: number;
  last_error: string | null; created_at: string };
const KIND: Record<string, string> = { verify: "Email verification", signin: "Admin sign-in link", invite: "Admin invite",
  reset: "Password reset", decision: "Application decision", reminder: "Follow-up reminder" };
const STYLE: Record<string, { tone: "success" | "warning" | "danger"; label: string }> = {
  sent: { tone: "success", label: "Sent" },
  pending: { tone: "warning", label: "Sending" },
  failed: { tone: "danger", label: "Failed" },
};

/** Emails the portal sent, with a button to retry the failed ones. */
export default function EmailRecords() {
  const { data, loading, error, reload } = useApi<EmailRow[]>("/admin/email-logs", []);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setMsg(null);
    setBusy(true);
    try {
      const r = await api<{ retried: number; sent: number }>("/admin/email-logs/retry", { method: "POST" });
      setMsg({ ok: true, text: `Retried ${r.retried}, sent ${r.sent}.` });
      void reload();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  };
  return (
    <section className="card card-flush">
      <div className="card-head">
        <h3 className="row" style={{ gap: 8, marginRight: "auto" }}><Mail size={17} className="faint" aria-hidden /> Emails <span className="count">{data.length}</span></h3>
        {msg && <span className="small" style={{ color: msg.ok ? "var(--c-success)" : "var(--c-danger)" }} role="status">{msg.text}</span>}
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void retry()}><RotateCw size={14} /> Retry failed emails</button>
      </div>
      {loading && !data.length ? <div className="card-body"><SkeletonRows rows={4} /></div> : (
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>Date and time</th><th>To</th><th>Type</th><th>Status</th><th>Problem</th></tr></thead>
            <tbody>
              {data.length === 0 && <tr><td colSpan={5} className="muted small">{error ? `Could not load emails: ${error}` : "No emails yet."}</td></tr>}
              {data.map((e) => {
                const st = STYLE[e.status] ?? STYLE.pending;
                return (
                  <tr key={e.id}>
                    <td className="small nowrap">{new Date(e.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="small">{e.to_email}</td>
                    <td className="small">{KIND[e.kind] ?? e.kind}</td>
                    <td><Badge tone={st.tone}>{st.label}</Badge></td>
                    <td className="xsmall" style={{ color: "var(--c-danger)", maxWidth: 280, whiteSpace: "normal" }}>{e.status === "failed" ? e.last_error : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
