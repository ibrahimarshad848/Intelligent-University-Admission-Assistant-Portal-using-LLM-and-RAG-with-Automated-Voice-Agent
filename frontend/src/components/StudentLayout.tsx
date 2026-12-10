import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, MessageSquareText, BadgeCheck, FileStack, GraduationCap, Wallet, CalendarDays,
  Award, FolderCheck, UserRound, LogOut, Menu, X, LogIn,
} from "lucide-react";
import { BRAND } from "@/brand";
import { clearSession, getSession } from "@/lib/api";
import { initials } from "./ui";

type Item = { label: string; route: string; icon: typeof LayoutDashboard; auth?: boolean };

const MAIN: Item[] = [
  { label: "Dashboard", route: "/student/dashboard", icon: LayoutDashboard, auth: true },
  { label: "AI Assistant", route: "/student/chat", icon: MessageSquareText, auth: true },
  { label: "Check Eligibility", route: "/student/eligibility", icon: BadgeCheck, auth: true },
  { label: "My Applications", route: "/student/applications", icon: FileStack, auth: true },
];
const INFO: Item[] = [
  { label: "Programs", route: "/student/programs", icon: GraduationCap },
  { label: "Fee Structure", route: "/student/fees", icon: Wallet },
  { label: "Deadlines", route: "/student/deadlines", icon: CalendarDays },
  { label: "Scholarships", route: "/student/scholarships", icon: Award },
  { label: "Required Documents", route: "/student/documents", icon: FolderCheck },
];

/** Student side of the portal: light sticky sidebar on desktop, top bar + slide-in menu on phones. */
export default function StudentLayout({ children, title }: { children: ReactNode; title?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const session = getSession();
  const isStudent = session?.role === "student";
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const all = [...MAIN, ...INFO];
  const current = title ?? all.find((n) => n.route === pathname)?.label ?? BRAND.product;
  const home = session?.role === "admin" ? "/admin/dashboard" : isStudent ? "/student/dashboard" : "/";
  const logout = () => { clearSession(); navigate("/"); };

  const link = (item: Item) => {
    const Icon = item.icon;
    const active = pathname === item.route;
    return (
      <button key={item.route} type="button" className={`nav-item${active ? " active" : ""}`}
        aria-current={active ? "page" : undefined} onClick={() => navigate(item.route)}>
        <Icon size={18} aria-hidden /> {item.label}
      </button>
    );
  };

  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={22} />
        </button>
        <span className="topbar-title">{current}</span>
        <img src={BRAND.logo} alt={BRAND.university} onClick={() => navigate(home)} style={{ cursor: "pointer" }} />
      </header>
      {open && <div className="shell-backdrop" onClick={() => setOpen(false)} aria-hidden />}

      <aside className={`sidebar${open ? " open" : ""}`} aria-label="Student menu">
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <button type="button" className="sidebar-brand" onClick={() => navigate(home)}>
            <img src={BRAND.logo} alt="" />
            <span style={{ minWidth: 0 }}>
              <span className="brand-name" style={{ display: "block" }}>{BRAND.university}</span>
              <span className="brand-sub">{BRAND.product}</span>
            </span>
          </button>
          {open && (
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Close menu" onClick={() => setOpen(false)}
              style={{ alignSelf: "center", marginRight: 8 }}><X size={20} /></button>
          )}
        </div>

        <nav>
          {isStudent && (
            <div className="sidebar-section">
              <div className="sidebar-label">My admission</div>
              {MAIN.map(link)}
            </div>
          )}
          <div className="sidebar-section">
            <div className="sidebar-label">University info</div>
            {INFO.map(link)}
          </div>
          {isStudent && (
            <div className="sidebar-section">
              <div className="sidebar-label">Account</div>
              {link({ label: "My Profile", route: "/student/profile", icon: UserRound })}
            </div>
          )}
        </nav>

        <div className="sidebar-foot">
          {session ? (
            <>
              <button type="button" className="sidebar-user" title={isStudent ? "My Profile" : undefined}
                onClick={() => navigate(isStudent ? "/student/profile" : home)}>
                <span className="avatar avatar-sm">{initials(session.name ?? session.email, "ST")}</span>
                <span style={{ minWidth: 0 }}>
                  <span className="name truncate" style={{ display: "block" }}>{session.name ?? "Student"}</span>
                  <span className="sub truncate" style={{ display: "block" }}>{session.email || (isStudent ? "Student" : "Admin")}</span>
                </span>
              </button>
              <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={logout} aria-label="Log out" title="Log out">
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-block" onClick={() => navigate("/")}>
              <LogIn size={16} /> Sign in or create account
            </button>
          )}
        </div>
      </aside>

      <div className="shell-main">
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
