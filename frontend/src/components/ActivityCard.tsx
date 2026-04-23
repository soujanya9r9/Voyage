import { motion } from "framer-motion";
import { Clock, Coins } from "lucide-react";
import type { Activity } from "../types";

function formatDuration(mins: unknown): string {
  const n = typeof mins === "number" ? mins : Number(mins);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const total = Math.round(n);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

function formatCost(cost: unknown, currency: string): string {
  const n = typeof cost === "number" ? cost : Number(cost);
  if (!Number.isFinite(n) || n < 0) return `— ${currency}`;
  if (n === 0) return `Free`;
  return `${Math.round(n).toLocaleString()} ${currency}`;
}

export default function ActivityCard({
  activity,
  currency,
  accent = "sun",
}: {
  activity: Activity;
  currency: string;
  accent?: "sun" | "rose" | "indigo" | "emerald";
}) {
  const accents: Record<string, string> = {
    sun: "from-sun-400/60 to-rose-500/40",
    rose: "from-rose-400/60 to-fuchsia-500/40",
    indigo: "from-indigo-400/60 to-sky-500/40",
    emerald: "from-emerald-400/60 to-teal-500/40",
  };
  const title = activity.title?.trim() || "Untitled activity";
  const description = activity.description?.trim() || "No description provided.";
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="relative rounded-2xl p-4 bg-white/[0.03] border border-white/10 overflow-hidden group"
    >
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b ${accents[accent]}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-ink-50 font-medium leading-snug">{title}</div>
          <p className="mt-1 text-sm text-ink-300/90 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-ink-400">
        <span className="inline-flex items-center gap-1">
          <Clock size={12} />
          {formatDuration(activity.duration_minutes)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Coins size={12} />
          {formatCost(activity.estimated_cost, currency)}
        </span>
      </div>
    </motion.div>
  );
}
