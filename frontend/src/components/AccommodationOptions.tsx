import { motion } from "framer-motion";
import { ArrowUpRight, Bed, Building2, Coins, Crown, MapPin, Sparkles, Star } from "lucide-react";
import {
  accommodationFallbackCards,
  accommodationLinks,
  type TripLinkContext,
} from "../lib/vendorLinks";
import type { AccomLabel, AccommodationOption } from "../types";
import { VendorCard } from "./TravelOptions";

const LABEL_META: Record<
  AccomLabel,
  { title: string; icon: typeof Coins; accent: string; badge: string }
> = {
  cheapest: {
    title: "Budget",
    icon: Coins,
    accent: "from-emerald-400/40 to-teal-500/25",
    badge: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
  },
  comfort: {
    title: "Comfort",
    icon: Sparkles,
    accent: "from-sun-400/40 to-rose-500/25",
    badge: "text-sun-300 border-sun-400/30 bg-sun-500/10",
  },
  luxury: {
    title: "Luxury",
    icon: Crown,
    accent: "from-fuchsia-400/40 to-indigo-500/25",
    badge: "text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/10",
  },
};

const LABEL_ORDER: AccomLabel[] = ["cheapest", "comfort", "luxury"];

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

function Stars({ rating }: { rating: number }) {
  const r = Math.max(0, Math.min(5, rating));
  const full = Math.floor(r);
  const half = r - full >= 0.5;
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${r.toFixed(1)} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < full || (i === full && half);
        return (
          <Star
            key={i}
            size={12}
            className={filled ? "fill-sun-400 text-sun-400" : "text-ink-500"}
            strokeWidth={1.5}
          />
        );
      })}
      <span className="ml-1 text-[11px] text-ink-400">{r.toFixed(1)}</span>
    </div>
  );
}

export default function AccommodationOptions({
  options,
  currency,
  ctx,
}: {
  options: AccommodationOption[];
  currency: string;
  ctx: TripLinkContext;
}) {
  if (!ctx.destination) return null;
  const hasAi = Array.isArray(options) && options.length > 0;

  const byLabel: Partial<Record<AccomLabel, AccommodationOption>> = {};
  if (hasAi) for (const o of options) byLabel[o.label] = o;
  const ordered = hasAi
    ? LABEL_ORDER.map((l) => byLabel[l]).filter((o): o is AccommodationOption => !!o)
    : [];

  return (
    <section id="accommodation-options" className="mt-10 scroll-mt-24">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-ink-400">
            Where to stay
          </div>
          <h2 className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight">
            Accommodation picks
          </h2>
        </div>
        <div className="text-xs text-ink-400 max-w-xs text-right">
          {hasAi
            ? "AI-suggested. Book or compare on live platforms."
            : "Real-time inventory on the top booking sites."}
        </div>
      </div>

      {hasAi ? (
        <div className="grid md:grid-cols-3 gap-4">
          {ordered.map((opt, i) => (
            <AccomCard key={opt.label} option={opt} currency={currency} ctx={ctx} index={i} />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          {accommodationFallbackCards(ctx).map((c, i) => (
            <VendorCard key={c.key} card={c} accent="fuchsia" index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

function AccomCard({
  option,
  currency,
  ctx,
  index,
}: {
  option: AccommodationOption;
  currency: string;
  ctx: TripLinkContext;
  index: number;
}) {
  const meta = LABEL_META[option.label];
  const perNight = safeNum(option.estimated_price_per_night);
  const total = safeNum(option.total_estimated_price);
  const rating = typeof option.rating === "number" && Number.isFinite(option.rating)
    ? option.rating
    : null;
  const links = accommodationLinks(option.type, ctx);
  const primary = links[0];
  const alt = links[1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      whileHover={{ y: -4 }}
      className="card relative overflow-hidden p-5 group"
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
          <span className="text-ink-400 text-xs capitalize inline-flex items-center gap-1">
            <Building2 size={11} /> {option.type}
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-ink-100 shrink-0">
              <Bed size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-medium tracking-tight text-ink-50 line-clamp-2">
                {option.name?.trim() || "Unnamed property"}
              </div>
              {option.neighborhood?.trim() && (
                <div className="mt-0.5 text-xs text-ink-400 inline-flex items-center gap-1">
                  <MapPin size={11} /> {option.neighborhood}
                </div>
              )}
              {rating !== null && (
                <div className="mt-1">
                  <Stars rating={rating} />
                </div>
              )}
            </div>
          </div>
          {option.notes?.trim() && (
            <p className="mt-3 text-sm text-ink-400 leading-relaxed line-clamp-3">
              {option.notes}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-ink-400">Per night</div>
            <div className="text-2xl font-semibold tracking-tight text-ink-50">
              {perNight > 0
                ? `${Math.round(perNight).toLocaleString()} ${currency}`
                : "—"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-widest text-ink-400">Total stay</div>
            <div className="mt-0.5 text-sm text-ink-100 font-medium">
              {total > 0 ? `${Math.round(total).toLocaleString()} ${currency}` : "—"}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between gap-2">
          <a
            href={primary.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary !py-2 !px-3 text-xs"
          >
            {primary.label}
            <ArrowUpRight size={14} />
          </a>
          {alt && (
            <a
              href={alt.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-ink-300 hover:text-ink-100 inline-flex items-center gap-1"
            >
              {alt.label} <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}
