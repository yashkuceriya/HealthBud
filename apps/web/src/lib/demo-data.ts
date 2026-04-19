import type { DailyRecord } from "@healthbud/schemas";

const DEMO_USER = "00000000-0000-4000-8000-000000000001";

/** Deterministic 30-day series with drift after day 18 (tongue a*, voice jitter). */
export function generateDemoDailyRecords(): DailyRecord[] {
  const out: DailyRecord[] = [];
  for (let d = 0; d < 30; d++) {
    const date = new Date(Date.UTC(2026, 3, 1 + d));
    const iso = date.toISOString().slice(0, 10);
    const driftStart = d >= 18;
    const a = driftStart ? 17 + (d - 17) * 0.35 : 17 + Math.sin(d * 0.2) * 0.2;
    out.push({
      date: iso,
      user_id: DEMO_USER,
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
  return out;
}

/** Load sample timeline into local storage (replaces existing). */
export function seedDemoRecordsIntoStorage(): void {
  const KEY = "healthbud_daily_records_v1";
  const rows = generateDemoDailyRecords();
  localStorage.setItem(KEY, JSON.stringify(rows));
}
