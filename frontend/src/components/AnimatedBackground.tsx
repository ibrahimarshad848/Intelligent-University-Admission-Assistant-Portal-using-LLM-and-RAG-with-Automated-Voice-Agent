export default function AnimatedBackground() {
  const bgUrl =
    "https://images.unsplash.com/photo-1758073519996-6d3c63b4922c?w=1920&h=1080&fit=crop&auto=format&q=85";

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {/* Base color fallback */}
      <div className="absolute inset-0" style={{ background: "#040e1f" }} />

      {/* Unsplash background image */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bgUrl})`,
          backgroundSize: "cover",
          backgroundPosition: "center center",
          backgroundRepeat: "no-repeat",
        }}
      />

      {/* Deep blue overlay — darkens + tints image to match theme */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(2,10,28,0.78) 0%, rgba(4,20,50,0.68) 40%, rgba(5,25,60,0.72) 70%, rgba(2,10,28,0.82) 100%)",
        }}
      />

      {/* Subtle top blue glow */}
      <div
        className="absolute top-0 left-0 right-0"
        style={{
          height: "260px",
          background:
            "linear-gradient(180deg, rgba(29,78,216,0.18) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle bottom vignette */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: "200px",
          background: "linear-gradient(0deg, rgba(2,10,28,0.65) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Left edge glow */}
      <div
        className="absolute top-0 bottom-0 left-0"
        style={{
          width: "300px",
          background:
            "linear-gradient(90deg, rgba(37,99,235,0.1) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Right edge glow */}
      <div
        className="absolute top-0 bottom-0 right-0"
        style={{
          width: "300px",
          background:
            "linear-gradient(270deg, rgba(6,182,212,0.08) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
