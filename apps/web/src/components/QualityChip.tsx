/**
 * Floating quality-feedback chip that sits over the capture frame.
 * `progress` is 0–1; the bar visualizes how close the capture is to passing.
 */
export function QualityChip({
  message,
  progress,
}: {
  message: string;
  progress: number;
}) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-rule bg-paper-raised/95 p-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="11" r="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M12 14v7M9 19l3 2 3-2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="flex-1 text-[15px] font-medium text-ink">{message}</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-rule">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
