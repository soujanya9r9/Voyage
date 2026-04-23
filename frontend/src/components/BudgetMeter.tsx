import { motion } from "framer-motion";

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

function fmt(n: number, currency: string): string {
  return `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${currency}`;
}

export default function BudgetMeter({
  spent,
  total,
  currency,
}: {
  spent: number;
  total: number;
  currency: string;
}) {
  const s = safeNum(spent);
  const t = safeNum(total);
  const cur = currency?.trim() || "USD";

  if (t === 0) {
    return (
      <div>
        <div className="text-xs uppercase tracking-[0.16em] text-ink-400 mb-2">
          Estimated vs. budget
        </div>
        <div className="relative h-2 rounded-full bg-white/5 overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-full rounded-full bg-white/5" />
        </div>
        <div className="mt-2 text-sm text-ink-400">
          {fmt(s, cur)} estimated · no budget set
        </div>
      </div>
    );
  }

  const ratio = s / t;
  const over = s > t;
  const widthPct = Math.min(100, Math.max(0, ratio * 100));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 mb-2">
        <div className="text-xs uppercase tracking-[0.16em] text-ink-400">Estimated vs. budget</div>
        <div className={`text-sm font-medium ${over ? "text-clay-400" : "text-tea-300"}`}>
          {over ? `Over budget by ${fmt(s - t, cur)}` : "Within budget"}
        </div>
      </div>
      <div className="relative h-2 rounded-full bg-ink-50/5 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${widthPct}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute inset-y-0 left-0 rounded-full
                       ${over
                         ? "bg-gradient-to-r from-clay-400 to-clay-600"
                         : "bg-gradient-to-r from-tea-400 via-sun-400 to-clay-500"}`}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between text-sm">
        <span className="text-ink-100 font-medium">{fmt(s, cur)}</span>
        <span className="text-ink-400">of {fmt(t, cur)}</span>
      </div>
    </div>
  );
}
