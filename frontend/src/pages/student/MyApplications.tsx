import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileStack, Upload, RefreshCw, CircleCheck, Circle, CircleDashed, Check } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Alert, Empty, LoadError, SkeletonRows, Badge } from "../../components/ui";
import { useApi, formatDate, timeAgo } from "@/lib/useApi";
import { api } from "@/lib/api";

type Doc = { id: string; file_name: string; required_document_id: string | null; created_at: string };
type Application = {
  id: string; status: "pending" | "under_review" | "approved" | "rejected"; admin_remarks: string | null;
  created_at: string; reviewed_at: string | null;
  program: { id: string; name: string; department: string } | null;
  documents: Doc[];
};
type RequiredDoc = { id: string; name: string; description: string | null; is_mandatory: boolean; program_id: string | null };

const STATUS: Record<Application["status"], { label: string; tone: "warning" | "gold" | "success" | "danger"; note: string; step: number }> = {
  pending: { label: "Submitted", tone: "warning", step: 1, note: "Upload your documents. The admissions office will review your application." },
  under_review: { label: "Under review", tone: "gold", step: 2, note: "The admissions office is checking your application and documents." },
  approved: { label: "Approved", tone: "success", step: 3, note: "Congratulations! Follow the admissions office instructions for the next step." },
  rejected: { label: "Not approved", tone: "danger", step: 3, note: "See the remarks below. You can contact the admissions office for help." },
};

/** Submitted -> Under review -> Decision, like a paper tracking slip. */
function Tracker({ status }: { status: Application["status"] }) {
  const st = STATUS[status];
  const steps = ["Submitted", "Under review", status === "rejected" ? "Not approved" : status === "approved" ? "Approved" : "Decision"];
  return (
    <ol className="tracker" aria-label="Application progress">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = n < st.step || (n === st.step && n === 3) ? "done" : n === st.step ? "current" : "todo";
        const bad = n === 3 && status === "rejected";
        return (
          <li key={label} className={`${state}${bad ? " bad" : ""}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="dot" aria-hidden>{state === "done" ? <Check size={13} strokeWidth={3} /> : n}</span>
            <span className="lbl">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ApplicationCard({ app, required, onChanged }: { app: Application; required: RequiredDoc[]; onChanged: () => void }) {
  const [busyDoc, setBusyDoc] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const target = useRef<string | null>(null);
  const st = STATUS[app.status];
  const needed = required.filter((r) => r.program_id === null || r.program_id === app.program?.id);
  const uploadedFor = (id: string) => app.documents.filter((d) => d.required_document_id === id);
  const missing = needed.filter((r) => r.is_mandatory && uploadedFor(r.id).length === 0).length;
  const locked = app.status === "approved" || app.status === "rejected";

  const pick = (docId: string) => { target.current = docId; fileRef.current?.click(); };
  const upload = async (file: File | undefined) => {
    if (!file || !target.current) return;
    setMsg(null);
    if (file.size > 4 * 1024 * 1024) { setMsg({ ok: false, text: "File must be 4 MB or smaller." }); return; }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) { setMsg({ ok: false, text: "Only PDF, JPG or PNG files." }); return; }
    const form = new FormData();
    form.append("file", file);
    form.append("required_document_id", target.current);
    setBusyDoc(target.current);
    try {
      await api(`/student/applications/${app.id}/documents`, { method: "POST", body: form });
      setMsg({ ok: true, text: "Uploaded." });
      onChanged();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusyDoc(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <article className="card card-flush">
      <div className="card-head" style={{ alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ fontSize: 17 }}>{app.program?.name ?? "Program"}</h3>
          <div className="xsmall muted" style={{ marginTop: 3 }}>
            {app.program?.department} · Applied {formatDate(app.created_at)}
            {app.reviewed_at ? ` · Reviewed ${timeAgo(app.reviewed_at)}` : ""}
          </div>
        </div>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>
      <div className="card-body stack">
        <Tracker status={app.status} />
        <p className="small muted">{st.note}</p>
        {app.admin_remarks && (
          <div className="card card-sunken" style={{ padding: "12px 14px" }}>
            <div className="stat-label" style={{ marginBottom: 4 }}>Remarks from admissions</div>
            <p className="small">{app.admin_remarks}</p>
          </div>
        )}

        <div>
          <div className="row-between" style={{ marginBottom: 4 }}>
            <h4>Documents</h4>
            <Badge tone={missing ? "warning" : "success"}>
              {missing ? `${missing} required missing` : "All required uploaded"}
            </Badge>
          </div>
          <ul className="list">
            {needed.map((r) => {
              const files = uploadedFor(r.id);
              return (
                <li key={r.id} style={{ flexWrap: "wrap" }}>
                  {files.length
                    ? <CircleCheck size={18} style={{ color: "var(--c-success)", flexShrink: 0 }} aria-label="Uploaded" />
                    : r.is_mandatory ? <Circle size={18} className="faint" style={{ flexShrink: 0 }} aria-label="Missing" />
                    : <CircleDashed size={18} className="faint" style={{ flexShrink: 0 }} aria-label="Optional" />}
                  <div style={{ minWidth: 0, flex: "1 1 200px" }}>
                    <div className="small strong">{r.name}{!r.is_mandatory && <span className="muted" style={{ fontWeight: 400 }}> (if applicable)</span>}</div>
                    {files.map((f) => <div key={f.id} className="xsmall muted" style={{ overflowWrap: "anywhere" }}>{f.file_name} · {timeAgo(f.created_at)}</div>)}
                  </div>
                  {!locked && (
                    <button type="button" className={`btn btn-sm${files.length ? "" : " btn-primary"}`} onClick={() => pick(r.id)} disabled={busyDoc !== null}>
                      {busyDoc === r.id ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Uploading...</>
                        : files.length ? <><RefreshCw size={13} /> Replace / add</> : <><Upload size={13} /> Upload</>}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {msg && <div style={{ marginTop: 8 }}><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}
          <p className="hint" style={{ marginTop: 8 }}>PDF, JPG or PNG, up to 4 MB each.</p>
          <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png" style={{ display: "none" }}
            onChange={(e) => void upload(e.target.files?.[0])} />
        </div>
      </div>
    </article>
  );
}

export default function MyApplications() {
  const navigate = useNavigate();
  const { data: apps, loading, error, reload } = useApi<Application[]>("/student/applications", []);
  const { data: required } = useApi<RequiredDoc[]>("/required-documents", []);

  return (
    <StudentLayout title="My Applications">
      <div className="page page-narrow">
        <PageHeader eyebrow="My admission" title="My applications"
          subtitle="Track your status and upload the documents the admissions office needs."
          actions={apps.length > 0 ? <button type="button" className="btn" onClick={() => navigate("/student/eligibility")}>Apply to another program</button> : undefined} />

        {error && <div style={{ marginBottom: 12 }}><LoadError message={error} onRetry={reload} /></div>}
        {loading && apps.length === 0 && <div className="card"><SkeletonRows rows={4} /></div>}
        {!loading && !error && apps.length === 0 && (
          <div className="card">
            <Empty icon={FileStack} title="No applications yet"
              action={<button type="button" className="btn btn-primary" onClick={() => navigate("/student/eligibility")}>Check eligibility and apply</button>}>
              You have not applied to any program yet.
            </Empty>
          </div>
        )}
        <div className="stack">
          {apps.map((a) => <ApplicationCard key={a.id} app={a} required={required} onChanged={reload} />)}
        </div>
      </div>
    </StudentLayout>
  );
}
