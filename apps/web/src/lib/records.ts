import type { DailyRecord } from "@healthbud/schemas";

const KEY = "healthbud_daily_records_v1";

export function listDailyRecords(): DailyRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailyRecord[];
    return parsed.sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

export function saveDailyRecord(record: DailyRecord): void {
  const list = listDailyRecords().filter((r) => r.date !== record.date);
  list.push(record);
  list.sort((a, b) => a.date.localeCompare(b.date));
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function getLatestRecord(): DailyRecord | null {
  const list = listDailyRecords();
  return list.length ? list[list.length - 1]! : null;
}

/** Remove saved daily records only (consent/contact unchanged). */
export function clearDailyRecords(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}

/** Extract sorted values for drift (one scalar per day). */
export function seriesForMetric(
  records: DailyRecord[],
  metric:
    | "tongue_lab_a"
    | "tongue_lab_L"
    | "tongue_coating_thickness"
    | "voice_jitter"
    | "sclera_yellow"
    | "resting_hr",
): { dates: string[]; values: number[] } {
  const dates: string[] = [];
  const values: number[] = [];
  for (const r of records) {
    let v: number | undefined;
    if (metric === "tongue_lab_a") {
      v = r.tongue?.lab_body_mean?.a;
    } else if (metric === "tongue_lab_L") {
      v = r.tongue?.lab_body_mean?.L;
    } else if (metric === "tongue_coating_thickness") {
      v = r.tongue?.coating?.thickness_score;
    } else if (metric === "voice_jitter") {
      v = r.voice?.jitter_local;
    } else if (metric === "sclera_yellow") {
      v = r.eye?.sclera_yellow_index;
    } else if (metric === "resting_hr") {
      const hr = r.face_rppg?.resting_hr_bpm;
      v = hr != null ? hr : undefined;
    }
    if (v !== undefined && !Number.isNaN(v)) {
      dates.push(r.date);
      values.push(v);
    }
  }
  return { dates, values };
}
