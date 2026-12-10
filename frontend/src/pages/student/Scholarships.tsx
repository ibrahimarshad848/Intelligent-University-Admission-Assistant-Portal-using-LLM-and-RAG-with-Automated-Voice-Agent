import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Award, Target, BadgePercent, HandHeart, MessageSquareText, BadgeCheck, Info } from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { PageHeader, Empty, LoadError, SkeletonRows, Alert } from "../../components/ui";
import { useApi } from "@/lib/useApi";

type ApiScholarship = { id: string; name: string; criteria: string; amount: number | null;
  coverage_percentage: number | null; description: string | null };

function typeOf(x: ApiScholarship) {
  const t = `${x.name} ${x.criteria}`.toLowerCase();
  if (/need|financ|zakat/.test(t)) return "Need-Based";
  if (/sport|hafiz|quran/.test(t)) return "Special";
  if (/early|sibling|discount|loyalty/.test(t)) return "Discount";
  return "Merit";
}

function toCard(x: ApiScholarship) {
  const type = typeOf(x);
  const coverage = Number(x.coverage_percentage ?? 0);
  return {
    id: x.id, name: x.name, org: "Indus University", type, match: coverage, level: "Undergraduate",
    amount: x.amount ? `PKR ${Number(x.amount).toLocaleString("en-PK")}` : coverage ? `Up to ${coverage}% waiver` : "See criteria",
    coverage, coverageLabel: coverage ? `Up to ${coverage}% of tuition` : "Varies",
    gpa: x.criteria, major: x.description ?? "", tags: [type.toUpperCase(), "Open"],
    deadline: "See deadlines", applicants: 0, urgent: false, urgent2: false,
  };
}

const filters = ["All", "Merit", "Need-Based", "Special", "Discount"];

const typeTone = { "Merit": "gold", "Need-Based": "success", "Special": "primary", "Discount": "neutral" } as const;

export default function Scholarships() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("All");
  const { data, loading, error, reload } = useApi<ApiScholarship[]>("/scholarships", []);
  const scholarships = data.map(toCard);

  const filtered = scholarships.filter(s =>
    activeFilter === "All" || s.type === activeFilter
  );

  return (
    <StudentLayout title="Scholarships">
      <div className="page">
        <PageHeader eyebrow="University info" title="Scholarships and fee waivers"
          subtitle="Scholarships, discounts and fee waivers offered by the university." />

        <div className="grid-4" style={{ marginBottom: 24 }}>
          {[
            { label: "Available", value: scholarships.length, sub: "Scholarships in total", icon: Award, tone: "icon-tile-gold" },
            { label: "Merit", value: scholarships.filter((x) => x.type === "Merit").length, sub: "Based on marks", icon: Target, tone: "" },
            { label: "Discounts and special", value: scholarships.filter((x) => x.type === "Discount" || x.type === "Special").length, sub: "Early bird, sibling, sports, Hafiz", icon: BadgePercent, tone: "icon-tile-ink" },
            { label: "Need-based", value: scholarships.filter((x) => x.type === "Need-Based").length, sub: "For financial need", icon: HandHeart, tone: "icon-tile-green" },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ alignItems: "flex-start" }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={18} /></span>
                <div className="stat">
                  <span className="stat-label">{s.label}</span>
                  <span className="stat-value" style={{ fontSize: 24 }}>{s.value}</span>
                  <span className="stat-note">{s.sub}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="split">
          <div>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <div className="segmented segmented-fit" role="tablist" aria-label="Filter scholarships">
                {filters.map(f => (
                  <button key={f} type="button" role="tab" aria-selected={activeFilter === f} onClick={() => setActiveFilter(f)}>{f}</button>
                ))}
              </div>
              {!loading && !error && <span className="small muted">{filtered.length} found</span>}
            </div>

            {error ? <LoadError message={error} onRetry={reload} /> : loading && !data.length ? (
              <div className="grid-2">{[0, 1].map((i) => <div key={i} className="card"><SkeletonRows rows={5} /></div>)}</div>
            ) : filtered.length === 0 ? (
              <div className="card"><Empty icon={Award} title="No scholarships here">
                {scholarships.length ? "Try another filter." : "Scholarships have not been added yet."}
              </Empty></div>
            ) : (
              <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))" }}>
                {filtered.map(s => (
                  <article key={s.id} className="card card-accent-gold stack" style={{ gap: 12 }}>
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <span className={`badge badge-${typeTone[s.type as keyof typeof typeTone] ?? "neutral"}`}>{s.type}</span>
                      <span className="seal" aria-hidden>{s.match ? `${s.match}%` : <Award size={18} />}</span>
                    </div>
                    <div>
                      <h3 style={{ fontSize: 16 }}>{s.name}</h3>
                      <p className="xsmall muted" style={{ marginTop: 2 }}>{s.org} · {s.level}</p>
                    </div>
                    <div>
                      <div className="row-between small" style={{ marginBottom: 6 }}>
                        <span className="muted">Coverage</span><span className="strong">{s.coverageLabel}</span>
                      </div>
                      <div className="progress"><span style={{ width: `${s.coverage}%`, background: "var(--c-gold)" }} /></div>
                    </div>
                    <dl className="dl small">
                      <dt>Amount</dt><dd>{s.amount}</dd>
                      <dt>Who can get it</dt><dd style={{ fontWeight: 500 }}>{s.gpa}</dd>
                    </dl>
                    {s.major && <p className="xsmall muted row" style={{ alignItems: "flex-start", gap: 6 }}><Info size={13} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />{s.major}</p>}
                    <div className="row" style={{ marginTop: "auto", flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-primary btn-sm grow" onClick={() => navigate("/student/chat", { state: { question: `How do I apply for the ${s.name} and what are its conditions?` } })}>
                        <MessageSquareText size={14} aria-hidden /> Ask AI how to apply
                      </button>
                      <button type="button" className="btn btn-sm grow" onClick={() => navigate("/student/eligibility")}>
                        <BadgeCheck size={14} aria-hidden /> My eligibility
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="stack">
            <div className="card card-accent">
              <h3 style={{ fontSize: 16, marginBottom: 10 }}>How to apply</h3>
              <ol className="steps">
                <li>Get the scholarship form from the Information Desk at the campus.</li>
                <li>Attach your result and other proof (income papers for need-based).</li>
                <li>Submit it at least one month before the last fee date.</li>
                <li>Most awards need a GPA of 3.5 to 3.75 to continue next semester.</li>
              </ol>
              <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 14 }}
                onClick={() => navigate("/student/chat", { state: { question: "Which scholarships can I get and how do I apply?" } })}>
                <MessageSquareText size={16} aria-hidden /> Ask the AI assistant
              </button>
            </div>
            <Alert tone="warning">Amounts are the maximum allowed by university policy. The final award is decided by the scholarship committee.</Alert>
          </aside>
        </div>
      </div>
    </StudentLayout>
  );
}
