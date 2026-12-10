import { useNavigate } from "react-router-dom";
import { PhoneCall, GraduationCap, CircleCheck, CircleX } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import CallRecords, { type CallRecord } from "../../components/CallRecords";
import EmailRecords from "../../components/EmailRecords";
import { PageHeader } from "../../components/ui";
import { useApi } from "@/lib/useApi";

export default function CommunicationLogs() {
  const navigate = useNavigate();
  const { data } = useApi<CallRecord[]>("/admin/call-logs", []);
  const byStudents = data.filter((c) => c.started_by_role === "student").length;

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="Admissions" title="Communication logs"
          subtitle="Every AI voice call (with transcript and recording) and every email the portal sent."
          actions={<button type="button" className="btn btn-primary" onClick={() => navigate("/admin/calls")}><PhoneCall size={16} aria-hidden /> Start a call</button>} />

        <div className="grid-4" style={{ marginBottom: 20 }}>
          {[
            { label: "Total calls", value: data.length, icon: PhoneCall, tone: "" },
            { label: "Calls by students", value: byStudents, icon: GraduationCap, tone: "icon-tile-gold" },
            { label: "Completed", value: data.filter((c) => c.status === "completed").length, icon: CircleCheck, tone: "icon-tile-green" },
            { label: "Failed", value: data.filter((c) => c.status === "failed").length, icon: CircleX, tone: "icon-tile-ink" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="card row" style={{ alignItems: "flex-start" }}>
                <span className={`icon-tile ${s.tone}`} aria-hidden><Icon size={18} /></span>
                <div className="stat"><span className="stat-label">{s.label}</span><span className="stat-value">{s.value}</span></div>
              </div>
            );
          })}
        </div>

        <div className="stack-lg">
          <CallRecords />
          <EmailRecords />
        </div>
      </div>
    </AdminLayout>
  );
}
