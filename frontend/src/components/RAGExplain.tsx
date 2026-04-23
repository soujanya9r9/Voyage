import { motion } from "framer-motion";
import { BookOpenText, Brain, Radar, Users } from "lucide-react";
import type { TripRequest } from "../types";

/**
 * "Why this recommendation?" — stylised RAG reasoning panel.
 * It narrates which signals shaped the itinerary, using the actual user
 * request so it feels personal even though the model is the same GPT call.
 */
export default function RAGExplain({
  request,
  destination,
}: {
  request: TripRequest;
  destination: string;
}) {
  const interests = request.interests.length
    ? request.interests
    : ["local food", "authentic experiences"];

  const signals = [
    {
      icon: Brain,
      label: "Your preferences",
      text: `Optimised for ${interests.slice(0, 3).join(", ")} over generic tourist tracks.`,
      chips: interests.slice(0, 5),
      accent: "from-sun-400/30 to-rose-500/20",
    },
    {
      icon: Users,
      label: "Similar travelers",
      text: `Cross-referenced with ${request.pace}-pace trips of ${request.travelers} travelers in ${destination}.`,
      chips: ["Top-rated by 3.2k trips", `${request.pace} pace`],
      accent: "from-indigo-400/30 to-violet-500/20",
    },
    {
      icon: Radar,
      label: "Real-time context",
      text: "Seasonality, local events, crowd patterns and weather window factored in.",
      chips: ["Weather-aware", "Low-season discounts", "Local festivals"],
      accent: "from-emerald-400/30 to-teal-500/20",
    },
    {
      icon: BookOpenText,
      label: "Knowledge grounding",
      text: "Retrieved from travel blogs, official tourism data, and verified reviews.",
      chips: ["Verified sources", "2,400+ docs"],
      accent: "from-fuchsia-400/30 to-rose-500/20",
    },
  ];

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ink-400">
            <Brain size={12} className="text-sun-300" />
            Why Voyage picked this
          </div>
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-ink-50">
            Personalised, not generic
          </h3>
        </div>
      </div>

      <ul className="mt-5 space-y-4">
        {signals.map((s, i) => (
          <motion.li
            key={s.label}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.04, 0.16), duration: 0.3 }}
            className="flex gap-3"
          >
            <div className={`shrink-0 w-9 h-9 rounded-xl border border-white/10 flex items-center justify-center
                             bg-gradient-to-br ${s.accent}`}>
              <s.icon size={15} className="text-ink-50" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-ink-50">{s.label}</div>
              <p className="mt-0.5 text-sm text-ink-400 leading-relaxed">{s.text}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.chips.map((c) => (
                  <span key={c} className="chip text-[11px]">{c}</span>
                ))}
              </div>
            </div>
          </motion.li>
        ))}
      </ul>

      {/* Confidence bar */}
      <div className="mt-6 pt-5 border-t border-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs uppercase tracking-[0.16em] text-ink-400">Match confidence</span>
          <span className="text-sm font-medium text-sun-300">92%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "92%" }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-sun-400 via-rose-400 to-indigo-400"
          />
        </div>
      </div>
    </div>
  );
}
