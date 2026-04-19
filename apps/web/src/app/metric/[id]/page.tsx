"use client";

import { use, useEffect, useMemo, useState } from "react";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { PageHeader } from "@/components/PageHeader";
import { Sparkline } from "@/components/Sparkline";
import { StateBadge } from "@/components/StateBadge";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { deriveDriftState } from "@/lib/drift";
import { listDailyRecords, seriesForMetric } from "@/lib/records";
import { ui } from "@/lib/ui-tokens";

type MetricId =
  | "resting-hr"
  | "tongue-color"
  | "coating-thickness"
  | "sclera-yellow";

const META: Record<
  MetricId,
  {
    label: string;
    unit: string;
    metric: Parameters<typeof seriesForMetric>[1];
    title: string;
    insight: string;
    about: string;
  }
> = {
  "resting-hr": {
    label: "Resting HR",
    unit: "bpm",
    metric: "resting_hr",
    title: "Resting heart rhythm",
    insight:
      "May reflect sleep, recent activity, or hydration changes over several days.",
    about:
      "Resting HR is derived from rPPG — subtle facial color variation tied to your pulse. It's most reliable in still, evenly-lit captures.",
  },
  "tongue-color": {
    label: "Tongue color (a*)",
    unit: "a*",
    metric: "tongue_lab_a",
    title: "Tongue body color (a*)",
    insight:
      "May reflect circulation, hydration, or recent dietary patterns over several days.",
    about:
      "Tongue color is measured in CIELAB. The a* channel ranges from green (-) to red (+). Lighting consistency matters a lot.",
  },
  "coating-thickness": {
    label: "Coating thickness",
    unit: "score",
    metric: "tongue_coating_thickness",
    title: "Tongue coating thickness",
    insight:
      "May reflect dietary, hydration, or oral microbiome changes over several days.",
    about:
      "An LBP texture differential between the inner tongue body and the outer coating band. Unitless score from 0.00 to 1.00.",
  },
  "sclera-yellow": {
    label: "Sclera yellow-index",
    unit: "index",
    metric: "sclera_yellow",
    title: "Sclera yellow-index",
    insight:
      "May reflect changes in ocular surface tone over several days.",
    about:
      "An HSV yellow-vs-white ratio over the eye region. A unitless index from 0.00 to 1.00. Color calibration affects accuracy.",
  },
};

export default function MetricDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  if (!(id in META)) notFound();
  const meta = META[id as MetricId];

  const [records, setRecords] = useState(() => listDailyRecords());
  useEffect(() => setRecords(listDailyRecords()), []);

  const series = useMemo(
    () => seriesForMetric(records, meta.metric),
    [records, meta.metric],
  );
  const state = deriveDriftState(series.values, meta.metric);
  const last = series.values[series.values.length - 1];

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow="Metric observation"
        title={meta.title}
        back={{ href: "/dashboard" }}
        rightSlot={<VoiceGuideButton hint={meta.about} />}
      />

      <main className={`${ui.pageWrap} mt-4 flex-1 space-y-5 pb-8`}>
        <div className="rounded-2xl border-l-2 border-accent bg-paper-raised p-5">
          <p className="label-mono">Current value</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="numeric text-[44px] font-semibold leading-none text-ink">
              {last != null ? last.toFixed(2) : "—"}
            </span>
            <span className="label-mono">{meta.unit}</span>
          </div>
          <div className="mt-3">
            <StateBadge state={state} />
          </div>
        </div>

        <div className={ui.card}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label-mono">Observation timeline</p>
              <p className="mt-1 text-[15px] text-ink-soft">
                {series.values.length}-day window with baseline band
              </p>
            </div>
          </div>
          <div className="mt-4 -mx-2">
            <Sparkline
              values={series.values}
              width={360}
              height={140}
              showBaselineBand
              emphasizeLast
            />
          </div>
        </div>

        <div className={ui.card}>
          <p className="label-mono">Contextual insight</p>
          <p className="mt-2 text-[17px] leading-relaxed text-ink">
            {meta.insight}
          </p>
          <p className="mt-3 text-[13px] italic leading-snug text-ink-soft">
            Observations support self-awareness and are not assessments.
          </p>
        </div>

        <div className={ui.cardFlat}>
          <p className="label-mono">About this measurement</p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{meta.about}</p>
          <ul className="mt-3 space-y-2 text-[14px] text-ink-soft">
            <li className="flex gap-2">
              <span aria-hidden className="text-accent">•</span>
              Affected by lighting and camera white-balance
            </li>
            <li className="flex gap-2">
              <span aria-hidden className="text-accent">•</span>
              Most useful as a personal trend, not a single-day value
            </li>
            <li className="flex gap-2">
              <span aria-hidden className="text-accent">•</span>
              Color-driven metrics need consistent capture conditions
            </li>
          </ul>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
