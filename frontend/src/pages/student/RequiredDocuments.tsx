import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";

const stages = [
  {
    stage: "Application Stage",
    icon: "📋", color: "#2563eb", bg: "#eff6ff",
    docs: [
      { name: "Matric Certificate (Original + 3 Copies)", required: true, note: "SSC/Grade 10 passing certificate" },
      { name: "Intermediate Certificate (Original + 3 Copies)", required: true, note: "HSSC/Grade 12 passing certificate" },
      { name: "National Identity Card (CNIC) Copy", required: true, note: "Applicant's own CNIC or B-Form" },
      { name: "Passport-size Photos (4 copies)", required: true, note: "White background, recent" },
      { name: "Domicile Certificate", required: true, note: "Provincial domicile" },
    ],
  },
  {
    stage: "Entry Test Stage",
    icon: "📝", color: "#7c3aed", bg: "#f5f3ff",
    docs: [
      { name: "Entry Test Fee Challan", required: true, note: "Paid bank challan receipt" },
      { name: "CNIC / B-Form Copy", required: true, note: "Same as application" },
      { name: "Recent Passport-size Photo", required: true, note: "To be pasted on test form" },
      { name: "Matric Marksheet Copy", required: false, note: "Some universities require it" },
    ],
  },
  {
    stage: "Merit List / Offer Letter",
    icon: "🏆", color: "#059669", bg: "#f0fdf4",
    docs: [
      { name: "Original Matric Certificate", required: true, note: "Verified original" },
      { name: "Original Intermediate Certificate", required: true, note: "Verified original" },
      { name: "Detailed Marks Certificate (DMC)", required: true, note: "Both Matric and Intermediate" },
      { name: "Character Certificate", required: true, note: "From previous institution" },
      { name: "Migration Certificate", required: false, note: "If transferring from another university" },
    ],
  },
  {
    stage: "Fee Submission & Enrollment",
    icon: "✅", color: "#f59e0b", bg: "#fffbeb",
    docs: [
      { name: "Admission Fee Payment Receipt", required: true, note: "Official bank receipt" },
      { name: "Enrollment Form (Signed)", required: true, note: "University-provided form" },
      { name: "Hostel Allocation Form", required: false, note: "If applying for hostel" },
      { name: "Medical Fitness Certificate", required: false, note: "Required for medical/engineering programs" },
      { name: "Scholarship Form (if applicable)", required: false, note: "With supporting documents" },
    ],
  },
];

export default function RequiredDocuments() {
  const navigate = useNavigate();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [openStage, setOpenStage] = useState<string | null>(stages[0].stage);

  const toggle = (key: string) => setChecked(prev => ({ ...prev, [key]: !prev[key] }));
  const totalDocs = stages.flatMap(s => s.docs).length;
  const checkedCount = Object.values(checked).filter(Boolean).length;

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
          Complete checklist for every admission stage. Track your document preparation progress.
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
              {Math.round((checkedCount / totalDocs) * 100)}%
            </div>
          </div>
          <div style={{ height: "8px", background: "#f1f5f9", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${(checkedCount / totalDocs) * 100}%`,
              background: "linear-gradient(90deg, #2563eb, #7c3aed)",
              borderRadius: "4px",
              transition: "width 0.4s ease",
            }} />
          </div>
        </div>

        {/* Stage accordion */}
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
                  const key = `${stage.stage}-${i}`;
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
