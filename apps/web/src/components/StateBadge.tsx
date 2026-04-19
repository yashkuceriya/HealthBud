/**
 * Drift state pill. Shape:
 *   "stable" → muted teal
 *   "drifting" with N>=3 → muted amber, label "DRIFTING UP (Nd)" / "DRIFTING DOWN (Nd)"
 *   "insufficient" → neutral
 * Single-day spikes must NOT use this badge — show today's value with no badge.
 */
export type DriftState =
  | { kind: "stable" }
  | { kind: "drifting"; direction: "up" | "down"; days: number }
  | { kind: "insufficient" };

export function StateBadge({ state }: { state: DriftState }) {
  const cls = "inline-flex items-center rounded-md px-2 py-1 label-mono";

  if (state.kind === "stable") {
    return (
      <span
        className={cls}
        style={{ background: "var(--color-stable-soft)", color: "var(--color-stable)" }}
      >
        Stable
      </span>
    );
  }

  if (state.kind === "drifting" && state.days >= 3) {
    return (
      <span
        className={cls}
        style={{ background: "var(--color-drift-soft)", color: "var(--color-drift)" }}
      >
        Drifting {state.direction} ({state.days}d)
      </span>
    );
  }

  return (
    <span
      className={cls}
      style={{ background: "var(--color-paper)", color: "var(--color-ink-mute)" }}
    >
      Insufficient data
    </span>
  );
}
