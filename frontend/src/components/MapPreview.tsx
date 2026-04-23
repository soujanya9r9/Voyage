import { motion } from "framer-motion";
import { MapPin } from "lucide-react";

/**
 * Stylised map preview — SVG-only, no external tiles.
 * A dotted world silhouette with a pulsing destination pin and faint latitude grid,
 * enough to give spatial context without committing to a map provider.
 */
export default function MapPreview({ destination }: { destination: string }) {
  return (
    <div className="card p-5 relative overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.16em] text-ink-400">Trip map preview</div>
        <span className="chip text-[10px]">beta</span>
      </div>
      <div className="mt-3 relative h-48 rounded-2xl overflow-hidden border border-white/10
                      bg-gradient-to-br from-ink-900 via-ink-950 to-ink-900">
        {/* grid */}
        <div
          className="absolute inset-0 opacity-[0.25]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)",
            backgroundSize: "12px 12px",
          }}
        />
        {/* soft continents */}
        <svg viewBox="0 0 400 200" className="absolute inset-0 w-full h-full opacity-40">
          <defs>
            <radialGradient id="gContinent" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* schematic continent blobs */}
          <path
            d="M20,80 Q60,60 100,80 T180,90 Q210,75 240,85 T320,80 T380,70"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="1.2"
            fill="none"
          />
          <path
            d="M30,130 Q80,115 120,130 T200,140 Q240,125 280,140 T370,130"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.2"
            fill="none"
          />
          <ellipse cx="220" cy="100" rx="70" ry="32" fill="url(#gContinent)" />
        </svg>

        {/* pulsing pin center-right */}
        <div className="absolute left-[62%] top-[40%] -translate-x-1/2 -translate-y-1/2">
          <motion.span
            className="absolute inset-0 -m-4 rounded-full bg-sun-500/25 blur-md"
            animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 2.4, repeat: Infinity }}
          />
          <motion.span
            className="absolute inset-0 -m-2 rounded-full bg-sun-500/40"
            animate={{ scale: [1, 1.3, 1], opacity: [0.8, 0.2, 0.8] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          />
          <div className="relative w-5 h-5 rounded-full bg-gradient-to-br from-sun-300 to-rose-500
                         ring-2 ring-white shadow-glow-sun flex items-center justify-center">
            <MapPin size={10} className="text-ink-950" />
          </div>
        </div>

        {/* route shimmer */}
        <svg viewBox="0 0 400 200" className="absolute inset-0 w-full h-full">
          <motion.path
            d="M60,140 C140,60 260,60 248,80"
            stroke="url(#gRoute)"
            strokeWidth="1.5"
            fill="none"
            strokeDasharray="3 4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id="gRoute" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>
          </defs>
        </svg>

        {/* bottom label */}
        <div className="absolute left-3 bottom-3 glass-strong rounded-xl px-3 py-1.5 text-xs text-ink-100">
          <span className="text-sun-300 font-medium">●</span> {destination || "Your destination"}
        </div>
      </div>
    </div>
  );
}
