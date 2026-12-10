import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  BadgeCheck, GraduationCap, Wallet, FolderCheck, Plus, Search, MessageSquare, PanelLeft, Mic, Square, SendHorizontal, MessagesSquare,
} from "lucide-react";
import StudentLayout from "../../components/StudentLayout";
import { initials } from "../../components/ui";
import { api, getSession } from "@/lib/api";
import { BRAND } from "@/brand";

// Markers inside a message's text: the sources line, and a failed reply.
const SRC = "\n\nSource: ";
const ERR = "Sorry, I could not answer that right now: ";

/** Message text, with the "Source:" line shown as a small footnote. */
function Bubble({ text }: { text: string }) {
  const i = text.lastIndexOf(SRC);
  if (i < 0) return <div className="bubble">{text}</div>;
  return <div className="bubble">{text.slice(0, i)}<span className="src">Source: {text.slice(i + SRC.length)}</span></div>;
}

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  time: string;
}

const suggested = [
  { icon: BadgeCheck, title: "Admission Eligibility", desc: "Minimum marks and groups for each program",
    q: "What are the eligibility requirements (minimum percentage and groups) for Indus University programs?" },
  { icon: GraduationCap, title: "Degree Programs", desc: "Programs offered and their entry requirements",
    q: "Which undergraduate programs does Indus University offer?" },
  { icon: Wallet, title: "Scholarships & Fees", desc: "Fee per credit hour and available scholarships",
    q: "What are the fees and which scholarships are available?" },
  { icon: FolderCheck, title: "Required Documents", desc: "Documents to submit with the admission form",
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
  return `${text}${SRC}${sources.map((x) => (x.page ? `${x.title} (p. ${x.page})` : x.title)).join(", ")}`;
}

function dayLabel(iso: string) {
  const d = new Date(iso); const today = new Date();
  const diff = Math.floor((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000);
  return diff === 0 ? "TODAY" : diff === 1 ? "YESTERDAY" : "PREVIOUS SESSIONS";
}

export default function AiChat() {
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
  const myInitials = initials(me?.name, "S");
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
      reply = `${ERR}${(e as Error).message}`;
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
    <StudentLayout title="AI Assistant">
      <div className="chat">
        {showSessions && <div className="chat-backdrop" onClick={() => setShowSessions(false)} aria-hidden />}
        <aside className={`chat-list${showSessions ? " open" : ""}`} aria-label="Conversations">
          <div style={{ padding: "16px 12px 10px" }} className="stack-sm">
            <button type="button" className="btn btn-primary btn-block" onClick={() => { setMessages([]); setActiveSession(null); setShowSessions(false); }}>
              <Plus size={16} aria-hidden /> New chat
            </button>
            <div className="input-group">
              <Search size={14} aria-hidden />
              <input className="input" type="search" aria-label="Search conversations" placeholder="Search conversations..."
                value={search} onChange={(e) => setSearch(e.target.value)} style={{ minHeight: 36, fontSize: 13 }} />
            </div>
          </div>
          <div className="chat-list-scroll">
            {sessions.length === 0 && <p className="xsmall muted" style={{ padding: "8px 6px" }}>{term ? "No matching conversations." : "Your past conversations will show here."}</p>}
            {sessions.map(group => (
              <div key={group.label} style={{ marginBottom: 12 }}>
                <div className="sidebar-label" style={{ padding: "6px 8px" }}>{group.label}</div>
                {group.items.map(({ id, title: item }) => (
                  <button key={id} type="button" className={`chat-conv${activeSession === id ? " active" : ""}`} onClick={() => openSession(id)} title={item}>
                    <MessageSquare size={14} aria-hidden style={{ flexShrink: 0 }} /><span>{item}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <section className="chat-main">
          <header className="chat-head">
            <button type="button" className="btn btn-sm chat-menu-btn" aria-label="Show conversations" onClick={() => setShowSessions(true)}>
              <PanelLeft size={15} aria-hidden /> Chats
            </button>
            <span className="icon-tile icon-tile-sm icon-tile-solid hide-mobile" aria-hidden><MessagesSquare size={15} /></span>
            <div className="grow">
              <div className="serif strong" style={{ fontSize: 15 }}>AI Admissions Assistant</div>
              <div className="xsmall muted truncate">Answers from {BRAND.university} information</div>
            </div>
            <span className="badge badge-success badge-dot hide-mobile">Online</span>
          </header>

          <div className="chat-scroll">
            {showWelcome ? (
              <div className="center fade-up" style={{ maxWidth: 620, margin: "clamp(8px, 6vh, 64px) auto 0" }}>
                <span className="icon-tile icon-tile-lg icon-tile-solid" aria-hidden><MessagesSquare size={24} /></span>
                <h2 style={{ marginTop: 16, fontSize: 24 }}>Welcome, {(me?.name ?? "Student").split(" ")[0]}</h2>
                <p className="muted" style={{ margin: "6px 0 24px" }}>How can I help you with your admission today?</p>
                <div className="grid-2" style={{ textAlign: "left" }}>
                  {suggested.map(sg => {
                    const Icon = sg.icon;
                    return (
                      <button key={sg.title} type="button" className="card card-link row" style={{ alignItems: "flex-start", padding: 16 }} onClick={() => send(sg.q)}>
                        <span className="icon-tile icon-tile-sm" aria-hidden><Icon size={16} /></span>
                        <span className="grow">
                          <span className="strong small" style={{ display: "block" }}>{sg.title}</span>
                          <span className="xsmall muted">{sg.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="chat-thread" aria-live="polite">
                {messages.map(msg => (
                  <div key={msg.id} className={`msg ${msg.role}${msg.role === "assistant" && msg.text.startsWith(ERR) ? " error" : ""}`}>
                    <span className={`avatar avatar-sm${msg.role === "user" ? "" : ""}`} aria-hidden
                      style={msg.role === "assistant" ? { background: "var(--c-primary)", color: "#fff", borderColor: "var(--c-primary-hover)" } : undefined}>
                      {msg.role === "assistant" ? "AI" : myInitials}
                    </span>
                    <div className="msg-body">
                      <span className="sr-only">{msg.role === "user" ? "You said:" : "Assistant:"}</span>
                      <Bubble text={msg.text} />
                      <div className="msg-time">{msg.time}</div>
                    </div>
                  </div>
                ))}
                {typing && (
                  <div className="msg assistant">
                    <span className="avatar avatar-sm" aria-hidden style={{ background: "var(--c-primary)", color: "#fff", borderColor: "var(--c-primary-hover)" }}>AI</span>
                    <div className="bubble" role="status" aria-label="Assistant is typing"><span className="typing"><span /><span /><span /></span></div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="chat-compose">
            <form className="compose-box" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
              <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKey}
                aria-label="Your question" placeholder={listening ? "Listening... speak now" : "Ask about admissions, fees, programs..."} maxLength={2000} />
              {SpeechAPI && (
                <button type="button" className={`btn btn-icon btn-ghost${listening ? " mic-on" : ""}`} onClick={toggleMic}
                  aria-pressed={listening} aria-label={listening ? "Stop voice input" : "Speak your question"}
                  title={listening ? "Listening... click to stop" : "Speak your question"}>
                  {listening ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}
                </button>
              )}
              <button type="submit" className="btn btn-primary btn-icon" disabled={!input.trim() || typing} aria-label="Send">
                <SendHorizontal size={17} />
              </button>
            </form>
            <p className="xsmall faint center" style={{ marginTop: 8 }}>AI guidance only. Always confirm with the admissions office.</p>
          </div>
        </section>
      </div>
    </StudentLayout>
  );
}
