import { Fragment, useState } from "react";
import { PhoneCall, RotateCw, ChevronDown, GraduationCap, ShieldCheck } from "lucide-react";
import { Badge, SkeletonRows } from "./ui";
import { useApi, formatDate } from "@/lib/useApi";

export type CallRecord = {
  id: string; status: string; purpose: string | null; duration_seconds: number | null; summary: string | null;
  transcript: string | null; recording_url: string | null; disconnection_reason: string | null;
  started_by_role: string | null; agent_name: string | null; language: string | null; created_at: string; started_at: string | null;
  student: { full_name: string | null; email: string | null; phone: string | null } | null;
};

const STATUS: Record<string, { label: string; tone: "success" | "gold" | "warning" | "danger" }> = {
  completed: { label: "Completed", tone: "success" },
  in_progress: { label: "In progress", tone: "gold" },
  queued: { label: "Started", tone: "warning" },
  failed: { label: "Failed", tone: "danger" },
};
const dur = (s: number | null) => (s ? `${Math.floor(s / 60)}m ${s % 60}s` : "-");
const when = (v: string) => `${formatDate(v)} ${new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
const reason = (r: string | null) => (r ? r.replace(/_/g, " ") : "");

/** Every AI voice call (started by students or admins) with transcript, recording and summary. */
export default function CallRecords() {
  const { data, loading, error, reload } = useApi<CallRecord[]>("/admin/call-logs", []);
  const [who, setWho] = useState<"all" | "student" | "admin">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = data.filter((c) => who === "all" || (c.started_by_role ?? "admin") === who);

  return (
    <section className="card card-flush">
      <div className="card-head">
        <h3 className="row" style={{ gap: 8, marginRight: "auto" }}><PhoneCall size={17} className="faint" aria-hidden /> Call records <span className="count">{rows.length}</span></h3>
        <div className="segmented segmented-fit" role="tablist" aria-label="Who started the call">
          {(["all", "student", "admin"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)}>
              {k === "all" ? "All" : k === "student" ? "By students" : "By admins"}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-sm" onClick={() => void reload()}><RotateCw size={14} /> Refresh</button>
      </div>
      {loading && !data.length ? <div className="card-body"><SkeletonRows rows={4} /></div> : (
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>Date and time</th><th>Student</th><th>Started by</th><th>Agent</th><th>Duration</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={7} className="muted small">{error ? `Could not load calls: ${error}` : "No calls yet."}</td></tr>
              )}
              {rows.map((c) => {
                const st = STATUS[c.status] ?? { label: c.status, tone: "neutral" as const };
                const open = openId === c.id;
                return (
                  <Fragment key={c.id}>
                    <tr onClick={() => setOpenId(open ? null : c.id)} style={{ cursor: "pointer", background: open ? "var(--c-surface-2)" : undefined }}>
                      <td className="small nowrap">{when(c.created_at)}</td>
                      <td><div className="small strong">{c.student?.full_name ?? "Student"}</div><div className="xsmall muted">{c.student?.email ?? ""}</div></td>
                      <td className="small nowrap"><span className="row" style={{ gap: 6 }}>{c.started_by_role === "student" ? <><GraduationCap size={14} aria-hidden /> Student</> : <><ShieldCheck size={14} aria-hidden /> Admin</>}</span></td>
                      <td className="small">{c.agent_name ?? "AI agent"}</td>
                      <td className="small nowrap">{dur(c.duration_seconds)}</td>
                      <td><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td><button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : c.id); }}>
                        {open ? "Hide" : "Details"} <ChevronDown size={14} style={{ transform: open ? "rotate(180deg)" : "none" }} />
                      </button></td>
                    </tr>
                    {open && (
                      <tr><td colSpan={7} style={{ background: "var(--c-surface-2)", whiteSpace: "normal" }}>
                        <div className="stack-sm small" style={{ maxWidth: 900 }}>
                          <div><b>Purpose:</b> {(c.purpose ?? "general help").replace(/_/g, " ")}
                            {c.language && <> · <b>Language:</b> {c.language === "ur" ? "Urdu" : "English"}</>}
                            {c.disconnection_reason && <> · <b>Ended because:</b> {reason(c.disconnection_reason)}</>}</div>
                          {c.summary && <div><b>Summary:</b> {c.summary}</div>}
                          {c.recording_url && <div><b>Recording:</b><br /><audio controls preload="none" src={c.recording_url} style={{ width: "100%", maxWidth: 420, marginTop: 4 }} /></div>}
                          <div><b>Transcript:</b>
                            <pre className="card" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", padding: 12, margin: "4px 0 0", maxHeight: 300, overflowY: "auto", boxShadow: "none" }}>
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
      )}
    </section>
  );
}
