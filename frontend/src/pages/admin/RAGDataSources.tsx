import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";

const sources = [
  { name: "University Prospectus 2025", type: "PDF", size: "4.2 MB", chunks: 847, status: "Indexed", updated: "Jul 15, 2025", icon: "📄" },
  { name: "Admission Requirements Database", type: "CSV", size: "1.8 MB", chunks: 1243, status: "Indexed", updated: "Jul 14, 2025", icon: "📊" },
  { name: "Scholarship Policy Handbook", type: "PDF", size: "2.1 MB", chunks: 412, status: "Indexing", updated: "Jul 15, 2025", icon: "📄" },
  { name: "Fee Structure 2024-2025", type: "Excel", size: "0.9 MB", chunks: 234, status: "Indexed", updated: "Jul 10, 2025", icon: "📊" },
  { name: "HEC Regulation Guidelines", type: "PDF", size: "6.7 MB", chunks: 1890, status: "Indexed", updated: "Jul 8, 2025", icon: "📄" },
  { name: "Campus FAQ Knowledge Base", type: "JSON", size: "0.4 MB", chunks: 520, status: "Failed", updated: "Jul 13, 2025", icon: "🗃️" },
  { name: "Programme Course Outlines", type: "PDF", size: "11.2 MB", chunks: 0, status: "Pending", updated: "—", icon: "📄" },
];

const statusStyle: Record<string, { bg: string; color: string }> = {
  "Indexed": { bg: "#f0fdf4", color: "#15803d" },
  "Indexing": { bg: "#eff6ff", color: "#1d4ed8" },
  "Failed": { bg: "#fef2f2", color: "#b91c1c" },
  "Pending": { bg: "#fffbeb", color: "#92400e" },
};

const trendingQueries = [
  { q: "What are the entry requirements for Computer Science?", hits: 842, change: "+14%", positive: true },
  { q: "When is the application deadline for 2025 intake?", hits: 731, change: "+9%", positive: true },
  { q: "How do I upload supporting documents?", hits: 619, change: "+22%", positive: true },
  { q: "What scholarships are available for international students?", hits: 507, change: "+6%", positive: true },
  { q: "Can I transfer credits from another institution?", hits: 388, change: "-3%", positive: false },
];

export default function RAGDataSources() {
  const [dragging, setDragging] = useState(false);

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: 0 }}>
            RAG Data Sources
          </h1>
          <button style={{
            padding: "10px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            color: "#fff", border: "none", borderRadius: "10px",
            fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: "8px",
          }}>🔄 Sync All Sources</button>
        </div>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Manage knowledge base documents for AI retrieval-augmented generation.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total Documents", value: sources.length, icon: "📚", color: "#2563eb" },
            { label: "Total Chunks", value: "5,146", icon: "🧩", color: "#7c3aed" },
            { label: "RAG Hits Today", value: "18,340", icon: "🎯", color: "#059669" },
            { label: "Avg Response Accuracy", value: "94.2%", icon: "✅", color: "#f59e0b" },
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
              onDrop={() => setDragging(false)}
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
                Supports PDF, CSV, Excel, JSON, TXT (max 50MB)
              </div>
              <button style={{
                padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                color: "#fff", border: "none", borderRadius: "9px",
                fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
              }}>Choose Files</button>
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
                          <span style={{ background: ss.bg, color: ss.color, fontSize: "11.5px", fontWeight: 600, padding: "3px 10px", borderRadius: "20px" }}>{s.status}</span>
                        </td>
                        <td style={{ padding: "12px 14px", borderBottom: i < sources.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button style={{ padding: "4px 9px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "6px", color: "#2563eb", fontSize: "11px", cursor: "pointer" }}>Sync</button>
                            <button style={{ padding: "4px 9px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", color: "#b91c1c", fontSize: "11px", cursor: "pointer" }}>Delete</button>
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
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>{q.hits} hits</span>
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
