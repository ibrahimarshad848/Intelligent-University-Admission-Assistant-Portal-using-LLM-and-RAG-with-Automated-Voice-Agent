import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";

type ApiProgram = { id: string; name: string; code: string | null; department: string; degree_level: string;
  duration_years: number | null; min_percentage: number; allowed_groups: string[]; required_subjects: string[];
  seats: number | null; description: string | null };

const GROUP_LABEL: Record<string, string> = { pre_engineering: "Pre-Engineering", pre_medical: "Pre-Medical", ics: "ICS", dae: "DAE",
  commerce: "Commerce", humanities: "Humanities", other: "Other" };

function iconFor(dept: string, name: string) {
  const t = `${dept} ${name}`.toLowerCase();
  if (/comput|software|data|ai|artificial/.test(t)) return "💻";
  if (/electr/.test(t)) return "⚡";
  if (/mechan|civil|engineer/.test(t)) return "⚙️";
  if (/business|bba|account|finance|commerce/.test(t)) return "💼";
  if (/media|design|art/.test(t)) return "🎨";
  if (/health|medic|pharm|bio/.test(t)) return "🏥";
  return "🎓";
}

function toCard(p: ApiProgram) {
  const level = p.degree_level.charAt(0).toUpperCase() + p.degree_level.slice(1);
  const groups = p.allowed_groups.map((g) => GROUP_LABEL[g] ?? g);
  return {
    id: p.id, name: p.name, dept: p.department, level, degree: p.code ?? "",
    duration: p.duration_years ? `${p.duration_years} Years` : "",
    credits: `Min ${Number(p.min_percentage)}%`,
    prereq: [groups.length ? `Inter: ${groups.join(" / ")}` : "Intermediate (any group)", ...p.required_subjects].join(", "),
    tags: [p.seats ? `${p.seats} seats` : null, ...groups].filter(Boolean) as string[],
    icon: iconFor(p.department, p.name),
  };
}

const levels = ["All Levels", "Undergraduate", "Graduate", "Doctoral"];

const levelColor: Record<string, { bg: string; color: string }> = {
  "Undergraduate": { bg: "#eff6ff", color: "#1d4ed8" },
  "Graduate": { bg: "#f0fdf4", color: "#15803d" },
  "Doctoral": { bg: "#fff7ed", color: "#c2410c" },
};

export default function ExplorePrograms() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [level, setLevel] = useState("All Levels");
  const { data, loading, error } = useApi<ApiProgram[]>("/programs", []);
  const allPrograms = data.map(toCard);
  const depts = ["All", ...Array.from(new Set(allPrograms.map((p) => p.dept))).sort()];

  const filtered = allPrograms.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.dept.toLowerCase().includes(search.toLowerCase());
    const matchDept = dept === "All" || p.dept === dept;
    const matchLevel = level === "All Levels" || p.level === level;
    return matchSearch && matchDept && matchLevel;
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Explore Programs</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(20px,3.5vw,30px)", color: "#1e293b", margin: "0 0 4px" }}>
          Explore Degree Programs
        </h1>
        <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 6px" }}>
          {filtered.length} programs · {new Set(filtered.map(p => p.dept)).size} departments
        </p>
        <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 24px", lineHeight: 1.6 }}>
          Indus University offers internationally recognised 🇬🇧 UK degrees in partnership with University of Bolton & Middlesex University London — earn a British qualification while studying in Pakistan.
        </p>

        {/* Search */}
        <div style={{ position: "relative", marginBottom: "16px" }}>
          <svg style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            placeholder="Search programs, departments, keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", padding: "11px 14px 11px 40px",
              border: "1.5px solid #e2e8f0", borderRadius: "10px",
              fontFamily: "'Inter', sans-serif", fontSize: "14px", color: "#1e293b",
              background: "#fff", outline: "none", boxSizing: "border-box",
            }}
          />
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "8px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, letterSpacing: "0.05em" }}>DEPT:</span>
          {depts.map(d => (
            <button
              key={d}
              onClick={() => setDept(d)}
              style={{
                padding: "5px 14px", borderRadius: "20px", border: "1.5px solid",
                borderColor: dept === d ? "#2563eb" : "#e2e8f0",
                background: dept === d ? "#2563eb" : "#fff",
                color: dept === d ? "#fff" : "#475569",
                fontSize: "12.5px", fontWeight: dept === d ? 600 : 400,
                cursor: "pointer", fontFamily: "'Inter', sans-serif",
                transition: "all 0.15s",
              }}
            >{d}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px", alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, letterSpacing: "0.05em" }}>LEVEL:</span>
          {levels.map(l => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              style={{
                padding: "5px 14px", borderRadius: "20px", border: "1.5px solid",
                borderColor: level === l ? "#2563eb" : "#e2e8f0",
                background: level === l ? "#2563eb" : "#fff",
                color: level === l ? "#fff" : "#475569",
                fontSize: "12.5px", fontWeight: level === l ? 600 : 400,
                cursor: "pointer", fontFamily: "'Inter', sans-serif",
                transition: "all 0.15s",
              }}
            >{l}</button>
          ))}
        </div>

        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
          {loading ? "Loading programs..." : error ? `⚠️ ${error}` : filtered.length === 0 ? "No programs found. The admin has not added programs yet." : `Showing ${filtered.length} programs`}
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
          {filtered.map((prog) => {
            const lc = levelColor[prog.level] || { bg: "#f8faff", color: "#2563eb" };
            return (
              <div key={prog.name} style={{
                background: "#fff", borderRadius: "14px",
                border: "1.5px solid #e5eaf5",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
                transition: "all 0.2s",
              }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 6px 20px rgba(37,99,235,0.12)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(37,99,235,0.05)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "24px" }}>{prog.icon}</span>
                    <div>
                      <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#1e293b" }}>{prog.name}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{prog.degree} · {prog.dept}</div>
                    </div>
                  </div>
                  <span style={{
                    background: lc.bg, color: lc.color,
                    fontSize: "11px", fontWeight: 600, padding: "3px 10px",
                    borderRadius: "20px", border: `1px solid ${lc.bg}`,
                    whiteSpace: "nowrap",
                  }}>{prog.level}</span>
                </div>

                <div style={{ display: "flex", gap: "20px", marginBottom: "10px" }}>
                  {[["Duration", prog.duration], ["Credits", prog.credits], ["Degree", prog.degree]].map(([k, v]) => (
                    <div key={k}>
                      <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600, letterSpacing: "0.04em" }}>{k}</div>
                      <div style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>{v}</div>
                    </div>
                  ))}
                </div>

                <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px", lineHeight: 1.5 }}>
                  ℹ️ {prog.prereq}
                </p>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
                  {prog.tags.map(tag => (
                    <span key={tag} style={{
                      background: "#f8faff", border: "1px solid #e2e8f0",
                      borderRadius: "6px", padding: "2px 8px",
                      fontSize: "11px", color: "#475569", fontWeight: 500,
                    }}>{tag}</span>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button onClick={() => navigate(`/student/eligibility?program=${prog.id}`)} style={{
                    flex: 1, padding: "9px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                    color: "#fff", border: "none", borderRadius: "9px",
                    fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px",
                    cursor: "pointer", transition: "all 0.2s",
                  }}>Check & Apply</button>
                  <button
                    onClick={() => navigate("/student/chat")}
                    style={{
                      padding: "9px 14px", background: "#f8faff",
                      border: "1px solid #e2e8f0", borderRadius: "9px",
                      fontSize: "12px", color: "#2563eb", cursor: "pointer",
                      fontFamily: "'Inter', sans-serif", fontWeight: 500,
                      display: "flex", alignItems: "center", gap: "4px",
                      transition: "all 0.2s",
                    }}
                  >✨ Ask AI</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
