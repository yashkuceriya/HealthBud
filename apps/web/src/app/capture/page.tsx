"use client";

import { useRouter } from "next/navigation";
import type { DailyRecord } from "@healthbud/schemas";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppButton } from "@/components/AppButton";
import { CaptureFrame } from "@/components/CaptureFrame";
import { PageHeader } from "@/components/PageHeader";
import { QualityChip } from "@/components/QualityChip";
import { StepDots } from "@/components/StepDots";
import { useVoiceGuide } from "@/components/VoiceGuide";
import { VoiceGuideButton } from "@/components/VoiceGuideButton";
import { pickAudioMime, pickVideoMime } from "@/lib/media-recorder";
import { laplacianVariance, scoreCapture } from "@/lib/quality-gate";
import { saveDailyRecord } from "@/lib/records";
import { ui } from "@/lib/ui-tokens";

const STEPS = [
  { id: "tongue", label: "Tongue", hint: "Tongue fully extended. Avoid harsh light." },
  { id: "face", label: "Face video", hint: "Hold steady for 15 seconds." },
  { id: "sclera", label: "Sclera", hint: "Look slightly to the side. Eye relaxed." },
  { id: "voice", label: "Voice", hint: "Say 'aaah' for 10 seconds." },
] as const;
type StepId = (typeof STEPS)[number]["id"];

export default function CapturePage() {
  const router = useRouter();
  const { speak } = useVoiceGuide();
  const [stepIndex, setStepIndex] = useState(0);
  const step = STEPS[stepIndex]!;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [done, setDone] = useState<Record<StepId, boolean>>({
    tongue: false,
    face: false,
    sclera: false,
    voice: false,
  });
  const [quality, setQuality] = useState({ message: "Tap start to begin", progress: 0 });
  const [busy, setBusy] = useState<"" | "recording" | "saving">("");
  const [submitting, setSubmitting] = useState(false);

  const tongueBlobRef = useRef<Blob | null>(null);
  const faceBlobRef = useRef<Blob | null>(null);
  const scleraBlobRef = useRef<Blob | null>(null);
  const voiceBlobRef = useRef<Blob | null>(null);

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  const startCamera = useCallback(async () => {
    const facing = step.id === "sclera" ? "user" : "user";
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing },
      audio: step.id === "face" || step.id === "voice",
    });
    setStream(s);
    if (videoRef.current) {
      videoRef.current.srcObject = s;
      await videoRef.current.play();
    }
    setQuality({ message: step.hint, progress: 0.2 });
  }, [step.id, step.hint]);

  const sampleQuality = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c || !v.videoWidth) return null;
    c.width = Math.min(v.videoWidth, 480);
    c.height = Math.min(v.videoHeight, 480);
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    return scoreCapture(laplacianVariance(data), data);
  }, []);

  useEffect(() => {
    if (!stream || step.id === "voice") return;
    const id = setInterval(() => {
      const q = sampleQuality();
      if (!q) return;
      setQuality({
        message: q.passed
          ? "Looks good. Tap capture."
          : (q.reasons[0] ?? "Hold steady"),
        progress: q.score,
      });
    }, 700);
    return () => clearInterval(id);
  }, [stream, step.id, sampleQuality]);

  const captureStill = useCallback(
    async (which: "tongue" | "sclera") => {
      const c = canvasRef.current;
      const v = videoRef.current;
      if (!c || !v) return;
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(v, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const q = scoreCapture(laplacianVariance(data), data);
      if (!q.passed) {
        setQuality({
          message: q.reasons[0] ?? "Quality too low — retake",
          progress: q.score,
        });
        return;
      }
      const blob = await new Promise<Blob | null>((res) =>
        c.toBlob((b) => res(b), "image/jpeg", 0.92),
      );
      if (!blob) return;
      if (which === "tongue") tongueBlobRef.current = blob;
      else scleraBlobRef.current = blob;
      setDone((d) => ({ ...d, [which]: true }));
      speak("Captured. Moving on.");
      advance();
    },
    [speak],
  );

  const recordFace = useCallback(async () => {
    const v = videoRef.current;
    if (!v?.srcObject) return;
    setBusy("recording");
    speak("Stay still for 15 seconds.");
    const mime = pickVideoMime();
    const rec = new MediaRecorder(v.srcObject as MediaStream, { mimeType: mime });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start(200);
    let secs = 15;
    const tick = setInterval(() => {
      secs--;
      setQuality({ message: `Recording · ${secs}s left`, progress: (15 - secs) / 15 });
    }, 1000);
    await new Promise((r) => setTimeout(r, 15000));
    clearInterval(tick);
    rec.stop();
    await new Promise<void>((res) => (rec.onstop = () => res()));
    faceBlobRef.current = new Blob(chunks, { type: mime.split(";")[0] || "video/webm" });
    setDone((d) => ({ ...d, face: true }));
    setBusy("");
    advance();
  }, [speak]);

  const recordVoice = useCallback(async () => {
    setBusy("recording");
    speak("Say aaah for 10 seconds.");
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = pickAudioMime();
    const rec = new MediaRecorder(s, { mimeType: mime });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start(100);
    let secs = 10;
    const tick = setInterval(() => {
      secs--;
      setQuality({ message: `Recording · ${secs}s left`, progress: (10 - secs) / 10 });
    }, 1000);
    await new Promise((r) => setTimeout(r, 10000));
    clearInterval(tick);
    rec.stop();
    await new Promise<void>((res) => (rec.onstop = () => res()));
    s.getTracks().forEach((t) => t.stop());
    voiceBlobRef.current = new Blob(chunks, { type: mime.split(";")[0] || "audio/webm" });
    setDone((d) => ({ ...d, voice: true }));
    setBusy("");
  }, [speak]);

  function advance() {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
      setQuality({ message: STEPS[stepIndex + 1]!.hint, progress: 0.2 });
    }
  }

  async function submit() {
    setSubmitting(true);
    setBusy("saving");
    const fd = new FormData();
    fd.append("user_id", "local-demo-user");
    fd.append("date", new Date().toISOString().slice(0, 10));
    if (tongueBlobRef.current) fd.append("tongue", tongueBlobRef.current, "tongue.jpg");
    if (faceBlobRef.current) fd.append("face_video", faceBlobRef.current, "face.webm");
    if (scleraBlobRef.current) fd.append("sclera", scleraBlobRef.current, "sclera.jpg");
    if (voiceBlobRef.current) fd.append("voice", voiceBlobRef.current, "voice.webm");
    try {
      const res = await fetch("/api/ingest", { method: "POST", body: fd });
      const json = (await res.json()) as { record?: DailyRecord; mock?: boolean };
      if (json.record) saveDailyRecord(json.record);
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
      setBusy("");
    }
  }

  const allDone = Object.values(done).every(Boolean);
  const isCameraStep = step.id !== "voice";

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <PageHeader
        eyebrow={`Observation ${String(stepIndex + 1).padStart(2, "0")} / 04`}
        title={step.label}
        back={{ href: "/dashboard" }}
        rightSlot={<VoiceGuideButton hint={step.hint} />}
      />

      <main className={`${ui.pageWrap} mt-4 flex-1 space-y-4 pb-8`}>
        <StepDots count={STEPS.length} current={stepIndex} />

        {isCameraStep ? (
          <CaptureFrame
            videoRef={videoRef}
            shape={step.id === "face" ? "rect" : "circle"}
          >
            {stream && <QualityChip {...quality} />}
          </CaptureFrame>
        ) : (
          <div className={ui.card}>
            <p className="label-mono">Audio capture</p>
            <p className="mt-2 text-[17px] text-ink">{step.hint}</p>
            {busy === "recording" && (
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-rule">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${quality.progress * 100}%` }}
                />
              </div>
            )}
            {done.voice && (
              <p className="mt-3 label-mono" style={{ color: "var(--color-stable)" }}>
                Captured
              </p>
            )}
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />

        <p className="text-[14px] leading-snug text-ink-soft">{step.hint}</p>

        {!stream && isCameraStep && (
          <AppButton className="w-full" onClick={startCamera}>
            Turn on camera
          </AppButton>
        )}

        <div className="flex gap-3 pt-2">
          <AppButton
            variant="secondary"
            className="flex-1"
            onClick={() => {
              setDone((d) => ({ ...d, [step.id]: false }));
              setQuality({ message: step.hint, progress: 0.2 });
            }}
            disabled={!stream && step.id !== "voice"}
          >
            Retake
          </AppButton>
          {step.id === "tongue" && (
            <AppButton className="flex-1" onClick={() => captureStill("tongue")} disabled={!stream}>
              Capture
            </AppButton>
          )}
          {step.id === "face" && (
            <AppButton
              className="flex-1"
              onClick={recordFace}
              disabled={!stream || busy === "recording"}
            >
              {busy === "recording" ? "Recording…" : "Record 15s"}
            </AppButton>
          )}
          {step.id === "sclera" && (
            <AppButton className="flex-1" onClick={() => captureStill("sclera")} disabled={!stream}>
              Capture
            </AppButton>
          )}
          {step.id === "voice" && (
            <AppButton
              className="flex-1"
              onClick={recordVoice}
              disabled={busy === "recording"}
            >
              {busy === "recording" ? "Recording…" : "Record 10s"}
            </AppButton>
          )}
        </div>

        {(allDone || done[step.id]) && stepIndex === STEPS.length - 1 && (
          <AppButton
            className="w-full"
            onClick={submit}
            disabled={submitting}
          >
            {submitting ? "Saving observation…" : "Finish & save observation"}
          </AppButton>
        )}
      </main>
    </div>
  );
}
