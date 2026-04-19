/** Browser-side capture quality checks fed to QualityChip. */

export type GateResult = {
  passed: boolean;
  score: number; // 0..1
  reasons: string[]; // human-readable issues, empty if passing
};

/** Laplacian variance sharpness proxy (higher = sharper). */
export function laplacianVariance(imageData: ImageData): number {
  const { data, width, height } = imageData;
  const gray = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      gray[y * width + x] =
        0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!;
    }
  }
  let sum = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = gray[y * width + x]!;
      const lap =
        -4 * c +
        gray[(y - 1) * width + x]! +
        gray[(y + 1) * width + x]! +
        gray[y * width + (x - 1)]! +
        gray[y * width + (x + 1)]!;
      sum += lap * lap;
      n++;
    }
  }
  return n > 0 ? sum / n : 0;
}

/** Fraction of pixels at the very low or very high end of any channel. */
export function exposureClippingPct(imageData: ImageData): {
  shadow: number;
  highlight: number;
} {
  const { data } = imageData;
  let shadow = 0;
  let highlight = 0;
  const total = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    if (r <= 4 && g <= 4 && b <= 4) shadow++;
    if (r >= 250 && g >= 250 && b >= 250) highlight++;
  }
  return { shadow: shadow / total, highlight: highlight / total };
}

/**
 * Centroid of the brightest 20% of pixels, normalized to [0,1] in (x,y).
 * Used to check whether the subject is centered inside a framing guide.
 */
export function brightCentroid(imageData: ImageData): { x: number; y: number } {
  const { data, width, height } = imageData;
  let sumX = 0;
  let sumY = 0;
  let sumW = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const lum = 0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!;
      if (lum > 200) {
        sumX += x;
        sumY += y;
        sumW += 1;
      }
    }
  }
  if (sumW === 0) return { x: 0.5, y: 0.5 };
  return { x: sumX / sumW / width, y: sumY / sumW / height };
}

/**
 * Combined gate. `framingTarget` (default center) is the normalized point the
 * subject should be aligned with; we accept up to 0.18 normalized distance.
 */
export function scoreCapture(
  sharpness: number,
  imageData?: ImageData,
  framingTarget = { x: 0.5, y: 0.5 },
): GateResult {
  const reasons: string[] = [];
  const sharpnessScore = Math.min(1, sharpness / 150);
  if (sharpness < 50) reasons.push("Move closer for better focus");

  let exposureScore = 1;
  let framingScore = 1;

  if (imageData) {
    const exp = exposureClippingPct(imageData);
    if (exp.highlight > 0.12) {
      reasons.push("Reduce direct light — highlights are clipping");
      exposureScore = Math.max(0, 1 - exp.highlight * 4);
    }
    if (exp.shadow > 0.4) {
      reasons.push("Frame is too dark — find more light");
      exposureScore = Math.min(exposureScore, 1 - exp.shadow);
    }
    const c = brightCentroid(imageData);
    const dx = c.x - framingTarget.x;
    const dy = c.y - framingTarget.y;
    const dist = Math.hypot(dx, dy);
    framingScore = Math.max(0, 1 - dist / 0.4);
    if (dist > 0.18) {
      reasons.push("Center the subject in the guide");
    }
  }

  const score =
    sharpnessScore * 0.5 + exposureScore * 0.3 + framingScore * 0.2;
  const passed = sharpness >= 50 && reasons.length === 0 && score >= 0.5;
  return { passed, score, reasons };
}
