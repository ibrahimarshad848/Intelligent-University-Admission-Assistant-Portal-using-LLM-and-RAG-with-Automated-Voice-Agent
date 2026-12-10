import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import CallRecords, { type CallRecord } from "../../components/CallRecords";
import EmailRecords from "../../components/EmailRecords";
import { useApi } from "@/lib/useApi";

export default function CommunicationLogs() {
  const navigate = useNavigate();
  const { data } = useApi<CallRecord[]>("/admin/call-logs", []);
  const byStudents = data.filter((c) => c.started_by_role === "student").length;

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
          Communication Logs
        </h1>
        <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px" }}>
          Every AI voice call (with transcript and recording) and every email the portal sent.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginBottom: "20px" }}>
          {[
            { label: "Total Calls", value: data.length, icon: "📞", color: "#2563eb" },
            { label: "Calls by Students", value: byStudents, icon: "🎓", color: "#7c3aed" },
            { label: "Completed", value: data.filter((c) => c.status === "completed").length, icon: "✅", color: "#059669" },
            { label: "Failed", value: data.filter((c) => c.status === "failed").length, icon: "❌", color: "#ef4444" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#fff", borderRadius: "12px", border: "1px solid #e5eaf5", padding: "16px 20px" }}>
              <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "24px", color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: "16px" }}>
          <button onClick={() => navigate("/admin/calls")} style={{
            padding: "9px 20px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", border: "none",
            borderRadius: "9px", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
          }}>📞 Start a Call</button>
        </div>

        <CallRecords />
        <div style={{ height: 20 }} />
        <EmailRecords />
      </div>
    </AdminLayout>
  );
}
