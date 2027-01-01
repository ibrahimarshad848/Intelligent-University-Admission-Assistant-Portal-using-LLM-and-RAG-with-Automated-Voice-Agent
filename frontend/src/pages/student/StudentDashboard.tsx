import { useNavigate } from "react-router-dom";
import {
  BadgeCheck, GraduationCap, Wallet, CalendarDays, Award, FolderCheck, MessageSquareText, FileStack,
  ArrowRight, SendHorizontal, ChevronRight, CalendarClock, Lightbulb,
} from "lucide-react";
import VoiceCallButton from "../../components/VoiceCallButton";
import StudentLayout from "../../components/StudentLayout";
import { LoadError, SkeletonRows, StatusBadge, Empty } from "../../components/ui";
import { useApi, formatDate, timeAgo } from "@/lib/useApi";
import { getSession } from "@/lib/api";
import { BRAND } from "@/brand";

const cards = [
  { icon: BadgeCheck, title: "Check Eligibility", desc: "Match your marks against each program's requirements", route: "/student/eligibility", tone: "" },
  { icon: GraduationCap, title: "Explore Programs", desc: "All degree programs with entry requirements", route: "/student/programs", tone: "icon-tile-ink" },
  { icon: Wallet, title: "Fee Structure", desc: "Per credit hour, first semester and total cost", route: "/student/fees", tone: "icon-tile-green" },
  { icon: CalendarDays, title: "Admission Deadlines", desc: "Form, entry test and semester start dates", route: "/student/deadlines", tone: "icon-tile-amber" },
  { icon: Award, title: "Scholarships", desc: "Merit, need-based, Hafiz-e-Quran, sports, sibling", route: "/student/scholarships", tone: "icon-tile-gold" },
  { icon: FolderCheck, title: "Required Documents", desc: "Checklist of documents for your form", route: "/student/documents", tone: "icon-tile-ink" },
];

const suggestedQuestions = [
  "What is the fee for BS Computer Science?",
  "Am I eligible for BBA?",
  "Which scholarships are available?",
  "What documents do I need for admission?",
];

type DashboardData = {
  full_name: string | null;
  applications: { id: string; status: string; created_at: string; program: { name: string } | null }[];
  upcoming_deadlines: { id: string; title: string; event_date: string }[];
};

const trendingQ = [
  "What is the minimum percentage for engineering programs?",
  "When is the admission test?",
  "Which documents do I need to bring?",
];

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi<DashboardData | null>("/student/dashboard", null);
  const firstName = (data?.full_name ?? getSession()?.name ?? "Student").split(" ")[0];
  const latestNotices = (data?.applications ?? []).map((a) => ({
    key: a.id,
    title: a.program?.name ?? "Application",
    status: a.status === "pending" ? "submitted" : a.status,
    time: timeAgo(a.created_at),
  }));
  const deadlines = (data?.upcoming_deadlines ?? []).slice(0, 3).map((d) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const daysLeft = Math.max(0, Math.round((new Date(`${d.event_date}T00:00:00`).getTime() - today.getTime()) / 86400000));
    return { title: d.title, date: formatDate(d.event_date), daysLeft,
             tone: daysLeft <= 14 ? "var(--c-danger)" : daysLeft <= 35 ? "var(--c-warning-text)" : "var(--c-success)" };
  });

  return (
    <StudentLayout title="Dashboard">
      <div className="page">
        <section className="banner fade-up" style={{ marginBottom: 24 }}>
          <span className="eyebrow">Student dashboard</span>
          <h1 style={{ marginTop: 6 }}>Assalam-o-Alaikum, {firstName}</h1>
          <p className="muted" style={{ marginTop: 8, maxWidth: 560 }}>
            Explore programs, check your eligibility, apply and track your application at {BRAND.university}, all in one place.
          </p>
          <div className="row-wrap" style={{ marginTop: 18 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate("/student/chat")}>
              <MessageSquareText size={16} aria-hidden /> Ask the AI assistant
            </button>
            <button type="button" className="btn" onClick={() => navigate("/student/applications")}>
              <FileStack size={16} aria-hidden /> My applications
            </button>
            <VoiceCallButton />
          </div>
        </section>

        {error && <div style={{ marginBottom: 16 }}><LoadError message={error} onRetry={reload} /></div>}

        <div className="grid-3" style={{ marginBottom: 24 }}>
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button key={card.title} type="button" className="card card-link row" style={{ alignItems: "flex-start", gap: 14 }}
                onClick={() => navigate(card.route)}>
                <span className={`icon-tile ${card.tone}`} aria-hidden><Icon size={20} /></span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span className="serif strong" style={{ display: "block", fontSize: 15 }}>{card.title}</span>
                  <span className="small muted" style={{ display: "block", marginTop: 3 }}>{card.desc}</span>
                </span>
                <ChevronRight size={16} className="faint" aria-hidden style={{ marginTop: 3 }} />
              </button>
            );
          })}
        </div>

        <div className="split">
          {/* Assistant preview */}
          <section className="card card-flush">
            <div className="card-head">
              <div className="row">
                <span className="icon-tile icon-tile-solid" aria-hidden><MessageSquareText size={19} /></span>
                <div>
                  <h3 style={{ fontSize: 16 }}>AI Admissions Assistant</h3>
                  <span className="badge badge-success badge-dot" style={{ marginTop: 4 }}>Online</span>
                </div>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => navigate("/student/chat")}>Open chat <ArrowRight size={14} /></button>
            </div>
            <div className="card-body stack">
              <div className="row" style={{ alignItems: "flex-start" }}>
                <span className="avatar avatar-sm" aria-hidden>AI</span>
                <div className="card card-sunken" style={{ padding: "12px 14px", borderRadius: "4px 14px 14px 14px", maxWidth: 520 }}>
                  <p className="small" style={{ lineHeight: 1.6 }}>
                    Assalam-o-Alaikum {firstName}! I am the {BRAND.university} admissions assistant. Ask me about programs, fees, scholarships, deadlines or required documents.
                  </p>
                </div>
              </div>
              <div>
                <div className="stat-label" style={{ marginBottom: 8 }}>Try asking</div>
                <div className="row-wrap">
                  {suggestedQuestions.map((q) => (
                    <button key={q} type="button" className="chip" onClick={() => navigate("/student/chat", { state: { question: q } })}>{q}</button>
                  ))}
                </div>
              </div>
              <button type="button" className="input row" onClick={() => navigate("/student/chat")}
                style={{ cursor: "text", justifyContent: "space-between", textAlign: "left" }}>
                <span className="faint">Ask anything about admissions...</span>
                <SendHorizontal size={17} style={{ color: "var(--c-primary)" }} aria-hidden />
              </button>
              <p className="xsmall faint center">AI guidance only. Always confirm with the admissions office.</p>
            </div>
          </section>

          {/* Right column */}
          <div className="stack">
            <section className="card">
              <div className="row-between" style={{ marginBottom: 10 }}>
                <h3 className="row" style={{ fontSize: 15, gap: 8 }}><FileStack size={17} className="faint" aria-hidden /> My applications</h3>
                <span className="count">{latestNotices.length}</span>
              </div>
              {loading && !data ? <SkeletonRows rows={2} /> : latestNotices.length === 0 ? (
                <Empty icon={FileStack} title="No applications yet"
                  action={<button type="button" className="btn btn-sm btn-primary" onClick={() => navigate("/student/eligibility")}>Check eligibility</button>}>
                  Check your eligibility, then apply to a program.
                </Empty>
              ) : (
                <ul className="list">
                  {latestNotices.map((n) => (
                    <li key={n.key}>
                      <button type="button" className="list-btn" onClick={() => navigate("/student/applications")}>
                        <span className="grow">
                          <span className="small strong truncate" style={{ display: "block" }}>{n.title}</span>
                          <span className="xsmall muted">{n.time}</span>
                        </span>
                        <StatusBadge status={n.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <h3 className="row" style={{ fontSize: 15, gap: 8, marginBottom: 12 }}><CalendarClock size={17} className="faint" aria-hidden /> Important deadlines</h3>
              {loading && !data ? <SkeletonRows rows={3} /> : deadlines.length === 0 ? (
                <p className="small muted">No upcoming deadlines.</p>
              ) : (
                <div className="stack">
                  {deadlines.map((d) => (
                    <div key={d.title + d.date}>
                      <div className="row-between" style={{ gap: 8 }}>
                        <span className="small strong grow">{d.title}</span>
                        <span className="small strong nowrap" style={{ color: d.tone }}>{d.daysLeft === 0 ? "Today" : `${d.daysLeft} days`}</span>
                      </div>
                      <div className="xsmall muted" style={{ margin: "2px 0 6px" }}>{d.date}</div>
                      <div className="progress"><span style={{ width: `${Math.max(5, 100 - Math.min(100, d.daysLeft))}%`, background: d.tone }} /></div>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" className="btn btn-link small" style={{ marginTop: 12 }} onClick={() => navigate("/student/deadlines")}>
                All dates <ArrowRight size={14} />
              </button>
            </section>

            <section className="card">
              <h3 className="row" style={{ fontSize: 15, gap: 8, marginBottom: 6 }}><Lightbulb size={17} className="faint" aria-hidden /> Popular questions</h3>
              <ul className="list">
                {trendingQ.map((q, i) => (
                  <li key={q}>
                    <button type="button" className="list-btn" onClick={() => navigate("/student/chat", { state: { question: q } })}>
                      <span className="avatar avatar-sm" aria-hidden style={{ width: 24, height: 24, fontSize: 11 }}>{i + 1}</span>
                      <span className="small grow">{q}</span>
                      <ChevronRight size={14} className="faint" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
