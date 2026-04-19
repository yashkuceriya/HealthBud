"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppButton } from "@/components/AppButton";
import { ConsentToggle } from "@/components/ConsentToggle";
import { NoteCard } from "@/components/NoteCard";
import { PageHeader } from "@/components/PageHeader";
import { StepDots } from "@/components/StepDots";
import { useVoiceGuide } from "@/components/VoiceGuide";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { ui } from "@/lib/ui-tokens";
import { saveConsent, saveContact, type ConsentState } from "@/lib/storage";
import { syncConsentToCloud } from "@/lib/supabase/sync-consent";

type Step = 0 | 1 | 2;

export default function OnboardingPage() {
  const router = useRouter();
  const { speak } = useVoiceGuide();
  const [step, setStep] = useState<Step>(0);
  const [consent, setConsent] = useState<ConsentState>({
    tongue: true,
    faceVideo: true,
    sclera: false,
    voice: true,
    storeRawMedia: false,
  });
  const [contact, setContact] = useState({ name: "", email: "", role: "family" });
  const [permState, setPermState] = useState<"idle" | "granted" | "denied">("idle");

  async function requestPerms() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      s.getTracks().forEach((t) => t.stop());
      setPermState("granted");
    } catch {
      setPermState("denied");
    }
  }

  async function finish() {
    saveConsent(consent);
    const cc = contact.email
      ? { name: contact.name || "Care contact", email: contact.email, role: contact.role }
      : null;
    if (cc) saveContact(cc);
    try {
      await syncConsentToCloud("local-demo-user", consent, cc);
    } catch {
      /* offline */
    }
    speak("Setup saved. You can begin your daily observation.");
    router.push("/capture");
  }

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow={`Step ${step + 1} of 3`}
        title={
          step === 0 ? (
            <>
              Biometric
              <br />
              consent.
            </>
          ) : step === 1 ? (
            <>
              Optional care
              <br />
              contact.
            </>
          ) : (
            <>
              Camera &
              <br />
              microphone.
            </>
          )
        }
        back={{ href: "/" }}
        rightSlot={<VoiceGuideButton />}
      />

      <main className={`${ui.pageWrap} mt-4 flex-1 space-y-5 pb-10`}>
        <StepDots count={3} current={step} />

        {step === 0 && (
          <>
            <p className={ui.textBody}>
              Each toggle controls a single observation modality. We process
              everything on this device by default. You can change these later in
              Settings.
            </p>
            <div className="space-y-3">
              <ConsentToggle
                label="Tongue photo"
                description="Color and surface texture observations."
                checked={consent.tongue}
                onChange={(v) => setConsent({ ...consent, tongue: v })}
                required
              />
              <ConsentToggle
                label="Short face video"
                description="Resting heart rhythm cues from facial color variation."
                checked={consent.faceVideo}
                onChange={(v) => setConsent({ ...consent, faceVideo: v })}
                required
              />
              <ConsentToggle
                label="Eye close-up"
                description="Sclera yellow-index observation."
                checked={consent.sclera}
                onChange={(v) => setConsent({ ...consent, sclera: v })}
              />
              <ConsentToggle
                label="Short voice clip"
                description="Voice steadiness measures (jitter, shimmer)."
                checked={consent.voice}
                onChange={(v) => setConsent({ ...consent, voice: v })}
              />
              <ConsentToggle
                label="Save raw media"
                description="Keep the original photo or clip after processing. Off by default."
                checked={consent.storeRawMedia}
                onChange={(v) => setConsent({ ...consent, storeRawMedia: v })}
              />
            </div>
            <NoteCard tag="Note 02">
              Biometric data stays on this device unless you opt into sync. You
              can revoke consent at any time.
            </NoteCard>
            <AppButton className="w-full" onClick={() => setStep(1)}>
              Continue
            </AppButton>
          </>
        )}

        {step === 1 && (
          <>
            <p className={ui.textBody}>
              Someone you trust who can receive a wellness observation summary by
              email. Optional — you can always skip.
            </p>
            <div className="space-y-3">
              <Field
                label="Name"
                value={contact.name}
                onChange={(v) => setContact({ ...contact, name: v })}
              />
              <Field
                label="Email"
                type="email"
                value={contact.email}
                onChange={(v) => setContact({ ...contact, email: v })}
              />
            </div>
            <div className="flex gap-3">
              <AppButton
                variant="secondary"
                className="flex-1"
                onClick={() => setStep(2)}
              >
                Skip
              </AppButton>
              <AppButton className="flex-1" onClick={() => setStep(2)}>
                Continue
              </AppButton>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className={ui.textBody}>
              We need camera and microphone access to capture observations. Both
              run on this device only — recordings never leave unless you opt in.
            </p>
            <div className={ui.card}>
              <p className="label-mono">Permission status</p>
              <p className="mt-2 text-[18px] font-semibold text-ink">
                {permState === "idle"
                  ? "Not yet requested"
                  : permState === "granted"
                    ? "Granted"
                    : "Denied — enable in browser settings"}
              </p>
              <AppButton
                className="mt-4 w-full"
                variant={permState === "granted" ? "secondary" : "primary"}
                onClick={requestPerms}
              >
                {permState === "granted" ? "Re-check access" : "Grant camera & mic"}
              </AppButton>
            </div>
            <AppButton className="w-full" onClick={finish}>
              Finish setup
            </AppButton>
          </>
        )}
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="label-mono">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${ui.focus} mt-1 block w-full rounded-2xl border border-rule bg-paper-raised px-4 py-3.5 text-[17px] text-ink placeholder:text-ink-mute`}
      />
    </label>
  );
}
