/**
 * Browser-side drift evaluation (mirrors packages/drift-core healthbud_drift.detect).
 */

export type DriftConfig = {
  baselineWindow: number;
  ewmaAlpha: number;
  cusumDrift: number;
  zThreshold: number;
  sustainedDays: number;
};

const defaultConfig: DriftConfig = {
  baselineWindow: 14,
  ewmaAlpha: 0.25,
  cusumDrift: 0.5,
  zThreshold: 2.0,
  sustainedDays: 3,
};

export type DriftResult = {
  metric: string;
  zScore: number | null;
  sustainedPositive: boolean;
};

function rollingMeanStd(values: number[], window: number) {
  const n = values.length;
  const means: number[] = Array(n).fill(NaN);
  const stds: number[] = Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - window);
    const seg = values.slice(lo, i);
    if (seg.length < 3) continue;
    const m = seg.reduce((a, b) => a + b, 0) / seg.length;
    const v =
      seg.reduce((a, b) => a + (b - m) ** 2, 0) / (seg.length - 1 || 1);
    means[i] = m;
    stds[i] = Math.sqrt(v) + 1e-9;
  }
  return { means, stds };
}

export function evaluateSeries(
  values: number[],
  metricName: string,
  config: DriftConfig = defaultConfig,
): DriftResult[] {
  const n = values.length;
  if (n === 0) return [];
  const { means, stds } = rollingMeanStd(values, config.baselineWindow);
  const z: (number | null)[] = Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(means[i]) && stds[i]! > 0) {
      z[i] = (values[i] - means[i]!) / stds[i]!;
    }
  }
  const cusum: number[] = Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    if (Number.isNaN(means[i]!)) {
      cusum[i] = 0;
      continue;
    }
    const dev = values[i] - means[i]!;
    cusum[i] = Math.max(
      0,
      cusum[i - 1] + dev / (stds[i]! > 0 ? stds[i]! : 1),
    );
  }
  const dailyFlag: boolean[] = Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (z[i] !== null && Math.abs(z[i]!) >= config.zThreshold) {
      if (cusum[i] >= config.cusumDrift) dailyFlag[i] = true;
    }
  }
  const sustained: boolean[] = Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (i + 1 < config.sustainedDays) continue;
    const w = dailyFlag.slice(i - config.sustainedDays + 1, i + 1);
    if (w.length === config.sustainedDays && w.every(Boolean)) {
      sustained[i] = true;
    }
  }
  return values.map((_, i) => ({
    metric: metricName,
    zScore: z[i],
    sustainedPositive: sustained[i],
  }));
}

import type { DriftState } from "@/components/StateBadge";

/**
 * Reduce a values series to the headline drift state for a metric card.
 * Counts trailing consecutive flagged days; returns "drifting" only if >= 3.
 */
export function deriveDriftState(values: number[], metric = "metric"): DriftState {
  if (values.length < 4) return { kind: "insufficient" };
  const results = evaluateSeries(values, metric);
  let trailing = 0;
  for (let i = results.length - 1; i >= 0; i--) {
    if (results[i]!.zScore !== null && Math.abs(results[i]!.zScore!) >= 2) {
      trailing++;
    } else break;
  }
  if (trailing >= 3) {
    const last = values[values.length - 1]!;
    const prev =
      values
        .slice(Math.max(0, values.length - trailing - 7), values.length - trailing)
        .reduce((a, b) => a + b, 0) /
      Math.max(
        1,
        values.slice(
          Math.max(0, values.length - trailing - 7),
          values.length - trailing,
        ).length,
      );
    return {
      kind: "drifting",
      direction: last >= prev ? "up" : "down",
      days: trailing,
    };
  }
  return { kind: "stable" };
}
