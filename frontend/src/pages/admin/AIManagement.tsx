import { useEffect, useState } from "react";
import { Bot, Thermometer, Layers, Wallet, FlaskConical, Play, Save, CircleCheck, TriangleAlert, Workflow } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Alert } from "../../components/ui";
import { BRAND } from "@/brand";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export default function AIManagement() {
  const [temp, setTemp] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(5);
  const [prompt, setPrompt] = useState("");
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState<{ ok: boolean; answer: string; sources: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const { data: status } = useApi<{ label: string; ok: boolean; detail: string }[]>("/admin/system-status", []);

  useEffect(() => {
    api<{ system_prompt: string; temperature: number; top_k: number }>("/admin/ai-settings")
      .then((x) => { setPrompt(x.system_prompt); setTemp(Number(x.temperature)); setMaxTokens(x.top_k); })
      .catch((e) => setSaveMsg({ ok: false, text: (e as Error).message }));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api("/admin/ai-settings", { method: "PATCH", json: { system_prompt: prompt, temperature: temp, top_k: maxTokens } });
      setSaveMsg({ ok: true, text: "Saved. New chats will use these settings." });
    } catch (e) { setSaveMsg({ ok: false, text: (e as Error).message }); }
    setSaving(false);
  };

  const runTest = async () => {
    if (!testInput.trim()) return;
    setTesting(true);
    try {
      const r = await api<{ answer: string; sources: { title: string }[] }>("/admin/ai-settings/test", { method: "POST", json: { question: testInput } });
      setTestOutput({ ok: true, answer: r.answer, sources: r.sources.map((x) => x.title).join(", ") });
    } catch (e) {
      setTestOutput({ ok: false, answer: (e as Error).message, sources: "" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Knowledge" title="AI chat and LLM settings"
          subtitle={`Configure the ${BRAND.university} AI assistant (Gemini) and its RAG pipeline.`} />

        <div className="grid-4" style={{ marginBottom: 20 }}>
          {[
            { label: "AI model", value: "Gemini", icon: Bot, tone: "" },
            { label: "Temperature", value: String(temp), icon: Thermometer, tone: "icon-tile-amber" },
            { label: "Chunks per answer", value: String(maxTokens), icon: Layers, tone: "icon-tile-gold" },
            { label: "Monthly cost", value: "PKR 0", icon: Wallet, tone: "icon-tile-green" },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ alignItems: "flex-start" }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={18} /></span>
                <div className="stat"><span className="stat-label">{s.label}</span><span className="stat-value">{s.value}</span></div>
              </div>
            );
          })}
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <form className="card stack" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <h3 className="row" style={{ gap: 10 }}><span className="icon-tile icon-tile-sm" aria-hidden><Bot size={16} /></span> LLM configuration</h3>

            <div className="field">
              <label className="label" htmlFor="ai-model">Model</label>
              <select id="ai-model" className="select" value="gemini" disabled>
                <option value="gemini">Google Gemini (free tier, set in backend .env)</option>
              </select>
            </div>

            <div className="field">
              <label className="label row-between" htmlFor="ai-temp"><span>Temperature</span><span className="badge badge-primary">{temp}</span></label>
              <input id="ai-temp" type="range" className="range" min={0} max={2} step={0.1} value={temp} onChange={(e) => setTemp(parseFloat(e.target.value))} />
              <div className="row-between xsmall muted"><span>Precise (0)</span><span>Balanced (1)</span><span>Creative (2)</span></div>
            </div>

            <div className="field">
              <label className="label row-between" htmlFor="ai-topk"><span>Chunks per answer (top K)</span><span className="badge badge-primary">{maxTokens}</span></label>
              <input id="ai-topk" type="range" className="range" min={1} max={20} step={1} value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value))} />
            </div>

            <div className="field">
              <label className="label" htmlFor="ai-prompt">System prompt</label>
              <textarea id="ai-prompt" className="textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={7} />
            </div>

            {saveMsg && <Alert tone={saveMsg.ok ? "success" : "error"}>{saveMsg.text}</Alert>}
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}><Save size={16} aria-hidden /> {saving ? "Saving..." : "Save configuration"}</button>
          </form>

          <div className="stack">
            <form className="card stack" noValidate onSubmit={(e) => { e.preventDefault(); void runTest(); }}>
              <h3 className="row" style={{ gap: 10 }}><span className="icon-tile icon-tile-sm icon-tile-gold" aria-hidden><FlaskConical size={16} /></span> Test a question</h3>
              <div className="field">
                <label className="sr-only" htmlFor="ai-test">Test question</label>
                <textarea id="ai-test" className="textarea" value={testInput} onChange={(e) => setTestInput(e.target.value)} rows={4}
                  placeholder="e.g. What is the fee for BS Computer Science?" />
              </div>
              <button type="submit" className="btn btn-dark btn-block" disabled={!testInput.trim() || testing}>
                {testing ? <><span className="spinner" style={{ width: 14, height: 14, borderColor: "rgba(255,255,255,0.35)", borderTopColor: "#fff" }} /> Generating...</> : <><Play size={15} aria-hidden /> Run test</>}
              </button>
              {testOutput && (testOutput.ok ? (
                <div className="card card-sunken" style={{ padding: 14 }}>
                  <p className="small" style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>{testOutput.answer}</p>
                  {testOutput.sources && <p className="xsmall muted" style={{ marginTop: 10, paddingTop: 8, borderTop: "1px dashed var(--c-border-strong)" }}>Sources: {testOutput.sources}</p>}
                </div>
              ) : <Alert tone="error">{testOutput.answer}</Alert>)}
            </form>

            <section className="card">
              <h3 className="row" style={{ gap: 10, marginBottom: 8 }}><span className="icon-tile icon-tile-sm icon-tile-ink" aria-hidden><Workflow size={16} /></span> RAG pipeline status</h3>
              {status.length === 0 && <p className="small muted">Checking...</p>}
              <ul className="list">
                {status.map((s) => (
                  <li key={s.label}>
                    {s.ok ? <CircleCheck size={17} style={{ color: "var(--c-success)", flexShrink: 0 }} aria-label="OK" /> : <TriangleAlert size={17} style={{ color: "var(--c-warning)", flexShrink: 0 }} aria-label="Needs attention" />}
                    <span className="small grow">{s.label}</span>
                    <span className="xsmall strong" style={{ color: s.ok ? "var(--c-success)" : "var(--c-warning-text)", textAlign: "right" }}>{s.detail}</span>
                  </li>
                ))}
              </ul>
              <p className="xsmall muted" style={{ marginTop: 10 }}>
                How an answer is made: the question is turned into a vector, the closest knowledge chunks are found, and Gemini answers only from them.
              </p>
            </section>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
