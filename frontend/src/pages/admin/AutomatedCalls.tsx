import { useState } from "react";
import { PhoneCall, CircleCheck, CircleX, Timer, Search, Info } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Empty, LoadError, SkeletonRows, initials } from "../../components/ui";
import { useApi } from "@/lib/useApi";
import { useVoiceCall } from "@/lib/useVoiceCall";
import CallPopup from "../../components/CallPopup";
import CallRecords from "../../components/CallRecords";

type Student = { id: string; full_name: string | null; email: string; phone: string | null };
type CallLog = { id: string; status: string; duration_seconds: number | null };

export default function AutomatedCalls() {
  const [tab, setTab] = useState<"campaigns" | "logs">("campaigns");
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState("application_status");
  const [callee, setCallee] = useState<Student | null>(null);
  const call = useVoiceCall("/admin/calls/web-call");
  const { data: students, loading: loadingStudents, error: studentsError, reload: reloadStudents } = useApi<Student[]>("/admin/students", []);
  const { data: logs, reload } = useApi<CallLog[]>("/admin/call-logs", []);
  const done = logs.filter((c) => c.status === "completed");
  const avg = done.length ? Math.round(done.reduce((n, c) => n + (c.duration_seconds ?? 0), 0) / done.length) : 0;
  const shown = students.filter((x) => !search || `${x.full_name} ${x.email} ${x.phone}`.toLowerCase().includes(search.toLowerCase()));

  const active = call.status === "mic" || call.status === "connecting" || call.status === "live";
  const startCall = (st: Student) => { call.reset(); setCallee(st); };
  const closeCall = () => { call.hangUp(); call.reset(); setCallee(null); setTimeout(() => void reload(), 3000); };

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Admissions" title="Automated calls" subtitle="Start AI voice calls with students and review the results." />

        <div className="grid-4" style={{ marginBottom: 20 }}>
          {[
            { label: "Total calls", value: String(logs.length), icon: PhoneCall, tone: "" },
            { label: "Completed", value: String(done.length), icon: CircleCheck, tone: "icon-tile-green" },
            { label: "Failed", value: String(logs.filter((c) => c.status === "failed").length), icon: CircleX, tone: "icon-tile-ink" },
            { label: "Avg duration", value: `${Math.floor(avg / 60)}m ${avg % 60}s`, icon: Timer, tone: "icon-tile-gold" },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ alignItems: "flex-start" }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={18} /></span>
                <div className="stat"><span className="stat-label">{s.label}</span><span className="stat-value">{s.value}</span></div>
              </div>
            );
          })}
        </div>

        <div className="segmented segmented-fit" role="tablist" aria-label="Calls view" style={{ marginBottom: 16, width: "fit-content", maxWidth: "100%" }}>
          <button type="button" role="tab" aria-selected={tab === "campaigns"} onClick={() => setTab("campaigns")}><PhoneCall size={15} aria-hidden /> Start a call</button>
          <button type="button" role="tab" aria-selected={tab === "logs"} onClick={() => setTab("logs")}>Call logs</button>
        </div>

        {tab === "campaigns" && (
          <section className="card card-flush">
            <div className="card-head">
              <div className="input-group" style={{ flex: "1 1 240px" }}>
                <Search size={15} aria-hidden />
                <input className="input" type="search" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student by name, email or phone" />
              </div>
              <div className="field" style={{ flex: "0 1 260px" }}>
                <label className="sr-only" htmlFor="call-purpose">Call purpose</label>
                <select id="call-purpose" className="select" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                  <option value="application_status">Application status update</option>
                  <option value="deadline_reminder">Deadline reminder</option>
                  <option value="general_help">General help</option>
                </select>
              </div>
            </div>
            <div className="card-body" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {studentsError ? <div style={{ padding: "12px 0" }}><LoadError message={studentsError} onRetry={reloadStudents} /></div>
                : loadingStudents && !students.length ? <div style={{ padding: "12px 0" }}><SkeletonRows rows={4} /></div>
                : shown.length === 0 ? <Empty title="No students found">{students.length ? "Try a different search." : "Students appear here after they sign up."}</Empty> : (
                <ul className="list">
                  {shown.slice(0, 50).map((st) => (
                    <li key={st.id} style={{ flexWrap: "wrap" }}>
                      <span className="avatar avatar-sm" aria-hidden>{initials(st.full_name ?? st.email, "ST")}</span>
                      <div className="grow" style={{ minWidth: 180 }}>
                        <div className="small strong">{st.full_name ?? st.email}</div>
                        <div className="xsmall muted" style={{ overflowWrap: "anywhere" }}>{st.email} · {st.phone ?? "no phone"}</div>
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" disabled={!!active} onClick={() => void startCall(st)}>
                        <PhoneCall size={14} aria-hidden /> Call (demo)
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card-foot xsmall muted row" style={{ gap: 8 }}>
              <Info size={14} aria-hidden style={{ flexShrink: 0 }} />
              Demo mode: the AI agent talks through this browser (web call) using Retell free credit. Real phone calls come after project approval.
            </div>
          </section>
        )}

        {tab === "logs" && <CallRecords />}
        {callee && (
          <CallPopup call={call} onClose={closeCall} onRetry={call.reset}
            onChoose={(language) => void call.start({ student_id: callee.id, purpose, language })}
            subtitle={`Demo call about ${callee.full_name ?? callee.email} (${purpose.replace("_", " ")})`} />
        )}
      </div>
    </AdminLayout>
  );
}
