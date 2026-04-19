"use client";

type Props = {
  values: number[];
  className?: string;
  width?: number;
  height?: number;
  /** Show last point as a filled dot. */
  emphasizeLast?: boolean;
  /** Render baseline ±1σ band. */
  showBaselineBand?: boolean;
};

/**
 * Minimal sparkline. No axes, no grid, no legend.
 * Optional faint baseline band (mean ± 1σ over the series).
 */
export function Sparkline({
  values,
  className = "",
  width = 320,
  height = 64,
  emphasizeLast = true,
  showBaselineBand = true,
}: Props) {
  const w = width;
  const h = height;
  const pad = 6;

  if (values.length === 0) {
    return (
      <svg width={w} height={h} className={className} aria-hidden>
        <text
          x={8}
          y={h / 2 + 4}
          fill="var(--color-ink-mute)"
          fontSize={12}
          fontFamily="var(--font-geist-mono), monospace"
        >
          NO DATA YET
        </text>
      </svg>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const yFor = (v: number) => pad + innerH * (1 - (v - min) / span);
  const xFor = (i: number) =>
    pad + (innerW * i) / Math.max(1, values.length - 1);

  const pts = values.map((v, i) => `${xFor(i)},${yFor(v)}`);
  const d = `M ${pts.join(" L ")}`;

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((a, b) => a + (b - mean) ** 2, 0) /
    Math.max(1, values.length - 1);
  const sd = Math.sqrt(variance);
  const bandTop = yFor(mean + sd);
  const bandBot = yFor(mean - sd);

  const lastX = xFor(values.length - 1);
  const lastY = yFor(values[values.length - 1]!);

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      role="img"
      aria-label="14-day trend"
    >
      {showBaselineBand && values.length >= 3 && (
        <rect
          x={pad}
          y={Math.min(bandTop, bandBot)}
          width={innerW}
          height={Math.abs(bandBot - bandTop) || 1}
          fill="var(--color-accent-soft)"
          opacity={0.55}
          rx={2}
        />
      )}
      <path
        d={d}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {emphasizeLast && (
        <circle
          cx={lastX}
          cy={lastY}
          r={3.5}
          fill="var(--color-accent)"
          stroke="var(--color-paper-raised)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
