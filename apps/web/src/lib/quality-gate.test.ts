/* eslint-disable @typescript-eslint/no-explicit-any */
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";

import {
  brightCentroid,
  exposureClippingPct,
  laplacianVariance,
  scoreCapture,
} from "./quality-gate";

function makeImageData(
  width: number,
  height: number,
  fill: (x: number, y: number) => [number, number, number],
): any {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = fill(x, y);
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { data, width, height, colorSpace: "srgb" };
}

describe("quality-gate", () => {
  it("laplacianVariance is higher for a sharp checkerboard than a flat image", () => {
    const flat = makeImageData(40, 40, () => [128, 128, 128]);
    const sharp = makeImageData(40, 40, (x, y) => {
      const v = (x + y) % 2 === 0 ? 0 : 255;
      return [v, v, v];
    });
    assert.ok(laplacianVariance(sharp) > laplacianVariance(flat) * 100);
  });

  it("exposureClippingPct flags overexposed frames", () => {
    const blown = makeImageData(20, 20, () => [255, 255, 255]);
    const ok = makeImageData(20, 20, () => [128, 128, 128]);
    assert.ok(exposureClippingPct(blown).highlight > 0.95);
    assert.ok(exposureClippingPct(ok).highlight < 0.05);
  });

  it("exposureClippingPct flags crushed shadows", () => {
    const black = makeImageData(20, 20, () => [0, 0, 0]);
    assert.ok(exposureClippingPct(black).shadow > 0.95);
  });

  it("brightCentroid finds a bright blob in the upper-left", () => {
    const img = makeImageData(40, 40, (x, y) => {
      if (x < 10 && y < 10) return [255, 255, 255];
      return [10, 10, 10];
    });
    const c = brightCentroid(img);
    assert.ok(c.x < 0.3 && c.y < 0.3, `centroid was ${c.x},${c.y}`);
  });

  it("scoreCapture rejects a blurry, low-light frame", () => {
    const blur = makeImageData(40, 40, () => [10, 10, 10]);
    const result = scoreCapture(20, blur);
    assert.equal(result.passed, false);
    assert.ok(result.reasons.length >= 1);
  });

  it("scoreCapture passes a well-framed sharp frame", () => {
    const sharp = makeImageData(40, 40, (x, y) => {
      const dx = x - 20;
      const dy = y - 20;
      const inGuide = dx * dx + dy * dy < 64;
      const v = inGuide ? ((x + y) % 2 === 0 ? 230 : 200) : 80;
      return [v, v, v];
    });
    const result = scoreCapture(200, sharp);
    assert.equal(result.passed, true, `reasons: ${result.reasons.join(",")}`);
  });
});
