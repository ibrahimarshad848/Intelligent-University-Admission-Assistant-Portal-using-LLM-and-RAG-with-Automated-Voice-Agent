import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, UserRound, KeyRound, Stethoscope, SlidersHorizontal, ChevronRight, UserPlus } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { PageHeader, Alert, initials } from "../../components/ui";
import { useApi, formatDate } from "@/lib/useApi";
import { api, getSession } from "@/lib/api";

type Admin = { id: string; full_name: string | null; email: string; created_at: string };
type Status = { label: string; ok: boolean; detail: string }[];
type Msg = { ok: boolean; text: string } | null;

export default function AdminSettings() {
  const navigate = useNavigate();
  const me = getSession();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteMsg, setInviteMsg] = useState<Msg>(null);
  const [inviting, setInviting] = useState(false);
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const { data: admins, loading: adminsLoading, reload: reloadAdmins } = useApi<Admin[]>("/admin/admins", []);
  const { data: status } = useApi<Status>("/admin/system-status", []);

  const invite = async () => {
    if (!inviteEmail.trim() || inviting) return;
    setInviteMsg(null);
    setInviting(true);
    try {
      const r = await api<{ message: string }>("/admin/invite", { method: "POST", json: { email: inviteEmail.trim(), full_name: inviteName.trim() || null } });
      setInviteMsg({ ok: true, text: r.message }); setInviteEmail(""); setInviteName(""); void reloadAdmins();
    } catch (e) { setInviteMsg({ ok: false, text: (e as Error).message }); }
    setInviting(false);
  };

  const changePassword = async () => {
    if (!me?.email) return;
    setPwMsg(null);
    setPwBusy(true);
    try {
      await api("/auth/forgot-password", { method: "POST", json: { email: me.email } });
      setPwMsg({ ok: true, text: `A link to set a new password was sent to ${me.email}.` });
    } catch (e) { setPwMsg({ ok: false, text: (e as Error).message }); }
    setPwBusy(false);
  };

  return (
    <AdminLayout>
      <div className="page">
        <PageHeader eyebrow="System" title="Settings" subtitle="Admins, your account and system health." />

        <section className="card" style={{ marginBottom: 16 }}>
          <h3 className="row" style={{ gap: 10, marginBottom: 10 }}><span className="icon-tile icon-tile-sm" aria-hidden><ShieldCheck size={16} /></span> Admins</h3>
          {adminsLoading && !admins.length ? <p className="small muted">Loading...</p> : (
            <ul className="list">
              {admins.map((a) => (
                <li key={a.id} style={{ flexWrap: "wrap" }}>
                  <span className="avatar avatar-sm" aria-hidden>{initials(a.full_name ?? a.email, "AD")}</span>
                  <div className="grow" style={{ minWidth: 180 }}>
                    <div className="small strong">{a.full_name ?? a.email}</div>
                    <div className="xsmall muted" style={{ overflowWrap: "anywhere" }}>{a.email}</div>
                  </div>
                  <span className="xsmall faint">since {formatDate(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
          <form className="card card-sunken" style={{ padding: 16, marginTop: 12 }} noValidate onSubmit={(e) => { e.preventDefault(); void invite(); }}>
            <div className="label" style={{ marginBottom: 10 }}>Invite a new admin</div>
            <div className="row-wrap" style={{ gap: 10, alignItems: "flex-end" }}>
              <div className="field" style={{ flex: "1 1 180px" }}>
                <label className="hint" htmlFor="inv-name">Full name</label>
                <input id="inv-name" className="input" value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Full name" />
              </div>
              <div className="field" style={{ flex: "1 1 220px" }}>
                <label className="hint" htmlFor="inv-email">Email</label>
                <input id="inv-email" className="input" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="new.admin@indus.edu.pk" type="email" />
              </div>
              <button type="submit" className="btn btn-primary" disabled={!inviteEmail.trim() || inviting}><UserPlus size={15} aria-hidden /> {inviting ? "Inviting..." : "Invite admin"}</button>
            </div>
            {inviteMsg && <div style={{ marginTop: 10 }}><Alert tone={inviteMsg.ok ? "success" : "error"}>{inviteMsg.text}</Alert></div>}
            <p className="hint" style={{ marginTop: 10 }}>
              A new person gets an invite email to set a password. After that they sign in from the Admin tab with an email sign-in link.
              If the email already has an account, it becomes an admin right away.
            </p>
          </form>
        </section>

        <div className="grid-3" style={{ alignItems: "start" }}>
          <section className="card">
            <h3 className="row" style={{ gap: 10, marginBottom: 12 }}><span className="icon-tile icon-tile-sm icon-tile-gold" aria-hidden><UserRound size={16} /></span> Your account</h3>
            <div className="strong">{me?.name ?? "Admin"}</div>
            <div className="small muted" style={{ marginBottom: 14, overflowWrap: "anywhere" }}>{me?.email}</div>
            <button type="button" className="btn btn-block" disabled={pwBusy} onClick={() => void changePassword()}><KeyRound size={15} aria-hidden /> {pwBusy ? "Sending..." : "Change password (email link)"}</button>
            {pwMsg && <div style={{ marginTop: 10 }}><Alert tone={pwMsg.ok ? "success" : "error"}>{pwMsg.text}</Alert></div>}
          </section>

          <section className="card">
            <h3 className="row" style={{ gap: 10, marginBottom: 8 }}><span className="icon-tile icon-tile-sm icon-tile-green" aria-hidden><Stethoscope size={16} /></span> System health</h3>
            {status.length === 0 && <p className="small muted">Checking...</p>}
            <ul className="list">
              {status.map((s) => (
                <li key={s.label} style={{ justifyContent: "space-between", padding: "8px 0" }}>
                  <span className="small">{s.label}</span>
                  <span className={`badge badge-dot ${s.ok ? "badge-success" : "badge-warning"}`} style={{ textTransform: "none", letterSpacing: 0, whiteSpace: "normal", textAlign: "right" }}>{s.detail}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h3 className="row" style={{ gap: 10, marginBottom: 8 }}><span className="icon-tile icon-tile-sm icon-tile-ink" aria-hidden><SlidersHorizontal size={16} /></span> Where to change things</h3>
            <ul className="list">
              {[
                { label: "AI answers (prompt, creativity, sources)", route: "/admin/ai" },
                { label: "AI knowledge (files and web pages)", route: "/admin/rag" },
                { label: "Programs, fees, deadlines, scholarships", route: "/admin/data" },
                { label: "Voice calls", route: "/admin/calls" },
              ].map((l) => (
                <li key={l.route}>
                  <button type="button" className="list-btn" onClick={() => navigate(l.route)}>
                    <span className="small grow">{l.label}</span><ChevronRight size={15} className="faint" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
