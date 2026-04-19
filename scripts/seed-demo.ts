/**
 * Writes demo daily_record JSON lines + drift summary for offline review.
 * Run: pnpm seed:demo
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const outDir = join(root, "apps/web/demo-data");
mkdirSync(outDir, { recursive: true });

const userId = "00000000-0000-4000-8000-000000000001";

function makeRecords() {
  const records: unknown[] = [];
  for (let d = 0; d < 30; d++) {
    const date = new Date(Date.UTC(2026, 3, 1 + d));
    const iso = date.toISOString().slice(0, 10);
    const driftStart = d >= 18;
    const a = driftStart ? 17 + (d - 17) * 0.35 : 17 + (Math.random() - 0.5) * 0.4;
    records.push({
      date: iso,
      user_id: userId,
      capture_quality: {
        tongue_photo: { passed: true, score: 0.85, issues: [] },
        face_video: {
          passed: true,
          score: 0.8,
          issues: [],
          seconds_usable: 12,
          motion_score: 0.05,
        },
        voice_clip: {
          passed: true,
          score: 0.75,
          issues: [],
          duration_sec: 8,
          snr_estimate_db: 22,
        },
      },
      tongue: {
        lab_body_mean: { L: 52, a, b: 9 },
        coating: {
          coverage_pct: 35,
          thickness_score: 0.55 + (driftStart ? 0.02 * (d - 17) : 0),
          yellow_index: 0.1,
        },
        shape: { area_ratio: 0.65, edge_scallop_score: 0.06 },
      },
      eye: { sclera_yellow_index: 0.08 },
      face_rppg: { resting_hr_bpm: 72, hrv_rmssd_ms: null },
      voice: {
        jitter_local: driftStart ? 0.012 + (d - 17) * 0.001 : 0.012,
        shimmer_local: 0.08,
        hnr_db: 14.5,
        mfcc_mean: [],
      },
    });
  }
  return records;
}

const records = makeRecords();
writeFileSync(
  join(outDir, "daily_records.demo.json"),
  JSON.stringify(records, null, 2),
);
writeFileSync(
  join(outDir, "README.txt"),
  "Demo seed: 30 days with gradual drift in tongue.lab.a and voice jitter from day 18.\n",
);
console.log("Wrote", join(outDir, "daily_records.demo.json"));
