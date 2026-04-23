import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CalendarRange, Loader2, MapPin, Sparkles, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getTrip } from "../api";
import AccommodationOptions from "../components/AccommodationOptions";
import BudgetMeter from "../components/BudgetMeter";
import DayCard from "../components/DayCard";
import MapPreview from "../components/MapPreview";
import OptionsTeaser from "../components/OptionsTeaser";
import RAGExplain from "../components/RAGExplain";
import TierTabs from "../components/TierTabs";
import TravelOptions from "../components/TravelOptions";
import type { TripLinkContext } from "../lib/vendorLinks";
import type { SavedTripDetail, Tier } from "../types";

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<SavedTripDetail | null>(null);
  const [activeTier, setActiveTier] = useState<Tier>("balanced");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getTrip(id)
      .then((t) => {
        setTrip(t);
        const tiers = (t.itinerary?.plans ?? []).map((p) => p.tier);
        if (tiers.length && !tiers.includes(activeTier))
          setActiveTier(tiers[0] ?? "balanced");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load trip"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const plans = trip?.itinerary?.plans ?? [];
  const plan = useMemo(
    () => plans.find((p) => p.tier === activeTier) ?? plans[0],
    [plans, activeTier],
  );

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 pt-20">
        <div className="card p-8 text-center">
          <div className="text-rose-300 font-medium">Something went wrong</div>
          <p className="mt-2 text-ink-400 text-sm">{error}</p>
          <Link to="/" className="btn-primary mt-6 inline-flex">Back to home</Link>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-3xl mx-auto px-6 pt-28 text-center">
        <Loader2 className="mx-auto animate-spin text-sun-300" size={28} />
        <p className="mt-4 text-ink-300">Loading your itinerary…</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="max-w-3xl mx-auto px-6 pt-20">
        <div className="card p-8 text-center">
          <div className="text-rose-300 font-medium">No plans were generated</div>
          <p className="mt-2 text-ink-400 text-sm">
            The AI didn't return any itinerary options for this trip. This sometimes happens on very
            short trips or unusual inputs — try adjusting your dates, budget, or interests.
          </p>
          <Link to="/plan" className="btn-primary mt-6 inline-flex">Try again</Link>
        </div>
      </div>
    );
  }

  const days = plan.days ?? [];
  const totalDays = days.length;
  const tiers = plans.map((p) => p.tier);
  const currency = trip.itinerary?.currency || trip.request?.currency || "USD";

  const linkCtx: TripLinkContext = {
    origin: trip.itinerary?.origin || trip.request?.origin || null,
    destination: trip.itinerary?.destination || trip.request?.destination || "",
    startDate: (trip.itinerary?.start_date || trip.request?.start_date || "") as string,
    endDate: (trip.itinerary?.end_date || trip.request?.end_date || "") as string,
    travelers: trip.request?.travelers ?? 1,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-24">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 text-sm"
      >
        <Link to="/plan" className="btn-ghost">
          <ArrowLeft size={14} /> Back
        </Link>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.6 }}
        className="mt-4 card p-6 md:p-8 relative overflow-hidden"
      >
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full
                        bg-gradient-to-br from-sun-500/30 via-rose-500/15 to-transparent blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ink-400">
              <Sparkles size={12} className="text-sun-300" /> Your itinerary
            </div>
            <h1 className="mt-2 text-4xl md:text-5xl font-semibold tracking-tight text-ink-50">
              {trip.itinerary?.destination || trip.destination || "Your trip"}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-300">
              <span className="inline-flex items-center gap-1.5">
                <CalendarRange size={14} /> {formatDate(trip.itinerary?.start_date)} — {formatDate(trip.itinerary?.end_date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} /> {totalDays} {totalDays === 1 ? "day" : "days"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} /> {trip.request?.travelers ?? 1} traveler{(trip.request?.travelers ?? 1) > 1 ? "s" : ""}
              </span>
            </div>
          </div>
          <TierTabs tiers={tiers} active={activeTier} onChange={setActiveTier} />
        </div>

        {/* Summary + budget */}
        <div className="relative mt-6 grid md:grid-cols-[1.2fr_1fr] gap-6">
          <AnimatePresence mode="wait">
            <motion.p
              key={plan.tier + "-summary"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="text-ink-200 text-[15px] leading-relaxed"
            >
              {plan.summary || "No summary was provided for this plan."}
            </motion.p>
          </AnimatePresence>
          <BudgetMeter
            spent={plan.total_estimated_cost ?? 0}
            total={trip.request?.budget ?? 0}
            currency={currency}
          />
        </div>

        {(plan.highlights?.length ?? 0) > 0 && (
          <AnimatePresence mode="wait">
            <motion.div
              key={plan.tier + "-highlights"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="relative mt-5 flex flex-wrap gap-2"
            >
              {(plan.highlights ?? []).map((h) => (
                <span key={h} className="chip">
                  <Sparkles size={11} className="text-sun-300" />
                  {h}
                </span>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.section>

      {/* Compact teaser — jumps to full option grids below */}
      <OptionsTeaser
        travel={trip.itinerary?.travel_options}
        accom={trip.itinerary?.accommodation_options}
        currency={currency}
      />

      {/* Main grid */}
      <div className="mt-8 grid lg:grid-cols-[1fr_22rem] gap-6">
        {/* Timeline */}
        <div className="relative md:pl-8">
          {/* Spine */}
          <div className="hidden md:block absolute left-2 top-6 bottom-6 w-px bg-gradient-to-b from-sun-400/60 via-rose-500/30 to-transparent" />
          <div className="space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={plan.tier}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {days.length > 0 ? (
                  days.map((d, i) => (
                    <DayCard
                      key={`${plan.tier}-${d.day ?? i}`}
                      day={d}
                      currency={currency}
                      defaultOpen={i === 0}
                      index={i}
                    />
                  ))
                ) : (
                  <div className="card p-8 text-center">
                    <div className="text-ink-200 font-medium">No daily breakdown yet</div>
                    <p className="mt-1 text-sm text-ink-400">
                      This plan didn't include day-level details. Try regenerating with a longer
                      trip or a different tier.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right rail */}
        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          <MapPreview destination={trip.itinerary?.destination || ""} />
          {trip.request && (
            <RAGExplain
              request={trip.request}
              destination={trip.itinerary?.destination || ""}
            />
          )}
        </aside>
      </div>

      {/* Travel + accommodation */}
      <TravelOptions
        options={trip.itinerary?.travel_options ?? []}
        currency={currency}
        ctx={linkCtx}
      />
      <AccommodationOptions
        options={trip.itinerary?.accommodation_options ?? []}
        currency={currency}
        ctx={linkCtx}
      />
    </div>
  );
}

function formatDate(d?: string) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
