import Link from "next/link";
import { AppButton } from "@/components/AppButton";
import { NoteCard } from "@/components/NoteCard";
import { PageHeader } from "@/components/PageHeader";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { ui } from "@/lib/ui-tokens";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow="Onboarding"
        title={
          <>
            Observation,
            <br />
            not diagnosis.
          </>
        }
        rightSlot={<VoiceGuideButton />}
      />

      <main className={`${ui.pageWrap} mt-6 flex-1 space-y-6 pb-12`}>
        <p className={ui.textBody}>
          HealthBud tracks your <span className="text-ink font-medium">personal baselines</span>{" "}
          from short daily observations and surfaces gentle drift over days, not
          single-day judgements.
        </p>

        <NoteCard tag="Note 01">
          This is not a medical device. For health concerns, consult a clinician.
        </NoteCard>

        <div className="grid grid-cols-2 gap-3">
          <FeatureChip
            label="Metric type"
            value="Trend"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M3 17l5-5 4 3 7-8"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="4" r="1.5" fill="currentColor" />
              </svg>
            }
          />
          <FeatureChip
            label="Interval"
            value="Daily"
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M12 7v5l3 2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
        </div>

        <div className="pt-4 space-y-3">
          <Link href="/onboarding" className="block">
            <AppButton className="w-full">Begin setup</AppButton>
          </Link>
          <Link href="/dashboard" className="block">
            <AppButton variant="ghost" className="w-full">
              Skip for now
            </AppButton>
          </Link>
        </div>
      </main>
    </div>
  );
}

function FeatureChip({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-rule bg-paper-raised p-4">
      <span className="text-accent" aria-hidden>
        {icon}
      </span>
      <p className="label-mono mt-3">{label}</p>
      <p className="mt-1 text-[20px] font-semibold text-ink">{value}</p>
    </div>
  );
}
