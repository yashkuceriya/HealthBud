"use client";

import { useCallback } from "react";

/** Web Speech API guidance for capture steps (English). */
export function useVoiceGuide() {
  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92;
    u.pitch = 1;
    window.speechSynthesis.speak(u);
  }, []);

  return { speak };
}
