import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, PhoneCall, Database, Users, Building2, MessagesSquare, Bot, Settings, LogOut, Menu, X,
} from "lucide-react";
import { BRAND } from "@/brand";
import { clearSession, getSession } from "@/lib/api";
import { initials } from "./ui";

type Item = { label: string; icon: typeof LayoutDashboard; route: string };
const groups: { label: string; items: Item[] }[] = [
  { label: "Overview", items: [{ label: "Dashboard", icon: LayoutDashboard, route: "/admin/dashboard" }] },
  { label: "Admissions", items: [
    { label: "Applicants", icon: Users, route: "/admin/applications" },
    { label: "Automated Calls", icon: PhoneCall, route: "/admin/calls" },
    { label: "Communication Logs", icon: MessagesSquare, route: "/admin/communication" },
  ] },
  { label: "Knowledge", items: [
    { label: "University Data", icon: Building2, route: "/admin/data" },
    { label: "RAG Data Sources", icon: Database, route: "/admin/rag" },
    { label: "AI Chat / LLM", icon: Bot, route: "/admin/ai" },
  ] },
  { label: "System", items: [{ label: "Settings", icon: Settings, route: "/admin/settings" }] },
];

/** Admin side: dark charcoal sticky sidebar with a red accent; slide-in menu on phones and tablets. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const session = getSession();
  const go = (route: string) => { setMenuOpen(false); navigate(route); };
  const current = groups.flatMap((g) => g.items).find((n) => n.route === location.pathname)?.label ?? "Admin";
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="shell">
      <header className="topbar topbar-dark">
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <Menu size={22} />
        </button>
        <span className="topbar-title">{current}</span>
        <img src={BRAND.logo} alt={BRAND.university} />
      </header>
      {menuOpen && <div className="shell-backdrop" onClick={() => setMenuOpen(false)} aria-hidden />}

      <aside className={`sidebar sidebar-dark${menuOpen ? " open" : ""}`} aria-label="Admin menu">
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <button type="button" className="sidebar-brand" onClick={() => go("/admin/dashboard")}>
            <img src={BRAND.logo} alt="" />
            <span style={{ minWidth: 0 }}>
              <span className="brand-name" style={{ display: "block" }}>{BRAND.university}</span>
              <span className="brand-sub">{BRAND.adminProduct}</span>
            </span>
          </button>
          {menuOpen && (
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Close menu" onClick={() => setMenuOpen(false)}
              style={{ alignSelf: "center", marginRight: 8 }}><X size={20} /></button>
          )}
        </div>

        <nav>
          {groups.map((g) => (
            <div key={g.label} className="sidebar-section">
              <div className="sidebar-label">{g.label}</div>
              {g.items.map((item) => {
                const active = location.pathname === item.route;
                const Icon = item.icon;
                return (
                  <button key={item.route} type="button" className={`nav-item${active ? " active" : ""}`}
                    aria-current={active ? "page" : undefined} onClick={() => go(item.route)}>
                    <Icon size={18} aria-hidden /> {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-user" style={{ cursor: "default" }}>
            <span className="avatar avatar-sm">{initials(session?.name ?? session?.email, "AD")}</span>
            <span style={{ minWidth: 0 }}>
              <span className="name truncate" style={{ display: "block" }}>{session?.name ?? "Admin"}</span>
              <span className="sub truncate" style={{ display: "block" }}>{session?.email ?? ""}</span>
            </span>
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => { clearSession(); navigate("/"); }}
            title="Log out" aria-label="Log out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
