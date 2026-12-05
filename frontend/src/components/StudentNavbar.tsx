import { useNavigate } from "react-router-dom";
import logoSrc from "@/assets/logo.svg";
import { clearSession, getSession } from "@/lib/api";

export default function StudentNavbar({ userName }: { userName?: string }) {
  const navigate = useNavigate();
  const session = getSession();
  userName = userName ?? session?.name?.split(" ")[0] ?? "Guest";
  const initials = userName.slice(0, 2).toUpperCase();

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "#ffffff",
      borderBottom: "1px solid #e5eaf5",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 24px", height: "60px",
      boxShadow: "0 1px 8px rgba(37,99,235,0.07)",
    }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
        onClick={() => navigate("/student/dashboard")}
      >
        <img src={logoSrc} alt="UniAssist" style={{ width: 32, height: 32, objectFit: "contain" }} />
        <span style={{
          fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "18px",
          color: "#2563eb", letterSpacing: "-0.01em",
        }}>UniAssist</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button
          style={{ background: "none", border: "none", cursor: "pointer", position: "relative", padding: "4px" }}
          aria-label="Notifications"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
          </svg>
          <span style={{
            position: "absolute", top: 0, right: 0, width: "8px", height: "8px",
            background: "#ef4444", borderRadius: "50%", border: "2px solid #fff",
          }} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 700, fontSize: "13px", fontFamily: "'Poppins', sans-serif",
          }}>
            {initials}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: "13px", color: "#1e293b" }}>
              {userName}
            </span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#64748b" }}>Student</span>
          </div>
        </div>

        <button
          onClick={() => { clearSession(); navigate("/"); }}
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
          Logout
        </button>
      </div>
    </nav>
  );
}
