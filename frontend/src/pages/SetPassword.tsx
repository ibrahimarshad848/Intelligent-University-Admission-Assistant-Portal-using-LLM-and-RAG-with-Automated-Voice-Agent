import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { Alert } from "../components/ui";
import { api } from "@/lib/api";

/**
 * Password reset and admin invite emails link here with a one-time token after "#":
 *   /set-password#access_token=...&type=recovery   (or type=invite)
 */
export default function SetPassword() {
  const navigate = useNavigate();
  const token = useRef<string | null>(null);
  const [kind, setKind] = useState<string>("recovery");
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    window.history.replaceState(null, "", window.location.pathname);
    token.current = params.get("access_token");
    setKind(params.get("type") ?? "recovery");
    if (!token.current) {
      const why = params.get("error_description")?.replace(/\+/g, " ");
      setError(why ? `${why}. Please request a new link.` : "This link is not valid or has expired. Please request a new one.");
    }
  }, []);

  const save = async () => {
    if (busy || !token.current) return;
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("Password must be at least 8 characters with letters and numbers"); return;
    }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setBusy(true);
    try {
      await api("/auth/set-password", { method: "POST", json: { access_token: token.current, password } });
      navigate("/?password=1", { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <form className="auth-card fade-up stack" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div>
          <span className="eyebrow">{kind === "invite" ? "Welcome" : "Account recovery"}</span>
          <h2 style={{ marginTop: 6 }}>{kind === "invite" ? "Set your password" : "Set a new password"}</h2>
          <p className="sub">Use at least 8 characters with letters and numbers.</p>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        {token.current !== null || !error ? (
          <>
            <div className="field">
              <label className="label" htmlFor="sp-new">New password</label>
              <input id="sp-new" className="input" type="password" placeholder="8+ letters and numbers" autoComplete="new-password"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="field">
              <label className="label" htmlFor="sp-confirm">Confirm new password</label>
              <input id="sp-confirm" className="input" type="password" autoComplete="new-password"
                value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? "Saving..." : "Save password"}
            </button>
          </>
        ) : null}
        <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate("/", { replace: true })}>Back to login</button>
      </form>
    </AuthLayout>
  );
}
