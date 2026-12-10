import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import logoSrc from "@/assets/logo.svg";
import { clearSession, getSession } from "@/lib/api";

const navItems = [
  { label: "Dashboard", icon: "⊞", route: "/admin/dashboard" },
  { label: "Automated Calls", icon: "📞", route: "/admin/calls" },
  { label: "RAG Data Sources", icon: "🗄️", route: "/admin/rag" },
  { label: "Applicants", icon: "👥", route: "/admin/applications" },
  { label: "University Data", icon: "🏫", route: "/admin/data" },
  { label: "Communication Logs", icon: "💬", route: "/admin/communication" },
  { label: "AI Chat / LLM", icon: "🤖", route: "/admin/ai" },
  { label: "Settings", icon: "⚙️", route: "/admin/settings" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (route: string) => { setMenuOpen(false); navigate(route); };
  const current = navItems.find((n) => n.route === location.pathname)?.label ?? "Admin";

  return (
    <div className="admin-shell" style={{ display: "flex", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>
      {/* Phone / tablet top bar */}
      <div className="admin-topbar">
        <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)}
          style={{ background: "none", border: "none", color: "#fff", fontSize: "22px", cursor: "pointer", padding: "4px 6px" }}>☰</button>
        <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "15px" }}>{current}</span>
        <img src={logoSrc} alt="" style={{ width: 26, height: 26, objectFit: "contain", background: "rgba(255,255,255,0.12)", borderRadius: 6 }} />
      </div>
      {menuOpen && <div className="admin-backdrop" onClick={() => setMenuOpen(false)} />}

      {/* Sidebar */}
      <aside className={`admin-sidebar${menuOpen ? " open" : ""}`} style={{
        width: 220, background: "#0f172a", flexShrink: 0,
        display: "flex", flexDirection: "column",
        // Stays in place while the page scrolls; scrolls by itself only if the screen is very short / zoomed.
        position: "sticky", top: 0, height: "100vh", alignSelf: "flex-start", overflowY: "auto", zIndex: 40,
      }}>
        {/* Logo */}
        <div
          onClick={() => go("/admin/dashboard")}
          style={{
            padding: "20px 20px 16px", display: "flex", alignItems: "center", gap: "10px",
            cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: "10px",
            background: "rgba(255,255,255,0.12)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <img src={logoSrc} alt="UniAssist" style={{ width: 24, height: 24, objectFit: "contain" }} />
          </div>
          <div>
            <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "15px", color: "#fff" }}>UniAssist</div>
            <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.5)", letterSpacing: "0.04em" }}>Admin Portal</div>
          </div>
        </div>

        <div style={{ padding: "16px 12px 8px" }}>
          <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.35)", fontWeight: 700, letterSpacing: "0.08em", paddingLeft: "8px", marginBottom: "8px" }}>
            MAIN MENU
          </div>
          {navItems.map((item) => {
            const active = location.pathname === item.route;
            return (
              <button
                key={item.route}
                onClick={() => go(item.route)}
                style={{
                  width: "100%", padding: "10px 12px", borderRadius: "10px",
                  background: active ? "rgba(37,99,235,0.9)" : "none",
                  border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "10px",
                  color: active ? "#fff" : "rgba(255,255,255,0.6)",
                  fontSize: "13.5px", fontWeight: active ? 600 : 400,
                  marginBottom: "2px", textAlign: "left",
                  transition: "all 0.15s",
                  position: "relative",
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.07)"; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "none"; }}
              >
                <span style={{ fontSize: "15px", width: 20, textAlign: "center" }}>{item.icon}</span>
                {item.label}
                {active && (
                  <span style={{
                    marginLeft: "auto", width: 7, height: 7,
                    borderRadius: "50%", background: "#60a5fa",
                    boxShadow: "0 0 8px #60a5fa",
                  }} />
                )}
              </button>
            );
          })}
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Admin user */}
        <div style={{
          padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "flex", alignItems: "center", gap: "10px",
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "linear-gradient(135deg,#3b82f6,#2563eb)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "12px", color: "#fff", fontWeight: 700, flexShrink: 0,
          }}>{(getSession()?.name ?? "Admin").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "13px", color: "#fff", fontWeight: 600, fontFamily: "'Poppins', sans-serif" }}>{getSession()?.name ?? getSession()?.email ?? "Admin"}</div>
            <div style={{ fontSize: "10.5px", color: "rgba(255,255,255,0.45)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {getSession()?.email ?? ""}
            </div>
          </div>
          <button
            onClick={() => { clearSession(); navigate("/"); }}
            style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.5)", padding: "2px" }}
            title="Logout" aria-label="Logout"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main" style={{ flex: 1, background: "#f8faff", minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
