import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  Calendar,
  Globe2,
  Heart,
  Loader2,
  MapPin,
  Plane,
  Rocket,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ChatBubble, { TypingDots } from "../components/ChatBubble";
import TravelLoader from "../components/TravelLoader";
import {
  ApiError,
  createItinerary,
  geocodeDestination,
  parsePrompt,
} from "../api";
import type { Pace, ParsedPrompt, Transport, TripRequest } from "../types";

const COMMON_INTERESTS = [
  "food",
  "history",
  "beaches",
  "hiking",
  "nightlife",
  "shopping",
  "art",
  "museums",
  "adventure",
  "nature",
  "wellness",
  "family",
];

const TRANSPORT_OPTS: Transport[] = ["any", "flight", "train", "car", "mixed"];
const PACE_OPTS: Pace[] = ["relaxed", "balanced", "packed"];

/** Local-time YYYY-MM-DD (matches what <input type="date"> expects). */
function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
/** Add N days to a YYYY-MM-DD string and return the same format. UTC-safe. */
function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}
/** Merge parsed-prompt fields onto a base TripRequest, filling gaps with defaults.
 *
 * Date precedence:
 *   1. Both start_date AND end_date from parser → use them directly
 *   2. Only start_date + duration_days → derive end_date
 *   3. Only duration_days → start = today, end = today + duration - 1
 *   4. Only start_date (no duration) → end = start + 6 days (1 week default)
 *   5. Nothing → keep base defaults (today / today+6)
 * Any start_date earlier than today is shifted forward to today (duration preserved).
 */
function mergeParsed(base: TripRequest, parsed: ParsedPrompt, fallbackDestination: string): TripRequest {
  const todayStr = today();
  const duration = parsed.duration_days && parsed.duration_days > 0 ? parsed.duration_days : null;

  let start: string;
  let end: string;

  if (parsed.start_date && parsed.end_date) {
    start = parsed.start_date;
    end = parsed.end_date;
  } else if (parsed.start_date) {
    start = parsed.start_date;
    end = duration
      ? addDays(start, duration - 1)
      : addDays(start, 6); // fallback to a week
  } else if (duration) {
    start = todayStr;
    end = inDays(Math.max(0, duration - 1));
  } else {
    start = base.start_date;
    end = base.end_date;
  }

  // Guard: shift past start dates forward to today, preserving duration
  if (start < todayStr) {
    const preservedDuration = Math.max(0, daysBetween(start, end) - 1);
    start = todayStr;
    end = inDays(preservedDuration);
  }
  // Guard: end must be ≥ start
  if (end < start) end = start;

  return {
    destination: (parsed.destination || fallbackDestination).trim() || fallbackDestination,
    origin: parsed.origin?.trim() || base.origin || "",
    start_date: start,
    end_date: end,
    budget:
      parsed.budget && Number.isFinite(parsed.budget) && parsed.budget > 0
        ? parsed.budget
        : base.budget,
    currency: (parsed.currency || base.currency || "USD").toUpperCase(),
    travelers:
      parsed.travelers && Number.isFinite(parsed.travelers) && parsed.travelers > 0
        ? Math.min(20, Math.max(1, Math.trunc(parsed.travelers)))
        : base.travelers,
    transport: parsed.transport ?? base.transport,
    interests: Array.from(
      new Set([...(parsed.interests ?? []), ...base.interests]),
    ).filter(Boolean),
    pace: parsed.pace ?? base.pace,
    notes: parsed.notes?.trim() || base.notes || "",
  };
}

/** Inclusive day count between two YYYY-MM-DD strings; robust to DST/timezone. */
function daysBetween(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  if (!sy || !ey) return 0;
  const s = Date.UTC(sy, sm - 1, sd);
  const e = Date.UTC(ey, em - 1, ed);
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  const diff = Math.round((e - s) / 86400000) + 1;
  return Math.max(0, diff);
}

export default function Plan() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialQuery = params.get("q") ?? "";

  const [form, setForm] = useState<TripRequest>({
    destination: initialQuery,
    origin: "",
    start_date: today(),
    end_date: inDays(6),
    budget: 2000,
    currency: "USD",
    travelers: 2,
    transport: "any",
    interests: [],
    pace: "balanced",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyingDestination, setVerifyingDestination] = useState(false);
  const [verifiedDestination, setVerifiedDestination] = useState<string | null>(null);
  // Guard against StrictMode double-invocation firing the auto-pipeline twice
  const autoPipelineFired = useRef(false);
  const [loaderDestination, setLoaderDestination] = useState<string | undefined>(
    initialQuery || undefined,
  );

  const totalDays = useMemo(
    () => daysBetween(form.start_date, form.end_date),
    [form.start_date, form.end_date],
  );

  function update<K extends keyof TripRequest>(key: K, value: TripRequest[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleInterest(name: string) {
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(name)
        ? f.interests.filter((i) => i !== name)
        : [...f.interests, name],
    }));
  }

  function validate(): string | null {
    if (!form.destination.trim()) return "Please tell us where you're headed.";
    if (form.destination.trim().length > 200) return "Destination is too long (max 200 characters).";
    if (!form.start_date) return "Please pick a start date.";
    if (!form.end_date) return "Please pick an end date.";
    if (form.end_date < form.start_date) return "End date must be on or after start date.";
    if (daysBetween(form.start_date, form.end_date) > 30)
      return "Trips longer than 30 days aren't supported yet.";
    if (!Number.isFinite(form.budget) || form.budget <= 0)
      return "Budget must be a positive number.";
    if (form.budget > 10_000_000) return "Budget looks unusually high — please double-check.";
    if (!form.currency.trim()) return "Please set a currency (e.g. USD).";
    if (form.currency.trim().length > 5) return "Currency code is too long (max 5 characters).";
    if (!Number.isInteger(form.travelers) || form.travelers < 1)
      return "At least 1 traveler is required.";
    if (form.travelers > 20) return "Maximum 20 travelers per trip.";
    return null;
  }

  async function handleSubmit() {
    setError(null);
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    const destQuery = form.destination.trim();

    setSubmitting(true);
    setVerifyingDestination(true);

    // 1) Validate destination via geocoding (skip if we already verified this exact text)
    let canonicalDestination = destQuery;
    try {
      if (verifiedDestination !== destQuery) {
        const geo = await geocodeDestination(destQuery);
        // Prefer the canonical name so the LLM uses the disambiguated place
        canonicalDestination = geo.name || destQuery;
        setVerifiedDestination(destQuery);
      }
    } catch (err) {
      setVerifyingDestination(false);
      setSubmitting(false);
      if (err instanceof ApiError && err.status === 404) {
        setError(err.message);
      } else {
        setError(
          err instanceof Error
            ? `Destination check failed: ${err.message}`
            : "Could not validate destination",
        );
      }
      return;
    }
    setVerifyingDestination(false);

    // 2) Generate itinerary
    try {
      const result = await createItinerary({
        ...form,
        destination: canonicalDestination,
        origin: form.origin?.trim() ? form.origin.trim() : null,
        currency: form.currency.trim().toUpperCase(),
        notes: form.notes?.trim() ? form.notes.trim() : null,
      });
      navigate(`/results/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  /**
   * Auto-pipeline: parse the landing-page prompt → merge into form state → validate
   * destination → generate itinerary → navigate. All runs under the TravelLoader.
   */
  async function runAutoPipeline(query: string) {
    setSubmitting(true);
    setError(null);
    setLoaderDestination(query); // show the raw query on the loader until parsing reveals the real destination

    // 1) Parse the free-form prompt
    let parsed: ParsedPrompt = { interests: [] };
    try {
      parsed = await parsePrompt(query);
    } catch (err) {
      // Parsing is non-fatal — fall back to using the raw query as destination
      console.warn("Prompt parse failed, falling back to raw query", err);
    }

    // 2) Merge onto defaults + reflect in form state so the behind-the-scenes card is populated
    const merged = mergeParsed(form, parsed, query);
    setForm(merged);
    setLoaderDestination(merged.destination || query);

    // 3) Geocode the destination
    let canonicalDestination = merged.destination;
    try {
      const geo = await geocodeDestination(merged.destination);
      canonicalDestination = geo.name || merged.destination;
      setVerifiedDestination(merged.destination);
      setLoaderDestination(canonicalDestination);
    } catch (err) {
      setSubmitting(false);
      setError(
        err instanceof ApiError && err.status === 404
          ? err.message
          : err instanceof Error
            ? `Destination check failed: ${err.message}`
            : "Could not validate destination",
      );
      return;
    }

    // 4) Generate the itinerary
    try {
      const result = await createItinerary({
        ...merged,
        destination: canonicalDestination,
        origin: merged.origin?.trim() ? merged.origin.trim() : null,
        currency: merged.currency.trim().toUpperCase(),
        notes: merged.notes?.trim() ? merged.notes.trim() : null,
      });
      navigate(`/results/${result.id}`);
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Failed to generate itinerary");
    }
  }

  // Fire the pipeline exactly once when arriving with a query
  useEffect(() => {
    if (!initialQuery || autoPipelineFired.current) return;
    autoPipelineFired.current = true;
    runAutoPipeline(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-20">
      <div className="grid lg:grid-cols-[1.05fr_1fr] gap-6">
        {/* LEFT: conversational form */}
        <section className="space-y-4">
          <motion.header
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5 flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sun-400 to-rose-500 flex items-center justify-center text-ink-950 font-semibold">
              V
            </div>
            <div className="flex-1">
              <div className="font-medium tracking-tight">Voyage</div>
              <div className="text-xs text-ink-400">
                Your AI travel companion · online
              </div>
            </div>
            <span className="chip">
              <Sparkles size={12} className="text-sun-300" />
              GPT-4 · RAG
            </span>
          </motion.header>

          <AnimatePresence>
            {submitting && (
              <TravelLoader
                key="travel-loader"
                destination={
                  loaderDestination?.trim() || form.destination?.trim() || undefined
                }
              />
            )}
          </AnimatePresence>

          <div
            className={`card p-5 space-y-4 transition-opacity ${
              submitting ? "opacity-40 pointer-events-none select-none" : ""
            }`}
            aria-hidden={submitting}
          >
            <ChatBubble role="ai">
              Hi, I'm <span className="text-sun-300 font-medium">Voyage</span>. Tell me a bit about
              your trip and I'll draft three itineraries — budget, balanced, and luxury.
            </ChatBubble>

            {/* Q1: origin (optional) + destination */}
            <ChatBubble role="ai" delay={0.05}>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Plane size={12} /> From <span className="normal-case tracking-normal text-ink-500">(optional)</span>
                  </div>
                  <input
                    className="field"
                    placeholder="e.g. New York"
                    value={form.origin ?? ""}
                    onChange={(e) => update("origin", e.target.value)}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Globe2 size={12} /> Destination
                    {verifyingDestination && (
                      <span className="inline-flex items-center gap-1 text-sun-300 normal-case tracking-normal">
                        <Loader2 size={10} className="animate-spin" /> verifying
                      </span>
                    )}
                    {verifiedDestination &&
                      verifiedDestination === form.destination.trim() &&
                      !verifyingDestination && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 normal-case tracking-normal">
                          ✓ verified
                        </span>
                      )}
                  </div>
                  <input
                    className="field"
                    placeholder="e.g. Kyoto, Japan"
                    value={form.destination}
                    onChange={(e) => {
                      update("destination", e.target.value);
                      // Clear verification when text changes
                      if (verifiedDestination && verifiedDestination !== e.target.value.trim()) {
                        setVerifiedDestination(null);
                      }
                    }}
                  />
                </div>
              </div>
            </ChatBubble>

            {/* Q2: dates */}
            <div id="dates-card" />
            <ChatBubble role="ai" delay={0.1}>
              <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                <Calendar size={12} /> When are you going?
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-ink-400 mb-1">Start</label>
                  <input
                    type="date"
                    className="field"
                    value={form.start_date}
                    min={today()}
                    onChange={(e) => update("start_date", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs text-ink-400 mb-1">End</label>
                  <input
                    type="date"
                    className="field"
                    value={form.end_date}
                    min={form.start_date}
                    onChange={(e) => update("end_date", e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-2 text-xs text-ink-400">
                {totalDays > 0 ? `${totalDays} day${totalDays > 1 ? "s" : ""}` : ""}
              </div>
            </ChatBubble>

            {/* Q3: budget + travelers */}
            <ChatBubble role="ai" delay={0.15}>
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Banknote size={12} /> Total budget
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      className="field"
                      value={Number.isFinite(form.budget) ? form.budget : ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        update("budget", v === "" ? Number.NaN : Math.max(0, Number(v)));
                      }}
                    />
                    <input
                      className="field max-w-[90px] text-center uppercase"
                      value={form.currency}
                      maxLength={5}
                      onChange={(e) =>
                        update("currency", e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase())
                      }
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Users size={12} /> Travelers
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    step={1}
                    inputMode="numeric"
                    className="field w-24 text-center"
                    value={Number.isFinite(form.travelers) ? form.travelers : ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      update(
                        "travelers",
                        v === ""
                          ? Number.NaN
                          : Math.max(1, Math.min(20, Math.trunc(Number(v)))),
                      );
                    }}
                  />
                </div>
              </div>
            </ChatBubble>

            {/* Q4: interests */}
            <ChatBubble role="ai" delay={0.2}>
              <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                <Heart size={12} /> What do you love?
              </div>
              <div className="flex flex-wrap gap-2">
                {COMMON_INTERESTS.map((i) => {
                  const active = form.interests.includes(i);
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      onClick={() => toggleInterest(i)}
                      whileTap={{ scale: 0.95 }}
                      className={`chip ${active ? "chip-active" : ""}`}
                    >
                      {i}
                    </motion.button>
                  );
                })}
              </div>
            </ChatBubble>

            {/* Q5: transport + pace */}
            <ChatBubble role="ai" delay={0.25}>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Plane size={12} /> Preferred transport
                  </div>
                  <select
                    className="field"
                    value={form.transport}
                    onChange={(e) => update("transport", e.target.value as Transport)}
                  >
                    {TRANSPORT_OPTS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2 text-ink-400 text-xs uppercase tracking-[0.14em]">
                    <Rocket size={12} /> Pace
                  </div>
                  <select
                    className="field"
                    value={form.pace}
                    onChange={(e) => update("pace", e.target.value as Pace)}
                  >
                    {PACE_OPTS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </ChatBubble>

            {/* Q6: notes */}
            <ChatBubble role="ai" delay={0.3}>
              <div className="text-ink-400 text-xs uppercase tracking-[0.14em] mb-2">
                Anything else I should know?
              </div>
              <textarea
                className="field min-h-[80px]"
                placeholder="Dietary needs, must-sees, accessibility notes, whether you prefer quiet over busy..."
                value={form.notes ?? ""}
                onChange={(e) => update("notes", e.target.value)}
              />
            </ChatBubble>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="flex items-start gap-3 text-sm text-rose-200 bg-rose-500/10
                             border border-rose-500/30 rounded-xl px-4 py-3"
                >
                  <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-rose-500/30 border border-rose-400/40
                                   flex items-center justify-center text-[11px] font-bold text-rose-100">
                    !
                  </span>
                  <div className="flex-1">{error}</div>
                  <button
                    onClick={() => setError(null)}
                    className="text-rose-300/70 hover:text-rose-200 text-xs"
                    aria-label="Dismiss error"
                  >
                    ✕
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-2 flex items-center justify-end gap-3">
              <span className="text-xs text-ink-400 hidden sm:block">
                Press <span className="kbd">⌘</span>
                <span className="kbd">↵</span> to generate
              </span>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary !py-3 !px-6"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Drafting your trip…
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Generate itinerary
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT: live preview */}
        <aside className="lg:sticky lg:top-24 self-start space-y-4">
          <LivePreview form={form} totalDays={totalDays} submitting={submitting} />
          <RAGHint interests={form.interests} pace={form.pace} />
        </aside>
      </div>
    </div>
  );
}

function LivePreview({
  form,
  totalDays,
  submitting,
}: {
  form: TripRequest;
  totalDays: number;
  submitting: boolean;
}) {
  const dest = form.destination.trim() || "Your destination";
  return (
    <motion.div
      layout
      className="card p-6 relative overflow-hidden"
    >
      <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full
                      bg-gradient-to-br from-sun-500/25 via-rose-500/15 to-transparent blur-3xl" />
      <div className="relative">
        <div className="text-xs uppercase tracking-[0.16em] text-ink-400">Live trip preview</div>
        <motion.h3
          key={dest}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 text-3xl font-semibold tracking-tight text-ink-50"
        >
          {dest}
        </motion.h3>
        <div className="mt-1 text-ink-400 text-sm flex items-center gap-2 flex-wrap">
          <MapPin size={13} />
          <span>{totalDays > 0 ? `${totalDays} day${totalDays > 1 ? "s" : ""}` : "pick dates"}</span>
          <span className="opacity-40">·</span>
          <span>
            {Number.isFinite(form.travelers) && form.travelers > 0
              ? `${form.travelers} ${form.travelers === 1 ? "traveler" : "travelers"}`
              : "travelers?"}
          </span>
          <span className="opacity-40">·</span>
          <span>
            {Number.isFinite(form.budget) && form.budget > 0
              ? `${form.budget.toLocaleString()} ${form.currency || "USD"}`
              : "budget?"}
          </span>
        </div>

        {form.interests.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {form.interests.slice(0, 10).map((i) => (
              <span key={i} className="chip chip-active">
                {i}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-2">
          {["budget", "balanced", "luxury"].map((t) => (
            <div
              key={t}
              className="relative rounded-xl p-3 bg-white/[0.03] border border-white/10"
            >
              <div className="text-[10px] uppercase tracking-wider text-ink-400">{t}</div>
              <div className="mt-1 text-ink-100 font-medium capitalize text-sm">{t} trip</div>
              <div className="mt-3 flex gap-1 items-end h-8">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-sun-500 to-rose-500"
                    style={{ height: `${10 + (i % 3) * 8}px`, opacity: 0.4 + i * 0.1 }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <AnimatePresence>
          {submitting && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 flex items-center gap-2 text-sm text-ink-300"
            >
              <TypingDots />
              <span>Voyage is searching real-time options, matching your style…</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function RAGHint({ interests, pace }: { interests: string[]; pace: Pace }) {
  const signals: string[] = [];
  if (interests.length > 0)
    signals.push(`Matching your passions for ${interests.slice(0, 3).join(", ")}`);
  signals.push(`Tuning pace to "${pace}" — activities per day scaled`);
  signals.push("Cross-referencing real-time seasonality + weather signals");
  signals.push("Grounding picks in what similar travelers rated highly");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="card p-5"
    >
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ink-400">
        <Sparkles size={12} className="text-sun-300" />
        How Voyage will think about this
      </div>
      <ul className="mt-4 space-y-2.5">
        {signals.map((s) => (
          <li key={s} className="flex gap-3 text-sm text-ink-200">
            <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-sun-400 shadow-glow-sun shrink-0" />
            {s}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
