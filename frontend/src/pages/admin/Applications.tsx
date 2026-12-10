import { useState } from "react";
import { Search, Paperclip, CircleCheck, CircleX, Check, X, Eye } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Modal, Alert, Badge, Empty, LoadError, SkeletonRows } from "../../components/ui";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

type Academics = { highest_education: string; inter_group: string | null; inter_percentage: number | null; matric_percentage: number | null };
type ApiApp = { id: string; status: string; admin_remarks: string | null; created_at: string;
  student: { full_name: string | null; email: string; phone: string | null; cnic: string | null; academics: Academics | Academics[] | null } | null;
  program: { name: string; department: string; min_percentage: number } | null;
  documents: { id: string; file_name: string }[];
  eligibility: { eligible: boolean; reasons: string[] } | null;
  required_documents: number };

const acadOf = (a: ApiApp): Academics | null => {
  const x = a.student?.academics;
  return Array.isArray(x) ? x[0] ?? null : x ?? null;
};

const LABEL: Record<string, string> = { pending: "Pending", under_review: "Under Review", approved: "Accepted", rejected: "Rejected" };
const TONE = { "Accepted": "success", "Rejected": "danger", "Under Review": "gold", "Pending": "warning" } as const;

function ReviewPanel({ app, onClose, onSaved }: { app: ApiApp; onClose: () => void; onSaved: () => void }) {
  const [remarks, setRemarks] = useState(app.admin_remarks ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (status: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await api(`/admin/applications/${app.id}`, { method: "PATCH", json: { status, admin_remarks: remarks || null } });
      onSaved();
      onClose();
    } catch (e) { setMsg((e as Error).message); setBusy(false); }
  };
  const openDoc = async (id: string) => {
    try {
      const r = await api<{ url: string }>(`/admin/documents/${id}/link`);
      window.open(r.url, "_blank", "noopener");
    } catch (e) { setMsg((e as Error).message); }
  };
  const ac = acadOf(app);
  return (
    <Modal title={app.student?.full_name ?? "Student"} onClose={onClose}
      subtitle={`${app.program?.name ?? ""} · ${app.student?.email ?? ""} · ${app.student?.phone ?? "no phone"} · CNIC ${app.student?.cnic ?? "-"}`}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Close</button>
        <button type="button" className="btn btn-danger-outline" disabled={busy} onClick={() => save("rejected")}><X size={15} /> Reject</button>
        <button type="button" className="btn" disabled={busy} onClick={() => save("under_review")}><Eye size={15} /> Under review</button>
        <button type="button" className="btn btn-success" disabled={busy} onClick={() => save("approved")}><Check size={15} /> Accept</button>
      </>}>
      <div className="stack">
        <div className="card card-sunken" style={{ padding: "12px 14px" }}>
          <dl className="dl small">
            <dt>Inter</dt><dd>{ac?.inter_percentage ?? "-"}% <span className="muted" style={{ fontWeight: 400 }}>({ac?.inter_group?.replace("_", " ") ?? "group not given"})</span></dd>
            <dt>Matric</dt><dd>{ac?.matric_percentage ?? "-"}%</dd>
          </dl>
          {app.eligibility && (
            <div style={{ marginTop: 10 }}>
              <div className="row small strong" style={{ gap: 6, color: app.eligibility.eligible ? "var(--c-success)" : "var(--c-danger)" }}>
                {app.eligibility.eligible ? <CircleCheck size={16} /> : <CircleX size={16} />}
                {app.eligibility.eligible ? "Meets the program criteria" : "Does not meet the current criteria"}
              </div>
              <ul style={{ margin: "4px 0 0", paddingLeft: 22 }} className="small muted">
                {app.eligibility.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
        <div>
          <div className="label" style={{ marginBottom: 6 }}>Documents ({app.documents.length} uploaded, {app.required_documents} required)</div>
          {app.documents.length === 0 ? <p className="small muted">No documents uploaded yet.</p> : (
            <div className="stack-sm">
              {app.documents.map((d) => (
                <button key={d.id} type="button" className="btn btn-link small" style={{ justifyContent: "flex-start" }} onClick={() => openDoc(d.id)}>
                  <Paperclip size={14} /> {d.file_name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="rv-remarks">Remarks for the student (optional)</label>
          <textarea id="rv-remarks" className="textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Please upload a clearer CNIC copy" />
        </div>
        {msg && <Alert tone="error">{msg}</Alert>}
      </div>
    </Modal>
  );
}

export default function Applications() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [reviewing, setReviewing] = useState<ApiApp | null>(null);
  const { data, loading, error, reload } = useApi<ApiApp[]>("/admin/applications", []);
  const apps = data.map((x) => ({
    id: x.id.slice(0, 8).toUpperCase(), raw: x, name: x.student?.full_name ?? x.student?.email ?? "Student",
    program: x.program?.name ?? "-", date: formatDate(x.created_at), status: LABEL[x.status] ?? x.status,
    score: x.required_documents ? Math.min(100, Math.round(x.documents.length / x.required_documents * 100)) : 100,
    inter: acadOf(x)?.inter_percentage ?? null, eligible: x.eligibility?.eligible ?? null,
  }));

  const filtered = apps.filter(a => {
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.program.toLowerCase().includes(search.toLowerCase())
      || (a.raw.student?.email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || a.status === filter;
    return matchSearch && matchFilter;
  });

  const FILTERS = ["All", "Pending", "Under Review", "Accepted", "Rejected"];
  const count = (f: string) => f === "All" ? apps.length : apps.filter(a => a.status === f).length;

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Admissions" title="Applications" subtitle="Review student applications, documents and eligibility." />
        {reviewing && <ReviewPanel app={reviewing} onClose={() => setReviewing(null)} onSaved={() => void reload()} />}

        <div className="grid-auto-sm" style={{ marginBottom: 20 }}>
          {FILTERS.map(f => (
            <div key={f} className="card stat" style={{ padding: 16 }}>
              <span className="stat-label">{f === "All" ? "Total" : f}</span>
              <span className="stat-value" style={{ color: f === "Accepted" ? "var(--c-success)" : f === "Rejected" ? "var(--c-danger)" : undefined }}>{count(f)}</span>
            </div>
          ))}
        </div>

        <div className="row-wrap" style={{ marginBottom: 14, gap: 12 }}>
          <div className="input-group" style={{ flex: "1 1 240px" }}>
            <Search size={15} aria-hidden />
            <input className="input" type="search" aria-label="Search applications" placeholder="Search by name, email or program..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="segmented segmented-fit" role="tablist" aria-label="Filter by status">
            {FILTERS.map(f => (
              <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>{f} <span className="faint">{count(f)}</span></button>
            ))}
          </div>
        </div>

        {error ? <LoadError message={error} onRetry={reload} /> : loading && !data.length ? <div className="card"><SkeletonRows rows={6} /></div> : filtered.length === 0 ? (
          <div className="card"><Empty title={apps.length ? "No applications match" : "No applications yet"}>{apps.length ? "Try a different search or filter." : "Applications will show here when students apply."}</Empty></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>App ID</th><th>Student</th><th>Program</th><th className="num">Inter %</th><th>Applied</th><th>Documents</th><th>Status</th><th><span className="sr-only">Action</span></th></tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} onClick={() => setReviewing(a.raw)} style={{ cursor: "pointer" }}>
                    <td className="xsmall muted" style={{ fontFamily: "ui-monospace, monospace" }}>{a.id}</td>
                    <td><div className="strong small">{a.name}</div><div className="xsmall muted">{a.raw.student?.email}</div></td>
                    <td className="small">{a.program}</td>
                    <td className="num small strong nowrap" style={{ color: a.eligible === false ? "var(--c-danger)" : undefined }}
                      title={a.eligible === false ? "Does not meet the current criteria" : undefined}>
                      {a.inter != null ? `${a.inter}%` : "-"}{a.eligible === false && <span className="sr-only"> (does not meet criteria)</span>}
                      {a.eligible === false && <CircleX size={13} style={{ marginLeft: 4, verticalAlign: -2 }} aria-hidden />}
                    </td>
                    <td className="xsmall muted nowrap">{a.date}</td>
                    <td>
                      <div className="row" style={{ gap: 8 }}>
                        <div className="progress" style={{ width: 60, height: 6 }}><span style={{ width: `${a.score}%`, background: a.score >= 80 ? "var(--c-success)" : a.score >= 60 ? "var(--c-warning)" : "var(--c-danger)" }} /></div>
                        <span className="xsmall strong">{a.raw.documents.length}/{a.raw.required_documents}</span>
                      </div>
                    </td>
                    <td><Badge tone={TONE[a.status as keyof typeof TONE] ?? "neutral"}>{a.status}</Badge></td>
                    <td><button type="button" className="btn btn-sm" onClick={(e) => { e.stopPropagation(); setReviewing(a.raw); }}>Review</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
