import { useEffect, useRef, useState } from "react";

interface Zone {
  id: string;
  name: string;
  subtitle: string;
  biome: string;
  elevation: string;
  area: string;
  description: string;
  fact: string;
  image: string;
  accent: string;
  textLight: boolean;
}

const zones: Zone[] = [
  {
    id: "mountains",
    name: "The High Peaks",
    subtitle: "Alpine Mountain Ranges",
    biome: "Alpine / Subalpine",
    elevation: "3,000 – 8,849 m",
    area: "~33 million km²",
    description:
      "Mountain ranges sculpt continents over millennia through tectonic collision and glacial carving. The Himalayas, Andes, Alps, and Rockies define weather patterns, river systems, and civilizations across entire hemispheres.",
    fact:
      "Mount Everest grows approximately 4 mm taller every year as the Indian tectonic plate continues its northward push.",
    image:
      "https://images.unsplash.com/photo-1477346611705-65d1883cee1e?w=1800&h=1100&fit=crop&auto=format",
    accent: "#a8c8e8",
    textLight: true,
  },
  {
    id: "forest",
    name: "Ancient Forests",
    subtitle: "Boreal & Temperate Woodlands",
    biome: "Temperate Deciduous / Boreal",
    elevation: "0 – 2,000 m",
    area: "~40 million km²",
    description:
      "Forests are the lungs of our planet. Spanning from boreal taiga to equatorial rainforest, these ecosystems house over 80% of terrestrial biodiversity and cycle enormous quantities of carbon and water each day.",
    fact:
      "A single mature oak tree can transpire up to 150 litres of water into the atmosphere on a warm summer day.",
    image:
      "https://images.unsplash.com/photo-1544039161-b0c20826c6f6?w=1800&h=1100&fit=crop&auto=format",
    accent: "#7eb87e",
    textLight: true,
  },
  {
    id: "ocean",
    name: "Coastal Frontiers",
    subtitle: "Sea Cliffs & Open Ocean",
    biome: "Marine / Littoral",
    elevation: "0 – −11,034 m",
    area: "~361 million km²",
    description:
      "Oceans govern Earth's climate, generating the majority of our oxygen and absorbing excess atmospheric heat. Coastlines are among the most dynamic geologic zones, shaped by tidal force, wave erosion, and constant sediment transport.",
    fact:
      "The Pacific Ocean is so vast that all seven continents could fit inside it with room to spare.",
    image:
      "https://images.unsplash.com/photo-1446038202205-1c96430dbdab?w=1800&h=1100&fit=crop&auto=format",
    accent: "#4a9eda",
    textLight: true,
  },
  {
    id: "desert",
    name: "Arid Expanses",
    subtitle: "Hot & Cold Deserts",
    biome: "Xeric / Hyper-arid",
    elevation: "−418 – 2,500 m",
    area: "~33 million km²",
    description:
      "Deserts cover one-third of Earth's land surface. Far from barren wastelands, they host extraordinarily adapted life, preserve geological time in exposed strata, and contain some of the planet's largest mineral reserves.",
    fact:
      "The Sahara Desert was a lush savannah just 6,000 years ago — a shift driven by subtle changes in Earth's orbital tilt.",
    image:
      "https://images.unsplash.com/photo-1621795307430-3ff25aa08945?w=1800&h=1100&fit=crop&auto=format",
    accent: "#e8b86d",
    textLight: false,
  },
  {
    id: "glacier",
    name: "Polar Ice Fields",
    subtitle: "Glaciers & Ice Sheets",
    biome: "Polar / Cryosphere",
    elevation: "0 – 4,093 m",
    area: "~14 million km²",
    description:
      "The cryosphere acts as Earth's thermostat. Ice sheets in Greenland and Antarctica lock away enough fresh water to raise global sea levels by 65 metres. Glaciers carve valleys, feed rivers, and reflect solar radiation back into space.",
    fact:
      "Antarctic ice cores contain trapped air bubbles preserving atmospheric samples from over 800,000 years ago.",
    image:
      "https://images.unsplash.com/photo-1494564605686-2e931f77a8e2?w=1800&h=1100&fit=crop&auto=format",
    accent: "#b8d8f0",
    textLight: true,
  },
];

function ParallaxZone({ zone, index }: { zone: Zone; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);

    const onScroll = () => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const windowH = window.innerHeight;
      const progress = (windowH - rect.top) / (windowH + rect.height);
      setOffset(progress * 80 - 20);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isEven = index % 2 === 0;

  return (
    <section
      ref={ref}
      className="relative h-screen overflow-hidden"
      style={{ isolation: "isolate" }}
    >
      {/* Parallax background image */}
      <div
        className="absolute inset-0 w-full bg-stone-900"
        style={{
          backgroundImage: `url(${zone.image})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          transform: `translateY(${offset}px) scale(1.15)`,
          transition: "transform 0.05s linear",
          willChange: "transform",
        }}
      />

      {/* Gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          background: isEven
            ? `linear-gradient(105deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.15) 100%)`
            : `linear-gradient(255deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.15) 100%)`,
        }}
      />

      {/* Accent tint stripe */}
      <div
        className="absolute inset-y-0 w-1"
        style={{
          [isEven ? "left" : "right"]: 0,
          background: zone.accent,
          opacity: 0.7,
        }}
      />

      {/* Content */}
      <div
        className="relative h-full flex items-center px-8 md:px-20"
        style={{ justifyContent: isEven ? "flex-start" : "flex-end" }}
      >
        <div
          className="max-w-lg"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(40px)",
            transition: "opacity 0.9s cubic-bezier(0.22,1,0.36,1), transform 0.9s cubic-bezier(0.22,1,0.36,1)",
            transitionDelay: "0.1s",
          }}
        >
          {/* Zone index */}
          <p
            className="text-xs tracking-[0.35em] uppercase mb-3 font-medium"
            style={{ color: zone.accent, fontFamily: "'Space Mono', monospace" }}
          >
            {String(index + 1).padStart(2, "0")} / {String(zones.length).padStart(2, "0")} &nbsp;—&nbsp; {zone.biome}
          </p>

          {/* Heading */}
          <h2
            className="text-5xl md:text-6xl font-bold text-white leading-tight mb-1"
            style={{ fontFamily: "'Fraunces', serif", letterSpacing: "-0.02em" }}
          >
            {zone.name}
          </h2>
          <p
            className="text-base font-light mb-6"
            style={{ color: zone.accent, fontFamily: "'Source Sans 3', sans-serif" }}
          >
            {zone.subtitle}
          </p>

          {/* Stats row */}
          <div className="flex gap-8 mb-6">
            {[
              { label: "Elevation", value: zone.elevation },
              { label: "Total Area", value: zone.area },
            ].map((stat) => (
              <div key={stat.label}>
                <p
                  className="text-xs tracking-widest uppercase mb-0.5 opacity-60 text-white"
                  style={{ fontFamily: "'Space Mono', monospace" }}
                >
                  {stat.label}
                </p>
                <p
                  className="text-sm font-semibold text-white"
                  style={{ fontFamily: "'Source Sans 3', sans-serif" }}
                >
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Divider */}
          <div
            className="h-px mb-6 opacity-30"
            style={{ background: zone.accent, width: "100%" }}
          />

          {/* Description */}
          <p
            className="text-white/80 text-base leading-relaxed mb-5"
            style={{ fontFamily: "'Source Sans 3', sans-serif" }}
          >
            {zone.description}
          </p>

          {/* Fact callout */}
          <div
            className="rounded-lg px-4 py-3"
            style={{
              background: `${zone.accent}18`,
              borderLeft: `2px solid ${zone.accent}`,
            }}
          >
            <p
              className="text-xs tracking-widest uppercase mb-1"
              style={{ color: zone.accent, fontFamily: "'Space Mono', monospace" }}
            >
              Did you know
            </p>
            <p
              className="text-white/75 text-sm leading-relaxed italic"
              style={{ fontFamily: "'Source Sans 3', sans-serif" }}
            >
              {zone.fact}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom zone label */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <p
          className="text-xs tracking-[0.3em] uppercase text-white/40"
          style={{ fontFamily: "'Space Mono', monospace" }}
        >
          scroll
        </p>
        <div className="w-px h-8 bg-white/20" />
      </div>
    </section>
  );
}

export default function NatureParallax() {
  return (
    <div className="bg-black">
      {/* Hero intro */}
      <section className="relative h-screen flex flex-col items-center justify-center overflow-hidden bg-stone-950">
        {/* Subtle grid texture */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, #fff 0, #fff 1px, transparent 1px, transparent 60px), repeating-linear-gradient(90deg, #fff 0, #fff 1px, transparent 1px, transparent 60px)",
          }}
        />

        {/* Large decorative circle */}
        <div
          className="absolute rounded-full border border-white/5"
          style={{ width: 600, height: 600, top: "50%", left: "50%", transform: "translate(-50%,-50%)" }}
        />
        <div
          className="absolute rounded-full border border-white/[0.03]"
          style={{ width: 900, height: 900, top: "50%", left: "50%", transform: "translate(-50%,-50%)" }}
        />

        <div className="relative text-center px-6 max-w-3xl">
          <p
            className="text-xs tracking-[0.5em] uppercase text-white/40 mb-6"
            style={{ fontFamily: "'Space Mono', monospace" }}
          >
            Earth's Geographic Realms
          </p>
          <h1
            className="text-6xl md:text-8xl font-bold text-white leading-none mb-6"
            style={{
              fontFamily: "'Fraunces', serif",
              letterSpacing: "-0.03em",
              textShadow: "0 0 120px rgba(255,255,255,0.08)",
            }}
          >
            Our Living
            <br />
            <em className="not-italic" style={{ color: "#7eb87e" }}>Planet</em>
          </h1>
          <p
            className="text-white/50 text-lg leading-relaxed"
            style={{ fontFamily: "'Source Sans 3', sans-serif" }}
          >
            From frozen polar caps to scorched desert basins, Earth's geographic biomes
            sustain life through an extraordinary balance of geology, climate, and ecology.
          </p>

          {/* Zone nav pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-10">
            {zones.map((z) => (
              <a
                key={z.id}
                href={`#${z.id}`}
                className="px-3 py-1.5 rounded-full text-xs tracking-wider uppercase border border-white/10 text-white/50 hover:border-white/30 hover:text-white/80 transition-all duration-300"
                style={{ fontFamily: "'Space Mono', monospace" }}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(z.id)?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {z.name}
              </a>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 flex flex-col items-center gap-2">
          <p className="text-xs tracking-[0.3em] uppercase text-white/30" style={{ fontFamily: "'Space Mono', monospace" }}>
            scroll to explore
          </p>
          <div className="w-px h-10 bg-gradient-to-b from-white/30 to-transparent" />
        </div>
      </section>

      {/* Parallax zones */}
      {zones.map((zone, i) => (
        <div key={zone.id} id={zone.id}>
          <ParallaxZone zone={zone} index={i} />
        </div>
      ))}

      {/* Closing section */}
      <section className="bg-stone-950 py-28 px-8 text-center">
        <p
          className="text-xs tracking-[0.5em] uppercase text-white/30 mb-4"
          style={{ fontFamily: "'Space Mono', monospace" }}
        >
          Conservation
        </p>
        <h2
          className="text-4xl md:text-5xl font-bold text-white mb-6"
          style={{ fontFamily: "'Fraunces', serif", letterSpacing: "-0.02em" }}
        >
          Every biome is irreplaceable.
        </h2>
        <p
          className="text-white/50 text-lg max-w-xl mx-auto leading-relaxed"
          style={{ fontFamily: "'Source Sans 3', sans-serif" }}
        >
          These geographic realms have taken millions of years to form. Their preservation
          determines the resilience of every living system on Earth — including our own.
        </p>
      </section>
    </div>
  );
}
