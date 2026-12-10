import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, GraduationCap, ShieldCheck, Mail, LockKeyhole, Compass, MailCheck } from "lucide-react";
import { BRAND } from "@/brand";
import { api, saveSession, type Role } from "@/lib/api";
import { Alert } from "./ui";
import SignupForm from "./SignupForm";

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
    <div className="otp" role="group" aria-label="6-digit code">
      {value.map((v, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          maxLength={1}
          value={v}
          className={v ? "filled" : ""}
          onChange={(e) => handle(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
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

  const switchMode = (m: "student" | "admin") => {
    setMode(m); setView("login"); setError(null); setInfo(null); setOtpSent(false); setOtp(["", "", "", "", "", ""]);
  };

  return (
    <div className="auth-card fade-up">
      <div style={{ marginBottom: 20 }}>
        <span className="eyebrow">{view === "signup" ? "New student" : "Welcome back"}</span>
        <h2 style={{ marginTop: 6 }}>{view === "signup" ? "Create your account" : "Sign in to the portal"}</h2>
        <p className="sub">
          {view === "signup"
            ? "It takes a minute. You can add your marks and documents later."
            : `${BRAND.university} admissions: programs, eligibility, applications and help.`}
        </p>
      </div>

      {view === "login" && (
        <div className="segmented" role="tablist" aria-label="Login type" style={{ marginBottom: 20 }}>
          {(["student", "admin"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}>
              {m === "student" ? <GraduationCap size={16} aria-hidden /> : <ShieldCheck size={16} aria-hidden />}
              {m === "student" ? "Student" : "Admin"}
            </button>
          ))}
        </div>
      )}

      {(error || info) && (
        <Alert tone={error ? "error" : "success"} className="fade-up">
          {error ?? info}
          {error && needsVerify && mode === "student" && (
            <div style={{ marginTop: 8 }}>
              <button type="button" className="btn btn-sm" onClick={handleResend} disabled={busy}>
                <MailCheck size={14} /> Resend verification email
              </button>
              <div style={{ marginTop: 6 }}>Tip: open only the newest email. Older links stop working. Check Spam too.</div>
            </div>
          )}
        </Alert>
      )}
      {(error || info) && <div style={{ height: 14 }} />}

      {mode === "student" && view === "signup" && (
        <SignupForm
          onDone={(msg) => { setView("login"); setError(null); setInfo(msg); }}
          onBack={() => { setView("login"); setError(null); }} onError={setError} />
      )}

      {/* ── STUDENT FORM ── */}
      {mode === "student" && view === "login" && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void handleStudentLogin(); }} noValidate>
          <div className="field">
            <label className="label" htmlFor="login-email">Email address</label>
            <div className="input-group">
              <Mail size={16} aria-hidden />
              <input id="login-email" className="input" type="email" placeholder="you@example.com" autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="login-password">Password</label>
            <div className="input-group">
              <LockKeyhole size={16} aria-hidden />
              <input id="login-password" className="input" type={showPassword ? "text" : "password"} placeholder="Your password"
                value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                style={{ paddingRight: 46 }} />
              <button type="button" className="btn btn-ghost btn-icon btn-sm input-affix" onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="row-between">
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button type="button" className="btn-link btn small" onClick={() => void handleForgot()}>Forgot password?</button>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? <><span className="spinner" style={{ borderColor: "rgba(255,255,255,0.4)", borderTopColor: "#fff" }} /> Signing in...</> : "Sign in"}
          </button>

          <p className="center small muted">
            New student?{" "}
            <button type="button" className="btn btn-link small" onClick={() => { setView("signup"); setError(null); setInfo(null); }}>
              Create an account
            </button>
          </p>

          <div className="or-divider">OR</div>

          <button type="button" className="btn btn-block" onClick={() => navigate("/student/programs")}>
            <Compass size={16} aria-hidden /> Continue as guest: explore programs
          </button>
        </form>
      )}

      {/* ── ADMIN FORM ── */}
      {mode === "admin" && (
        <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void (otpSent ? handleVerifyOtp() : handleSendOtp()); }}>
          <Alert tone="info">Admins sign in with a one-time link sent to their university email. No password needed.</Alert>

          <div className="field">
            <label className="label" htmlFor="admin-email">Admin email</label>
            <div className="input-group">
              <Mail size={16} aria-hidden />
              <input id="admin-email" className="input" type="email" placeholder="admin@example.com" autoComplete="email"
                value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} />
            </div>
          </div>

          {!otpSent ? (
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={!adminEmail || busy}>
              {busy ? "Sending..." : "Email me a sign-in link"}
            </button>
          ) : (
            <>
              <div className="card card-sunken" style={{ padding: 14 }}>
                <p className="small center">
                  We emailed a sign-in link to <strong>{adminEmail}</strong>. Open the email and click <strong>Sign in</strong>.
                </p>
              </div>
              <div className="field">
                <span className="label center">Email shows a 6-digit code instead? Enter it here</span>
                <OtpInput value={otp} onChange={setOtp} />
              </div>

              <div className="center small">
                {otpTimer > 0 ? (
                  <span className="muted">Resend in <strong>{otpTimer}s</strong></span>
                ) : (
                  <button type="button" className="btn btn-link small" onClick={() => void handleSendOtp()}>Resend email</button>
                )}
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? "Verifying..." : "Verify code and sign in"}
              </button>
            </>
          )}
        </form>
      )}

      <p className="center xsmall muted" style={{ marginTop: 22 }}>
        Need help?{" "}
        <a href={BRAND.contactUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>Contact the admissions office</a>
      </p>
    </div>
  );
}
