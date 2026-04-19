"use client";

import { useVoiceGuide } from "@/components/VoiceGuide";
import { ui } from "@/lib/ui-tokens";

/** Persistent voice-guide toggle in headers. Speaks the current screen hint. */
export function VoiceGuideButton({ hint }: { hint?: string }) {
  const { speak } = useVoiceGuide();
  return (
    <button
      type="button"
      onClick={() =>
        speak(
          hint ??
            "HealthBud helps you observe wellness drift over time. This is not a medical device.",
        )
      }
      aria-label="Speak guidance"
      className={`${ui.tapMin} ${ui.focus} inline-flex items-center justify-center rounded-full text-accent`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M11 5L6 9H2v6h4l5 4V5z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M16 8a5 5 0 010 8M19 5a9 9 0 010 14"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
