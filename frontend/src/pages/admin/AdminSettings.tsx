import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { useApi, formatDate } from "@/lib/useApi";
import { api, getSession } from "@/lib/api";

type Admin = { id: string; full_name: string | null; email: string; created_at: string };
type Status = { label: string; ok: boolean; detail: string }[];

const card: React.CSSProperties = {
  background: "#fff", borderRadius: "14px", border: "1px solid #e5eaf5",
  padding: "20px 24px", marginBottom: "16px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
};
const h3: React.CSSProperties = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px", color: "#0f172a", margin: "0 0 12px" };
const btn: React.CSSProperties = {
  padding: "9px 16px", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", border: "none",
  borderRadius: "9px", fontWeight: 600, fontSize: "13px", cursor: "pointer",
};
const input: React.CSSProperties = { flex: 1, padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: "9px", fontSize: "13px" };

export default function AdminSettings() {
  const navigate = useNavigate();
  const me = getSession();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const { data: admins, reload: reloadAdmins } = useApi<Admin[]>("/admin/admins", []);
  const { data: status } = useApi<Status>("/admin/system-status", []);

  const invite = async () => {
    setInviteMsg(null);
    setInviting(true);
    try {
      const r = await api<{ message: string }>("/admin/invite", { method: "POST", json: { email: inviteEmail.trim(), full_name: inviteName.trim() || null } });
      setInviteMsg(`✅ ${r.message}`); setInviteEmail(""); setInviteName(""); void reloadAdmins();
    } catch (e) { setInviteMsg(`⚠️ ${(e as Error).message}`); }
    setInviting(false);
  };

  const changePassword = async () => {
    if (!me?.email) return;
    setPwMsg(null);
    try {
      await api("/auth/forgot-password", { method: "POST", json: { email: me.email } });
      setPwMsg(`✅ A link to set a new password was sent to ${me.email}.`);
    } catch (e) { setPwMsg(`⚠️ ${(e as Error).message}`); }
  };

  return (
    <AdminLayout>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "22px", color: "#0f172a", margin: "0 0 4px" }}>Settings</h1>
          <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>Admins, your account and system health.</p>
        </div>

        <div style={card}>
          <h3 style={h3}>🛡️ Admins</h3>
          {admins.map((a) => (
            <div key={a.id} style={{ fontSize: "13px", color: "#334155", padding: "4px 0", overflowWrap: "anywhere" }}>
              {a.full_name ?? a.email} · <span style={{ color: "#64748b" }}>{a.email}</span> · <span style={{ color: "#94a3b8" }}>since {formatDate(a.created_at)}</span>
            </div>
          ))}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
            <input value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Full name" style={{ ...input, minWidth: 160 }} />
            <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="new.admin@indus.edu.pk" type="email" style={{ ...input, minWidth: 200 }} />
            <button onClick={invite} disabled={!inviteEmail.trim() || inviting} style={{ ...btn, opacity: inviting ? 0.6 : 1 }}>
              {inviting ? "Inviting..." : "Invite Admin"}
            </button>
          </div>
          {inviteMsg && <div style={{ fontSize: "12.5px", color: "#334155", marginTop: "8px" }}>{inviteMsg}</div>}
          <p style={{ fontSize: "11.5px", color: "#94a3b8", margin: "8px 0 0" }}>
            A new person gets an invite email to set a password. After that they sign in from the "Admin Login" tab with an email sign-in link.
            If the email already has an account, it becomes an admin right away.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          <div style={card}>
            <h3 style={h3}>👤 Your Account</h3>
            <div style={{ fontSize: "13px", color: "#334155", marginBottom: "4px" }}>{me?.name ?? "Admin"}</div>
            <div style={{ fontSize: "12.5px", color: "#64748b", marginBottom: "14px", overflowWrap: "anywhere" }}>{me?.email}</div>
            <button onClick={changePassword} style={{
              width: "100%", padding: "10px", background: "#fef2f2", border: "1px solid #fecaca",
              borderRadius: "9px", color: "#b91c1c", fontWeight: 600, fontSize: "13px", cursor: "pointer",
            }}>🔑 Change Password (email link)</button>
            {pwMsg && <div style={{ fontSize: "12.5px", color: "#334155", marginTop: "8px" }}>{pwMsg}</div>}
          </div>

          <div style={card}>
            <h3 style={h3}>🩺 System Health</h3>
            {status.length === 0 && <div style={{ fontSize: "12.5px", color: "#94a3b8" }}>Checking...</div>}
            {status.map((s) => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", gap: "8px", padding: "5px 0", borderBottom: "1px solid #f1f5f9" }}>
                <span style={{ fontSize: "13px", color: "#475569" }}>{s.label}</span>
                <span style={{ fontSize: "12.5px", fontWeight: 600, color: s.ok ? "#16a34a" : "#d97706" }}>● {s.detail}</span>
              </div>
            ))}
          </div>

          <div style={card}>
            <h3 style={h3}>⚙️ Where to change things</h3>
            {[
              { label: "AI answers (prompt, creativity, sources)", route: "/admin/ai" },
              { label: "AI knowledge (files and web pages)", route: "/admin/rag" },
              { label: "Programs, fees, deadlines, scholarships", route: "/admin/data" },
              { label: "Voice calls", route: "/admin/calls" },
            ].map((l) => (
              <button key={l.route} onClick={() => navigate(l.route)} style={{
                display: "block", width: "100%", textAlign: "left", padding: "9px 12px", marginBottom: "6px",
                background: "#f8faff", border: "1px solid #e2e8f0", borderRadius: "9px", fontSize: "13px", color: "#334155", cursor: "pointer",
              }}>{l.label} →</button>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
