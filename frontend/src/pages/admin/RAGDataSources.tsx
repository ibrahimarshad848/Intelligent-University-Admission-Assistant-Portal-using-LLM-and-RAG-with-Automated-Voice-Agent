import { useEffect, useRef, useState } from "react";
import { RefreshCw, Library, Puzzle, CircleCheck, CircleX, UploadCloud, Globe, FileText, Link2, Trash2, Flame } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Alert, Badge, Empty, LoadError, SkeletonRows } from "../../components/ui";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

type ApiSource = { id: string; title: string; source_type: "file" | "url"; file_path: string | null; url: string | null;
  status: string; error_message: string | null; chunk_count: number; updated_at: string };
const STATUS: Record<string, string> = { ready: "Indexed", processing: "Indexing", failed: "Failed", pending: "Pending" };

export default function RAGDataSources() {
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [url, setUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const { data, loading, error, reload } = useApi<ApiSource[]>("/admin/rag/sources", []);
  const { data: topQ } = useApi<{ question: string; count: number }[]>("/admin/top-questions", []);
  const trendingQueries = topQ.map((q) => ({ q: q.question, hits: q.count, change: "", positive: true }));
  const sources = data.map((x) => {
    const ext = x.source_type === "url" ? "URL" : (x.file_path ?? "").split(".").pop()?.toUpperCase() ?? "FILE";
    return { id: x.id, name: x.title, type: ext, size: x.source_type === "url" ? "web page" : "-", chunks: x.chunk_count,
      status: STATUS[x.status] ?? x.status, updated: formatDate(x.updated_at), isUrl: x.source_type === "url",
      error: x.error_message };
  });
  const totalChunks = sources.reduce((n, x) => n + (x.chunks || 0), 0);

  // Refresh every 5 seconds while something is still being processed.
  const busy = data.some((x) => x.status === "pending" || x.status === "processing");
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => void reload(), 5000);
    return () => clearTimeout(t);
  }, [busy, data, reload]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setMsg(null);
    for (const f of Array.from(files)) {
      if (f.size > 4 * 1024 * 1024) { setMsg({ ok: false, text: `${f.name} is larger than 4 MB.` }); continue; }
      const form = new FormData();
      form.append("file", f);
      form.append("title", f.name.replace(/\.[^.]+$/, ""));
      try {
        await api("/admin/rag/sources/file", { method: "POST", body: form });
        setMsg({ ok: true, text: `${f.name} uploaded. Processing started.` });
      } catch (e) { setMsg({ ok: false, text: `${f.name}: ${(e as Error).message}` }); }
    }
    void reload();
  };

  const addUrl = async () => {
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) { setMsg({ ok: false, text: "Enter a full web address starting with https://" }); return; }
    try {
      await api("/admin/rag/sources/url", { method: "POST", json: { title: url.trim().replace(/^https?:\/\//, "").slice(0, 60), url: url.trim() } });
      setUrl(""); setMsg({ ok: true, text: "Link added. Processing started." }); void reload();
    } catch (e) { setMsg({ ok: false, text: `${(e as Error).message}` }); }
  };

  const act = async (id: string, kind: "sync" | "delete") => {
    if (kind === "delete" && !window.confirm("Delete this source? The AI will stop using it.")) return;
    setRowBusy(id);
    try {
      if (kind === "sync") await api(`/admin/rag/sources/${id}/reprocess`, { method: "POST" });
      else await api(`/admin/rag/sources/${id}`, { method: "DELETE" });
      void reload();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setRowBusy(null);
  };

  const syncAll = async () => {
    setSyncing(true);
    // one at a time, so the free AI quota is not hit by many sources at once
    for (const x of data) { try { await api(`/admin/rag/sources/${x.id}/reprocess`, { method: "POST" }); } catch { /* shown per source */ } }
    setSyncing(false);
    setMsg({ ok: true, text: "Re-indexing started for all sources." }); void reload();
  };

  const TONE = { "Indexed": "success", "Indexing": "gold", "Failed": "danger", "Pending": "warning" } as const;

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Knowledge" title="RAG data sources"
          subtitle="Documents and web pages the AI assistant and voice agent answer from."
          actions={<button type="button" className="btn btn-primary" disabled={syncing || !data.length} onClick={() => void syncAll()}>
            <RefreshCw size={16} aria-hidden className={syncing ? "spin" : undefined} /> {syncing ? "Syncing..." : "Sync all sources"}
          </button>} />
        {msg && <div style={{ marginBottom: 16 }}><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

        <div className="grid-4" style={{ marginBottom: 20 }}>
          {[
            { label: "Total documents", value: sources.length, icon: Library, tone: "" },
            { label: "Total chunks", value: totalChunks.toLocaleString(), icon: Puzzle, tone: "icon-tile-gold" },
            { label: "Ready sources", value: sources.filter((x) => x.status === "Indexed").length, icon: CircleCheck, tone: "icon-tile-green" },
            { label: "Failed sources", value: sources.filter((x) => x.status === "Failed").length, icon: CircleX, tone: "icon-tile-ink" },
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

        <div className="split-wide">
          <div className="stack">
            <div className={`dropzone${dragging ? " over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files); }}>
              <span className="icon-tile icon-tile-lg" aria-hidden><UploadCloud size={24} /></span>
              <h3 style={{ marginTop: 10 }}>Drop files to upload</h3>
              <p className="small muted" style={{ margin: "4px 0 14px" }}>PDF, Word (.docx), TXT or Markdown, up to 4 MB each</p>
              <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt,.md" style={{ display: "none" }}
                onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
              <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}><FileText size={16} aria-hidden /> Choose files</button>
              <form className="row" style={{ marginTop: 16, width: "100%", maxWidth: 520, flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); void addUrl(); }}>
                <div className="input-group grow" style={{ minWidth: 200 }}>
                  <Link2 size={15} aria-hidden />
                  <input className="input" type="url" aria-label="Website link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste a website link (https://indus.edu.pk/...)" />
                </div>
                <button type="submit" className="btn">Add link</button>
              </form>
            </div>

            <section className="card card-flush">
              <div className="card-head"><h3>Knowledge base documents</h3>{busy && <span className="row small muted" style={{ gap: 8 }}><span className="spinner" style={{ width: 14, height: 14 }} /> Processing...</span>}</div>
              {error ? <div className="card-body"><LoadError message={error} onRetry={reload} /></div>
                : loading && !data.length ? <div className="card-body"><SkeletonRows rows={4} /></div>
                : sources.length === 0 ? <Empty icon={Library} title="No sources yet">Upload a document or add a web link so the AI can answer questions.</Empty> : (
                <div style={{ overflowX: "auto" }}>
                  <table className="table">
                    <thead><tr><th>Document</th><th>Type</th><th className="num">Chunks</th><th>Updated</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      {sources.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <div className="row" style={{ gap: 8 }}>
                              {s.isUrl ? <Globe size={16} className="faint" aria-hidden /> : <FileText size={16} className="faint" aria-hidden />}
                              <span className="small strong" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>{s.name}</span>
                            </div>
                            {s.error && s.status === "Failed" && <div className="xsmall" style={{ color: "var(--c-danger)", marginTop: 4, whiteSpace: "normal" }}>{s.error}</div>}
                          </td>
                          <td><span className="badge badge-neutral">{s.type}</span></td>
                          <td className="num small strong">{s.chunks || "-"}</td>
                          <td className="xsmall muted nowrap">{s.updated}</td>
                          <td><Badge tone={TONE[s.status as keyof typeof TONE] ?? "neutral"}>{s.status}</Badge></td>
                          <td>
                            <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                              <button type="button" className="btn btn-sm" disabled={rowBusy === s.id} onClick={() => act(s.id, "sync")}><RefreshCw size={13} /> Sync</button>
                              <button type="button" className="btn btn-sm btn-danger-outline btn-icon" disabled={rowBusy === s.id} onClick={() => act(s.id, "delete")} aria-label={`Delete ${s.name}`} title="Delete"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <aside className="card">
            <h3 className="row" style={{ gap: 8 }}><Flame size={17} className="faint" aria-hidden /> Trending queries</h3>
            <p className="xsmall muted" style={{ margin: "2px 0 10px" }}>What students ask the AI most</p>
            {trendingQueries.length === 0 ? <p className="small muted">No questions yet.</p> : (
              <ul className="list">
                {trendingQueries.map((q, i) => (
                  <li key={i} style={{ alignItems: "flex-start" }}>
                    <span className="avatar avatar-sm" style={{ width: 24, height: 24, fontSize: 11 }} aria-hidden>{i + 1}</span>
                    <span className="grow small">{q.q}<span className="xsmall muted" style={{ display: "block" }}>{q.hits} asks</span></span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </AdminLayout>
  );
}
