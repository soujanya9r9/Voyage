import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const ROTATING_PROMPTS = [
  "2 weeks in Japan under $3,000",
  "A slow 10-day tour of southern Italy for two",
  "Solo hiking across Patagonia in December",
  "Family beach week in Bali with 2 kids",
  "A foodie weekend in Lisbon on a budget",
  "Romantic anniversary trip to Santorini",
  "10 days road-tripping the Pacific Coast",
];

export default function SmartInput({
  autoFocus = true,
}: {
  autoFocus?: boolean;
}) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [ringIndex, setRingIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const prompts = useMemo(() => ROTATING_PROMPTS, []);

  useEffect(() => {
    if (focused || value) return;
    const id = setInterval(() => setRingIndex((i) => (i + 1) % prompts.length), 3200);
    return () => clearInterval(id);
  }, [focused, value, prompts.length]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  function submit() {
    const q = value.trim();
    if (!q) return;
    navigate(`/plan?q=${encodeURIComponent(q)}`);
  }

  return (
    <motion.form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full"
    >
      {/* Gradient outer glow */}
      <div
        aria-hidden
        className="absolute -inset-[1px] rounded-[28px] bg-gradient-to-r from-sun-400 via-rose-500 to-indigo-500 opacity-70 blur-lg transition-opacity"
        style={{ opacity: focused ? 0.9 : 0.45 }}
      />

      <div
        className="relative flex items-center gap-3 rounded-[28px] p-2 pl-6
                   bg-ink-900/80 border border-white/10 backdrop-blur-2xl
                   shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
      >
        <Sparkles
          size={18}
          className={`shrink-0 transition ${focused || value ? "text-sun-300" : "text-ink-400"}`}
        />
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="w-full bg-transparent outline-none text-lg md:text-xl text-ink-50
                       placeholder:text-transparent py-3 tracking-tight"
            placeholder=" "
            aria-label="Describe your ideal trip"
          />
          <AnimatePresence mode="wait">
            {!value && !focused && (
              <motion.span
                key={ringIndex}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 flex items-center
                           text-lg md:text-xl text-ink-400 tracking-tight"
              >
                <span className="opacity-80">Try: </span>
                <span className="ml-1.5 shimmer-text font-medium">
                  {prompts[ringIndex]}
                </span>
              </motion.span>
            )}
            {!value && focused && (
              <motion.span
                key="focus-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-y-0 left-0 flex items-center
                           text-lg md:text-xl text-ink-500 tracking-tight"
              >
                Where do you want to go?
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="hidden sm:flex items-center gap-1 text-ink-400 mr-1 text-xs">
          <span className="kbd">⏎</span>
          <span>to plan</span>
        </div>
        <button
          type="submit"
          disabled={!value.trim()}
          className="btn-primary !py-3 !px-4 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Start planning"
        >
          <ArrowUpRight size={16} />
          <span className="hidden sm:inline">Plan</span>
        </button>
      </div>
    </motion.form>
  );
}
