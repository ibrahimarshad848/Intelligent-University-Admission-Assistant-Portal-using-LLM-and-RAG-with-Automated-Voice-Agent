import { useEffect, useRef, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

type ApiSource = { id: string; title: string; source_type: "file" | "url"; file_path: string | null; url: string | null;
  status: string; error_message: string | null; chunk_count: number; updated_at: string };
const STATUS: Record<string, string> = { ready: "Indexed", processing: "Indexing", failed: "Failed", pending: "Pending" };

const statusStyle: Record<string, { bg: string; color: string }> = {
  "Indexed": { bg: "#f0fdf4", color: "#15803d" },
  "Indexing": { bg: "#eff6ff", color: "#1d4ed8" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
  "Pending": { bg: "#fffbeb", color: "#92400e" },
};

export default function RAGDataSources() {
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { data, reload } = useApi<ApiSource[]>("/admin/rag/sources", []);
  const { data: topQ } = useApi<{ question: string; count: number }[]>("/admin/top-questions", []);
  const trendingQueries = topQ.map((q) => ({ q: q.question, hits: q.count, change: "", positive: true }));
  const sources = data.map((x) => {
    const ext = x.source_type === "url" ? "URL" : (x.file_path ?? "").split(".").pop()?.toUpperCase() ?? "FILE";
    return { id: x.id, name: x.title, type: ext, size: x.source_type === "url" ? "web page" : "-", chunks: x.chunk_count,
      status: STATUS[x.status] ?? x.status, updated: formatDate(x.updated_at), icon: x.source_type === "url" ? "🌐" : "📄",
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
      if (f.size > 4 * 1024 * 1024) { setMsg(`⚠️ ${f.name} is larger than 4 MB.`); continue; }
      const form = new FormData();
      form.append("file", f);
      form.append("title", f.name.replace(/\.[^.]+$/, ""));
      try {
        await api("/admin/rag/sources/file", { method: "POST", body: form });
        setMsg(`✅ ${f.name} uploaded. Processing started.`);
      } catch (e) { setMsg(`⚠️ ${f.name}: ${(e as Error).message}`); }
    }
    void reload();
  };

  const addUrl = async () => {
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) { setMsg("⚠️ Enter a full web address starting with https://"); return; }
    try {
      await api("/admin/rag/sources/url", { method: "POST", json: { title: url.trim().replace(/^https?:\/\//, "").slice(0, 60), url: url.trim() } });
      setUrl(""); setMsg("✅ Link added. Processing started."); void reload();
    } catch (e) { setMsg(`⚠️ ${(e as Error).message}`); }
  };

  const act = async (id: string, kind: "sync" | "delete") => {
    if (kind === "delete" && !window.confirm("Delete this source? The AI will stop using it.")) return;
    try {
      if (kind === "sync") await api(`/admin/rag/sources/${id}/reprocess`, { method: "POST" });
      else await api(`/admin/rag/sources/${id}`, { method: "DELETE" });
      void reload();
    } catch (e) { setMsg(`⚠️ ${(e as Error).message}`); }
  };

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: 0 }}>
            RAG Data Sources
          </h1>
          <button onClick={async () => {
            // one at a time, so the free AI quota is not hit by many sources at once
            for (const x of data) { try { await api(`/admin/rag/sources/${x.id}/reprocess`, { method: "POST" }); } catch { /* shown per source */ } }
            setMsg("✅ Re-indexing started for all sources."); void reload();
          }} style={{
            padding: "10px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "10px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: "8px",
          }}>🔄 Sync All Sources</button>
        </div>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Manage knowledge base documents for AI retrieval-augmented generation.
        </p>
        {msg && <div style={{ background: "#f8faff", border: "1px solid #bfdbfe", borderRadius: "10px", padding: "10px 14px", fontSize: "13px", color: "#334155", marginBottom: "16px" }}>{msg}</div>}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Documents", value: sources.length, icon: "📚", color: "#2563eb" },
            { label: "Total Chunks", value: totalChunks.toLocaleString(), icon: "🧩", color: "#7c3aed" },
            { label: "Ready Sources", value: sources.filter((x) => x.status === "Indexed").length, icon: "🎯", color: "#059669" },
            { label: "Failed Sources", value: sources.filter((x) => x.status === "Failed").length, icon: "✅", color: "#f59e0b" },
          ].map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "16px 20px",
            }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "24px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "20px" }}>
          <div>
            {/* Upload zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files); }}
              style={{
                background: dragging ? "#eff6ff" : "#f8faff",
                border: `2px dashed ${dragging ? "#2563eb" : "#bfdbfe"}`,
                borderRadius: "14px", padding: "28px",
                textAlign: "center", marginBottom: "16px",
                transition: "all 0.2s",
              }}
            >
              <div style={{ fontSize: "36px", marginBottom: "10px" }}>☁️</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#1e293b", marginBottom: "6px" }}>
                Drop files to upload
              </div>
              <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "14px" }}>
                Supports PDF, Word (.docx), TXT, Markdown (max 4 MB each)
              </div>
              <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt,.md" style={{ display: "none" }}
                onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
              <button onClick={() => fileRef.current?.click()} style={{
                padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                color: "#fff", border: "none", borderRadius: "9px",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
              }}>Choose Files</button>
              <div style={{ display: "flex", gap: "8px", marginTop: "14px", justifyContent: "center" }}>
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste a website link (https://indus.edu.pk/...)"
                  style={{ flex: 1, maxWidth: 380, padding: "8px 12px", border: "1px solid #bfdbfe", borderRadius: "8px", fontSize: "13px" }} />
                <button onClick={addUrl} style={{ padding: "8px 14px", background: "#fff", border: "1px solid #2563eb",
                  color: "#2563eb", borderRadius: "8px", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Add Link</button>
              </div>
            </div>

            {/* Table */}
            <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9" }}>
                <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: 0 }}>
                  Knowledge Base Documents
                </h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8faff" }}>
                    {["Document", "Type", "Size", "Chunks", "Last Updated", "Status", "Actions"].map(h => (
                      <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: "11px", fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em", borderBottom: "1px solid #e5eaf5" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sources.map((s, i) => {
                    const ss = statusStyle[s.status] || { bg: "#f8faff", color: "#475569" };
                    return (
                      <tr key={s.name}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                      >
                        <td style={{ padding: "12px 14px", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "18px" }}>{s.icon}</span>
                            <span style={{ fontSize: "13px", fontWeight: 500, color: "#1e293b" }}>{s.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: "12px", color: "#64748b", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>{s.type}</td>
                        <td style={{ padding: "12px 14px", fontSize: "12px", color: "#64748b", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>{s.size}</td>
                        <td style={{ padding: "12px 14px", fontSize: "12px", fontWeight: 600, color: "#334155", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>{s.chunks || "—"}</td>
                        <td style={{ padding: "12px 14px", fontSize: "12px", color: "#64748b", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>{s.updated}</td>
                        <td style={{ padding: "12px 14px", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                          <span title={s.error ?? ""} style={{ background: ss.bg, color: ss.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{s.status}</span>
                        </td>
                        <td style={{ padding: "12px 14px", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button onClick={() => act(s.id, "sync")} style={{ padding: "4px 9px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "6px", color: "#2563eb", fontSize: "11px", cursor: "pointer" }}>Sync</button>
                            <button onClick={() => act(s.id, "delete")} style={{ padding: "4px 9px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", color: "#b91c1c", fontSize: "11px", cursor: "pointer" }}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: trending */}
          <div>
            <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "20px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 4px" }}>
                🔥 Trending Queries
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>Top queries from AI knowledge base</p>
              {trendingQueries.map((q, i) => (
                <div key={i} style={{ padding: "10px 0", borderBottom: i < trendingQueries.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: "50%",
                      background: "#eff6ff", color: "#2563eb",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "11px", fontWeight: 700, flexShrink: 0,
                    }}>{i + 1}</span>
                    <span style={{ fontSize: "12.5px", color: "#334155", lineHeight: 1.4, flex: 1 }}>{q.q}</span>
                  </div>
                  <div style={{ display: "flex", gap: "10px", paddingLeft: "30px" }}>
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>{q.hits} asks</span>
                    <span style={{ fontSize: "11px", color: q.positive ? "#22c55e" : "#ef4444", fontWeight: 600 }}>{q.change}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
