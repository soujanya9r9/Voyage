import { motion } from "framer-motion";
import { ArrowDown, Bed, Clock, Coins, Crown, Plane, Sparkles, Star, Zap } from "lucide-react";
import type {
  AccomLabel,
  AccommodationOption,
  TravelLabel,
  TravelOption,
} from "../types";

const TRAVEL_LABELS: Array<{ k: TravelLabel; label: string; icon: typeof Coins; tone: string }> = [
  { k: "cheapest", label: "Cheapest", icon: Coins, tone: "text-emerald-300" },
  { k: "fastest", label: "Fastest", icon: Zap, tone: "text-sun-300" },
  { k: "premium", label: "Premium", icon: Crown, tone: "text-fuchsia-300" },
];

const ACCOM_LABELS: Array<{ k: AccomLabel; label: string; icon: typeof Coins; tone: string }> = [
  { k: "cheapest", label: "Budget", icon: Coins, tone: "text-emerald-300" },
  { k: "comfort", label: "Comfort", icon: Sparkles, tone: "text-sun-300" },
  { k: "luxury", label: "Luxury", icon: Crown, tone: "text-fuchsia-300" },
];

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

function fmtMoney(n: number, currency: string) {
  return `${Math.round(n).toLocaleString()} ${currency}`;
}

function fmtHours(mins: number) {
  if (!Number.isFinite(mins) || mins <= 0) return "—";
  const total = Math.round(mins);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function OptionsTeaser({
  travel,
  accom,
  currency,
}: {
  travel: TravelOption[] | undefined;
  accom: AccommodationOption[] | undefined;
  currency: string;
}) {
  const travelByLabel: Partial<Record<TravelLabel, TravelOption>> = {};
  for (const t of travel ?? []) travelByLabel[t.label] = t;

  const accomByLabel: Partial<Record<AccomLabel, AccommodationOption>> = {};
  for (const a of accom ?? []) accomByLabel[a.label] = a;

  const travelPrices = (travel ?? [])
    .map((t) => safeNum(t.estimated_price))
    .filter((n) => n > 0);
  const cheapestTravel = travelPrices.length ? Math.min(...travelPrices) : 0;

  const accomNightly = (accom ?? [])
    .map((a) => safeNum(a.estimated_price_per_night))
    .filter((n) => n > 0);
  const cheapestNightly = accomNightly.length ? Math.min(...accomNightly) : 0;

  const hasTravel = (travel ?? []).length > 0;
  const hasAccom = (accom ?? []).length > 0;

  return (
    <div className="mt-6 grid md:grid-cols-2 gap-3">
      {/* Travel teaser */}
      <motion.button
        type="button"
        onClick={() => scrollToId("travel-options")}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2 }}
        transition={{ duration: 0.4 }}
        className="text-left group relative card p-4 overflow-hidden hover:border-sun-400/40 transition"
      >
        <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full
                        bg-gradient-to-br from-sun-400/20 to-rose-500/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sun-300">
            <Plane size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-ink-400">Getting there</div>
            <div className="text-sm font-medium text-ink-50 truncate">
              {hasTravel && cheapestTravel > 0
                ? `From ${fmtMoney(cheapestTravel, currency)} · per person`
                : "Flights, trains & more"}
            </div>
          </div>
          <ArrowDown
            size={15}
            className="text-ink-400 group-hover:text-sun-300 transition group-hover:translate-y-0.5"
          />
        </div>

        <div className="relative mt-3 flex flex-wrap gap-1.5">
          {TRAVEL_LABELS.map(({ k, label, icon: Icon, tone }) => {
            const opt = travelByLabel[k];
            const price = opt ? safeNum(opt.estimated_price) : 0;
            const dur = opt ? safeNum(opt.duration_minutes) : 0;
            return (
              <span key={k} className="chip text-[11px] gap-1">
                <Icon size={10} className={tone} />
                <span className="text-ink-200">{label}</span>
                {opt ? (
                  <span className="text-ink-400">
                    {price > 0 ? fmtMoney(price, currency) : "—"}
                    {dur > 0 && (
                      <span className="inline-flex items-center gap-0.5 ml-1">
                        · <Clock size={9} /> {fmtHours(dur)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-ink-500">search</span>
                )}
              </span>
            );
          })}
        </div>
      </motion.button>

      {/* Accommodation teaser */}
      <motion.button
        type="button"
        onClick={() => scrollToId("accommodation-options")}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="text-left group relative card p-4 overflow-hidden hover:border-fuchsia-400/40 transition"
      >
        <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full
                        bg-gradient-to-br from-fuchsia-400/20 to-indigo-500/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-fuchsia-300">
            <Bed size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-ink-400">Where to stay</div>
            <div className="text-sm font-medium text-ink-50 truncate">
              {hasAccom && cheapestNightly > 0
                ? `From ${fmtMoney(cheapestNightly, currency)} / night`
                : "Hotels, homes & more"}
            </div>
          </div>
          <ArrowDown
            size={15}
            className="text-ink-400 group-hover:text-fuchsia-300 transition group-hover:translate-y-0.5"
          />
        </div>

        <div className="relative mt-3 flex flex-wrap gap-1.5">
          {ACCOM_LABELS.map(({ k, label, icon: Icon, tone }) => {
            const opt = accomByLabel[k];
            const price = opt ? safeNum(opt.estimated_price_per_night) : 0;
            const rating =
              opt && typeof opt.rating === "number" && Number.isFinite(opt.rating)
                ? opt.rating
                : null;
            return (
              <span key={k} className="chip text-[11px] gap-1">
                <Icon size={10} className={tone} />
                <span className="text-ink-200">{label}</span>
                {opt ? (
                  <span className="text-ink-400">
                    {price > 0 ? `${fmtMoney(price, currency)}/n` : "—"}
                    {rating !== null && (
                      <span className="inline-flex items-center gap-0.5 ml-1">
                        · <Star size={9} className="fill-sun-400 text-sun-400" />{" "}
                        {rating.toFixed(1)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-ink-500">search</span>
                )}
              </span>
            );
          })}
        </div>
      </motion.button>
    </div>
  );
}
