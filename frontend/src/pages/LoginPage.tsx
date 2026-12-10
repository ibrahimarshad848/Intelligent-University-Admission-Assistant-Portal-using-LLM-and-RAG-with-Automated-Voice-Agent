import AnimatedBackground from "../components/AnimatedBackground";
import Navbar from "../components/Navbar";
import LoginCard from "../components/LoginCard";

export default function LoginPage() {
  return (
    <div
      style={{
        // minHeight (not height) + no overflow:hidden, so the page scrolls when zoomed in (Ctrl +)
        width: "100%",
        minHeight: "100dvh",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        overflowX: "clip",
      }}
    >
      <AnimatedBackground />
      <Navbar />
      <main
        className="login-main"
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          zIndex: 10,
          paddingTop: "84px", // index.css (.login-main) trims this on phones, where the top bar is hidden
          paddingBottom: "32px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "18px",
            width: "100%",
            padding: "0 20px",
          }}
        >
          <div className="fade-up" style={{ textAlign: "center" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(59,130,246,0.12)",
                border: "1px solid rgba(96,165,250,0.2)",
                borderRadius: "100px",
                padding: "4px 13px",
                marginBottom: "12px",
              }}
            >
              <span
                style={{
                  width: "6px", height: "6px", borderRadius: "50%",
                  background: "#60a5fa", display: "inline-block",
                  boxShadow: "0 0 8px #60a5fa",
                  animation: "pulse-glow 2s ease-in-out infinite",
                }}
              />
              <span style={{
                fontFamily: "'Inter', sans-serif", fontSize: "11.5px",
                fontWeight: 500, color: "rgba(147,197,253,0.85)", letterSpacing: "0.04em",
              }}>
                AI-Powered Admissions Platform
              </span>
            </div>
            <h2
              style={{
                fontFamily: "'Poppins', sans-serif",
                fontSize: "clamp(18px, 2.2vw, 26px)",
                fontWeight: 700,
                color: "rgba(255,255,255,0.88)",
                margin: 0,
                letterSpacing: "-0.02em",
                lineHeight: 1.25,
              }}
            >
              Intelligent University Admissions Assistant
            </h2>
          </div>
          <LoginCard />
        </div>
      </main>
    </div>
  );
}
