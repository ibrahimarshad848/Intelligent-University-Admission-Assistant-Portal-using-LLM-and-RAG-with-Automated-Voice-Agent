import { useNavigate } from "react-router-dom";
import VoiceCallButton from "../../components/VoiceCallButton";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi, formatDate, timeAgo } from "@/lib/useApi";
import { getSession } from "@/lib/api";

const cards = [
  {
    icon: "🎯", title: "Check Eligibility", desc: "Verify your academic profile against program requirements",
    color: "#eff6ff", border: "#bfdbfe", iconBg: "#dbeafe", route: "/student/eligibility",
  },
  {
    icon: "📚", title: "Explore Programs", desc: "All Indus University degree programs with entry requirements",
    color: "#f5f3ff", border: "#ddd6fe", iconBg: "#ede9fe", route: "/student/programs",
  },
  {
    icon: "💰", title: "Fee Structure", desc: "Per credit hour fee, first semester and total program cost",
    color: "#f0fdf4", border: "#bbf7d0", iconBg: "#dcfce7", route: "/student/fees",
  },
  {
    icon: "📅", title: "Admission Deadlines", desc: "Form, entry test and semester start dates",
    color: "#fff7ed", border: "#fed7aa", iconBg: "#ffedd5", route: "/student/deadlines",
  },
  {
    icon: "🏆", title: "Scholarships", desc: "Merit, need-based, Hafiz-e-Quran, sports and sibling discounts",
    color: "#fefce8", border: "#fde68a", iconBg: "#fef9c3", route: "/student/scholarships",
  },
  {
    icon: "📋", title: "Required Documents", desc: "Checklist of documents to bring with your form",
    color: "#f0fdfa", border: "#99f6e4", iconBg: "#ccfbf1", route: "/student/documents",
  },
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
  const { data } = useApi<DashboardData | null>("/student/dashboard", null);
  const firstName = (data?.full_name ?? getSession()?.name ?? "Student").split(" ")[0];
  const chatMessages = [{
    text: `Assalam-o-Alaikum ${firstName}! 👋 I am your Indus University AI Admissions Assistant. Ask me about programs, fees, scholarships, deadlines or required documents.`,
    time: "Just now",
  }];
  const latestNotices = (data?.applications ?? []).map((a) => ({
    key: a.id,
    title: `${a.program?.name ?? "Application"}: ${a.status === "pending" ? "submitted" : a.status.replace("_", " ")}`,
    time: timeAgo(a.created_at),
    urgent: a.status === "rejected",
  }));
  const deadlines = (data?.upcoming_deadlines ?? []).slice(0, 3).map((d) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const daysLeft = Math.max(0, Math.round((new Date(`${d.event_date}T00:00:00`).getTime() - today.getTime()) / 86400000));
    return { title: d.title, date: formatDate(d.event_date), daysLeft,
             color: daysLeft <= 14 ? "#ef4444" : daysLeft <= 35 ? "#f59e0b" : "#3b82f6" };
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
        {/* Hero welcome banner */}
        <div style={{
          background: "linear-gradient(135deg, #1d4ed8 0%, #2563eb 40%, #7c3aed 100%)",
          borderRadius: "16px", padding: "28px 32px", marginBottom: "24px",
          position: "relative", overflow: "hidden",
          boxShadow: "0 8px 32px rgba(37,99,235,0.3)",
        }}>
          <div style={{
            position: "absolute", right: -40, top: -40, width: 200, height: 200,
            borderRadius: "50%", background: "rgba(255,255,255,0.06)",
          }} />
          <div style={{
            position: "absolute", right: 60, bottom: -60, width: 150, height: 150,
            borderRadius: "50%", background: "rgba(255,255,255,0.04)",
          }} />

          <div style={{
            display: "inline-flex", alignItems: "center", gap: "6px",
            background: "rgba(255,255,255,0.15)", borderRadius: "20px",
            padding: "4px 12px", marginBottom: "12px",
          }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ade80", display: "inline-block" }} />
            <span style={{ color: "rgba(255,255,255,0.9)", fontSize: "12px", fontWeight: 500 }}>AI Assistant Online</span>
          </div>

          <h1 style={{
            fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(20px,3vw,28px)",
            color: "#fff", margin: "0 0 8px", letterSpacing: "-0.02em",
          }}>
            Welcome Back, {firstName} 👋
          </h1>
          <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "14px", margin: "0 0 20px", maxWidth: 480 }}>
            Indus University's AI admissions assistant. Explore programs, check your eligibility, apply and track your application, all in one place.
          </p>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              onClick={() => navigate("/student/chat")}
              style={{
                display: "flex", alignItems: "center", gap: "8px",
                background: "#fff", color: "#2563eb",
                border: "none", borderRadius: "10px",
                padding: "10px 20px", cursor: "pointer",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; }}
            >
              ✨ Start AI Chat
            </button>
            <button
              onClick={() => navigate("/student/applications")}
              style={{
                display: "flex", alignItems: "center", gap: "8px",
                background: "rgba(255,255,255,0.15)", color: "#fff",
                border: "1px solid rgba(255,255,255,0.3)", borderRadius: "10px",
                padding: "10px 20px", cursor: "pointer",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px",
                transition: "all 0.2s",
              }}
            >
              View Applications →
            </button>
            <VoiceCallButton style={{ border: "1.5px solid rgba(255,255,255,0.5)" }} />
          </div>
        </div>

        {/* 6 cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px", marginBottom: "24px",
        }}>
          {cards.map((card) => (
            <div
              key={card.title}
              onClick={() => navigate(card.route)}
              style={{
                background: "#fff",
                border: `1.5px solid ${card.border}`,
                borderRadius: "14px", padding: "20px 16px",
                cursor: "pointer", transition: "all 0.22s ease",
                boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(37,99,235,0.15)";
                e.currentTarget.style.borderColor = "#2563eb";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(37,99,235,0.05)";
                e.currentTarget.style.borderColor = card.border;
              }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: "10px",
                background: card.iconBg, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: "20px", marginBottom: "12px",
              }}>
                {card.icon}
              </div>
              <h3 style={{
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px",
                color: "#1e293b", margin: "0 0 6px",
              }}>{card.title}</h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: 0, lineHeight: 1.5 }}>
                {card.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom section: AI chat preview + sidebar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "20px" }}>
          {/* AI chat panel */}
          <div style={{
            background: "#fff", borderRadius: "14px",
            border: "1px solid #e5eaf5",
            boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            overflow: "hidden",
          }}>
            <div style={{
              borderBottom: "1px solid #e5eaf5", padding: "14px 20px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{
                  width: 36, height: 36, borderRadius: "50%",
                  background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px",
                }}>🎓</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "14px", color: "#1e293b", fontFamily: "'Poppins', sans-serif" }}>
                    AI Admissions Assistant
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
                    <span style={{ fontSize: "11px", color: "#22c55e", fontWeight: 500 }}>Online — ready to help</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => navigate("/student/chat")}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "#64748b", fontSize: "18px", padding: "4px",
                }}
              >···</button>
            </div>

            <div style={{ padding: "20px", minHeight: "160px" }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{ display: "flex", gap: "10px", marginBottom: "12px" }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%",
                    background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "14px", flexShrink: 0,
                  }}>🎓</div>
                  <div>
                    <div style={{
                      background: "#f8faff", border: "1px solid #e5eaf5",
                      borderRadius: "12px 12px 12px 3px",
                      padding: "10px 14px", fontSize: "13px",
                      color: "#334155", lineHeight: 1.6, maxWidth: 480,
                    }}>
                      {msg.text}
                    </div>
                    <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>{msg.time}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ padding: "12px 20px", borderTop: "1px solid #f1f5f9" }}>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
                <span style={{ fontSize: "11px", color: "#94a3b8", fontStyle: "italic" }}>Suggested</span>
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => navigate("/student/chat", { state: { question: q } })}
                    style={{
                      background: "#eff6ff", border: "1px solid #bfdbfe",
                      borderRadius: "20px", padding: "4px 10px",
                      fontSize: "11.5px", color: "#2563eb", cursor: "pointer",
                      fontFamily: "'Inter', sans-serif", fontWeight: 500,
                      transition: "all 0.15s",
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div
                onClick={() => navigate("/student/chat")}
                style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  background: "#f8faff", border: "1px solid #e5eaf5",
                  borderRadius: "10px", padding: "10px 14px", cursor: "pointer",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563eb"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5eaf5"; }}
              >
                <span style={{ fontSize: "13px", color: "#94a3b8", flex: 1 }}>
                  Ask anything about university admissions...
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              </div>
              <p style={{ fontSize: "11px", color: "#94a3b8", textAlign: "center", marginTop: "6px" }}>
                AI guidance only — always verify with HEC and official university portals.
              </p>
            </div>
          </div>

          {/* Right sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Latest notices */}
            <div style={{
              background: "#fff", borderRadius: "14px",
              border: "1px solid #e5eaf5",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
              padding: "16px",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <h4 onClick={() => navigate("/student/applications")} style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b", margin: 0, cursor: "pointer" }}>
                  🔔 My Applications
                </h4>
                <span style={{
                  background: "#2563eb", color: "#fff",
                  borderRadius: "12px", padding: "1px 7px", fontSize: "11px", fontWeight: 700,
                }}>{latestNotices.length}</span>
              </div>
              {latestNotices.length === 0 && (
                <div style={{ fontSize: "12.5px", color: "#94a3b8", padding: "6px 0" }}>
                  No applications yet. Check your eligibility and apply.
                </div>
              )}
              {latestNotices.map((n) => (
                <div key={n.key} onClick={() => navigate("/student/applications")} style={{ cursor: "pointer",
                  display: "flex", gap: "8px", alignItems: "flex-start",
                  padding: "8px 0", borderBottom: "1px solid #f1f5f9",
                }}>
                  <span style={{
                    width: 7, height: 7, borderRadius: "50%", flexShrink: 0, marginTop: 5,
                    background: n.urgent ? "#ef4444" : "#3b82f6",
                  }} />
                  <div>
                    <div style={{ fontSize: "12.5px", color: "#334155", fontWeight: 500, lineHeight: 1.4 }}>{n.title}</div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>{n.time}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Deadlines */}
            <div style={{
              background: "#fff", borderRadius: "14px",
              border: "1px solid #e5eaf5",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
              padding: "16px",
            }}>
              <h4 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b", margin: "0 0 12px" }}>
                ⏰ Important Deadlines
              </h4>
              {deadlines.length === 0 && <div style={{ fontSize: "12.5px", color: "#94a3b8" }}>No upcoming deadlines.</div>}
              {deadlines.map((d) => (
                <div key={d.title + d.date} style={{ marginBottom: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <div style={{ fontSize: "12px", color: "#334155", fontWeight: 500 }}>{d.title}</div>
                    <span style={{ fontSize: "12px", color: d.color, fontWeight: 700 }}>{d.daysLeft === 0 ? "Today" : `${d.daysLeft}d`}</span>
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "5px" }}>📅 {d.date}</div>
                  <div style={{ height: "4px", background: "#f1f5f9", borderRadius: "2px", overflow: "hidden" }}>
                    <div style={{
                      height: "100%", width: `${Math.max(5, 100 - Math.min(100, d.daysLeft))}%`,
                      background: d.color, borderRadius: "2px",
                      transition: "width 0.4s ease",
                    }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Trending questions */}
            <div style={{
              background: "#fff", borderRadius: "14px",
              border: "1px solid #e5eaf5",
              boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
              padding: "16px",
            }}>
              <h4 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b", margin: "0 0 12px" }}>
                💡 Popular Questions
              </h4>
              {trendingQ.map((q, i) => (
                <div
                  key={q}
                  onClick={() => navigate("/student/chat", { state: { question: q } })}
                  style={{
                    display: "flex", alignItems: "center", gap: "10px",
                    padding: "8px 0", borderBottom: i < trendingQ.length - 1 ? "1px solid #f1f5f9" : "none",
                    cursor: "pointer",
                  }}
                >
                  <span style={{
                    width: 22, height: 22, borderRadius: "50%",
                    background: "#eff6ff", color: "#2563eb",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "11px", fontWeight: 700, flexShrink: 0,
                  }}>{i + 1}</span>
                  <span style={{ fontSize: "12px", color: "#475569", lineHeight: 1.4, flex: 1 }}>{q}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
