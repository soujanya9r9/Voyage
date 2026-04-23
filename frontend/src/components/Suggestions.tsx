import { motion } from "framer-motion";
import { Compass, Leaf, Mountain, Palmtree, Snowflake, Utensils } from "lucide-react";
import { useNavigate } from "react-router-dom";

const SUGGESTIONS = [
  { q: "3-day cherry blossom trip in Kyoto", icon: Leaf },
  { q: "Budget beach week in Bali for two", icon: Palmtree },
  { q: "Food-first long weekend in Lisbon", icon: Utensils },
  { q: "Patagonia hiking in December", icon: Mountain },
  { q: "Swiss alps ski trip, one week", icon: Snowflake },
  { q: "Slow 10-day Italy: Rome + Puglia", icon: Compass },
];

export default function Suggestions() {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.5 }}
      className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto"
    >
      <span className="text-xs uppercase tracking-[0.18em] text-ink-500 mr-1">Try</span>
      {SUGGESTIONS.map((s, i) => (
        <motion.button
          key={s.q}
          onClick={() => navigate(`/plan?q=${encodeURIComponent(s.q)}`)}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 + i * 0.04 }}
          className="group chip hover:border-sun-400/30 hover:text-ink-50"
        >
          <s.icon size={12} className="text-sun-300 group-hover:text-sun-200" />
          {s.q}
        </motion.button>
      ))}
    </motion.div>
  );
}
