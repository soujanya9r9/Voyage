import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarRange, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteTrip, listTrips } from "../api";
import type { SavedTripSummary } from "../types";

export default function SavedTrips() {
  const [trips, setTrips] = useState<SavedTripSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function refresh() {
    listTrips()
      .then(setTrips)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load trips"));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this trip?")) return;
    try {
      await deleteTrip(id);
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 md:pt-14 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-end justify-between gap-4 mb-8"
      >
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-ink-400">Your library</div>
          <h1 className="mt-1 text-4xl md:text-5xl font-semibold tracking-tight">
            Saved <span className="text-gradient-sun">journeys</span>
          </h1>
        </div>
        <Link to="/plan" className="btn-primary">
          <Plus size={16} />
          New itinerary
        </Link>
      </motion.div>

      {error && (
        <div className="card p-6 text-sun-300">Error: {error}</div>
      )}

      {!trips && !error && (
        <div className="flex items-center gap-2 text-ink-400 mt-20 justify-center">
          <Loader2 className="animate-spin" size={16} />
          Loading your saved trips…
        </div>
      )}

      {trips && trips.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-10 text-center"
        >
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-sun-500/25 to-tea-500/20 border border-ice-500/10 flex items-center justify-center">
            ✈️
          </div>
          <h2 className="mt-4 text-xl font-semibold tracking-tight">No trips yet</h2>
          <p className="mt-1 text-ink-400 text-sm">Once you generate an itinerary, it'll live here.</p>
          <Link to="/plan" className="btn-primary mt-6 inline-flex">
            <Plus size={16} /> Plan your first trip
          </Link>
        </motion.div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {trips?.map((t, i) => (
            <TripCard key={t.id} trip={t} index={i} onDelete={() => handleDelete(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TripCard({
  trip,
  index,
  onDelete,
}: {
  trip: SavedTripSummary;
  index: number;
  onDelete: () => void;
}) {
  const createdAt = trip.created_at ? new Date(trip.created_at) : null;
  const savedAgo =
    createdAt && !Number.isNaN(createdAt.getTime()) ? timeAgo(createdAt) : "—";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ delay: index * 0.04 }}
      whileHover={{ y: -4 }}
      className="group relative card p-5 overflow-hidden flex flex-col"
    >
      {/* Passport-stamp corner — decorative */}
      <div className="pointer-events-none absolute -top-3 -right-3 w-20 h-20 rotate-12 opacity-50 group-hover:opacity-80 transition">
        <div className="w-full h-full rounded-full border border-tea-500/40 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full border border-tea-500/30 flex items-center justify-center text-[9px] uppercase tracking-widest text-tea-400 text-center leading-tight">
            voyage<br />✦ AI ✦
          </div>
        </div>
      </div>

      {/* Top content — the whole block navigates to the trip */}
      <Link to={`/results/${trip.id}`} className="relative block group/card">
        <div className="text-[10px] uppercase tracking-widest text-ink-400">Itinerary</div>
        <div className="mt-1.5 text-xl font-semibold tracking-tight text-ink-50 line-clamp-2 pr-16">
          {trip.destination}
        </div>
        <div className="mt-2 text-sm text-ink-400 inline-flex items-center gap-1.5">
          <CalendarRange size={14} />
          {formatShort(trip.start_date)} — {formatShort(trip.end_date)}
        </div>
      </Link>

      {/* Divider */}
      <div className="mt-4 h-px bg-gradient-to-r from-transparent via-ice-500/15 to-transparent" />

      {/* Footer: timestamp on the left, explicit Open + Delete buttons on the right */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-400">Saved {savedAgo}</span>
        <div className="flex items-center gap-2">
          <Link
            to={`/results/${trip.id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium
                       text-tea-300 bg-tea-500/10 border border-tea-500/25
                       hover:text-ink-50 hover:bg-tea-500/20 hover:border-tea-500/45 transition"
          >
            Open
            <ArrowRight size={12} />
          </Link>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${trip.destination}`}
            title="Delete trip"
            className="w-8 h-8 rounded-full flex items-center justify-center
                       text-ink-400 border border-transparent
                       hover:text-sun-300 hover:bg-sun-500/10 hover:border-sun-500/25
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-400/60 transition"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function formatShort(d?: string) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function timeAgo(date: Date) {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}
