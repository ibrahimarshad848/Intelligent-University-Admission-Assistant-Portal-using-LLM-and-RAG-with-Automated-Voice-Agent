import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { Alert } from "../components/ui";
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
    <AuthLayout>
      <div className="auth-card fade-up" style={{ textAlign: "center" }}>
        <span className="eyebrow">Admin sign-in</span>
        {error ? (
          <div className="stack" style={{ marginTop: 10 }}>
            <h2>Could not sign you in</h2>
            <Alert tone="error">{error}</Alert>
            <button type="button" className="btn btn-primary btn-block" onClick={() => navigate("/", { replace: true })}>
              Back to login
            </button>
          </div>
        ) : (
          <div className="stack" style={{ marginTop: 10, alignItems: "center" }}>
            <h2>Signing you in...</h2>
            <span className="spinner spinner-lg" role="status" aria-label="Signing in" />
            <p className="sub">Checking your sign-in link. This takes a second.</p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
