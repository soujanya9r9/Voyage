import { AnimatePresence, motion } from "framer-motion";
import { Bed, ChevronDown, Moon, Sun, Sunrise } from "lucide-react";
import { useState } from "react";
import type { DayPlan } from "../types";
import ActivityCard from "./ActivityCard";

const SLOTS = [
  { key: "morning", label: "Morning", icon: Sunrise, accent: "sun" as const },
  { key: "afternoon", label: "Afternoon", icon: Sun, accent: "rose" as const },
  { key: "evening", label: "Evening", icon: Moon, accent: "indigo" as const },
];

export default function DayCard({
  day,
  currency,
  defaultOpen = false,
  index,
}: {
  day: DayPlan;
  currency: string;
  defaultOpen?: boolean;
  index: number;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const morning = day.morning ?? [];
  const afternoon = day.afternoon ?? [];
  const evening = day.evening ?? [];
  const totalActivities = morning.length + afternoon.length + evening.length;
  const dayNumber = Number.isFinite(day.day) && day.day > 0 ? day.day : index + 1;
  const parsedDate = day.date ? new Date(day.date) : null;
  const dateLabel =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString(undefined, {
          weekday: "long",
          month: "short",
          day: "numeric",
        })
      : "Date unavailable";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.03, 0.18), duration: 0.35 }}
      className="relative"
    >
      {/* Timeline bullet — static dot, no continuous pulse (saves GPU across a long timeline) */}
      <div className="absolute -left-[34px] top-6 hidden md:flex flex-col items-center">
        <div className="w-3 h-3 rounded-full bg-gradient-to-br from-sun-400 to-clay-500 shadow-glow-sun" />
      </div>

      <div className="card p-5 md:p-6">
        <button
          className="w-full flex items-center gap-4 text-left"
          onClick={() => setOpen((o) => !o)}
        >
          <div className="shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br from-white/10 to-white/5
                          border border-white/10 flex flex-col items-center justify-center">
            <div className="text-[10px] uppercase tracking-widest text-ink-400">Day</div>
            <div className="text-xl font-semibold text-ink-50 leading-none">{dayNumber}</div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-ink-50 font-medium tracking-tight">{dateLabel}</div>
            <div className="mt-0.5 text-sm text-ink-400">
              {totalActivities} {totalActivities === 1 ? "activity" : "activities"} ·{" "}
              {day.accommodation?.trim() || "No lodging set"}
            </div>
          </div>
          <motion.div animate={{ rotate: open ? 180 : 0 }} className="text-ink-400">
            <ChevronDown size={18} />
          </motion.div>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="pt-5 grid gap-4">
                {totalActivities === 0 && (
                  <div className="text-sm text-ink-400 italic">
                    No activities were generated for this day.
                  </div>
                )}
                {SLOTS.map((slot) => {
                  const items = (day[slot.key as keyof DayPlan] as typeof day.morning) ?? [];
                  if (!items.length) return null;
                  return (
                    <div key={slot.key}>
                      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-ink-400 mb-2">
                        <slot.icon size={12} className="text-sun-300" />
                        {slot.label}
                      </div>
                      <div className="grid gap-2">
                        {items.map((a, i) => (
                          <ActivityCard key={i} activity={a} currency={currency} accent={slot.accent} />
                        ))}
                      </div>
                    </div>
                  );
                })}
                {(day.accommodation || day.transport_notes) && (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {day.accommodation && (
                      <span className="chip">
                        <Bed size={12} className="text-sun-300" />
                        {day.accommodation}
                      </span>
                    )}
                    {day.transport_notes && <span className="chip">{day.transport_notes}</span>}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
