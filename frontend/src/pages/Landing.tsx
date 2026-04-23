import { motion } from "framer-motion";
import { Brain, Layers3, Map, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import SmartInput from "../components/SmartInput";
import Suggestions from "../components/Suggestions";

const FEATURES = [
  {
    icon: Brain,
    title: "RAG-powered reasoning",
    body: "Every recommendation is grounded in your preferences, past trips, and real-time signals.",
  },
  {
    icon: Layers3,
    title: "Three tiers, every time",
    body: "Budget · Balanced · Luxury. Same trip, three personalities — so you always have a choice.",
  },
  {
    icon: Map,
    title: "Day-by-day storyboard",
    body: "A timeline you can scan in 20 seconds — morning, afternoon, evening — with costs baked in.",
  },
];

export default function Landing() {
  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative max-w-6xl mx-auto px-6 pt-16 md:pt-28 pb-24 md:pb-32">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex justify-center"
        >
          <span className="chip text-[11px] uppercase tracking-[0.16em]">
            <Sparkles size={11} className="text-sun-300" />
            Powered by Azure OpenAI · RAG
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 text-center text-balance font-display font-semibold
                     tracking-[-0.045em] leading-[0.98]
                     text-5xl sm:text-6xl md:text-7xl lg:text-[5.5rem]"
        >
          <span className="text-ink-50">Travel, </span>
          <span className="text-gradient-sun">rewritten</span>
          <br />
          <span className="text-ink-50">by your </span>
          <span className="text-gradient-dawn italic">AI companion.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
          className="mt-6 text-center text-ink-300 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed"
        >
          Describe the trip living in your head. We'll return three day-by-day
          itineraries — budget, balanced, and luxury — tuned to your taste in seconds.
        </motion.p>

        <div className="mt-12 max-w-3xl mx-auto">
          <SmartInput />
        </div>

        <div className="mt-6">
          <Suggestions />
        </div>

        {/* Floating teaser card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.8 }}
          className="mt-20 md:mt-28 relative"
        >
          <TeaserPreview />
        </motion.div>
      </section>

      {/* Feature strip */}
      <section className="relative max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: i * 0.08, duration: 0.6 }}
              whileHover={{ y: -4 }}
              className="card p-6 group"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center
                              bg-gradient-to-br from-sun-500/20 to-rose-500/10 border border-white/10
                              text-sun-300 group-hover:text-sun-200 transition">
                <f.icon size={18} />
              </div>
              <h3 className="mt-5 font-semibold tracking-tight text-ink-50">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-400 leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Link to="/plan" className="btn-primary">
            Start a blank canvas
            <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

/** A fake itinerary-preview card that floats below the hero to show what the output looks like. */
function TeaserPreview() {
  return (
    <div className="relative">
      {/* subtle reflection */}
      <div className="absolute -inset-x-10 -top-10 h-24 bg-gradient-to-b from-sun-400/10 to-transparent blur-2xl" />
      <div className="card p-6 md:p-8 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-ink-400">Sample output</div>
            <div className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight">
              Kyoto & Osaka · 5 days
            </div>
            <div className="text-sm text-ink-400 mt-1">2 travelers · Balanced tier</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip chip-active">Budget $2,480 / $3,000</span>
            <span className="chip">12 activities</span>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-3 gap-3">
          {[
            { day: "Day 1", title: "Arashiyama bamboo at dawn", time: "Morning · 2h" },
            { day: "Day 2", title: "Hidden tea house in Gion", time: "Afternoon · 1.5h" },
            { day: "Day 3", title: "Izakaya crawl in Dotonbori", time: "Evening · 3h" },
          ].map((d, i) => (
            <motion.div
              key={d.day}
              whileHover={{ y: -3, rotate: i === 1 ? 0 : i === 0 ? -0.6 : 0.6 }}
              className="relative rounded-2xl p-4 bg-white/[0.03] border border-white/10 overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full
                              bg-gradient-to-br from-sun-500/20 to-rose-500/10 blur-2xl" />
              <div className="text-xs text-sun-300 tracking-wide">{d.day}</div>
              <div className="mt-1 text-ink-50 font-medium">{d.title}</div>
              <div className="mt-3 text-xs text-ink-400">{d.time}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
