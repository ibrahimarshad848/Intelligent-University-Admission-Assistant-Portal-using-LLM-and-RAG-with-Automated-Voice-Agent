import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi } from "@/lib/useApi";

type ApiDoc = { id: string; name: string; description: string | null; is_mandatory: boolean; program: { name: string } | null };
const STYLES = [
  { icon: "📋", color: "#2563eb", bg: "#eff6ff" }, { icon: "📝", color: "#7c3aed", bg: "#f5f3ff" },
  { icon: "🏆", color: "#059669", bg: "#f0fdf4" }, { icon: "✅", color: "#f59e0b", bg: "#fffbeb" },
];

function toStages(rows: ApiDoc[]) {
  const groups = new Map<string, ApiDoc[]>();
  for (const r of rows) {
    const key = r.program ? `${r.program.name} (extra documents)` : "All Programs";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.entries()]
    .sort(([x], [y]) => (x === "All Programs" ? -1 : y === "All Programs" ? 1 : x.localeCompare(y)))
    .map(([stage, docs], i) => ({
      stage, ...STYLES[i % STYLES.length],
      docs: docs.map((d) => ({ name: d.name, required: d.is_mandatory, note: d.description ?? "" })),
    }));
}

export default function RequiredDocuments() {
  const navigate = useNavigate();
  // the checklist is remembered on this device
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("indus_doc_checklist") ?? "{}"); } catch { return {}; }
  });
  const { data, loading, error } = useApi<ApiDoc[]>("/required-documents", []);
  const stages = toStages(data);
  const [openState, setOpenStage] = useState<string | null | undefined>(undefined);
  const openStage = openState === undefined ? stages[0]?.stage ?? null : openState;

  const toggle = (key: string) => setChecked(prev => {
    const next = { ...prev, [key]: !prev[key] };
    localStorage.setItem("indus_doc_checklist", JSON.stringify(next));
    return next;
  });
  const keys = stages.flatMap(s => s.docs.map(d => `${s.stage}-${d.name}`));
  const totalDocs = keys.length;
  const checkedCount = keys.filter(k => checked[k]).length;
  const pct = totalDocs ? Math.round((checkedCount / totalDocs) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "20px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Required Documents</span>
        </div>

        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,30px)", color: "#1e293b", margin: "0 0 8px" }}>
          Required <span style={{ color: "#2563eb" }}>Documents</span>
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 24px" }}>
          Tick each document as you get it ready. Upload them from My Applications after you apply.
        </p>

        {/* Progress */}
        <div style={{
          background: "#fff", borderRadius: "14px",
          border: "1.5px solid #e5eaf5", padding: "20px",
          marginBottom: "24px",
          boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#1e293b" }}>
                Document Progress
              </div>
              <div style={{ fontSize: "13px", color: "#64748b" }}>
                {checkedCount} of {totalDocs} documents prepared
              </div>
            </div>
            <div style={{
              fontFamily: "'Poppins', sans-serif", fontWeight: 700,
              fontSize: "24px", color: "#2563eb",
            }}>
              {pct}%
            </div>
          </div>
          <div style={{ height: "8px", background: "#f1f5f9", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${pct}%`,
              background: "linear-gradient(90deg, #2563eb, #7c3aed)",
              borderRadius: "4px",
              transition: "width 0.4s ease",
            }} />
          </div>
        </div>

        {/* Stage accordion */}
        {stages.length === 0 && (
          <p style={{ color: "#64748b", fontSize: "14px" }}>
            {loading ? "Loading documents..." : error ? `⚠️ ${error}` : "The document list has not been added yet."}
          </p>
        )}
        {stages.map((stage) => (
          <div key={stage.stage} style={{
            background: "#fff", borderRadius: "14px",
            border: `1.5px solid ${openStage === stage.stage ? stage.color : "#e5eaf5"}`,
            marginBottom: "14px",
            boxShadow: "0 2px 8px rgba(37,99,235,0.05)",
            overflow: "hidden",
            transition: "border-color 0.2s",
          }}>
            <button
              onClick={() => setOpenStage(openStage === stage.stage ? null : stage.stage)}
              style={{
                width: "100%", padding: "16px 20px",
                display: "flex", alignItems: "center", gap: "12px",
                background: "none", border: "none", cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: "10px",
                background: stage.bg, display: "flex",
                alignItems: "center", justifyContent: "center", fontSize: "18px", flexShrink: 0,
              }}>{stage.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#1e293b" }}>
                  {stage.stage}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  {stage.docs.length} documents · {stage.docs.filter(d => d.required).length} required
                </div>
              </div>
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                style={{ transform: openStage === stage.stage ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}
              >
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {openStage === stage.stage && (
              <div style={{ padding: "0 20px 16px", borderTop: "1px solid #f1f5f9" }}>
                {stage.docs.map((doc, i) => {
                  const key = `${stage.stage}-${doc.name}`;
                  return (
                    <div key={i} style={{
                      display: "flex", alignItems: "flex-start", gap: "12px",
                      padding: "12px 0",
                      borderBottom: i < stage.docs.length - 1 ? "1px solid #f8faff" : "none",
                    }}>
                      <div
                        onClick={() => toggle(key)}
                        style={{
                          width: 20, height: 20, borderRadius: "5px", flexShrink: 0,
                          border: `2px solid ${checked[key] ? stage.color : "#cbd5e1"}`,
                          background: checked[key] ? stage.color : "transparent",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          cursor: "pointer", marginTop: "1px", transition: "all 0.15s",
                        }}
                      >
                        {checked[key] && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: "13.5px", color: checked[key] ? "#94a3b8" : "#1e293b",
                          fontWeight: 500,
                          textDecoration: checked[key] ? "line-through" : "none",
                          transition: "all 0.15s",
                        }}>
                          {doc.name}
                          {doc.required && (
                            <span style={{
                              marginLeft: "6px", fontSize: "10px",
                              background: "#fee2e2", color: "#b91c1c",
                              borderRadius: "4px", padding: "1px 6px", fontWeight: 600,
                            }}>Required</span>
                          )}
                        </div>
                        <div style={{ fontSize: "11.5px", color: "#94a3b8", marginTop: "2px" }}>{doc.note}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        <div style={{
          padding: "14px 18px", background: "#eff6ff",
          border: "1px solid #bfdbfe", borderRadius: "12px",
          fontSize: "13px", color: "#1d4ed8",
          display: "flex", alignItems: "center", gap: "8px",
        }}>
          <span>💡</span>
          <span>Always get documents attested by a gazetted officer where required. Keep originals safe and carry extra photocopies on admission day.</span>
        </div>
      </div>
    </div>
  );
}
