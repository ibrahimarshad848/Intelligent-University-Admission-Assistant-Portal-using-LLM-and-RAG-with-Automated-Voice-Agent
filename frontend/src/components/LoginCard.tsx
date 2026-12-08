import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoSrc from "@/assets/logo.svg";
import { api, saveSession, type Role } from "@/lib/api";
import SignupForm from "./SignupForm";

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );

function OtpInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handle = (idx: number, raw: string) => {
    const ch = raw.replace(/\D/g, "").slice(-1);
    const next = [...value];
    next[idx] = ch;
    onChange(next);
    if (ch && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKey = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6).split("");
    const next = [...value];
    digits.forEach((d, i) => { if (i < 6) next[i] = d; });
    onChange(next);
    const last = Math.min(digits.length, 5);
    refs.current[last]?.focus();
  };

  return (
    <div style={{ display: "flex", gap: "6px", justifyContent: "center" }}>
      {value.map((v, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={v}
          onChange={(e) => handle(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          style={{
            width: "min(44px, 12vw)",
            height: "50px",
            minWidth: 0,
            textAlign: "center",
            fontSize: "20px",
            fontWeight: 700,
            fontFamily: "'Poppins', sans-serif",
            color: "#e2eeff",
            background: v ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.07)",
            border: `1.5px solid ${v ? "rgba(96,165,250,0.6)" : "rgba(255,255,255,0.14)"}`,
            borderRadius: "10px",
            outline: "none",
            transition: "all 0.18s ease",
            boxShadow: v ? "0 0 0 3px rgba(59,130,246,0.12)" : "none",
            caretColor: "#60a5fa",
          }}
        />
      ))}
    </div>
  );
}

export default function LoginCard() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"student" | "admin">("student");

  // Student state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);

  // Admin state
  const [adminEmail, setAdminEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpTimer, setOtpTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [view, setView] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = useState(false);

  type LoginResult = { access_token: string; refresh_token?: string };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("error_code") || hash.get("error")) {
      // Supabase sends people back here when a link is old, already used or replaced by a newer one
      setError(hash.get("error_code") === "otp_expired"
        ? "This verification link has expired or was replaced by a newer one. Press \"Resend verification email\" and open only the newest email."
        : `Verification failed: ${hash.get("error_description") ?? hash.get("error")}`);
      setNeedsVerify(true);
    } else if (params.get("verified") || hash.get("type") === "signup") {
      setInfo("Your email is verified. You can now sign in.");
    }
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (params.get("password")) setInfo("Your new password is saved. Please sign in.");
  }, []);
  type Me = { profile: { role: Role; full_name: string | null; email: string } };

  const finishLogin = async (res: LoginResult, keep: boolean) => {
    const token = res.access_token;
    const refresh = res.refresh_token;
    saveSession({ token, refresh, role: "student", name: null, email: "" }, keep);
    const me = await api<Me>("/auth/me");
    saveSession({ token, refresh, role: me.profile.role, name: me.profile.full_name, email: me.profile.email }, keep);
    navigate(me.profile.role === "admin" ? "/admin/dashboard" : "/student/dashboard");
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null); setInfo(null);
    try { await fn(); } catch (e) {
      const m = (e as Error).message;
      setError(m);
      if (/verify your email/i.test(m)) setNeedsVerify(true);
    } finally { setBusy(false); }
  };

  const handleResend = () => run(async () => {
    if (!email.trim()) throw new Error("Enter your email above first, then press Resend");
    const res = await api<{ message: string }>("/auth/resend-verification", { method: "POST", json: { email: email.trim() } });
    setNeedsVerify(false);
    setInfo(res.message);
  });

  const handleStudentLogin = () => run(async () => {
    if (busy) return;
    if (!email.trim() || !password) throw new Error("Please enter your email and password");
    const res = await api<LoginResult>("/auth/login", { method: "POST", json: { email: email.trim(), password } });
    await finishLogin(res, remember);
  });

  const handleForgot = () => run(async () => {
    if (!email.trim()) throw new Error("Enter your email above first, then press Forgot Password");
    const res = await api<{ message: string }>("/auth/forgot-password", { method: "POST", json: { email: email.trim() } });
    setInfo(res.message);
  });

  const handleVerifyOtp = () => run(async () => {
    const code = otp.join("");
    if (code.length !== 6) throw new Error("Enter the 6-digit code from your email");
    const res = await api<LoginResult>("/auth/admin/otp/verify", { method: "POST", json: { email: adminEmail.trim(), code } });
    await finishLogin(res, true);
  });

  const startTimer = () => {
    setOtpTimer(60);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOtpTimer((t) => {
        if (t <= 1) { clearInterval(timerRef.current!); return 0; }
        return t - 1;
      });
    }, 1000);
  };

  const handleSendOtp = () => run(async () => {
    if (!adminEmail.trim()) return;
    await api("/auth/admin/otp/send", { method: "POST", json: { email: adminEmail.trim() } });
    setOtpSent(true);
    setOtp(["", "", "", "", "", ""]);
    startTimer();
  });

  const inputStyle = (field: string): React.CSSProperties => ({
    width: "100%",
    padding: "12px 14px",
    background: "rgba(255,255,255,0.07)",
    border: `1px solid ${focusedField === field ? "rgba(96,165,250,0.55)" : "rgba(255,255,255,0.12)"}`,
    borderRadius: "11px",
    color: "#e2eeff",
    fontSize: "13.5px",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 400,
    outline: "none",
    transition: "all 0.2s ease",
    boxShadow: focusedField === field
      ? "0 0 0 3px rgba(59,130,246,0.13), inset 0 1px 2px rgba(0,0,0,0.1)"
      : "inset 0 1px 2px rgba(0,0,0,0.07)",
    backdropFilter: "blur(4px)",
  });

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "12.5px",
    fontWeight: 500,
    color: "rgba(226,238,255,0.75)",
    marginBottom: "7px",
    fontFamily: "'Inter', sans-serif",
    letterSpacing: "0.01em",
  };

  return (
    <div
      className="fade-up"
      style={{
        width: "100%",
        maxWidth: "420px",
        background: "rgba(8,20,50,0.55)",
        backdropFilter: "blur(36px)",
        WebkitBackdropFilter: "blur(36px)",
        border: "1px solid rgba(255,255,255,0.11)",
        borderRadius: "20px",
        padding: "clamp(22px, 6vw, 32px) clamp(18px, 6vw, 32px) 28px",
        boxShadow:
          "0 40px 90px rgba(0,0,0,0.6), 0 4px 28px rgba(37,99,235,0.15), inset 0 1px 0 rgba(255,255,255,0.09)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top shimmer line */}
      <div
        style={{
          position: "absolute", top: 0, left: "15%", right: "15%", height: "1px",
          background: "linear-gradient(90deg, transparent, rgba(96,165,250,0.55), transparent)",
        }}
      />

      {/* Logo */}
      <div className="flex flex-col items-center" style={{ marginBottom: "20px" }}>
        <div
          style={{
            width: 60, height: 60,
            borderRadius: "14px",
            background: "#ffffff",
            border: "1.5px solid rgba(96,165,250,0.25)",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: "16px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.25), 0 0 0 4px rgba(59,130,246,0.1)",
          }}
        >
          <img
            src={logoSrc}
            alt="University AI"
            style={{ width: 42, height: 42, objectFit: "contain" }}
          />
        </div>
        <h1 style={{
          fontFamily: "'Poppins', sans-serif", fontSize: "22px", fontWeight: 700,
          color: "#ffffff", letterSpacing: "-0.02em", margin: 0, lineHeight: 1.2, textAlign: "center",
        }}>
          Welcome Back
        </h1>
        <p style={{
          fontFamily: "'Inter', sans-serif", fontSize: "13px",
          color: "rgba(148,197,255,0.7)", marginTop: "6px",
          textAlign: "center", lineHeight: 1.5, maxWidth: "290px",
        }}>
          Sign in to access your Intelligent University Admissions Assistant.
        </p>
      </div>

      {/* Mode tabs */}
      <div
        style={{
          display: "flex",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "10px",
          padding: "3px",
          marginBottom: "22px",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {(["student", "admin"] as const).map((m) => (
          <button
            key={m}
            onClick={() => { setMode(m); setView("login"); setError(null); setInfo(null); setOtpSent(false); setOtp(["","","","","",""]); }}
            style={{
              flex: 1,
              padding: "8px 0",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontSize: "13px",
              fontWeight: mode === m ? 600 : 400,
              color: mode === m ? "#ffffff" : "rgba(148,197,255,0.55)",
              background: mode === m
                ? "linear-gradient(135deg, #2563eb, #1d4ed8)"
                : "transparent",
              boxShadow: mode === m ? "0 2px 10px rgba(37,99,235,0.35)" : "none",
              transition: "all 0.22s ease",
            }}
          >
            {m === "student" ? "🎓  Student Login" : "🛡️  Admin Login"}
          </button>
        ))}
      </div>

      {(error || info) && (
        <div role="alert" style={{
          marginBottom: "14px", padding: "9px 12px", borderRadius: "9px", fontFamily: "'Inter'", fontSize: "12.5px", lineHeight: 1.45,
          background: error ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)",
          border: `1px solid ${error ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`,
          color: error ? "rgba(252,165,165,0.95)" : "rgba(134,239,172,0.95)",
        }}>
          {error ?? info}
          {error && needsVerify && mode === "student" && (
            <div style={{ marginTop: "8px" }}>
              <button type="button" onClick={handleResend} disabled={busy} style={{
                background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff",
                borderRadius: "7px", padding: "6px 10px", fontSize: "12px", fontWeight: 600, cursor: "pointer",
              }}>Resend verification email</button>
              <div style={{ marginTop: "6px", color: "rgba(226,232,240,0.85)" }}>
                Tip: open only the newest email. Older links stop working. Check Spam too.
              </div>
            </div>
          )}
        </div>
      )}

      {mode === "student" && view === "signup" && (
        <SignupForm inputStyle={inputStyle} labelStyle={labelStyle} setFocusedField={setFocusedField}
          onDone={(msg) => { setView("login"); setError(null); setInfo(msg); }}
          onBack={() => { setView("login"); setError(null); }} onError={setError} />
      )}

      {/* ── STUDENT FORM ── */}
      {mode === "student" && view === "login" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={labelStyle}>Email Address</label>
            <input
              type="email" placeholder="you@example.com" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void handleStudentLogin(); }}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(null)}
              style={inputStyle("email")}
            />
          </div>

          <div>
            <label style={labelStyle}>Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••••"
                value={password} onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void handleStudentLogin(); }}
                autoComplete="current-password"
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
                style={{ ...inputStyle("password"), paddingRight: "42px" }}
              />
              <button
                type="button" onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute", right: "13px", top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer",
                  color: "rgba(148,197,255,0.55)", display: "flex", alignItems: "center", padding: 0,
                  transition: "color 0.2s",
                }}
                onMouseEnter={(e) => { (e.currentTarget).style.color = "rgba(148,197,255,1)"; }}
                onMouseLeave={(e) => { (e.currentTarget).style.color = "rgba(148,197,255,0.55)"; }}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label
              onClick={() => setRemember(!remember)}
              style={{
                display: "flex", alignItems: "center", gap: "7px", cursor: "pointer",
                fontFamily: "'Inter', sans-serif", fontSize: "12.5px",
                color: "rgba(148,197,255,0.7)", userSelect: "none",
              }}
            >
              <div style={{
                width: "15px", height: "15px", borderRadius: "4px", flexShrink: 0,
                border: `1.5px solid ${remember ? "#3b82f6" : "rgba(96,165,250,0.3)"}`,
                background: remember ? "linear-gradient(135deg,#3b82f6,#2563eb)" : "rgba(255,255,255,0.05)",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.18s ease",
              }}>
                {remember && (
                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                    <path d="M1 3L3.5 5.5L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              Remember me
            </label>
            <a href="#" onClick={(e) => { e.preventDefault(); void handleForgot(); }} style={{ fontFamily: "'Inter'", fontSize: "12.5px", color: "rgba(96,165,250,0.85)", textDecoration: "none", fontWeight: 500, transition: "color 0.2s" }}
              onMouseEnter={(e) => { (e.target as HTMLAnchorElement).style.color = "rgba(147,197,253,1)"; }}
              onMouseLeave={(e) => { (e.target as HTMLAnchorElement).style.color = "rgba(96,165,250,0.85)"; }}>
              Forgot Password?
            </a>
          </div>

          <SignInButton label={busy ? "Signing in..." : "Sign In"} onClick={handleStudentLogin} />

          <p style={{ fontFamily: "'Inter'", fontSize: "12.5px", color: "rgba(148,197,255,0.6)", textAlign: "center", margin: 0 }}>
            New student?{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); setView("signup"); setError(null); setInfo(null); }}
              style={{ color: "rgba(96,165,250,0.9)", fontWeight: 600, textDecoration: "none" }}>
              Create an account
            </a>
          </p>

          <Divider />

          <GuestButton onClick={() => navigate("/student/programs")} />
        </div>
      )}

      {/* ── ADMIN FORM ── */}
      {mode === "admin" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Admin badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
            borderRadius: "8px", padding: "8px 12px",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(252,165,165,0.9)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span style={{ fontFamily: "'Inter'", fontSize: "12px", color: "rgba(252,165,165,0.85)", fontWeight: 500 }}>
              Admin access — sign-in link sent to your email
            </span>
          </div>

          <div>
            <label style={labelStyle}>Admin Email</label>
            <input
              type="email" placeholder="admin@example.com" autoComplete="email"
              value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !otpSent) void handleSendOtp(); }}
              onFocus={() => setFocusedField("adminEmail")}
              onBlur={() => setFocusedField(null)}
              style={inputStyle("adminEmail")}
            />
          </div>

          {!otpSent ? (
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={!adminEmail}
              style={{
                width: "100%", padding: "13px",
                background: adminEmail
                  ? "linear-gradient(135deg,#2563eb,#1d4ed8)"
                  : "rgba(255,255,255,0.06)",
                border: "none", borderRadius: "11px",
                color: adminEmail ? "#fff" : "rgba(148,197,255,0.35)",
                fontSize: "14px", fontWeight: 600, fontFamily: "'Poppins'",
                cursor: adminEmail ? "pointer" : "not-allowed",
                transition: "all 0.22s ease",
                boxShadow: adminEmail ? "0 4px 18px rgba(37,99,235,0.35)" : "none",
              }}
              onMouseEnter={(e) => { if (adminEmail) { (e.currentTarget).style.transform = "translateY(-1px)"; (e.currentTarget).style.boxShadow = "0 6px 24px rgba(59,130,246,0.45)"; }}}
              onMouseLeave={(e) => { (e.currentTarget).style.transform = "translateY(0)"; (e.currentTarget).style.boxShadow = adminEmail ? "0 4px 18px rgba(37,99,235,0.35)" : "none"; }}
            >
              {busy ? "Sending..." : "Email Me a Sign-in Link"}
            </button>
          ) : (
            <>
              <div>
                <p style={{ fontFamily: "'Inter'", fontSize: "13px", color: "rgba(226,238,255,0.85)", textAlign: "center", marginBottom: "6px", lineHeight: 1.5 }}>
                  We emailed a sign-in link to <strong style={{ color: "rgba(147,197,253,0.9)" }}>{adminEmail}</strong>.
                  Open the email and click <strong>Sign in</strong>.
                </p>
                <label style={{ ...labelStyle, textAlign: "center", display: "block", marginTop: "10px" }}>
                  Email shows a 6-digit code instead? Enter it here
                </label>
                <OtpInput value={otp} onChange={setOtp} />
              </div>

              {/* Resend timer */}
              <div style={{ textAlign: "center" }}>
                {otpTimer > 0 ? (
                  <span style={{ fontFamily: "'Inter'", fontSize: "12.5px", color: "rgba(148,197,255,0.5)" }}>
                    Resend in <strong style={{ color: "rgba(96,165,250,0.8)" }}>{otpTimer}s</strong>
                  </span>
                ) : (
                  <button type="button" onClick={handleSendOtp}
                    style={{ fontFamily: "'Inter'", fontSize: "12.5px", color: "rgba(96,165,250,0.85)", background: "none", border: "none", cursor: "pointer", fontWeight: 500, textDecoration: "underline", textUnderlineOffset: "2px" }}>
                    Resend email
                  </button>
                )}
              </div>

              <SignInButton label={busy ? "Verifying..." : "Verify Code & Sign In"} onClick={handleVerifyOtp} />
            </>
          )}
        </div>
      )}

      {/* Footer */}
      <p style={{
        fontFamily: "'Inter'", fontSize: "12px", color: "rgba(148,197,255,0.4)",
        textAlign: "center", marginTop: "20px", lineHeight: 1.5,
      }}>
        Need help?{" "}
        <a href="https://indus.edu.pk/contact.php" target="_blank" rel="noopener noreferrer" style={{ color: "rgba(96,165,250,0.65)", textDecoration: "none", fontWeight: 500, transition: "color 0.2s" }}
          onMouseEnter={(e) => { (e.target as HTMLAnchorElement).style.color = "rgba(147,197,253,1)"; }}
          onMouseLeave={(e) => { (e.target as HTMLAnchorElement).style.color = "rgba(96,165,250,0.65)"; }}>
          Contact Admissions Office
        </a>
      </p>
    </div>
  );
}

function SignInButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: "100%", padding: "13px",
        background: "linear-gradient(135deg,#2563eb 0%,#1d4ed8 50%,#1e40af 100%)",
        border: "none", borderRadius: "11px", color: "#fff",
        fontSize: "14.5px", fontWeight: 600, fontFamily: "'Poppins'",
        cursor: "pointer", letterSpacing: "0.01em", transition: "all 0.22s ease",
        boxShadow: "0 4px 20px rgba(37,99,235,0.4), 0 1px 3px rgba(0,0,0,0.2)",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget).style.background = "linear-gradient(135deg,#3b82f6 0%,#2563eb 50%,#1d4ed8 100%)";
        (e.currentTarget).style.boxShadow = "0 6px 28px rgba(59,130,246,0.5)";
        (e.currentTarget).style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget).style.background = "linear-gradient(135deg,#2563eb 0%,#1d4ed8 50%,#1e40af 100%)";
        (e.currentTarget).style.boxShadow = "0 4px 20px rgba(37,99,235,0.4)";
        (e.currentTarget).style.transform = "translateY(0)";
      }}
    >
      {label}
    </button>
  );
}

function Divider() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", margin: "2px 0" }}>
      <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.09)" }} />
      <span style={{ fontFamily: "'Inter'", fontSize: "11.5px", color: "rgba(148,197,255,0.4)", fontWeight: 500, letterSpacing: "0.06em" }}>OR</span>
      <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.09)" }} />
    </div>
  );
}

function GuestButton({ onClick }: { onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick}
      style={{
        width: "100%", padding: "11px",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(96,165,250,0.22)",
        borderRadius: "11px", color: "rgba(147,197,253,0.85)",
        fontSize: "13.5px", fontWeight: 500, fontFamily: "'Inter'",
        cursor: "pointer", transition: "all 0.2s ease",
        display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
      }}
      onMouseEnter={(e) => { (e.currentTarget).style.background = "rgba(59,130,246,0.1)"; (e.currentTarget).style.borderColor = "rgba(96,165,250,0.45)"; (e.currentTarget).style.transform = "translateY(-1px)"; }}
      onMouseLeave={(e) => { (e.currentTarget).style.background = "rgba(255,255,255,0.05)"; (e.currentTarget).style.borderColor = "rgba(96,165,250,0.22)"; (e.currentTarget).style.transform = "translateY(0)"; }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
      </svg>
      Continue as Guest — Explore Programs
    </button>
  );
}
