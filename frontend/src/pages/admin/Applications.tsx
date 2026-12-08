import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

type Academics = { highest_education: string; inter_group: string | null; inter_percentage: number | null; matric_percentage: number | null };
type ApiApp = { id: string; status: string; admin_remarks: string | null; created_at: string;
  student: { full_name: string | null; email: string; phone: string | null; cnic: string | null; academics: Academics | Academics[] | null } | null;
  program: { name: string; department: string; min_percentage: number } | null;
  documents: { id: string; file_name: string }[];
  eligibility: { eligible: boolean; reasons: string[] } | null;
  required_documents: number };

const acadOf = (a: ApiApp): Academics | null => {
  const x = a.student?.academics;
  return Array.isArray(x) ? x[0] ?? null : x ?? null;
};

const LABEL: Record<string, string> = { pending: "Pending", under_review: "Under Review", approved: "Accepted", rejected: "Rejected" };

function ReviewPanel({ app, onClose, onSaved }: { app: ApiApp; onClose: () => void; onSaved: () => void }) {
  const [remarks, setRemarks] = useState(app.admin_remarks ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const save = async (status: string) => {
    try {
      await api(`/admin/applications/${app.id}`, { method: "PATCH", json: { status, admin_remarks: remarks || null } });
      onSaved();
      onClose();
    } catch (e) { setMsg((e as Error).message); }
  };
  const openDoc = async (id: string) => {
    try {
      const r = await api<{ url: string }>(`/admin/documents/${id}/link`);
      window.open(r.url, "_blank", "noopener");
    } catch (e) { setMsg((e as Error).message); }
  };
  const btn = (bg: string): React.CSSProperties => ({ padding: "8px 14px", border: "none", borderRadius: "8px", color: "#fff",
    background: bg, fontSize: "13px", fontWeight: 600, cursor: "pointer" });
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 50 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: "14px", padding: "24px", width: "min(520px, 92vw)",
        fontFamily: "'Inter', sans-serif", boxShadow: "0 20px 60px rgba(0,0,0,0.25)", maxHeight: "90dvh", overflowY: "auto", boxSizing: "border-box" }}>
        <h3 style={{ fontFamily: "'Poppins', sans-serif", margin: "0 0 4px", fontSize: "17px", color: "#0f172a" }}>
          {app.student?.full_name ?? "Student"}
        </h3>
        <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#64748b", overflowWrap: "anywhere" }}>
          {app.program?.name} · {app.student?.email} · {app.student?.phone ?? "no phone"} · CNIC {app.student?.cnic ?? "-"}
        </p>
        {(() => {
          const ac = acadOf(app);
          return (
            <div style={{ fontSize: "12.5px", color: "#334155", background: "#f8faff", border: "1px solid #e2e8f0", borderRadius: "9px", padding: "10px 12px", marginBottom: "12px" }}>
              <div><b>Marks:</b> Inter {ac?.inter_percentage ?? "-"}% ({ac?.inter_group?.replace("_", " ") ?? "group not given"}) · Matric {ac?.matric_percentage ?? "-"}%</div>
              {app.eligibility && (
                <div style={{ marginTop: "6px", color: app.eligibility.eligible ? "#15803d" : "#b91c1c" }}>
                  <b>{app.eligibility.eligible ? "✓ Meets the program criteria" : "✗ Does not meet the current criteria"}</b>
                  {app.eligibility.reasons.map((r) => <div key={r} style={{ color: "#475569" }}>• {r}</div>)}
                </div>
              )}
            </div>
          );
        })()}
        <div style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>Documents ({app.documents.length} uploaded, {app.required_documents} required)</div>
        {app.documents.length === 0 && <div style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "10px" }}>No documents uploaded yet.</div>}
        {app.documents.map((d) => (
          <button key={d.id} onClick={() => openDoc(d.id)} style={{ display: "block", background: "none", border: "none",
            color: "#2563eb", cursor: "pointer", fontSize: "13px", padding: "2px 0" }}>📎 {d.file_name}</button>
        ))}
        <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Remarks for the student (optional)"
          style={{ width: "100%", minHeight: "70px", margin: "12px 0", padding: "10px", borderRadius: "8px",
            border: "1px solid #e2e8f0", fontSize: "13px", boxSizing: "border-box", fontFamily: "inherit" }} />
        {msg && <div style={{ color: "#b91c1c", fontSize: "12.5px", marginBottom: "8px" }}>{msg}</div>}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button style={btn("#16a34a")} onClick={() => save("approved")}>Accept</button>
          <button style={btn("#2563eb")} onClick={() => save("under_review")}>Under Review</button>
          <button style={btn("#dc2626")} onClick={() => save("rejected")}>Reject</button>
          <button style={{ ...btn("#e2e8f0"), color: "#334155" }} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

const statusStyle: Record<string, { bg: string; color: string }> = {
  "Accepted": { bg: "#f0fdf4", color: "#15803d" },
  "Rejected": { bg: "#fef2f2", color: "#b91c1c" },
  "Under Review": { bg: "#eff6ff", color: "#1d4ed8" },
  "Pending": { bg: "#fffbeb", color: "#92400e" },
};

export default function Applications() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [reviewing, setReviewing] = useState<ApiApp | null>(null);
  const { data, loading, error, reload } = useApi<ApiApp[]>("/admin/applications", []);
  const apps = data.map((x) => ({
    id: x.id.slice(0, 8).toUpperCase(), raw: x, name: x.student?.full_name ?? x.student?.email ?? "Student",
    program: x.program?.name ?? "-", date: formatDate(x.created_at), status: LABEL[x.status] ?? x.status,
    score: x.required_documents ? Math.min(100, Math.round(x.documents.length / x.required_documents * 100)) : 100,
    inter: acadOf(x)?.inter_percentage ?? null, eligible: x.eligibility?.eligible ?? null,
  }));

  const filtered = apps.filter(a => {
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.program.toLowerCase().includes(search.toLowerCase())
      || (a.raw.student?.email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || a.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          Applications
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Manage and review all student admission applications.{" "}
          {loading ? "Loading..." : error ? `⚠️ ${error}` : ""}
        </p>
        {reviewing && <ReviewPanel app={reviewing} onClose={() => setReviewing(null)} onSaved={() => void reload()} />}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total", value: apps.length, color: "#2563eb" },
            { label: "Accepted", value: apps.filter(a => a.status === "Accepted").length, color: "#059669" },
            { label: "Under Review", value: apps.filter(a => a.status === "Under Review").length, color: "#2563eb" },
            { label: "Pending", value: apps.filter(a => a.status === "Pending").length, color: "#f59e0b" },
            { label: "Rejected", value: apps.filter(a => a.status === "Rejected").length, color: "#dc2626" },
          ].map(s => (
            <div key={s.label} style={{
              background: "#fff", borderRadius: "12px",
              border: "1px solid #e5eaf5", padding: "16px 20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "28px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Search + filters */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <svg style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              placeholder="Search by name, email or program..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%", padding: "9px 14px 9px 36px",
                border: "1px solid #e2e8f0", borderRadius: "9px",
                fontSize: "13px", color: "#475569", background: "#fff",
                outline: "none", boxSizing: "border-box", fontFamily: "'Inter', sans-serif",
              }}
            />
          </div>
          {["All", "Accepted", "Under Review", "Pending", "Rejected"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "7px 14px", borderRadius: "8px",
              border: "1.5px solid",
              borderColor: filter === f ? "#2563eb" : "#e2e8f0",
              background: filter === f ? "#2563eb" : "#fff",
              color: filter === f ? "#fff" : "#475569",
              fontSize: "12.5px", fontWeight: filter === f ? 600 : 400,
              cursor: "pointer", fontFamily: "'Inter', sans-serif", transition: "all 0.15s",
            }}>{f}</button>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8faff" }}>
                {["App ID", "Student Name", "Program", "Inter %", "Applied", "Documents", "Status", "Action"].map(h => (
                  <th key={h} style={{
                    padding: "12px 16px", textAlign: "left",
                    fontSize: "11px", fontWeight: 700, color: "#94a3b8",
                    letterSpacing: "0.06em", borderBottom: "1px solid #e5eaf5",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((a, i) => {
                const ss = statusStyle[a.status] || { bg: "#f8faff", color: "#475569" };
                return (
                  <tr key={a.id}
                    onClick={() => setReviewing(a.raw)}
                    style={{ cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                  >
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.id}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <div style={{ fontWeight: 600, fontSize: "13px", color: "#1e293b" }}>{a.name}</div>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.program}</td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", fontWeight: 600, color: a.eligible === false ? "#b91c1c" : "#334155", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}
                      title={a.eligible === false ? "Does not meet the current criteria" : undefined}>
                      {a.inter != null ? `${a.inter}%` : "-"}{a.eligible === false ? " ⚠️" : ""}
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.date}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <div style={{ flex: 1, height: 5, background: "#f1f5f9", borderRadius: "3px", maxWidth: 60 }}>
                          <div style={{ width: `${a.score}%`, height: "100%", background: a.score >= 80 ? "#22c55e" : a.score >= 60 ? "#f59e0b" : "#ef4444", borderRadius: "3px" }} />
                        </div>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>{a.raw.documents.length}/{a.raw.required_documents}</span>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <span style={{
                        background: ss.bg, color: ss.color,
                        fontSize: "11.5px", fontWeight: 600,
                        padding: "3px 10px", borderRadius: "20px",
                      }}>{a.status}</span>
                    </td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <button onClick={(e) => { e.stopPropagation(); setReviewing(a.raw); }} style={{
                        padding: "5px 12px", background: "#eff6ff",
                        border: "1px solid #bfdbfe", borderRadius: "6px",
                        color: "#2563eb", fontSize: "12px", fontWeight: 500,
                        cursor: "pointer", fontFamily: "'Inter', sans-serif",
                      }}>Review</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
