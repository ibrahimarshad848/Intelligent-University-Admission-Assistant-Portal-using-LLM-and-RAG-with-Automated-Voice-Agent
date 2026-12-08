import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AnimatedBackground from "../components/AnimatedBackground";
import { api, clearSession, saveSession, type Role } from "@/lib/api";

type Me = { profile: { role: Role; full_name: string | null; email: string } };

/**
 * The admin sign-in email links here. Supabase puts the login token after the "#":
 *   /admin/magic#access_token=...&refresh_token=...&type=magiclink
 * or an error if the link is old or already used:
 *   /admin/magic#error=access_denied&error_code=otp_expired&error_description=...
 */
export default function AdminMagicLink() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;  // React dev mode runs effects twice
    started.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    // Remove the token from the address bar right away.
    window.history.replaceState(null, "", window.location.pathname);

    const token = params.get("access_token");
    const refresh = params.get("refresh_token") ?? undefined;
    if (!token) {
      const why = params.get("error_description")?.replace(/\+/g, " ");
      setError(why ? `${why}. Please request a new sign-in link.` : "This sign-in link is not valid. Please request a new one.");
      return;
    }

    (async () => {
      try {
        saveSession({ token, refresh, role: "admin", name: null, email: "" }, true);
        const me = await api<Me>("/auth/me");
        if (me.profile.role !== "admin") {
          clearSession();
          setError("This account is not an admin.");
          return;
        }
        saveSession({ token, refresh, role: "admin", name: me.profile.full_name, email: me.profile.email }, true);
        navigate("/admin/dashboard", { replace: true });
      } catch (e) {
        clearSession();
        setError((e as Error).message);
      }
    })();
  }, [navigate]);

  return (
    <div style={{ width: "100%", minHeight: "100dvh", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <AnimatedBackground />
      <div style={{
        position: "relative", zIndex: 10, width: "min(420px, 90vw)", padding: "28px",
        background: "rgba(15,23,42,0.72)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "18px",
        textAlign: "center", color: "#e2eeff", fontFamily: "'Inter', sans-serif",
      }}>
        {error ? (
          <>
            <p style={{ fontSize: "15px", fontWeight: 600, marginBottom: "10px", color: "rgba(252,165,165,0.95)" }}>Could not sign you in</p>
            <p style={{ fontSize: "13px", color: "rgba(226,238,255,0.75)", marginBottom: "18px" }}>{error}</p>
            <button type="button" onClick={() => navigate("/", { replace: true })}
              style={{ padding: "10px 18px", borderRadius: "10px", border: "none", cursor: "pointer",
                background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", fontWeight: 600 }}>
              Back to login
            </button>
          </>
        ) : (
          <p style={{ fontSize: "14px" }}>Signing you in...</p>
        )}
      </div>
    </div>
  );
}
