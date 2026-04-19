"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppButton } from "@/components/AppButton";
import { BottomNav } from "@/components/BottomNav";
import { MetricCard } from "@/components/MetricCard";
import { PageHeader } from "@/components/PageHeader";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { seedDemoRecordsIntoStorage } from "@/lib/demo-data";
import { deriveDriftState } from "@/lib/drift";
import {
  clearDailyRecords,
  listDailyRecords,
  seriesForMetric,
} from "@/lib/records";
import { ui } from "@/lib/ui-tokens";

export default function DashboardPage() {
  const [records, setRecords] = useState(() => listDailyRecords());

  useEffect(() => {
    setRecords(listDailyRecords());
  }, []);

  const refresh = useCallback(() => setRecords(listDailyRecords()), []);

  const hr = useMemo(() => seriesForMetric(records, "resting_hr"), [records]);
  const tongueA = useMemo(
    () => seriesForMetric(records, "tongue_lab_a"),
    [records],
  );
  const tongueL = useMemo(
    () => seriesForMetric(records, "tongue_lab_L"),
    [records],
  );
  const coating = useMemo(
    () => seriesForMetric(records, "tongue_coating_thickness"),
    [records],
  );
  const sclera = useMemo(
    () => seriesForMetric(records, "sclera_yellow"),
    [records],
  );

  const lastRecord = records.length ? records[records.length - 1]! : null;

  const tongueComposite = useMemo(() => {
    const n = Math.min(tongueA.values.length, tongueL.values.length);
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = tongueA.values[tongueA.values.length - n + i]!;
      const L = tongueL.values[tongueL.values.length - n + i]!;
      out.push(L / Math.max(0.0001, a));
    }
    return out;
  }, [tongueA.values, tongueL.values]);

  const tongueDisplay =
    tongueComposite.length > 0
      ? tongueComposite[tongueComposite.length - 1]!.toFixed(2)
      : null;

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow="Morning Ledger"
        title={
          <>
            Your personal
            <br />
            14-day window.
          </>
        }
        rightSlot={
          <VoiceGuideButton hint="This is your dashboard. Each card shows a personal trend, not a diagnosis." />
        }
      />

      <main className={`${ui.pageWrap} mt-6 space-y-4 pb-8`}>
        {records.length === 0 ? (
          <EmptyState
            onSeed={() => {
              seedDemoRecordsIntoStorage();
              refresh();
            }}
          />
        ) : (
          <>
            <p className="label-mono">
              Latest observation · {lastRecord?.date}
            </p>

            <MetricCard
              href="/metric/resting-hr"
              label="Resting HR"
              value={
                lastRecord?.face_rppg?.resting_hr_bpm != null
                  ? lastRecord.face_rppg.resting_hr_bpm
                  : null
              }
              unit="bpm"
              series={hr.values}
              state={deriveDriftState(hr.values, "face.hr")}
              note={lineFor(hr.values, "Resting heart rhythm")}
            />

            <MetricCard
              href="/metric/tongue-color"
              label="Tongue color (L*/a*)"
              value={tongueDisplay}
              unit=""
              series={tongueComposite}
              state={deriveDriftState(tongueComposite, "tongue.composite")}
              note={lineFor(tongueComposite, "Tongue body color composite")}
            />

            <MetricCard
              href="/metric/coating-thickness"
              label="Coating thickness"
              value={
                lastRecord?.tongue?.coating?.thickness_score != null
                  ? lastRecord.tongue.coating.thickness_score.toFixed(2)
                  : null
              }
              unit="score"
              series={coating.values}
              state={deriveDriftState(coating.values, "tongue.coating")}
              note={lineFor(coating.values, "Tongue coating texture differential")}
            />

            <MetricCard
              href="/metric/sclera-yellow"
              label="Sclera yellow-index"
              value={
                lastRecord?.eye?.sclera_yellow_index != null
                  ? lastRecord.eye.sclera_yellow_index.toFixed(2)
                  : null
              }
              unit="index"
              series={sclera.values}
              state={deriveDriftState(sclera.values, "eye.sclera_yellow")}
              note={lineFor(sclera.values, "Ocular yellow-index")}
            />

            <div className="flex gap-3 pt-2">
              <Link href="/capture" className="flex-1">
                <AppButton className="w-full">New observation</AppButton>
              </Link>
              <AppButton
                variant="secondary"
                onClick={() => {
                  clearDailyRecords();
                  refresh();
                }}
                aria-label="Clear saved observations"
                className="px-4"
              >
                Clear
              </AppButton>
            </div>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}

function lineFor(values: number[], topic: string): string {
  if (values.length < 4) {
    return `${topic} — keep observing to build your baseline.`;
  }
  return `${topic} over the last ${values.length} days.`;
}

function EmptyState({ onSeed }: { onSeed: () => void }) {
  return (
    <div className={ui.card}>
      <p className="label-mono mb-3">No observations yet</p>
      <p className={ui.textBodyInk}>
        Complete a daily capture to start your personal baseline. The first week
        builds the baseline before any drift is surfaced.
      </p>
      <div className="mt-5 flex gap-3">
        <Link href="/capture" className="flex-1">
          <AppButton className="w-full">Start capture</AppButton>
        </Link>
        <AppButton variant="secondary" onClick={onSeed}>
          Load sample
        </AppButton>
      </div>
    </div>
  );
}
