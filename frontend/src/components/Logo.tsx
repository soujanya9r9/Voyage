/**
 * Voyage wordmark — uses the packaged logo PNG as-is.
 * File lives at frontend/public/logo.png and is served at /logo.png by Vite.
 */
export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative w-10 h-10 shrink-0">
        {/* Soft halo behind the mark so it lifts off the dark background */}
        <div
          aria-hidden
          className="absolute -inset-[3px] rounded-full opacity-70"
          style={{
            background:
              "radial-gradient(closest-side, rgba(15,164,175,0.45), rgba(15,164,175,0) 72%)",
            filter: "blur(3px)",
          }}
        />
        <img
          src="/logo.png"
          alt="Voyage logo"
          width={40}
          height={40}
          className="relative w-full h-full object-contain"
          draggable={false}
        />
      </div>
      {!compact && (
        <div>
          <div className="text-[22px] leading-none font-semibold tracking-tight text-ink-50">
            Voyage
          </div>
          <div className="mt-1.5 text-[10px] leading-none uppercase tracking-[0.22em] text-ink-400">
            AI Travel Studio
          </div>
        </div>
      )}
    </div>
  );
}
