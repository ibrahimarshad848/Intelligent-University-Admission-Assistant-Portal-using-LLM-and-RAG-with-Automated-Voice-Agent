import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Monitor, Zap, Cog, Briefcase, Palette, HeartPulse, GraduationCap, MessageSquareText, Info } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Empty, LoadError, SkeletonRows } from "../../components/ui";
import { useApi } from "@/lib/useApi";

type ApiProgram = { id: string; name: string; code: string | null; department: string; degree_level: string;
  duration_years: number | null; min_percentage: number; allowed_groups: string[]; required_subjects: string[];
  seats: number | null; description: string | null };

const GROUP_LABEL: Record<string, string> = { pre_engineering: "Pre-Engineering", pre_medical: "Pre-Medical", ics: "ICS", dae: "DAE",
  commerce: "Commerce", humanities: "Humanities", other: "Other" };

function iconFor(dept: string, name: string) {
  const t = `${dept} ${name}`.toLowerCase();
  if (/comput|software|data|ai|artificial/.test(t)) return Monitor;
  if (/electr/.test(t)) return Zap;
  if (/mechan|civil|engineer/.test(t)) return Cog;
  if (/business|bba|account|finance|commerce/.test(t)) return Briefcase;
  if (/media|design|art/.test(t)) return Palette;
  if (/health|medic|pharm|bio/.test(t)) return HeartPulse;
  return GraduationCap;
}

function toCard(p: ApiProgram) {
  const level = p.degree_level.charAt(0).toUpperCase() + p.degree_level.slice(1);
  const groups = p.allowed_groups.map((g) => GROUP_LABEL[g] ?? g);
  return {
    id: p.id, name: p.name, dept: p.department, level, degree: p.code ?? "",
    duration: p.duration_years ? `${p.duration_years} Years` : "",
    credits: `Min ${Number(p.min_percentage)}%`,
    prereq: [groups.length ? `Inter: ${groups.join(" / ")}` : "Intermediate (any group)", ...p.required_subjects].join(", "),
    tags: [p.seats ? `${p.seats} seats` : null, ...groups].filter(Boolean) as string[],
    icon: iconFor(p.department, p.name),
  };
}

const levels = ["All Levels", "Undergraduate", "Graduate", "Doctoral"];

export default function ExplorePrograms() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [level, setLevel] = useState("All Levels");
  const { data, loading, error, reload } = useApi<ApiProgram[]>("/programs", []);
  const allPrograms = data.map(toCard);
  const depts = ["All", ...Array.from(new Set(allPrograms.map((p) => p.dept))).sort()];

  const filtered = allPrograms.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.dept.toLowerCase().includes(search.toLowerCase());
    const matchDept = dept === "All" || p.dept === dept;
    const matchLevel = level === "All Levels" || p.level === level;
    return matchSearch && matchDept && matchLevel;
  });

  return (
    <StudentLayout title="Programs">
      <div className="page">
        <PageHeader eyebrow="University info" title="Explore degree programs"
          subtitle="Internationally recognised UK degrees in partnership with the University of Bolton and Middlesex University London: earn a British qualification while studying in Pakistan." />

        <div className="card" style={{ marginBottom: 20 }}>
          <div className="input-group" style={{ marginBottom: 14 }}>
            <Search size={16} aria-hidden />
            <input className="input" type="search" aria-label="Search programs" placeholder="Search programs or departments..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="stack-sm">
            <div className="row-wrap">
              <span className="stat-label" style={{ minWidth: 86 }}>Department</span>
              {depts.map(d => (
                <button key={d} type="button" className={`chip${dept === d ? " active" : ""}`} aria-pressed={dept === d} onClick={() => setDept(d)}>{d}</button>
              ))}
            </div>
            <div className="row-wrap">
              <span className="stat-label" style={{ minWidth: 86 }}>Level</span>
              {levels.map(l => (
                <button key={l} type="button" className={`chip${level === l ? " active" : ""}`} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>
              ))}
            </div>
          </div>
        </div>

        {error ? <LoadError message={error} onRetry={reload} /> : loading ? (
          <div className="grid-auto">{[0, 1, 2].map((i) => <div key={i} className="card"><SkeletonRows rows={5} /></div>)}</div>
        ) : filtered.length === 0 ? (
          <div className="card"><Empty icon={GraduationCap} title="No programs found">
            {allPrograms.length ? "Try a different search or filter." : "The admissions office has not added programs yet."}
          </Empty></div>
        ) : (
          <>
            <p className="small muted" style={{ marginBottom: 12 }}>
              Showing <strong>{filtered.length}</strong> programs in {new Set(filtered.map(p => p.dept)).size} departments
            </p>
            <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(330px, 100%), 1fr))" }}>
              {filtered.map((prog) => {
                const Icon = prog.icon;
                return (
                  <article key={prog.id} className="card stack" style={{ gap: 14 }}>
                    <div className="row" style={{ alignItems: "flex-start" }}>
                      <span className="icon-tile" aria-hidden><Icon size={20} /></span>
                      <div className="grow">
                        <h3 style={{ fontSize: 16 }}>{prog.name}</h3>
                        <div className="xsmall muted" style={{ marginTop: 2 }}>{[prog.degree, prog.dept].filter(Boolean).join(" · ")}</div>
                      </div>
                      <span className="badge badge-neutral">{prog.level}</span>
                    </div>

                    <dl className="keep-cols" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 0, margin: 0, borderTop: "1px solid var(--c-border)", borderBottom: "1px solid var(--c-border)" }}>
                      {[["Duration", prog.duration || "-"], ["Minimum", prog.credits], ["Code", prog.degree || "-"]].map(([k, v], i) => (
                        <div key={k} style={{ padding: "10px 0", paddingLeft: i ? 12 : 0, borderLeft: i ? "1px dashed var(--c-border)" : "none" }}>
                          <dt className="stat-label" style={{ fontSize: 10 }}>{k}</dt>
                          <dd className="small strong" style={{ margin: "2px 0 0" }}>{v}</dd>
                        </div>
                      ))}
                    </dl>

                    <p className="small muted row" style={{ alignItems: "flex-start", gap: 8 }}>
                      <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden /> <span>{prog.prereq}</span>
                    </p>

                    {prog.tags.length > 0 && (
                      <div className="row-wrap" style={{ gap: 6 }}>
                        {prog.tags.map(tag => <span key={tag} className="badge badge-neutral" style={{ textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>{tag}</span>)}
                      </div>
                    )}

                    <div className="row" style={{ marginTop: "auto" }}>
                      <button type="button" className="btn btn-primary grow" onClick={() => navigate(`/student/eligibility?program=${prog.id}`)}>Check and apply</button>
                      <button type="button" className="btn" onClick={() => navigate("/student/chat", { state: { question: `Tell me about ${prog.name}` } })}>
                        <MessageSquareText size={15} aria-hidden /> Ask AI
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </StudentLayout>
  );
}
