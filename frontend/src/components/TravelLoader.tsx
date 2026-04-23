import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb, Smile, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Quip = { kind: "fact" | "joke"; text: string };

// Curated list — facts grounded in reality, jokes kept light. Mixed together
// and shuffled per mount so the user doesn't see the same opener twice.
const QUIPS: Quip[] = [
  { kind: "fact", text: "The Eiffel Tower grows about 15 cm taller in summer — iron expands with heat." },
  { kind: "fact", text: "Japan has 6,852 islands. Most people visit just four." },
  { kind: "fact", text: "There's a village in Norway (Tromsø) where the sun doesn't set for 60 days in summer." },
  { kind: "fact", text: "Roman roads are so well-built that some are still in use 2,000 years later." },
  { kind: "fact", text: "Iceland has no mosquitoes. Really. Scientists still aren't quite sure why." },
  { kind: "fact", text: "The shortest commercial flight in the world is 90 seconds, between two Orkney Islands in Scotland." },
  { kind: "fact", text: "Australia is wider than the moon — about 4,000 km across." },
  { kind: "fact", text: "Venice is built on more than 100 small islands and has over 400 bridges." },
  { kind: "fact", text: "The Great Wall of China is not, actually, visible from space with the naked eye." },
  { kind: "fact", text: "Bhutan measures Gross National Happiness as an official indicator of progress." },
  { kind: "fact", text: "Singapore's Changi Airport has a rooftop pool, a butterfly garden, and a 40-metre indoor waterfall." },
  { kind: "fact", text: "The Sahara was covered in lakes and forests just 6,000 years ago — a blink of geologic time." },
  { kind: "fact", text: "There's a library in Peru with 25,000 books — inside a cave." },
  { kind: "fact", text: "You can technically ski in Dubai. Year-round. Indoors." },
  { kind: "fact", text: "La Paz, Bolivia, is the world's highest capital city at 3,640 m. Bring altitude pills." },

  { kind: "joke", text: "Why don't maps ever get tired? They always have a nap-sack." },
  { kind: "joke", text: "I told my suitcase we're not going on vacation this year. Now I'm dealing with emotional baggage." },
  { kind: "joke", text: "What do you call a sleepwalking traveler? A roamer." },
  { kind: "joke", text: "Why did the cookie go to the airport? To catch a crumb-muter flight." },
  { kind: "joke", text: "What's a pirate's favorite country? Arrrrgentina." },
  { kind: "joke", text: "How do mountains stay warm in winter? They wear snowcaps." },
  { kind: "joke", text: "Why did the traveler bring a ladder? Because the drinks were on the house." },
  { kind: "joke", text: "What do you call a French person in sandals? Phillipe Phillope." },
  { kind: "joke", text: "I tried to catch fog on my last trip. I mist." },
  { kind: "joke", text: "Why don't scientists trust atoms on vacation? Because they make up everything." },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const STAGES = [
  "Validating your destination",
  "Tuning to your interests",
  "Matching seasonality & weather",
  "Drafting three tier plans",
  "Picking transport & hotels",
  "Adding finishing touches",
];

/**
 * A delightful waiting card. Rotates through travel facts and jokes (shuffled
 * on mount) while a staged progress bar suggests the pipeline behind the scenes.
 * Shown while the Generate Itinerary request is in flight.
 */
export default function TravelLoader({ destination }: { destination?: string }) {
  const quips = useMemo(() => shuffle(QUIPS), []);
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // Rotate quip every 4.5s
    const q = setInterval(() => setIndex((i) => (i + 1) % quips.length), 4500);
    // Advance stage every 3s, clamp to last — purely illustrative progress
    const s = setInterval(() => setStage((i) => Math.min(STAGES.length - 1, i + 1)), 3000);
    return () => {
      clearInterval(q);
      clearInterval(s);
    };
  }, [quips.length]);

  const current = quips[index];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35 }}
      role="status"
      aria-live="polite"
      className="card relative overflow-hidden p-6 md:p-7"
    >
      {/* Warm glow */}
      <div className="absolute -top-20 -right-16 w-64 h-64 rounded-full
                      bg-[radial-gradient(closest-side,rgba(228,146,54,0.22),transparent_70%)]" />
      <div className="relative">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ink-400">
          <Sparkles size={12} className="text-sun-300" />
          Voyage is drafting
          {destination ? (
            <>
              <span className="text-ink-500">·</span>
              <span className="text-ink-300 normal-case tracking-normal truncate max-w-[16ch]">
                {destination}
              </span>
            </>
          ) : null}
        </div>

        {/* Animated plane crossing the bar */}
        <StageBar stage={stage} />

        {/* Rotating quip */}
        <div className="mt-5 min-h-[76px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-start gap-3"
            >
              <span
                className={`shrink-0 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center
                  ${current.kind === "fact"
                    ? "bg-sun-500/15 text-sun-300 border border-sun-400/25"
                    : "bg-tea-500/15 text-tea-300 border border-tea-400/25"
                  }`}
              >
                {current.kind === "fact" ? <Lightbulb size={14} /> : <Smile size={14} />}
              </span>
              <div>
                <div className="text-[11px] uppercase tracking-[0.14em] text-ink-400">
                  {current.kind === "fact" ? "Travel fact" : "While you wait"}
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-100 text-balance">
                  {current.text}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 text-xs text-ink-400 flex items-center gap-2">
          <TypingDotsSmall />
          Stitching everything together — usually 10 to 20 seconds.
        </div>
      </div>
    </motion.div>
  );
}

function StageBar({ stage }: { stage: number }) {
  const pct = ((stage + 1) / STAGES.length) * 100;
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-1.5">
        <AnimatePresence mode="wait">
          <motion.span
            key={stage}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="text-sm text-ink-100 font-medium"
          >
            {STAGES[stage]}…
          </motion.span>
        </AnimatePresence>
        <span className="text-[11px] text-ink-400">
          {stage + 1} / {STAGES.length}
        </span>
      </div>
      <div className="relative h-1.5 rounded-full bg-ink-50/5 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sun-400 via-clay-400 to-tea-400"
        />
        <motion.span
          className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-sun-200 shadow-glow-sun"
          animate={{ left: ["0%", "98%"] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          style={{ marginLeft: "-4px" }}
        />
      </div>
    </div>
  );
}

function TypingDotsSmall() {
  return (
    <span className="inline-flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1 h-1 rounded-full bg-sun-300"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}
