import { useEffect, useMemo, useState } from "react";
import { GraduationCap, Wallet, Award, CalendarDays, FolderCheck, Plus, Search, Pencil, Trash2, Save, X } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Alert, Empty, SkeletonRows } from "../../components/ui";
import { api } from "@/lib/api";

type Row = Record<string, unknown> & { id: string };
type Kind = "text" | "textarea" | "number" | "bool" | "date" | "program" | "groups" | "list";
type FieldDef = { key: string; label: string; kind: Kind; required?: boolean };
type Entity = { key: string; label: string; path: string; title: (r: Row, p: Map<string, string>) => string;
  sub: (r: Row, p: Map<string, string>) => string; fields: FieldDef[] };

const GROUPS: [string, string][] = [
  ["pre_engineering", "Pre-Engineering"], ["pre_medical", "Pre-Medical"], ["ics", "ICS"],
  ["commerce", "Commerce"], ["humanities", "Humanities"], ["a_levels", "A-Levels"], ["dae", "DAE"], ["other", "Other"],
];
const GROUP_NAME = new Map(GROUPS);
const money = (v: unknown) => (v == null || v === "" ? "-" : `Rs ${Number(v).toLocaleString("en-PK")}`);

const ICONS: Record<string, typeof GraduationCap> = { programs: GraduationCap, fees: Wallet, scholarships: Award, deadlines: CalendarDays, docs: FolderCheck };

const ENTITIES: Entity[] = [
  { key: "programs", label: "Programs", path: "programs",
    title: (r) => `${r.name}${r.is_active ? "" : " (hidden)"}`,
    sub: (r) => `${r.department} · min ${r.min_percentage}% · ${((r.allowed_groups as string[]) ?? []).map((g) => GROUP_NAME.get(g) ?? g).join(", ") || "any group"}`,
    fields: [
      { key: "name", label: "Program name", kind: "text", required: true },
      { key: "code", label: "Short code (e.g. BSCS)", kind: "text" },
      { key: "department", label: "Department", kind: "text", required: true },
      { key: "degree_level", label: "Level (undergraduate / graduate)", kind: "text", required: true },
      { key: "duration_years", label: "Duration (years)", kind: "number" },
      { key: "min_percentage", label: "Minimum Intermediate %", kind: "number", required: true },
      { key: "allowed_groups", label: "Allowed Intermediate groups (none ticked = any group)", kind: "groups" },
      { key: "required_subjects", label: "Required subjects (comma separated)", kind: "list" },
      { key: "seats", label: "Seats", kind: "number" },
      { key: "description", label: "Description", kind: "textarea" },
      { key: "is_active", label: "Show to students", kind: "bool" },
    ] },
  { key: "fees", label: "Fees", path: "fees",
    title: (r, p) => `${p.get(String(r.program_id)) ?? "Program"} · ${r.academic_year}`,
    sub: (r) => `Semester ${money(r.semester_fee)} · Registration ${money(r.admission_fee)} · Degree ${money(r.total_fee)}`,
    fields: [
      { key: "program_id", label: "Program", kind: "program", required: true },
      { key: "academic_year", label: "Academic year (e.g. 2026-27)", kind: "text", required: true },
      { key: "semester_fee", label: "Tuition per semester (PKR)", kind: "number", required: true },
      { key: "admission_fee", label: "Registration fee per semester (PKR)", kind: "number" },
      { key: "total_fee", label: "Whole degree tuition (PKR)", kind: "number" },
      { key: "notes", label: "Notes", kind: "textarea" },
    ] },
  { key: "scholarships", label: "Scholarships", path: "scholarships",
    title: (r) => `${r.name}${r.is_active ? "" : " (hidden)"}`,
    sub: (r) => `${r.coverage_percentage != null ? `up to ${r.coverage_percentage}%` : money(r.amount)} · ${r.criteria}`,
    fields: [
      { key: "name", label: "Name", kind: "text", required: true },
      { key: "criteria", label: "Who can get it", kind: "textarea", required: true },
      { key: "coverage_percentage", label: "Coverage %", kind: "number" },
      { key: "amount", label: "Fixed amount (PKR, optional)", kind: "number" },
      { key: "description", label: "Description", kind: "textarea" },
      { key: "is_active", label: "Show to students", kind: "bool" },
    ] },
  { key: "deadlines", label: "Deadlines", path: "deadlines",
    title: (r) => `${r.title}`,
    sub: (r, p) => `${r.event_date} · ${r.program_id ? p.get(String(r.program_id)) ?? "Program" : "All programs"}`,
    fields: [
      { key: "title", label: "Title", kind: "text", required: true },
      { key: "event_date", label: "Date", kind: "date", required: true },
      { key: "program_id", label: "Program (empty = all programs)", kind: "program" },
      { key: "description", label: "Description", kind: "textarea" },
    ] },
  { key: "docs", label: "Required Documents", path: "required-documents",
    title: (r) => `${r.name}${r.is_mandatory ? "" : " (optional)"}`,
    sub: (r, p) => (r.program_id ? p.get(String(r.program_id)) ?? "Program" : "All programs"),
    fields: [
      { key: "name", label: "Document name", kind: "text", required: true },
      { key: "program_id", label: "Program (empty = all programs)", kind: "program" },
      { key: "description", label: "Description", kind: "textarea" },
      { key: "is_mandatory", label: "Mandatory", kind: "bool" },
    ] },
];

function emptyFor(e: Entity): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const f of e.fields) o[f.key] = f.kind === "bool" ? true : f.kind === "groups" || f.kind === "list" ? [] : "";
  if (e.key === "programs") { o.degree_level = "undergraduate"; o.min_percentage = 45; }
  if (e.key === "fees") o.academic_year = "2026-27";
  return o;
}

export default function UniversityData() {
  const [tab, setTab] = useState(ENTITIES[0]);
  const [rows, setRows] = useState<Row[]>([]);
  const [programs, setPrograms] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  const progNames = useMemo(() => new Map(programs.map((p) => [p.id, String(p.name)])), [programs]);

  const load = async (e: Entity) => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([api<Row[]>(`/admin/${e.path}`), api<Row[]>("/admin/programs")]);
      setRows(r); setPrograms(p.sort((a, b) => String(a.name).localeCompare(String(b.name))));
    } catch (err) { setMsg({ ok: false, text: `${(err as Error).message}` }); }
    setLoading(false);
  };
  useEffect(() => { void load(tab); setForm(null); setEditId(null); setQ(""); }, [tab]);

  const startEdit = (r: Row) => {
    const o: Record<string, unknown> = {};
    for (const f of tab.fields) o[f.key] = r[f.key] ?? (f.kind === "groups" || f.kind === "list" ? [] : "");
    setForm(o); setEditId(r.id); setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    if (!form) return;
    const body: Record<string, unknown> = {};
    for (const f of tab.fields) {
      const v = form[f.key];
      if (f.required && (v === "" || v == null)) { setMsg({ ok: false, text: `"${f.label}" is required.` }); return; }
      if (f.kind === "number") { if (v !== "" && v != null) body[f.key] = Number(v); }
      else if (f.kind === "program" || f.kind === "date") body[f.key] = v === "" ? null : v;
      else if (f.kind === "list") body[f.key] = Array.isArray(v) ? v : String(v).split(",").map((s) => s.trim()).filter(Boolean);
      else if (f.kind === "text" || f.kind === "textarea") body[f.key] = String(v ?? "").trim() || (f.required ? "" : null);
      else body[f.key] = v;
    }
    if (tab.key === "programs" && (Number(body.min_percentage) < 0 || Number(body.min_percentage) > 100)) {
      setMsg({ ok: false, text: "Minimum % must be between 0 and 100." }); return;
    }
    setBusy(true); setMsg(null);
    try {
      if (editId) await api(`/admin/${tab.path}/${editId}`, { method: "PATCH", json: body });
      else await api(`/admin/${tab.path}`, { method: "POST", json: body });
      setMsg({ ok: true, text: editId ? "Saved." : "Added." }); setForm(null); setEditId(null); await load(tab);
    } catch (err) { setMsg({ ok: false, text: `${(err as Error).message}` }); }
    setBusy(false);
  };

  const remove = async (r: Row) => {
    const name = tab.title(r, progNames);
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try { await api(`/admin/${tab.path}/${r.id}`, { method: "DELETE" }); setMsg({ ok: true, text: "Deleted." }); await load(tab); }
    catch (err) { setMsg({ ok: false, text: `${(err as Error).message}` }); }
  };

  const set = (k: string, v: unknown) => setForm((f) => ({ ...(f ?? {}), [k]: v }));
  const shown = rows.filter((r) => !q || `${tab.title(r, progNames)} ${tab.sub(r, progNames)}`.toLowerCase().includes(q.toLowerCase()));

  const single = tab.label.replace(/s$/, "");

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Knowledge" title="University data"
          subtitle="Programs, merit criteria, fees, scholarships, deadlines and documents that students see. Eligibility checks use these values." />

        <div className="segmented segmented-fit" role="tablist" aria-label="Data type" style={{ marginBottom: 16, width: "fit-content", maxWidth: "100%" }}>
          {ENTITIES.map((e) => {
            const Icon = ICONS[e.key];
            return <button key={e.key} type="button" role="tab" aria-selected={tab.key === e.key} onClick={() => setTab(e)}><Icon size={15} aria-hidden /> {e.label}</button>;
          })}
        </div>

        {msg && <div style={{ marginBottom: 12 }}><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

        {form ? (
          <form className="card card-accent" style={{ marginBottom: 16 }} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <h3 style={{ marginBottom: 14 }}>{editId ? "Edit" : "Add"} {single.toLowerCase()}</h3>
            <div className="grid-2">
              {tab.fields.map((f) => {
                const id = `ud-${f.key}`;
                return (
                  <div key={f.key} className="field" style={{ gridColumn: f.kind === "textarea" || f.kind === "groups" ? "1 / -1" : undefined }}>
                    {f.kind !== "bool" && f.kind !== "groups" && <label className="label" htmlFor={id}>{f.label}{f.required && <span style={{ color: "var(--c-primary)" }}> *</span>}</label>}
                    {f.kind === "groups" && <span className="label">{f.label}</span>}
                    {f.kind === "textarea" ? (
                      <textarea id={id} className="textarea" rows={3} value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} />
                    ) : f.kind === "bool" ? (
                      <label className="check" style={{ marginTop: 22, color: "var(--c-text)" }}>
                        <input id={id} type="checkbox" checked={Boolean(form[f.key])} onChange={(e) => set(f.key, e.target.checked)} /> {f.label}
                      </label>
                    ) : f.kind === "program" ? (
                      <select id={id} className="select" value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)}>
                        <option value="">{f.required ? "Select a program" : "All programs"}</option>
                        {programs.map((p) => <option key={p.id} value={p.id}>{String(p.name)}</option>)}
                      </select>
                    ) : f.kind === "groups" ? (
                      <div className="row-wrap" style={{ gap: 8 }}>
                        {GROUPS.map(([v, l]) => {
                          const cur = (form[f.key] as string[]) ?? [];
                          const on = cur.includes(v);
                          return (
                            <button key={v} type="button" className={`chip${on ? " active" : ""}`} aria-pressed={on}
                              onClick={() => set(f.key, on ? cur.filter((x) => x !== v) : [...cur, v])}>{l}</button>
                          );
                        })}
                      </div>
                    ) : f.kind === "list" ? (
                      <input id={id} className="input" value={Array.isArray(form[f.key]) ? (form[f.key] as string[]).join(", ") : String(form[f.key] ?? "")}
                        onChange={(e) => set(f.key, e.target.value)} />
                    ) : (
                      <input id={id} className="input" type={f.kind === "number" ? "number" : f.kind === "date" ? "date" : "text"} min={f.kind === "number" ? 0 : undefined}
                        value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="row-wrap" style={{ marginTop: 18 }}>
              <button type="submit" className="btn btn-primary" disabled={busy}><Save size={15} aria-hidden /> {busy ? "Saving..." : "Save"}</button>
              <button type="button" className="btn" onClick={() => { setForm(null); setEditId(null); }}><X size={15} aria-hidden /> Cancel</button>
            </div>
          </form>
        ) : (
          <div className="row-wrap" style={{ marginBottom: 12, gap: 10 }}>
            <button type="button" className="btn btn-primary" onClick={() => { setForm(emptyFor(tab)); setEditId(null); setMsg(null); }}>
              <Plus size={16} aria-hidden /> Add {single.toLowerCase()}
            </button>
            <div className="input-group" style={{ flex: "1 1 220px" }}>
              <Search size={15} aria-hidden />
              <input className="input" type="search" aria-label={`Search ${tab.label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tab.label.toLowerCase()}...`} />
            </div>
          </div>
        )}

        <section className="card card-flush">
          {loading ? <div className="card-body"><SkeletonRows rows={5} /></div>
            : shown.length === 0 ? <Empty icon={ICONS[tab.key]} title={rows.length ? "No matches" : `No ${tab.label.toLowerCase()} yet`}>{rows.length ? "Try a different search." : `Press "Add ${single.toLowerCase()}" to create the first one.`}</Empty> : (
            <ul className="list" style={{ padding: "0 20px" }}>
              {shown.map((r) => (
                <li key={r.id} style={{ flexWrap: "wrap" }}>
                  <div className="grow" style={{ minWidth: 200 }}>
                    <div className="small strong">{tab.title(r, progNames)}</div>
                    <div className="xsmall muted" style={{ marginTop: 2 }}>{tab.sub(r, progNames)}</div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => startEdit(r)}><Pencil size={13} /> Edit</button>
                  <button type="button" className="btn btn-sm btn-danger-outline btn-icon" onClick={() => void remove(r)} aria-label={`Delete ${tab.title(r, progNames)}`} title="Delete"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
