import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";

export default function AIManagement() {
  const [temp, setTemp] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [model, setModel] = useState("gpt-4o-mini");
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [testing, setTesting] = useState(false);

  const runTest = () => {
    if (!testInput.trim()) return;
    setTesting(true);
    setTimeout(() => {
      setTestOutput(`[UniAssist AI Response]\n\nThank you for your query about "${testInput}".\n\nBased on the RAG knowledge base, here is the relevant information:\n\n• Entry requirements vary by program\n• Applications are open for 2025 intake\n• Contact admissions@uniassist.edu for specific inquiries\n\nIs there anything else I can help you with?`);
      setTesting(false);
    }, 1500);
  };

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          AI Chat / LLM Management
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Configure and monitor the UniAssist AI language model and RAG pipeline.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total AI Queries", value: "24,816", icon: "💬", color: "#2563eb" },
            { label: "Avg Response Time", value: "1.2s", icon: "⚡", color: "#059669" },
            { label: "RAG Accuracy", value: "94.2%", icon: "🎯", color: "#7c3aed" },
            { label: "Tokens Used Today", value: "2.4M", icon: "🔤", color: "#f59e0b" },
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
                <option value="gpt-4o-mini">GPT-4o Mini (Fast · Economical)</option>
                <option value="gpt-4o">GPT-4o (Powerful · Accurate)</option>
                <option value="gemini-flash-lite">Gemini Flash Lite (Fast)</option>
                <option value="gemini-flash">Gemini Flash (Balanced)</option>
                <option value="llama-3.1-70b">Llama 3.1 70B (Open Source)</option>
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
                <span>MAX TOKENS</span>
                <span style={{ color: "#2563eb", fontFamily: "'Poppins', sans-serif" }}>{maxTokens.toLocaleString()}</span>
              </label>
              <input
                type="range" min={256} max={8192} step={256} value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "#2563eb" }}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
                SYSTEM PROMPT
              </label>
              <textarea
                defaultValue="You are UniAssist, an intelligent university admissions assistant. Help students with program information, eligibility, scholarships, and admission deadlines. Always be accurate, helpful, and professional. Use the RAG knowledge base to provide accurate, institution-specific answers."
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

            <button style={{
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
              {[
                { step: "Query Understanding", status: "Active", ok: true },
                { step: "Vector Search", status: "Active", ok: true },
                { step: "Context Retrieval", status: "Active", ok: true },
                { step: "LLM Generation", status: "Active", ok: true },
                { step: "Response Validation", status: "Active", ok: true },
              ].map((s, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "8px 0", borderBottom: i < 4 ? "1px solid #f1f5f9" : "none",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "14px" }}>✅</span>
                    <span style={{ fontSize: "13px", color: "#334155" }}>{s.step}</span>
                  </div>
                  <span style={{ fontSize: "12px", color: "#22c55e", fontWeight: 600 }}>● {s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
