import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";
import { api } from "@/lib/api";

export default function AdminSettings() {
  const [emailNotif, setEmailNotif] = useState(true);
  const [smsNotif, setSmsNotif] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [callEnabled, setCallEnabled] = useState(true);
  const [saved, setSaved] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const { data: admins, reload: reloadAdmins } = useApi<{ id: string; full_name: string | null; email: string; created_at: string }[]>("/admin/admins", []);

  const invite = async () => {
    setInviteMsg(null);
    try {
      const r = await api<{ message: string }>("/admin/invite", { method: "POST", json: { email: inviteEmail, full_name: inviteName || null } });
      setInviteMsg(`✅ ${r.message}`); setInviteEmail(""); setInviteName(""); void reloadAdmins();
    } catch (e) { setInviteMsg(`⚠️ ${(e as Error).message}`); }
  };

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const Toggle = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => (
    <div
      onClick={() => onChange(!value)}
      style={{
        width: 46, height: 26, borderRadius: "13px",
        background: value ? "#2563eb" : "#e2e8f0",
        cursor: "pointer", position: "relative", flexShrink: 0,
        transition: "background 0.2s",
      }}
    >
      <div style={{
        width: 20, height: 20, borderRadius: "50%", background: "#fff",
        position: "absolute", top: 3, left: value ? 23 : 3,
        transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
      }} />
    </div>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{
      background: "#fff", borderRadius: "14px",
      border: "1px solid #e5eaf5", padding: "24px",
      marginBottom: "16px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    }}>
      <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 18px" }}>
        {title}
      </h3>
      {children}
    </div>
  );

  const Field = ({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
      <div>
        <div style={{ fontSize: "13.5px", color: "#334155", fontWeight: 500 }}>{label}</div>
        {sub && <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>{sub}</div>}
      </div>
      {children}
    </div>
  );

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
          <div>
            <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>
              Settings
            </h1>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Configure system preferences and notifications.
            </p>
          </div>
          <button
            onClick={save}
            style={{
              padding: "10px 24px",
              background: saved ? "#059669" : "linear-gradient(135deg,#2563eb,#1d4ed8)",
              color: "#fff", border: "none", borderRadius: "10px",
              fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
              transition: "all 0.3s",
            }}
          >{saved ? "✓ Saved!" : "Save Changes"}</button>
        </div>

        <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5", padding: "20px 24px", marginBottom: "16px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
          <h3 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 12px" }}>🛡️ Admins</h3>
          {admins.map((a) => (
            <div key={a.id} style={{ fontSize: "13px", color: "#334155", padding: "4px 0" }}>
              {a.full_name ?? a.email} · <span style={{ color: "#64748b" }}>{a.email}</span> · <span style={{ color: "#94a3b8" }}>since {formatDate(a.created_at)}</span>
            </div>
          ))}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
            <input value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Full name"
              style={{ flex: 1, minWidth: 160, padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px" }} />
            <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="new.admin@indus.edu.pk" type="email"
              style={{ flex: 1, minWidth: 200, padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px" }} />
            <button onClick={invite} disabled={!inviteEmail} style={{ padding: "9px 16px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
              color: "#fff", border: "none", borderRadius: "9px", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>Invite Admin</button>
          </div>
          {inviteMsg && <div style={{ fontSize: "12.5px", color: "#334155", marginTop: "8px" }}>{inviteMsg}</div>}
          <p style={{ fontSize: "11.5px", color: "#94a3b8", margin: "8px 0 0" }}>The new admin signs in with the "Admin Login" tab using a 6-digit code sent to their email.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div>
            <Section title="🏫 Institution Profile">
              {[
                { label: "Institution Name", placeholder: "Indus University, Karachi", type: "text" },
                { label: "Admin Email", placeholder: "admissions@indus.edu.pk", type: "email" },
                { label: "Contact Phone", placeholder: "+92 21 XXXX XXXX", type: "tel" },
                { label: "Website URL", placeholder: "https://indus.edu.pk", type: "url" },
              ].map(f => (
                <div key={f.label} style={{ marginBottom: "14px" }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "5px" }}>{f.label}</label>
                  <input
                    type={f.type}
                    placeholder={f.placeholder}
                    style={{
                      width: "100%", padding: "9px 12px",
                      border: "1.5px solid #e2e8f0", borderRadius: "9px",
                      fontSize: "13px", color: "#334155", background: "#f8faff",
                      outline: "none", fontFamily: "'Inter', sans-serif",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              ))}
            </Section>

            <Section title="🔔 Notification Settings">
              <Field label="Email Notifications" sub="Receive alerts for new applications and system events">
                <Toggle value={emailNotif} onChange={setEmailNotif} />
              </Field>
              <Field label="SMS Notifications" sub="Receive SMS for critical system alerts">
                <Toggle value={smsNotif} onChange={setSmsNotif} />
              </Field>
              <Field label="Auto-sync RAG Sources" sub="Automatically re-index documents on schedule">
                <Toggle value={autoSync} onChange={setAutoSync} />
              </Field>
            </Section>
          </div>

          <div>
            <Section title="🤖 AI & Automation">
              <Field label="AI Chat Enabled" sub="Allow students to interact with the AI assistant">
                <Toggle value={aiEnabled} onChange={setAiEnabled} />
              </Field>
              <Field label="Automated Call Campaigns" sub="Enable AI-powered outbound call automation">
                <Toggle value={callEnabled} onChange={setCallEnabled} />
              </Field>

              <div style={{ marginTop: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "5px" }}>DAILY CALL LIMIT</label>
                <select style={{
                  width: "100%", padding: "9px 12px",
                  border: "1.5px solid #e2e8f0", borderRadius: "9px",
                  fontSize: "13px", color: "#334155", background: "#f8faff",
                  outline: "none", cursor: "pointer", fontFamily: "'Inter', sans-serif",
                }}>
                  <option>500 calls/day</option>
                  <option>1,000 calls/day</option>
                  <option>2,000 calls/day</option>
                  <option>5,000 calls/day</option>
                </select>
              </div>

              <div style={{ marginTop: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "5px" }}>SYNC SCHEDULE</label>
                <select style={{
                  width: "100%", padding: "9px 12px",
                  border: "1.5px solid #e2e8f0", borderRadius: "9px",
                  fontSize: "13px", color: "#334155", background: "#f8faff",
                  outline: "none", cursor: "pointer", fontFamily: "'Inter', sans-serif",
                }}>
                  <option>Every 6 hours</option>
                  <option>Every 12 hours</option>
                  <option>Daily at midnight</option>
                  <option>Manual only</option>
                </select>
              </div>
            </Section>

            <Section title="🔒 Security">
              {[
                { label: "Two-Factor Authentication", sub: "Require 2FA for all admin logins" },
                { label: "Session Timeout", sub: "Auto-logout after 30 minutes of inactivity" },
                { label: "Audit Logging", sub: "Log all admin actions for security review" },
              ].map((s, i) => (
                <Field key={i} label={s.label} sub={s.sub}>
                  <Toggle value={i < 2} onChange={() => {}} />
                </Field>
              ))}

              <div style={{ marginTop: "16px" }}>
                <button style={{
                  width: "100%", padding: "10px",
                  background: "#fef2f2", border: "1px solid #fecaca",
                  borderRadius: "9px", color: "#b91c1c",
                  fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px", cursor: "pointer",
                }}>🔑 Change Admin Password</button>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
