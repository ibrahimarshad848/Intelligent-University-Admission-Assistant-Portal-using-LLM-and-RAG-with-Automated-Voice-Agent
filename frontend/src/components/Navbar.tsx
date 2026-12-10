import logoSrc from "@/assets/logo.svg";

export default function Navbar() {
  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 site-navbar"
      style={{
        padding: "0 40px",
        height: "64px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "rgba(2, 12, 27, 0.3)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(96, 165, 250, 0.08)",
      }}
    >
      {/* Left: Logo + Name */}
      <div className="flex items-center gap-3">
        <img
          src={logoSrc}
          alt="University AI Logo"
          style={{ width: 34, height: 34, objectFit: "contain" }}
        />
        <span
          style={{
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 600,
            fontSize: "15px",
            color: "rgba(255,255,255,0.92)",
            letterSpacing: "-0.01em",
            whiteSpace: "nowrap",
          }}
        >
          UniAssist AI
        </span>
      </div>

      {/* Right: Nav links */}
      <div className="flex items-center gap-8">
        {["About", "Programs", "Contact"].map((link) => (
          <a
            key={link}
            href="#"
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "14px",
              fontWeight: 500,
              color: "rgba(255,255,255,0.65)",
              textDecoration: "none",
              letterSpacing: "0.01em",
              transition: "color 0.2s ease",
              position: "relative",
              paddingBottom: "2px",
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLAnchorElement).style.color = "rgba(255,255,255,0.95)";
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLAnchorElement).style.color = "rgba(255,255,255,0.65)";
            }}
          >
            {link}
          </a>
        ))}
      </div>
    </nav>
  );
}
