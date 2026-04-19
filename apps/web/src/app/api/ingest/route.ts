import { NextRequest, NextResponse } from "next/server";

const CV = process.env.CV_API_URL ?? "";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const userId = (form.get("user_id") as string) ?? "local-demo-user";
  const date = (form.get("date") as string) ?? new Date().toISOString().slice(0, 10);

  if (!CV) {
    return NextResponse.json({
      user_id: userId,
      date,
      record: mockRecord(userId, date),
      mock: true,
    });
  }

  const upstream = new FormData();
  upstream.append("user_id", userId);
  upstream.append("date", date);
  for (const key of ["tongue", "face_video", "sclera", "voice"]) {
    const f = form.get(key);
    if (f instanceof File && f.size > 0) {
      upstream.append(key, f, f.name);
    }
  }

  const res = await fetch(`${CV.replace(/\/$/, "")}/v1/ingest`, {
    method: "POST",
    body: upstream,
  });
  if (!res.ok) {
    const t = await res.text();
    return NextResponse.json({ error: t }, { status: 502 });
  }
  const data = await res.json();
  return NextResponse.json(data);
}

function mockRecord(userId: string, date: string) {
  return {
    date,
    user_id: userId,
    capture_quality: {
      tongue_photo: { passed: true, score: 0.85, issues: [] as string[] },
      face_video: {
        passed: true,
        score: 0.8,
        issues: [] as string[],
        seconds_usable: 12,
        motion_score: 0.05,
      },
      voice_clip: {
        passed: true,
        score: 0.75,
        issues: [] as string[],
        duration_sec: 8,
        snr_estimate_db: 22,
      },
    },
    tongue: {
      lab_body_mean: { L: 52.0, a: 17.0, b: 9.0 },
      coating: {
        coverage_pct: 35,
        thickness_score: 0.55,
        yellow_index: 0.1,
      },
      shape: { area_ratio: 0.65, edge_scallop_score: 0.06 },
    },
    eye: { sclera_yellow_index: 0.08 },
    face_rppg: { resting_hr_bpm: 72, hrv_rmssd_ms: null },
    voice: {
      jitter_local: 0.012,
      shimmer_local: 0.08,
      hnr_db: 14.5,
      mfcc_mean: [-120, 80, 10, 5, 3, 2, 1, 0, 0, 0, 0, 0, 0],
    },
  };
}
