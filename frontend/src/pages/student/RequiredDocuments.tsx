import { useState } from "react";
import { ChevronDown, ClipboardList, FileText, FolderCheck, Info, Check } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Empty, LoadError, SkeletonRows } from "../../components/ui";
import { useApi } from "@/lib/useApi";

type ApiDoc = { id: string; name: string; description: string | null; is_mandatory: boolean; program: { name: string } | null };
const STYLES = [{ icon: ClipboardList, tone: "" }, { icon: FileText, tone: "icon-tile-gold" }, { icon: FolderCheck, tone: "icon-tile-green" }, { icon: FileText, tone: "icon-tile-ink" }];

function toStages(rows: ApiDoc[]) {
  const groups = new Map<string, ApiDoc[]>();
  for (const r of rows) {
    const key = r.program ? `${r.program.name} (extra documents)` : "All Programs";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.entries()]
    .sort(([x], [y]) => (x === "All Programs" ? -1 : y === "All Programs" ? 1 : x.localeCompare(y)))
    .map(([stage, docs], i) => ({
      stage, ...STYLES[i % STYLES.length],
      docs: docs.map((d) => ({ name: d.name, required: d.is_mandatory, note: d.description ?? "" })),
    }));
}

export default function RequiredDocuments() {
  // the checklist is remembered on this device
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("indus_doc_checklist") ?? "{}"); } catch { return {}; }
  });
  const { data, loading, error, reload } = useApi<ApiDoc[]>("/required-documents", []);
  const stages = toStages(data);
  const [openState, setOpenStage] = useState<string | null | undefined>(undefined);
  const openStage = openState === undefined ? stages[0]?.stage ?? null : openState;

  const toggle = (key: string) => setChecked(prev => {
    const next = { ...prev, [key]: !prev[key] };
    localStorage.setItem("indus_doc_checklist", JSON.stringify(next));
    return next;
  });
  const keys = stages.flatMap(s => s.docs.map(d => `${s.stage}-${d.name}`));
  const totalDocs = keys.length;
  const checkedCount = keys.filter(k => checked[k]).length;
  const pct = totalDocs ? Math.round((checkedCount / totalDocs) * 100) : 0;

  return (
    <StudentLayout title="Required Documents">
      <div className="page page-narrow">
        <PageHeader eyebrow="University info" title="Required documents"
          subtitle="Tick each document as you get it ready. Upload them from My Applications after you apply." />

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div>
              <h3 style={{ fontSize: 16 }}>Your checklist</h3>
              <div className="small muted">{checkedCount} of {totalDocs} documents prepared · saved on this device</div>
            </div>
            <div className="serif" style={{ fontWeight: 700, fontSize: 26, color: pct === 100 ? "var(--c-success)" : "var(--c-primary)" }}>{pct}%</div>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--c-success)" : undefined }} />
          </div>
        </div>

        {error ? <LoadError message={error} onRetry={reload} /> : loading && !data.length ? (
          <div className="card"><SkeletonRows rows={5} /></div>
        ) : stages.length === 0 ? (
          <div className="card"><Empty icon={FolderCheck} title="No documents listed yet">The document list has not been added yet.</Empty></div>
        ) : stages.map((stage) => {
          const open = openStage === stage.stage;
          const Icon = stage.icon;
          return (
            <section key={stage.stage} className="card card-flush" style={{ marginBottom: 14, borderColor: open ? "var(--c-border-strong)" : undefined }}>
              <button type="button" className="list-btn" aria-expanded={open} onClick={() => setOpenStage(open ? null : stage.stage)}
                style={{ margin: 0, padding: "16px 20px", borderRadius: 0 }}>
                <span className={`icon-tile ${stage.tone}`} aria-hidden><Icon size={18} /></span>
                <span className="grow">
                  <span className="serif strong" style={{ display: "block", fontSize: 15 }}>{stage.stage}</span>
                  <span className="xsmall muted">{stage.docs.length} documents · {stage.docs.filter(d => d.required).length} required</span>
                </span>
                <ChevronDown size={18} className="faint" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} aria-hidden />
              </button>

              {open && (
                <ul className="list" style={{ padding: "0 20px 6px", borderTop: "1px solid var(--c-border)" }}>
                  {stage.docs.map((doc, i) => {
                    const key = `${stage.stage}-${doc.name}`;
                    const on = !!checked[key];
                    return (
                      <li key={i} style={{ alignItems: "flex-start" }}>
                        <label className="row" style={{ alignItems: "flex-start", cursor: "pointer", flex: 1, gap: 12 }}>
                          <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(key)} />
                          <span className={`tick${on ? " on" : ""}`} aria-hidden>{on && <Check size={13} strokeWidth={3} />}</span>
                          <span className="grow">
                            <span className="row-wrap" style={{ gap: 8 }}>
                              <span className="strong" style={{ fontSize: 14, color: on ? "var(--c-text-3)" : undefined, textDecoration: on ? "line-through" : "none" }}>{doc.name}</span>
                              {doc.required && <span className="badge badge-danger">Required</span>}
                            </span>
                            {doc.note && <span className="xsmall muted" style={{ display: "block", marginTop: 3 }}>{doc.note}</span>}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}

        <div className="alert alert-info" style={{ marginTop: 6 }}>
          <Info size={16} aria-hidden />
          <span>Get documents attested by a gazetted officer where required. Keep originals safe and carry extra photocopies on admission day.</span>
        </div>
      </div>
    </StudentLayout>
  );
}
