import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Bus,
  Car,
  Clock,
  Coins,
  Compass,
  Crown,
  ExternalLink,
  Plane,
  Ship,
  TrainFront,
  Zap,
} from "lucide-react";
import {
  bestTransportLink,
  transportFallbackCards,
  type TripLinkContext,
  type VendorFallbackCard,
} from "../lib/vendorLinks";
import type { TravelLabel, TravelMode, TravelOption } from "../types";

const LABEL_META: Record<
  TravelLabel,
  { title: string; icon: typeof Coins; accent: string; badge: string }
> = {
  cheapest: {
    title: "Cheapest",
    icon: Coins,
    accent: "from-emerald-400/40 to-teal-500/25",
    badge: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
  },
  fastest: {
    title: "Fastest",
    icon: Zap,
    accent: "from-sun-400/40 to-rose-500/25",
    badge: "text-sun-300 border-sun-400/30 bg-sun-500/10",
  },
  premium: {
    title: "Premium",
    icon: Crown,
    accent: "from-fuchsia-400/40 to-indigo-500/25",
    badge: "text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/10",
  },
};

const MODE_ICON: Record<TravelMode, typeof Plane> = {
  flight: Plane,
  train: TrainFront,
  bus: Bus,
  car: Car,
  ferry: Ship,
  rideshare: Car,
  other: Plane,
};

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

function formatDuration(mins: unknown): string {
  const n = typeof mins === "number" ? mins : Number(mins);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const total = Math.round(n);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

// Order the tabs consistently
const LABEL_ORDER: TravelLabel[] = ["cheapest", "fastest", "premium"];

export default function TravelOptions({
  options,
  currency,
  ctx,
}: {
  options: TravelOption[];
  currency: string;
  ctx: TripLinkContext;
}) {
  // If the trip has no destination context, the deep-links wouldn't be useful.
  if (!ctx.destination) return null;

  const hasAi = Array.isArray(options) && options.length > 0;

  const byLabel: Partial<Record<TravelLabel, TravelOption>> = {};
  if (hasAi) for (const o of options) byLabel[o.label] = o;
  const ordered = hasAi
    ? LABEL_ORDER.map((l) => byLabel[l]).filter((o): o is TravelOption => !!o)
    : [];

  return (
    <section id="travel-options" className="mt-10 scroll-mt-24">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-ink-400">
            Getting there
          </div>
          <h2 className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight">
            Travel options
          </h2>
        </div>
        <div className="text-xs text-ink-400 max-w-xs text-right">
          {hasAi
            ? "AI-estimated prices. Tap any card to search live inventory."
            : "Search live inventory on trusted booking platforms."}
        </div>
      </div>

      {hasAi ? (
        <div className="grid md:grid-cols-3 gap-4">
          {ordered.map((opt, i) => (
            <TravelCard
              key={opt.label}
              option={opt}
              currency={currency}
              ctx={ctx}
              index={i}
            />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          {transportFallbackCards(ctx).map((c, i) => (
            <VendorCard key={c.key} card={c} accent="sun" index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Generic vendor card used when AI options aren't available. Shared with AccommodationOptions via props. */
export function VendorCard({
  card,
  accent,
  index,
}: {
  card: VendorFallbackCard;
  accent: "sun" | "sky" | "fuchsia";
  index: number;
}) {
  const ACCENT_MAP: Record<string, string> = {
    sun: "from-sun-400/40 to-rose-500/25",
    sky: "from-sky-400/40 to-indigo-500/25",
    fuchsia: "from-fuchsia-400/40 to-indigo-500/25",
  };
  return (
    <motion.a
      href={card.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      whileHover={{ y: -4 }}
      className="card relative overflow-hidden p-5 block group"
    >
      <div className={`absolute -top-16 -right-16 w-40 h-40 rounded-full blur-3xl bg-gradient-to-br ${ACCENT_MAP[accent]}`} />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="chip text-[10px]">
            <Compass size={11} className="text-sun-300" />
            {card.vendor}
          </span>
          <ExternalLink size={14} className="text-ink-500" />
        </div>
        <div className="mt-5 text-xl font-semibold tracking-tight text-ink-50">
          {card.title}
        </div>
        <p className="mt-1 text-sm text-ink-400 leading-relaxed">{card.blurb}</p>
        <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-sm">
          <span className="text-ink-400">Search on {card.vendor}</span>
          <span className="inline-flex items-center gap-1 text-sun-300 group-hover:text-sun-200 font-medium">
            Open <ArrowUpRight size={14} />
          </span>
        </div>
      </div>
    </motion.a>
  );
}

function TravelCard({
  option,
  currency,
  ctx,
  index,
}: {
  option: TravelOption;
  currency: string;
  ctx: TripLinkContext;
  index: number;
}) {
  const meta = LABEL_META[option.label];
  const ModeIcon = MODE_ICON[option.mode] ?? Plane;
  const price = safeNum(option.estimated_price);
  const link = bestTransportLink(option.mode, ctx);

  return (
    <motion.a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      whileHover={{ y: -4 }}
      className="card relative overflow-hidden p-5 block group"
    >
      <div className={`absolute -top-16 -right-16 w-40 h-40 rounded-full blur-3xl bg-gradient-to-br ${meta.accent}`} />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border ${meta.badge}`}
          >
            <meta.icon size={11} />
            {meta.title}
          </span>
          <span className="text-ink-400 text-xs capitalize">{option.mode}</span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-ink-100">
            <ModeIcon size={18} />
          </div>
          <div className="min-w-0">
            <div className="font-medium tracking-tight truncate text-ink-50">
              {option.provider || "Unknown provider"}
            </div>
            <div className="text-xs text-ink-400 truncate">
              {option.notes?.trim() || "Tap to search real inventory"}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-ink-400">From</div>
            <div className="text-2xl font-semibold tracking-tight text-ink-50">
              {price > 0 ? `${Math.round(price).toLocaleString()} ${currency}` : "—"}
            </div>
            <div className="text-[11px] text-ink-500">per person</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-widest text-ink-400">Duration</div>
            <div className="mt-0.5 inline-flex items-center gap-1 text-sm text-ink-100">
              <Clock size={13} /> {formatDuration(option.duration_minutes)}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between text-sm">
          <span className="text-ink-400">{link.label}</span>
          <span className="inline-flex items-center gap-1 text-sun-300 group-hover:text-sun-200 transition font-medium">
            Open <ArrowUpRight size={14} />
          </span>
        </div>
      </div>
    </motion.a>
  );
}
