import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";

const apps = [
  { id: "APP-2025-001", name: "Ahmed Ali Hassan", program: "Computer Science", date: "Jan 10, 2025", status: "Under Review", score: 87 },
  { id: "APP-2025-002", name: "Priya Nair", program: "Electrical Engineering", date: "Jan 12, 2025", status: "Accepted", score: 92 },
  { id: "APP-2025-003", name: "Chen Wei", program: "Business Administration", date: "Jan 14, 2025", status: "Pending", score: 74 },
  { id: "APP-2025-004", name: "Fatimah Zahra", program: "Biomedical Engineering", date: "Jan 15, 2025", status: "Rejected", score: 55 },
  { id: "APP-2025-005", name: "Omar Abdullah", program: "Artificial Intelligence", date: "Jan 16, 2025", status: "Accepted", score: 95 },
  { id: "APP-2025-006", name: "Sarah Johnson", program: "Data Science", date: "Jan 17, 2025", status: "Under Review", score: 81 },
  { id: "APP-2025-007", name: "Muhammad Raza", program: "Mechanical Engineering", date: "Jan 18, 2025", status: "Pending", score: 68 },
  { id: "APP-2025-008", name: "Aisha Malik", program: "Psychology", date: "Jan 19, 2025", status: "Accepted", score: 89 },
];

const statusStyle: Record<string, { bg: string; color: string }> = {
  "Accepted": { bg: "#f0fdf4", color: "#15803d" },
  "Rejected": { bg: "#fef2f2", color: "#b91c1c" },
  "Under Review": { bg: "#eff6ff", color: "#1d4ed8" },
  "Pending": { bg: "#fffbeb", color: "#92400e" },
};

export default function Applications() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const filtered = apps.filter(a => {
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.program.toLowerCase().includes(search.toLowerCase());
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
          Manage and review all student admission applications.
        </p>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Total", value: apps.length, color: "#2563eb" },
            { label: "Accepted", value: apps.filter(a => a.status === "Accepted").length, color: "#059669" },
            { label: "Under Review", value: apps.filter(a => a.status === "Under Review").length, color: "#2563eb" },
            { label: "Pending", value: apps.filter(a => a.status === "Pending").length, color: "#f59e0b" },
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
              placeholder="Search by name or program..."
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
                {["App ID", "Student Name", "Program", "Applied", "Score", "Status", "Action"].map(h => (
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
                    style={{ cursor: "pointer", transition: "background 0.15s" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "#f8faff"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = ""; }}
                  >
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.id}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <div style={{ fontWeight: 600, fontSize: "13px", color: "#1e293b" }}>{a.name}</div>
                    </td>
                    <td style={{ padding: "12px 16px", fontSize: "13px", color: "#475569", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.program}</td>
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#64748b", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>{a.date}</td>
                    <td style={{ padding: "12px 16px", borderBottom: i < filtered.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <div style={{ flex: 1, height: 5, background: "#f1f5f9", borderRadius: "3px", maxWidth: 60 }}>
                          <div style={{ width: `${a.score}%`, height: "100%", background: a.score >= 80 ? "#22c55e" : a.score >= 60 ? "#f59e0b" : "#ef4444", borderRadius: "3px" }} />
                        </div>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>{a.score}%</span>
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
                      <button style={{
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
