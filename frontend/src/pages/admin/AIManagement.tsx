import { useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export default function AIManagement() {
  const [temp, setTemp] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(5);
  const [model, setModel] = useState("gemini");
  const [prompt, setPrompt] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [testing, setTesting] = useState(false);
  const { data: status } = useApi<{ label: string; ok: boolean; detail: string }[]>("/admin/system-status", []);

  useEffect(() => {
    api<{ system_prompt: string; temperature: number; top_k: number }>("/admin/ai-settings")
      .then((x) => { setPrompt(x.system_prompt); setTemp(Number(x.temperature)); setMaxTokens(x.top_k); })
      .catch((e) => setSaveMsg(`⚠️ ${(e as Error).message}`));
  }, []);

  const save = async () => {
    try {
      await api("/admin/ai-settings", { method: "PATCH", json: { system_prompt: prompt, temperature: temp, top_k: maxTokens } });
      setSaveMsg("✅ Saved. New chats will use these settings.");
    } catch (e) { setSaveMsg(`⚠️ ${(e as Error).message}`); }
  };

  const runTest = async () => {
    if (!testInput.trim()) return;
    setTesting(true);
    try {
      const r = await api<{ answer: string; sources: { title: string }[] }>("/admin/ai-settings/test", { method: "POST", json: { question: testInput } });
      setTestOutput(r.answer + (r.sources.length ? `\n\n📄 Sources: ${r.sources.map((x) => x.title).join(", ")}` : ""));
    } catch (e) {
      setTestOutput(`⚠️ ${(e as Error).message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          AI Chat / LLM Management
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Configure the Indus University AI assistant (Gemini) and its RAG pipeline.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "AI Model", value: "Gemini", icon: "💬", color: "#2563eb" },
            { label: "Temperature", value: String(temp), icon: "⚡", color: "#059669" },
            { label: "Chunks per Answer", value: String(maxTokens), icon: "🎯", color: "#7c3aed" },
            { label: "Monthly Cost", value: "PKR 0", icon: "🔤", color: "#f59e0b" },
          ].map(s => (
            <div key={s.label} style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e5eaf5", padding: "16px 20px" }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "24px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* LLM Config */}
          <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "24px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0f172a", margin: "0 0 20px" }}>
              🤖 LLM Configuration
            </h3>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px", letterSpacing: "0.04em" }}>
                MODEL
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                style={{
                  width: "100%", padding: "10px 12px",
                  border: "1.5px solid #e2e8f0", borderRadius: "9px",
                  fontSize: "13px", color: "#334155", background: "#f8faff",
                  outline: "none", cursor: "pointer", fontFamily: "'Inter', sans-serif",
                }}
              >
                <option value="gemini">Google Gemini (free tier, set in backend .env)</option>
              </select>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                <span>TEMPERATURE</span>
                <span style={{ color: "#2563eb", fontFamily: "'Poppins', sans-serif" }}>{temp}</span>
              </label>
              <input
                type="range" min={0} max={2} step={0.1} value={temp}
                onChange={(e) => setTemp(parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#2563eb" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8" }}>
                <span>Precise (0)</span><span>Balanced (1)</span><span>Creative (2)</span>
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                <span>CHUNKS PER ANSWER (TOP K)</span>
                <span style={{ color: "#2563eb", fontFamily: "'Poppins', sans-serif" }}>{maxTokens}</span>
              </label>
              <input
                type="range" min={1} max={20} step={1} value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "#2563eb" }}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                SYSTEM PROMPT
              </label>
              <textarea
                value={prompt} onChange={(e) => setPrompt(e.target.value)}
                rows={5}
                style={{
                  width: "100%", padding: "10px 12px",
                  border: "1.5px solid #e2e8f0", borderRadius: "9px",
                  fontSize: "12.5px", color: "#334155", background: "#f8faff",
                  outline: "none", fontFamily: "'Inter', sans-serif",
                  resize: "vertical", lineHeight: 1.6, boxSizing: "border-box",
                }}
              />
            </div>

            {saveMsg && <div style={{ fontSize: "12.5px", color: "#334155", marginBottom: "10px" }}>{saveMsg}</div>}
            <button onClick={save} style={{
              width: "100%", padding: "11px",
              background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
              color: "#fff", border: "none", borderRadius: "10px",
              fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px", cursor: "pointer",
            }}>Save Configuration</button>
          </div>

          {/* Test panel */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "24px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0f172a", margin: "0 0 16px" }}>
                🧪 Test Prompt
              </h3>
              <textarea
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Enter a test prompt to evaluate the AI response..."
                rows={4}
                style={{
                  width: "100%", padding: "10px 12px", marginBottom: "12px",
                  border: "1.5px solid #e2e8f0", borderRadius: "9px",
                  fontSize: "13px", color: "#334155", background: "#f8faff",
                  outline: "none", fontFamily: "'Inter', sans-serif",
                  resize: "vertical", lineHeight: 1.6, boxSizing: "border-box",
                }}
              />
              <button
                onClick={runTest}
                disabled={!testInput.trim() || testing}
                style={{
                  width: "100%", padding: "11px",
                  background: !testInput.trim() || testing ? "#e5eaf5" : "linear-gradient(135deg,#7c3aed,#6d28d9)",
                  color: !testInput.trim() || testing ? "#94a3b8" : "#fff",
                  border: "none", borderRadius: "10px",
                  fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px",
                  cursor: !testInput.trim() || testing ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                }}
              >
                {testing ? "⏳ Generating..." : "▶ Run Test"}
              </button>

              {testOutput && (
                <div style={{
                  marginTop: "14px", padding: "14px",
                  background: "#f8faff", border: "1px solid #e5eaf5",
                  borderRadius: "10px", fontSize: "13px", color: "#334155",
                  lineHeight: 1.6, whiteSpace: "pre-wrap", fontFamily: "monospace",
                }}>
                  {testOutput}
                </div>
              )}
            </div>

            {/* Pipeline status */}
            <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "20px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 14px" }}>
                🔗 RAG Pipeline Status
              </h3>
              {status.length === 0 && <div style={{ fontSize: "12.5px", color: "#94a3b8" }}>Checking...</div>}
              {status.map((s, i) => (
                <div key={s.label} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px",
                  padding: "8px 0", borderBottom: i < status.length - 1 ? "1px solid #f1f5f9" : "none",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "14px" }}>{s.ok ? "✅" : "⚠️"}</span>
                    <span style={{ fontSize: "13px", color: "#334155" }}>{s.label}</span>
                  </div>
                  <span style={{ fontSize: "12px", color: s.ok ? "#22c55e" : "#d97706", fontWeight: 600 }}>● {s.detail}</span>
                </div>
              ))}
              <p style={{ fontSize: "11.5px", color: "#94a3b8", margin: "10px 0 0" }}>
                How an answer is made: the question is turned into a vector, the closest knowledge chunks are found, and Gemini answers only from them.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
