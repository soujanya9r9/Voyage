import { motion } from "framer-motion";
import { Gem, Scale, Wallet } from "lucide-react";
import type { Tier } from "../types";

const META: Record<Tier, { label: string; icon: typeof Wallet; accent: string }> = {
  budget: { label: "Budget", icon: Wallet, accent: "from-emerald-400 to-teal-500" },
  balanced: { label: "Balanced", icon: Scale, accent: "from-sun-400 to-rose-500" },
  luxury: { label: "Luxury", icon: Gem, accent: "from-fuchsia-400 to-indigo-500" },
};

export default function TierTabs({
  tiers,
  active,
  onChange,
}: {
  tiers: Tier[];
  active: Tier;
  onChange: (t: Tier) => void;
}) {
  return (
    <div className="inline-flex p-1 rounded-2xl bg-white/[0.04] border border-white/10 relative">
      {tiers.map((t) => {
        const M = META[t];
        const isActive = t === active;
        return (
          <button
            key={t}
            onClick={() => onChange(t)}
            className="relative px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2
                       text-ink-100 transition"
          >
            {isActive && (
              <motion.span
                layoutId="tier-pill"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
                className={`absolute inset-0 rounded-xl bg-gradient-to-br ${M.accent} opacity-90 shadow-glow`}
              />
            )}
            <span className={`relative z-10 flex items-center gap-1.5 ${isActive ? "text-ink-950" : "text-ink-200"}`}>
              <M.icon size={14} />
              {M.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
