import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AnimatedBackground from "../components/AnimatedBackground";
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

  const input: React.CSSProperties = {
    width: "100%", padding: "12px 14px", borderRadius: "11px", border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.07)", color: "#e2eeff", fontSize: "14px", outline: "none",
  };

  return (
    <div style={{ width: "100%", minHeight: "100dvh", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", padding: "16px" }}>
      <AnimatedBackground />
      <div style={{
        position: "relative", zIndex: 10, width: "min(420px, 100%)", padding: "28px",
        background: "rgba(15,23,42,0.78)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "18px",
        color: "#e2eeff", fontFamily: "'Inter', sans-serif", display: "flex", flexDirection: "column", gap: "12px",
      }}>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: "20px", fontWeight: 700, margin: 0, textAlign: "center" }}>
          {kind === "invite" ? "Welcome! Set your password" : "Set a new password"}
        </h1>
        {error && (
          <div role="alert" style={{ padding: "9px 12px", borderRadius: "9px", fontSize: "12.5px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "rgba(252,165,165,0.95)" }}>
            {error}
          </div>
        )}
        {token.current !== null || !error ? (
          <>
            <input type="password" placeholder="New password (8+ letters & numbers)" autoComplete="new-password"
              value={password} onChange={(e) => setPassword(e.target.value)} style={input} />
            <input type="password" placeholder="Confirm new password" autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void save(); }} style={input} />
            <button type="button" onClick={save} disabled={busy} style={{
              padding: "12px", borderRadius: "11px", border: "none", cursor: busy ? "wait" : "pointer",
              background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", fontWeight: 600, fontSize: "14px",
            }}>{busy ? "Saving..." : "Save password"}</button>
          </>
        ) : null}
        <button type="button" onClick={() => navigate("/", { replace: true })} style={{
          background: "none", border: "none", color: "rgba(96,165,250,0.9)", cursor: "pointer", fontSize: "13px",
        }}>Back to login</button>
      </div>
    </div>
  );
}
