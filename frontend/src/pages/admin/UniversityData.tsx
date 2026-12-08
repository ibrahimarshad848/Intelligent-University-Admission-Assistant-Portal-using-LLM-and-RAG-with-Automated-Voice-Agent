import { useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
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

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px",
  fontSize: "13px", color: "#334155", background: "#fff", boxSizing: "border-box", fontFamily: "'Inter', sans-serif",
};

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
  const [msg, setMsg] = useState<string | null>(null);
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
    } catch (err) { setMsg(`⚠️ ${(err as Error).message}`); }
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
      if (f.required && (v === "" || v == null)) { setMsg(`⚠️ "${f.label}" is required.`); return; }
      if (f.kind === "number") { if (v !== "" && v != null) body[f.key] = Number(v); }
      else if (f.kind === "program" || f.kind === "date") body[f.key] = v === "" ? null : v;
      else if (f.kind === "list") body[f.key] = Array.isArray(v) ? v : String(v).split(",").map((s) => s.trim()).filter(Boolean);
      else if (f.kind === "text" || f.kind === "textarea") body[f.key] = String(v ?? "").trim() || (f.required ? "" : null);
      else body[f.key] = v;
    }
    if (tab.key === "programs" && (Number(body.min_percentage) < 0 || Number(body.min_percentage) > 100)) {
      setMsg("⚠️ Minimum % must be between 0 and 100."); return;
    }
    setBusy(true); setMsg(null);
    try {
      if (editId) await api(`/admin/${tab.path}/${editId}`, { method: "PATCH", json: body });
      else await api(`/admin/${tab.path}`, { method: "POST", json: body });
      setMsg(editId ? "✅ Saved." : "✅ Added."); setForm(null); setEditId(null); await load(tab);
    } catch (err) { setMsg(`⚠️ ${(err as Error).message}`); }
    setBusy(false);
  };

  const remove = async (r: Row) => {
    const name = tab.title(r, progNames);
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try { await api(`/admin/${tab.path}/${r.id}`, { method: "DELETE" }); setMsg("✅ Deleted."); await load(tab); }
    catch (err) { setMsg(`⚠️ ${(err as Error).message}`); }
  };

  const set = (k: string, v: unknown) => setForm((f) => ({ ...(f ?? {}), [k]: v }));
  const shown = rows.filter((r) => !q || `${tab.title(r, progNames)} ${tab.sub(r, progNames)}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>University Data</h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px" }}>
          Programs, merit criteria, fees, scholarships, deadlines and documents that students see. Eligibility checks use these values.
        </p>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "16px" }}>
          {ENTITIES.map((e) => (
            <button key={e.key} onClick={() => setTab(e)} style={{
              padding: "8px 14px", borderRadius: "9px", border: "1.5px solid", fontSize: "13px", fontWeight: 600, cursor: "pointer",
              borderColor: tab.key === e.key ? "#2563eb" : "#e2e8f0", background: tab.key === e.key ? "#2563eb" : "#fff",
              color: tab.key === e.key ? "#fff" : "#475569",
            }}>{e.label}</button>
          ))}
        </div>

        {msg && <div style={{ fontSize: "13px", color: "#334155", background: "#f8faff", border: "1px solid #e2e8f0", borderRadius: "9px", padding: "9px 12px", marginBottom: "12px" }}>{msg}</div>}

        {form ? (
          <div style={{ background: "#fff", border: "1px solid #e5eaf5", borderRadius: "14px", padding: "20px", marginBottom: "16px" }}>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontSize: "15px", margin: "0 0 14px", color: "#0f172a" }}>
              {editId ? "Edit" : "Add"} {tab.label.replace(/s$/, "")}
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
              {tab.fields.map((f) => (
                <div key={f.key} style={{ gridColumn: f.kind === "textarea" || f.kind === "groups" ? "1 / -1" : undefined }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "5px" }}>
                    {f.label}{f.required ? " *" : ""}
                  </label>
                  {f.kind === "textarea" ? (
                    <textarea rows={3} value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} style={{ ...inputStyle, resize: "vertical" }} />
                  ) : f.kind === "bool" ? (
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#334155" }}>
                      <input type="checkbox" checked={Boolean(form[f.key])} onChange={(e) => set(f.key, e.target.checked)} /> Yes
                    </label>
                  ) : f.kind === "program" ? (
                    <select value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} style={inputStyle}>
                      <option value="">{f.required ? "Select a program" : "All programs"}</option>
                      {programs.map((p) => <option key={p.id} value={p.id}>{String(p.name)}</option>)}
                    </select>
                  ) : f.kind === "groups" ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                      {GROUPS.map(([v, l]) => {
                        const cur = (form[f.key] as string[]) ?? [];
                        return (
                          <label key={v} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", color: "#334155" }}>
                            <input type="checkbox" checked={cur.includes(v)}
                              onChange={(e) => set(f.key, e.target.checked ? [...cur, v] : cur.filter((x) => x !== v))} /> {l}
                          </label>
                        );
                      })}
                    </div>
                  ) : f.kind === "list" ? (
                    <input value={Array.isArray(form[f.key]) ? (form[f.key] as string[]).join(", ") : String(form[f.key] ?? "")}
                      onChange={(e) => set(f.key, e.target.value)} style={inputStyle} />
                  ) : (
                    <input type={f.kind === "number" ? "number" : f.kind === "date" ? "date" : "text"} min={f.kind === "number" ? 0 : undefined}
                      value={String(form[f.key] ?? "")} onChange={(e) => set(f.key, e.target.value)} style={inputStyle} />
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
              <button onClick={() => void save()} disabled={busy} style={{ padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", border: "none", borderRadius: "9px", fontWeight: 600, fontSize: "13px", cursor: "pointer", opacity: busy ? 0.6 : 1 }}>
                {busy ? "Saving..." : "Save"}
              </button>
              <button onClick={() => { setForm(null); setEditId(null); }} style={{ padding: "9px 20px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "9px", fontSize: "13px", cursor: "pointer" }}>Cancel</button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
            <button onClick={() => { setForm(emptyFor(tab)); setEditId(null); setMsg(null); }} style={{ padding: "9px 18px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", border: "none", borderRadius: "9px", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
              + Add {tab.label.replace(/s$/, "")}
            </button>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tab.label.toLowerCase()}...`} style={{ ...inputStyle, flex: 1, minWidth: 180, width: "auto" }} />
          </div>
        )}

        <div style={{ background: "#fff", border: "1px solid #e5eaf5", borderRadius: "14px", overflow: "hidden" }}>
          {loading && <div style={{ padding: "16px", fontSize: "13px", color: "#94a3b8" }}>Loading...</div>}
          {!loading && shown.length === 0 && <div style={{ padding: "16px", fontSize: "13px", color: "#94a3b8" }}>Nothing here yet.</div>}
          {!loading && shown.map((r) => (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px", borderBottom: "1px solid #f1f5f9", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: "13.5px", fontWeight: 600, color: "#0f172a" }}>{tab.title(r, progNames)}</div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{tab.sub(r, progNames)}</div>
              </div>
              <button onClick={() => startEdit(r)} style={{ padding: "6px 12px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", color: "#1d4ed8", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>Edit</button>
              <button onClick={() => void remove(r)} style={{ padding: "6px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", color: "#b91c1c", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>Delete</button>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
