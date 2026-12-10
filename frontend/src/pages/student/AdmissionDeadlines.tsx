import { CalendarDays, CalendarClock, CalendarCheck2, Hourglass, Info } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Empty, LoadError, SkeletonRows, Badge } from "../../components/ui";
import { useApi, formatDate } from "@/lib/useApi";

type ApiDeadline = { id: string; title: string; event_date: string; description: string | null; program: { name: string } | null };

function typeOf(title: string) {
  const t = title.toLowerCase();
  if (/test|exam|interview/.test(t)) return "Entry Test";
  if (/scholar/.test(t)) return "Scholarship";
  return "Application";
}

function groupByMonth(rows: ApiDeadline[]) {
  const out: { month: string; items: { title: string; date: string; daysLeft: number; type: string; status: string; mon: string; day: number; desc: string | null }[] }[] = [];
  for (const r of rows) {
    const [y, m, dd] = r.event_date.slice(0, 10).split("-").map(Number);
    const d = new Date(y, m - 1, dd);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const month = d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
    // whole calendar days, so "today" is 0 and not a fraction
    const daysLeft = Math.round((d.getTime() - today.getTime()) / 86400000);
    const status = daysLeft < 0 ? "Passed" : daysLeft <= 7 ? "This Week" : daysLeft <= 30 ? "This Month" : "Later";
    const title = r.program ? `${r.title} (${r.program.name})` : r.title;
    let g = out.find((x) => x.month === month);
    if (!g) { g = { month, items: [] }; out.push(g); }
    g.items.push({ title, date: formatDate(r.event_date), daysLeft, type: typeOf(r.title), status,
      mon: d.toLocaleDateString("en-GB", { month: "short" }), day: dd, desc: r.description });
  }
  return out;
}

const statusTone = { "Passed": "neutral", "This Week": "danger", "This Month": "warning", "Later": "success" } as const;

export default function AdmissionDeadlines() {
  const { data, loading, error, reload } = useApi<ApiDeadline[]>("/deadlines?upcoming_only=false", []);
  const deadlines = groupByMonth(data);
  const all = deadlines.flatMap((g) => g.items);

  return (
    <StudentLayout title="Deadlines">
      <div className="page page-narrow">
        <PageHeader eyebrow="University info" title="Admission deadlines"
          subtitle="All important admission dates announced by the university, with the days left for each." />

        <div className="grid-4" style={{ marginBottom: 24 }}>
          {[
            { label: "Total dates", value: all.length, icon: CalendarDays, tone: "" },
            { label: "This week", value: all.filter((x) => x.status === "This Week").length, icon: Hourglass, tone: "icon-tile-amber" },
            { label: "Coming up", value: all.filter((x) => x.daysLeft > 7).length, icon: CalendarClock, tone: "icon-tile-green" },
            { label: "Passed", value: all.filter((x) => x.daysLeft < 0).length, icon: CalendarCheck2, tone: "icon-tile-ink" },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ padding: 16 }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={18} /></span>
                <div className="stat"><span className="stat-value" style={{ fontSize: 22 }}>{s.value}</span><span className="stat-label" style={{ fontSize: 10 }}>{s.label}</span></div>
              </div>
            );
          })}
        </div>

        {error ? <LoadError message={error} onRetry={reload} /> : loading && !data.length ? (
          <div className="card"><SkeletonRows rows={5} height={22} /></div>
        ) : deadlines.length === 0 ? (
          <div className="card"><Empty icon={CalendarDays} title="No dates yet">No deadlines have been announced yet.</Empty></div>
        ) : deadlines.map((month) => (
          <section key={month.month} style={{ marginBottom: 24 }}>
            <h2 className="row" style={{ fontSize: 16, marginBottom: 10, gap: 10 }}>
              <span style={{ width: 4, height: 18, background: "var(--c-primary)", borderRadius: 2 }} aria-hidden />{month.month}
            </h2>
            <div className="card card-flush">
              <ul className="list" style={{ padding: "0 20px" }}>
                {month.items.map((item) => (
                  <li key={item.title + item.date} style={{ padding: "14px 0", alignItems: "center", flexWrap: "wrap" }}>
                    <span className={`cal-leaf${item.daysLeft < 0 ? " past" : ""}`} aria-hidden>
                      <span className="m">{item.mon}</span><span className="d">{item.day}</span>
                    </span>
                    <div className="grow" style={{ minWidth: 160 }}>
                      <div className="strong" style={{ fontSize: 15 }}>{item.title}</div>
                      <div className="row-wrap" style={{ marginTop: 4 }}>
                        <span className="xsmall muted">{item.date} · {item.type}</span>
                        <Badge tone={statusTone[item.status as keyof typeof statusTone] ?? "neutral"}>{item.status}</Badge>
                      </div>
                      {item.desc && <p className="small muted" style={{ marginTop: 6 }}>{item.desc}</p>}
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div className="serif" style={{ fontWeight: 700, fontSize: 20, color: item.daysLeft < 0 ? "var(--c-text-3)" : item.daysLeft <= 7 ? "var(--c-primary)" : "var(--c-text)" }}>
                        {item.daysLeft < 0 ? "-" : item.daysLeft === 0 ? "Today" : item.daysLeft}
                      </div>
                      <div className="xsmall muted">{item.daysLeft < 0 ? "passed" : item.daysLeft === 0 ? "" : item.daysLeft === 1 ? "day left" : "days left"}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        <div className="alert alert-info"><Info size={16} aria-hidden /><span>Dates are announced by the admissions office. All times are in PKT (Pakistan Standard Time).</span></div>
      </div>
    </StudentLayout>
  );
}
