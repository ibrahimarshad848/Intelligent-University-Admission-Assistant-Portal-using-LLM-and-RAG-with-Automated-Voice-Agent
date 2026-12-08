import { useNavigate } from "react-router-dom";
import logoSrc from "@/assets/logo.svg";
import { clearSession, getSession } from "@/lib/api";

export default function StudentNavbar({ userName }: { userName?: string }) {
  const navigate = useNavigate();
  const session = getSession();
  userName = userName ?? session?.name?.split(" ")[0] ?? "Guest";
  const initials = userName.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "ST";

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "#ffffff",
      borderBottom: "1px solid #e5eaf5",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 clamp(10px, 3vw, 24px)", height: "60px", gap: "8px",
      boxShadow: "0 1px 8px rgba(37,99,235,0.07)",
    }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
        onClick={() => navigate(session?.role === "admin" ? "/admin/dashboard" : session ? "/student/dashboard" : "/")}
      >
        <img src={logoSrc} alt="UniAssist" style={{ width: 32, height: 32, objectFit: "contain" }} />
        <span style={{
          fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "18px",
          color: "#2563eb", letterSpacing: "-0.01em",
        }}>UniAssist</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "clamp(8px, 2vw, 16px)" }}>
        {session?.role === "student" ? (
          <button
            onClick={() => navigate("/student/applications")}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center", gap: "6px", color: "#2563eb", fontWeight: 600, fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
            aria-label="My applications"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
            </svg>
            <span className="hide-mobile">My Applications</span>
          </button>
        ) : (
          <button onClick={() => navigate("/")}
            style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}>
            Sign in
          </button>
        )}

        {session && <div role={session.role === "student" ? "button" : undefined} title={session.role === "student" ? "My Profile" : undefined}
          onClick={() => { if (session.role === "student") navigate("/student/profile"); }}
          style={{ display: "flex", alignItems: "center", gap: "8px", cursor: session.role === "student" ? "pointer" : "default" }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 700, fontSize: "13px", fontFamily: "'Poppins', sans-serif",
          }}>
            {initials}
          </div>
          <div className="hide-mobile" style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b" }}>
              {userName}
            </span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#64748b" }}>{session?.role === "admin" ? "Admin" : "My Profile"}</span>
          </div>
        </div>}

        {session && <button
          onClick={() => { clearSession(); navigate("/"); }}
          aria-label="Logout"
          style={{
            display: "flex", alignItems: "center", gap: "5px",
            background: "none", border: "1px solid #e2e8f0", borderRadius: "8px",
            padding: "6px 12px", cursor: "pointer", color: "#64748b",
            fontFamily: "'Inter', sans-serif", fontSize: "13px", fontWeight: 500,
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563eb"; e.currentTarget.style.color = "#2563eb"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#64748b"; }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span className="hide-mobile">Logout</span>
        </button>}
      </div>
    </nav>
  );
}
