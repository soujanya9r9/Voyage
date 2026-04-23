import { motion } from "framer-motion";

/**
 * Background treatment: warm night sky over a faint topographic-map texture.
 * Designed to feel like the endpapers of a travel journal — warm, quiet,
 * static. One slow-drifting glow replaces the three animated blur-orbs we
 * had before so scrolling stays smooth on modest hardware.
 */
export default function BackgroundAurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Rust glow top-left — a warm counterpoint to the deep teal base */}
      <motion.div
        className="absolute -top-40 left-[-10%] w-[60rem] h-[40rem] rounded-full
                   bg-[radial-gradient(closest-side,rgba(150,71,52,0.28),transparent_70%)]"
        initial={{ opacity: 0.6 }}
        animate={{ opacity: [0.55, 0.75, 0.55] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Bright teal glow near the horizon */}
      <div className="absolute bottom-[-12rem] right-[-8rem] w-[42rem] h-[42rem] rounded-full
                      bg-[radial-gradient(closest-side,rgba(15,164,175,0.22),transparent_70%)]" />

      {/* Pale ice shimmer mid-screen */}
      <div className="absolute top-[30%] left-[50%] -translate-x-1/2 w-[60rem] h-[20rem] rounded-full
                      bg-[radial-gradient(closest-side,rgba(175,221,229,0.06),transparent_70%)]" />

      {/* Topographic contour overlay — static SVG, very faint */}
      <TopoContours />

      {/* Cool grain to avoid banding */}
      <div
        className="absolute inset-0 opacity-[0.28] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.69 0 0 0 0 0.87 0 0 0 0 0.90 0 0 0 0.05 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />

      {/* Top hairline */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-tea-500/25 to-transparent" />
    </div>
  );
}

/**
 * Hand-drawn feeling topographic contours. Each path is a long sinusoid with
 * slight variations, producing that "map of an imagined coastline" vibe.
 */
function TopoContours() {
  // Deterministic sinusoid path generator
  function wavy(yOffset: number, amplitude: number, wavelength: number, phase = 0): string {
    const pts: string[] = [`M -80 ${yOffset}`];
    for (let x = -80; x <= 1680; x += 20) {
      const y =
        yOffset +
        Math.sin((x / wavelength) * Math.PI * 2 + phase) * amplitude +
        Math.sin((x / (wavelength * 0.5)) * Math.PI * 2 + phase * 1.7) * (amplitude * 0.25);
      pts.push(`L ${x} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }

  const lines = Array.from({ length: 18 }, (_, i) => ({
    d: wavy(60 + i * 52, 18 + (i % 4) * 4, 280 + (i % 3) * 40, i * 0.7),
    opacity: 0.09 + (i % 3) * 0.015,
  }));

  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
    >
      {lines.map((l, i) => (
        <path
          key={i}
          d={l.d}
          fill="none"
          stroke="#afdde5"
          strokeOpacity={l.opacity}
          strokeWidth="0.6"
        />
      ))}
    </svg>
  );
}
