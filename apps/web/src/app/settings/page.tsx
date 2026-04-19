"use client";

import { useEffect, useState } from "react";
import { AppButton } from "@/components/AppButton";
import { BottomNav } from "@/components/BottomNav";
import { ConsentToggle } from "@/components/ConsentToggle";
import { PageHeader } from "@/components/PageHeader";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { ui } from "@/lib/ui-tokens";
import { listDailyRecords, clearDailyRecords } from "@/lib/records";
import {
  clearAllLocal,
  loadConsent,
  saveConsent,
  type ConsentState,
} from "@/lib/storage";
import { revokeConsentAndDeleteCloud } from "@/lib/supabase/sync-consent";

export default function SettingsPage() {
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setConsent(
      loadConsent() ?? {
        tongue: true,
        faceVideo: true,
        sclera: false,
        voice: true,
        storeRawMedia: false,
      },
    );
    setCount(listDailyRecords().length);
  }, []);

  function patch(p: Partial<ConsentState>) {
    if (!consent) return;
    const next = { ...consent, ...p };
    setConsent(next);
    saveConsent(next);
  }

  async function exportCsv() {
    const records = listDailyRecords();
    const rows = [
      "date,resting_hr_bpm,tongue_L,tongue_a,coating_thickness,sclera_yellow",
      ...records.map((r) =>
        [
          r.date,
          r.face_rppg?.resting_hr_bpm ?? "",
          r.tongue?.lab_body_mean?.L ?? "",
          r.tongue?.lab_body_mean?.a ?? "",
          r.tongue?.coating?.thickness_score ?? "",
          r.eye?.sclera_yellow_index ?? "",
        ].join(","),
      ),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "healthbud-observations.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function deleteAll() {
    const ok = confirm(
      "Permanently remove all observations from this device. This cannot be undone.",
    );
    if (!ok) return;
    clearDailyRecords();
    setCount(0);
  }

  async function revokeConsent() {
    const ok = confirm(
      "Revoke biometric consent and delete every observation, baseline, and contact — locally and in cloud sync. This cannot be undone.",
    );
    if (!ok) return;
    const report = await revokeConsentAndDeleteCloud("local-demo-user");
    clearAllLocal();
    setCount(0);
    setConsent({
      tongue: false,
      faceVideo: false,
      sclera: false,
      voice: false,
      storeRawMedia: false,
    });
    alert(
      report.cloud === "skipped"
        ? "Local data deleted. Cloud sync was not configured."
        : report.cloud === "ok"
          ? `Local data deleted. Cloud sync cleared ${report.tablesCleared.length} table(s).`
          : `Local data deleted. Cloud sync error: ${report.error}`,
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow="Settings"
        title={
          <>
            Account
            <br />
            privacy.
          </>
        }
        back={{ href: "/dashboard" }}
        rightSlot={<VoiceGuideButton hint="Manage your observation ledger and consent." />}
      />

      <main className={`${ui.pageWrap} mt-4 flex-1 space-y-6 pb-8`}>
        <p className={ui.textBody}>
          Your observation ledger lives on this device. Manage what gets
          captured, how it's stored, and when it's removed.
        </p>

        <Section title="Data export & ledger">
          <Row
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            title="Data export"
            subtitle={`Download ${count} observation${count === 1 ? "" : "s"} as CSV.`}
            action={
              <AppButton variant="secondary" onClick={exportCsv} disabled={count === 0}>
                Export
              </AppButton>
            }
          />
          <div className="px-1">
            <ConsentToggle
              label="Save raw media"
              description="Keep original photos and clips after processing. Off by default."
              checked={consent?.storeRawMedia ?? false}
              onChange={(v) => patch({ storeRawMedia: v })}
            />
          </div>
        </Section>

        {consent && (
          <Section title="Modalities">
            <div className="space-y-3 px-1">
              <ConsentToggle
                label="Tongue photo"
                checked={consent.tongue}
                onChange={(v) => patch({ tongue: v })}
                required
              />
              <ConsentToggle
                label="Face video"
                checked={consent.faceVideo}
                onChange={(v) => patch({ faceVideo: v })}
                required
              />
              <ConsentToggle
                label="Eye close-up"
                checked={consent.sclera}
                onChange={(v) => patch({ sclera: v })}
              />
              <ConsentToggle
                label="Voice clip"
                checked={consent.voice}
                onChange={(v) => patch({ voice: v })}
              />
            </div>
          </Section>
        )}

        <Section title="Legal & privacy">
          <Row
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            }
            title="Revoke consent"
            subtitle="Withdraw biometric consent and erase everything on device + in cloud sync."
            action={
              <AppButton variant="secondary" onClick={revokeConsent}>
                Revoke
              </AppButton>
            }
          />
        </Section>

        <Section title="Danger zone" tone="danger">
          <div
            className="rounded-2xl border p-5"
            style={{
              background: "var(--color-danger-soft)",
              borderColor: "var(--color-danger-soft)",
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[17px] font-semibold" style={{ color: "var(--color-danger)" }}>
                  Delete all observations
                </p>
                <p className="mt-1 text-[14px] leading-snug text-ink-soft">
                  Irreversibly remove all recorded observations from this
                  device.
                </p>
              </div>
              <span
                className="label-mono shrink-0"
                style={{ color: "var(--color-danger)" }}
              >
                Permanent
              </span>
            </div>
            <AppButton
              variant="destructive"
              className="mt-4 w-full"
              onClick={deleteAll}
              disabled={count === 0}
            >
              Delete all observations
            </AppButton>
          </div>
        </Section>

        <div
          className="rounded-2xl border border-rule bg-paper-raised p-5"
          aria-label="Observation Promise"
        >
          <p className="text-[17px] font-semibold text-ink">The Observation Promise</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
            Your data is never sold. Processing happens on this device. You can
            export or delete everything at any time.
          </p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

function Section({
  title,
  children,
  tone,
}: {
  title: string;
  children: React.ReactNode;
  tone?: "danger";
}) {
  return (
    <section className="space-y-3">
      <h2
        className="label-mono"
        style={tone === "danger" ? { color: "var(--color-danger)" } : undefined}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-rule bg-paper-raised p-4">
      <span
        aria-hidden
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold text-ink">{title}</p>
        {subtitle && (
          <p className="text-[13px] leading-snug text-ink-soft">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
