import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentNavbar from "../../components/StudentNavbar";
import { useApi, formatDate, timeAgo } from "@/lib/useApi";
import { api } from "@/lib/api";

type Doc = { id: string; file_name: string; required_document_id: string | null; created_at: string };
type Application = {
  id: string; status: "pending" | "under_review" | "approved" | "rejected"; admin_remarks: string | null;
  created_at: string; reviewed_at: string | null;
  program: { id: string; name: string; department: string } | null;
  documents: Doc[];
};
type RequiredDoc = { id: string; name: string; description: string | null; is_mandatory: boolean; program_id: string | null };

const STATUS: Record<Application["status"], { label: string; bg: string; fg: string; note: string }> = {
  pending: { label: "Submitted", bg: "#eff6ff", fg: "#1d4ed8", note: "Upload your documents. The admissions office will review your application." },
  under_review: { label: "Under review", bg: "#fffbeb", fg: "#b45309", note: "The admissions office is checking your application and documents." },
  approved: { label: "Approved", bg: "#f0fdf4", fg: "#15803d", note: "Congratulations! Follow the admissions office instructions for the next step." },
  rejected: { label: "Not approved", bg: "#fef2f2", fg: "#b91c1c", note: "See the remarks below. You can contact the admissions office for help." },
};

const card: React.CSSProperties = {
  background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5",
  boxShadow: "0 2px 8px rgba(37,99,235,0.05)", padding: "18px",
};

function ApplicationCard({ app, required, onChanged }: { app: Application; required: RequiredDoc[]; onChanged: () => void }) {
  const [busyDoc, setBusyDoc] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const target = useRef<string | null>(null);
  const st = STATUS[app.status];
  const needed = required.filter((r) => r.program_id === null || r.program_id === app.program?.id);
  const uploadedFor = (id: string) => app.documents.filter((d) => d.required_document_id === id);
  const missing = needed.filter((r) => r.is_mandatory && uploadedFor(r.id).length === 0).length;
  const locked = app.status === "approved" || app.status === "rejected";

  const pick = (docId: string) => { target.current = docId; fileRef.current?.click(); };
  const upload = async (file: File | undefined) => {
    if (!file || !target.current) return;
    setMsg(null);
    if (file.size > 4 * 1024 * 1024) { setMsg("⚠️ File must be 4 MB or smaller."); return; }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) { setMsg("⚠️ Only PDF, JPG or PNG files."); return; }
    const form = new FormData();
    form.append("file", file);
    form.append("required_document_id", target.current);
    setBusyDoc(target.current);
    try {
      await api(`/student/applications/${app.id}/documents`, { method: "POST", body: form });
      setMsg("✅ Uploaded.");
      onChanged();
    } catch (e) {
      setMsg(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusyDoc(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#1e293b", margin: 0 }}>
            {app.program?.name ?? "Program"}
          </h3>
          <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
            {app.program?.department} · Applied {formatDate(app.created_at)}
            {app.reviewed_at ? ` · Reviewed ${timeAgo(app.reviewed_at)}` : ""}
          </div>
        </div>
        <span style={{ background: st.bg, color: st.fg, borderRadius: "20px", padding: "4px 12px", fontSize: "12px", fontWeight: 700 }}>
          {st.label}
        </span>
      </div>
      <p style={{ fontSize: "13px", color: "#475569", margin: "12px 0 0", lineHeight: 1.5 }}>{st.note}</p>
      {app.admin_remarks && (
        <div style={{ marginTop: "10px", background: "#f8faff", border: "1px solid #e5eaf5", borderRadius: "10px", padding: "10px 12px", fontSize: "13px", color: "#334155" }}>
          <strong>Remarks from admissions:</strong> {app.admin_remarks}
        </div>
      )}

      <div style={{ marginTop: "14px", borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
          <strong style={{ fontSize: "13px", color: "#1e293b" }}>Documents</strong>
          <span style={{ fontSize: "12px", color: missing ? "#b45309" : "#15803d", fontWeight: 600 }}>
            {missing ? `${missing} required document${missing === 1 ? "" : "s"} missing` : "All required documents uploaded"}
          </span>
        </div>
        {needed.map((r) => {
          const files = uploadedFor(r.id);
          return (
            <div key={r.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "8px 0", borderBottom: "1px solid #f8fafc", flexWrap: "wrap" }}>
              <div style={{ minWidth: 0, flex: "1 1 200px" }}>
                <div style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>
                  {files.length ? "✅" : r.is_mandatory ? "⬜" : "▫️"} {r.name}{!r.is_mandatory && <span style={{ color: "#94a3b8" }}> (if applicable)</span>}
                </div>
                {files.map((f) => <div key={f.id} style={{ fontSize: "11.5px", color: "#64748b", marginLeft: "22px", overflowWrap: "anywhere" }}>{f.file_name} · {timeAgo(f.created_at)}</div>)}
              </div>
              {!locked && (
                <button type="button" onClick={() => pick(r.id)} disabled={busyDoc !== null}
                  style={{ background: files.length ? "#fff" : "#2563eb", color: files.length ? "#2563eb" : "#fff", border: "1px solid #2563eb", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", fontWeight: 600, cursor: busyDoc ? "wait" : "pointer" }}>
                  {busyDoc === r.id ? "Uploading..." : files.length ? "Replace / add" : "Upload"}
                </button>
              )}
            </div>
          );
        })}
        {msg && <div style={{ fontSize: "12.5px", marginTop: "8px", color: msg.startsWith("✅") ? "#15803d" : "#b91c1c" }}>{msg}</div>}
        <div style={{ fontSize: "11.5px", color: "#94a3b8", marginTop: "8px" }}>PDF, JPG or PNG, up to 4 MB each.</div>
        <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png" style={{ display: "none" }}
          onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
    </div>
  );
}

export default function MyApplications() {
  const navigate = useNavigate();
  const { data: apps, loading, error, reload } = useApi<Application[]>("/student/applications", []);
  const { data: required } = useApi<RequiredDoc[]>("/required-documents", []);

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4ff", fontFamily: "'Inter', sans-serif" }}>
      <StudentNavbar />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "16px" }}>
          <span onClick={() => navigate("/student/dashboard")} style={{ fontSize: "13px", color: "#2563eb", cursor: "pointer", fontWeight: 500 }}>Dashboard</span>
          <span style={{ color: "#94a3b8" }}>/</span>
          <span style={{ fontSize: "13px", color: "#64748b" }}>My Applications</span>
        </div>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(22px,4vw,30px)", color: "#1e293b", margin: "0 0 6px" }}>
          My Applications
        </h1>
        <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 20px" }}>Track your status and upload the documents the admissions office needs.</p>

        {error && <div style={{ ...card, color: "#b91c1c", marginBottom: "12px" }}>{error}</div>}
        {loading && apps.length === 0 && <div style={card}>Loading...</div>}
        {!loading && !error && apps.length === 0 && (
          <div style={{ ...card, textAlign: "center" }}>
            <p style={{ color: "#475569", margin: "0 0 12px" }}>You have not applied to any program yet.</p>
            <button onClick={() => navigate("/student/eligibility")}
              style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "10px", padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}>
              Check eligibility and apply
            </button>
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {apps.map((a) => <ApplicationCard key={a.id} app={a} required={required} onChanged={reload} />)}
        </div>
      </div>
    </div>
  );
}
