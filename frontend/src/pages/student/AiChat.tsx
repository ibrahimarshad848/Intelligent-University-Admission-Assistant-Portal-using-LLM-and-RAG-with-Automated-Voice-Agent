import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoSrc from "@/assets/logo.svg";
import { useLocation } from "react-router-dom";
import { api, clearSession, getSession } from "@/lib/api";

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  time: string;
}

const suggested = [
  { icon: "🎓", title: "Admission Eligibility", desc: "Minimum marks and groups for each program",
    q: "What are the eligibility requirements (minimum percentage and groups) for Indus University programs?" },
  { icon: "📚", title: "Degree Programs", desc: "Programs offered and their entry requirements",
    q: "Which undergraduate programs does Indus University offer?" },
  { icon: "💰", title: "Scholarships & Fees", desc: "Fee per credit hour and available scholarships",
    q: "What are the fees and which scholarships are available?" },
  { icon: "📋", title: "Required Documents", desc: "Documents to submit with the admission form",
    q: "Which documents do I need to submit for admission?" },
];

type SpeechRec = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const SpeechAPI: (new () => SpeechRec) | undefined =
  (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;

type HistoryRow = { conversation_id: string; role: "user" | "assistant"; content: string; created_at: string;
  sources: { title: string; page?: number | null }[] };
type ChatReply = { conversation_id: string; answer: string; sources: { title: string; page?: number | null }[] };

function withSources(text: string, sources: { title: string; page?: number | null }[] = []) {
  if (!sources.length) return text;
  return `${text}\n\n📄 Source: ${sources.map((x) => (x.page ? `${x.title} (p. ${x.page})` : x.title)).join(", ")}`;
}

function dayLabel(iso: string) {
  const d = new Date(iso); const today = new Date();
  const diff = Math.floor((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000);
  return diff === 0 ? "TODAY" : diff === 1 ? "YESTERDAY" : "PREVIOUS SESSIONS";
}

export default function AiChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [search, setSearch] = useState("");
  const [showSessions, setShowSessions] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRec | null>(null);

  // Voice input keeps listening until the student presses stop (or 3 minutes pass).
  // The browser ends a session after a pause in speech, so it is restarted automatically.
  const micOn = useRef(false);
  const micStarted = useRef(0);
  const spoken = useRef("");
  const stopMic = () => { micOn.current = false; recRef.current?.stop(); setListening(false); };
  const toggleMic = () => {
    if (!SpeechAPI) return;
    if (micOn.current) { stopMic(); return; }
    micOn.current = true;
    micStarted.current = Date.now();
    spoken.current = input.trim();
    const begin = () => {
      const rec = new SpeechAPI!();
      rec.lang = "en-PK";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript.trim();
          if (e.results[i].isFinal) spoken.current = `${spoken.current} ${t}`.trim();
          else interim += ` ${t}`;
        }
        setInput(`${spoken.current}${interim}`.trim());
      };
      rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") stopMic(); };
      rec.onend = () => {
        if (micOn.current && Date.now() - micStarted.current < 180000) {
          try { begin(); } catch { stopMic(); }
        } else stopMic();
      };
      recRef.current = rec;
      rec.start();
    };
    setListening(true);
    begin();
  };
  useEffect(() => () => { micOn.current = false; recRef.current?.stop(); }, []);
  const location = useLocation();
  const me = getSession();
  const initials = (me?.name ?? "S").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadHistory = async () => {
    try { setHistory(await api<HistoryRow[]>("/student/chat/history")); } catch { /* ignore */ }
  };

  // Conversations for the sidebar, newest first, titled by the first question.
  const convs = new Map<string, { id: string; title: string; at: string }>();
  for (const h of history) {
    const c = convs.get(h.conversation_id);
    if (!c && h.role === "user") convs.set(h.conversation_id, { id: h.conversation_id, title: h.content.slice(0, 40), at: h.created_at });
    else if (c) c.at = h.created_at;
  }
  const sessions: { label: string; items: { id: string; title: string }[] }[] = [];
  const term = search.trim().toLowerCase();
  const matching = (id: string) => !term || history.some((h) => h.conversation_id === id && h.content.toLowerCase().includes(term));
  for (const c of [...convs.values()].filter((c) => matching(c.id)).sort((x, y) => y.at.localeCompare(x.at))) {
    const label = dayLabel(c.at);
    let g = sessions.find((x) => x.label === label);
    if (!g) { g = { label, items: [] }; sessions.push(g); }
    g.items.push({ id: c.id, title: c.title });
  }

  const openSession = (id: string) => {
    setShowSessions(false);
    setActiveSession(id);
    setMessages(history.filter((h) => h.conversation_id === id).map((h, i) => ({
      id: i, role: h.role, text: h.role === "assistant" ? withSources(h.content, h.sources) : h.content,
      time: new Date(h.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    })));
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const send = async (text: string) => {
    if (!text.trim() || typing) return;
    if (micOn.current) stopMic();
    spoken.current = "";
    const userMsg: Message = { id: Date.now(), role: "user", text: text.trim(), time: "Just now" };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setTyping(true);
    let reply: string;
    try {
      const res = await api<ChatReply>("/student/chat", { method: "POST", json: { message: text.trim(), conversation_id: activeSession } });
      setActiveSession(res.conversation_id);
      reply = withSources(res.answer, res.sources);
      void loadHistory();
    } catch (e) {
      reply = `⚠️ ${(e as Error).message}`;
    }
    setTyping(false);
    setMessages(prev => [...prev, { id: Date.now() + 1, role: "assistant", text: reply, time: "Just now" }]);
  };

  useEffect(() => {
    void loadHistory();
    const q = (location.state as { question?: string } | null)?.question;
    if (q) void send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); }
  };

  const showWelcome = messages.length === 0;

  return (
    <div style={{ display: "flex", height: "100dvh", fontFamily: "'Inter', sans-serif", background: "#f0f4ff", position: "relative" }}>
      {showSessions && <div className="chat-backdrop" onClick={() => setShowSessions(false)} />}
      {/* Left sidebar */}
      <div className={`chat-sidebar${showSessions ? " open" : ""}`} style={{
        width: 240, background: "#fff", borderRight: "1px solid #e5eaf5",
        display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        {/* Logo */}
        <div
          onClick={() => navigate("/student/dashboard")}
          style={{
            padding: "18px 16px", display: "flex", alignItems: "center", gap: "8px",
            cursor: "pointer", borderBottom: "1px solid #f1f5f9",
          }}
        >
          <img src={logoSrc} alt="UniAssist" style={{ width: 28, height: 28, objectFit: "contain" }} />
          <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "16px", color: "#2563eb" }}>UniAssist</span>
        </div>

        {/* New chat */}
        <div style={{ padding: "12px 12px 8px" }}>
          <button
            onClick={() => { setMessages([]); setActiveSession(null); setShowSessions(false); }}
            style={{
              width: "100%", padding: "9px 14px",
              background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
              color: "#fff", border: "none", borderRadius: "9px",
              fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px",
              cursor: "pointer", display: "flex", alignItems: "center", gap: "6px",
              justifyContent: "center",
            }}
          >+ New Chat</button>
        </div>

        {/* Search */}
        <div style={{ padding: "4px 12px 8px" }}>
          <div style={{ position: "relative" }}>
            <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)" }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              placeholder="Search conversations..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%", padding: "7px 10px 7px 30px",
                border: "1px solid #e5eaf5", borderRadius: "8px",
                fontSize: "12px", color: "#475569", background: "#f8faff",
                outline: "none", boxSizing: "border-box", fontFamily: "'Inter', sans-serif",
              }}
            />
          </div>
        </div>

        {/* Sessions */}
        <div style={{ flex: 1, overflow: "auto", padding: "0 8px" }}>
          {sessions.map(group => (
            <div key={group.label} style={{ marginBottom: "12px" }}>
              <div style={{ fontSize: "10px", color: "#94a3b8", fontWeight: 700, letterSpacing: "0.06em", padding: "4px 8px 6px" }}>
                {group.label}
              </div>
              {group.items.map(({ id, title: item }) => (
                <button
                  key={id}
                  onClick={() => openSession(id)}
                  style={{
                    width: "100%", padding: "8px 10px", borderRadius: "8px",
                    background: activeSession === id ? "#eff6ff" : "none",
                    border: "none", cursor: "pointer", textAlign: "left",
                    display: "flex", alignItems: "center", gap: "8px",
                    color: activeSession === id ? "#2563eb" : "#475569",
                    fontSize: "12.5px", fontWeight: activeSession === id ? 500 : 400,
                    transition: "all 0.15s", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis",
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                  </svg>
                  {item}
                </button>
              ))}
            </div>
          ))}
        </div>

      </div>

      {/* Main chat area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        {/* Header */}
        <div style={{
          background: "#fff", borderBottom: "1px solid #e5eaf5",
          padding: "0 clamp(10px, 3vw, 24px)", height: 60, gap: "8px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <button type="button" className="chat-menu-btn" aria-label="Show conversations" onClick={() => setShowSessions(true)}
            style={{ background: "none", border: "1px solid #e5eaf5", borderRadius: 8, padding: "6px 9px", cursor: "pointer", color: "#2563eb", fontSize: 13, fontWeight: 600 }}>
            ☰ Chats
          </button>
          <div style={{ textAlign: "left", minWidth: 0 }}>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", color: "#1e293b" }}>
              AI Admissions Assistant
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>Answers from Indus University information</div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{
                width: 34, height: 34, borderRadius: "50%",
                background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontWeight: 700, fontSize: "12px",
              }}>{initials}</div>
              <div className="hide-mobile">
                <div style={{ fontSize: "13px", fontWeight: 600, color: "#1e293b", fontFamily: "'Poppins', sans-serif" }}>{me?.name ?? "Student"}</div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>Applicant</div>
              </div>
              <button
                onClick={() => { clearSession(); navigate("/"); }}
                title="Log out" aria-label="Log out"
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: "4px" }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflow: "auto", padding: "clamp(12px, 3vw, 24px)", display: "flex", flexDirection: "column" }}>
          {showWelcome ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{
                width: 64, height: 64, borderRadius: "16px",
                background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "28px", marginBottom: "20px",
                boxShadow: "0 8px 24px rgba(37,99,235,0.3)",
              }}>🎓</div>
              <h2 style={{
                fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px",
                color: "#1e293b", margin: "0 0 6px", textAlign: "center",
              }}>
                👋 Welcome back, <span style={{ color: "#2563eb" }}>{me?.name ?? "Student"}!</span>
              </h2>
              <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 28px" }}>How can I help you today?</p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", maxWidth: 560, width: "100%" }}>
                {suggested.map(s => (
                  <button
                    key={s.title}
                    onClick={() => send(s.q)}
                    style={{
                      background: "#fff", border: "1.5px solid #e5eaf5",
                      borderRadius: "12px", padding: "16px",
                      textAlign: "left", cursor: "pointer",
                      transition: "all 0.2s", boxShadow: "0 2px 8px rgba(37,99,235,0.04)",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563eb"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5eaf5"; e.currentTarget.style.transform = "translateY(0)"; }}
                  >
                    <div style={{ fontSize: "22px", marginBottom: "8px" }}>{s.icon}</div>
                    <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b", marginBottom: "4px" }}>{s.title}</div>
                    <div style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {messages.map(msg => (
                <div key={msg.id} style={{
                  display: "flex",
                  flexDirection: msg.role === "user" ? "row-reverse" : "row",
                  gap: "10px", alignItems: "flex-end",
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                    background: msg.role === "assistant"
                      ? "linear-gradient(135deg,#2563eb,#7c3aed)"
                      : "linear-gradient(135deg,#475569,#334155)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "14px",
                    color: "#fff", fontWeight: 700,
                  }}>
                    {msg.role === "assistant" ? "🎓" : initials[0]}
                  </div>
                  <div style={{ maxWidth: "min(70%, 640px)", minWidth: 0 }}>
                    <div style={{
                      background: msg.role === "user" ? "linear-gradient(135deg,#2563eb,#1d4ed8)" : "#fff",
                      color: msg.role === "user" ? "#fff" : "#334155",
                      border: msg.role === "user" ? "none" : "1px solid #e5eaf5",
                      borderRadius: msg.role === "user" ? "16px 16px 3px 16px" : "16px 16px 16px 3px",
                      padding: "12px 16px", fontSize: "13.5px", lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere",
                      boxShadow: msg.role === "assistant" ? "0 2px 8px rgba(37,99,235,0.05)" : "0 4px 12px rgba(37,99,235,0.25)",
                    }}>{msg.text}</div>
                    <div style={{
                      fontSize: "11px", color: "#94a3b8", marginTop: "4px",
                      textAlign: msg.role === "user" ? "right" : "left",
                    }}>{msg.time}</div>
                  </div>
                </div>
              ))}
              {typing && (
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%",
                    background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px",
                  }}>🎓</div>
                  <div style={{
                    background: "#fff", border: "1px solid #e5eaf5",
                    borderRadius: "16px 16px 16px 3px", padding: "12px 16px",
                    display: "flex", gap: "5px", alignItems: "center",
                  }}>
                    {[0, 0.2, 0.4].map((delay, i) => (
                      <span key={i} style={{
                        width: 7, height: 7, borderRadius: "50%", background: "#2563eb",
                        animation: `bounce 1s ease-in-out ${delay}s infinite`,
                        display: "inline-block",
                      }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input bar */}
        <div style={{
          background: "#fff", borderTop: "1px solid #e5eaf5",
          padding: "12px clamp(10px, 3vw, 24px)",
        }}>
          <div style={{
            display: "flex", alignItems: "center", gap: "10px",
            background: "#f8faff", border: "1.5px solid #e5eaf5",
            borderRadius: "12px", padding: "8px 8px 8px 14px",
            transition: "border-color 0.2s",
          }}
            onFocus={() => {}}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder={listening ? "Listening..." : "Ask about Indus University admissions..."}
              maxLength={2000}
              style={{
                flex: 1, minWidth: 0, background: "none", border: "none", outline: "none",
                fontSize: "14px", color: "#334155", fontFamily: "'Inter', sans-serif",
              }}
            />
            {SpeechAPI && (
              <button type="button" onClick={toggleMic} aria-label={listening ? "Stop voice input" : "Speak your question"}
                title={listening ? "Listening... click to stop" : "Speak your question"}
                style={{ background: listening ? "#fee2e2" : "none", border: "none", borderRadius: 8, cursor: "pointer", padding: "4px 6px", display: "flex" }}>
                {listening ? "⏹️" : "🎤"}
              </button>
            )}
            <button
              onClick={() => send(input)}
              disabled={!input.trim()}
              style={{
                width: 36, height: 36, borderRadius: "9px",
                background: input.trim() ? "linear-gradient(135deg,#2563eb,#1d4ed8)" : "#e5eaf5",
                border: "none", cursor: input.trim() ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s", flexShrink: 0,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={input.trim() ? "#fff" : "#94a3b8"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
          <p style={{ fontSize: "11px", color: "#94a3b8", textAlign: "center", margin: "8px 0 0" }}>
            AI guidance only — always verify with HEC and official university portals.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
