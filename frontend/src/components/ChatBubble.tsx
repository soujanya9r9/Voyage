import { motion } from "framer-motion";
import type { ReactNode } from "react";

export default function ChatBubble({
  role,
  children,
  delay = 0,
}: {
  role: "ai" | "user";
  children: ReactNode;
  delay?: number;
}) {
  const isAi = role === "ai";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={`flex gap-3 ${isAi ? "" : "flex-row-reverse"}`}
    >
      <div
        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold
          ${isAi
            ? "bg-gradient-to-br from-sun-400 to-rose-500 text-ink-950 shadow-glow-sun"
            : "bg-white/10 text-ink-100 border border-white/10"
          }`}
      >
        {isAi ? "V" : "You"}
      </div>
      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 text-[14.5px] leading-relaxed
          ${isAi
            ? "bg-white/[0.05] border border-white/10 text-ink-100"
            : "bg-gradient-to-br from-sun-500/20 to-rose-500/10 border border-sun-400/20 text-ink-50"
          }`}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function TypingDots() {
  return (
    <div className="flex gap-1.5 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-ink-300"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}
