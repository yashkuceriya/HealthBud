"use client";

import type { ReactNode, RefObject } from "react";

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Show circular framing guide. Off for face video framing. */
  shape?: "circle" | "rect";
  /** Children render as overlays inside the frame. */
  children?: ReactNode;
};

export function CaptureFrame({ videoRef, shape = "circle", children }: Props) {
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-rule bg-paper">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        playsInline
        muted
      />
      <div className="pointer-events-none absolute inset-0">
        {shape === "circle" ? (
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden
          >
            <defs>
              <mask id="hole">
                <rect width="100" height="100" fill="white" />
                <circle cx="50" cy="50" r="34" fill="black" />
              </mask>
            </defs>
            <rect width="100" height="100" fill="rgba(0,0,0,0.28)" mask="url(#hole)" />
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="rgba(255,255,255,0.95)"
              strokeWidth="0.5"
            />
            <circle
              cx="50"
              cy="50"
              r="33"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="0.25"
              strokeDasharray="1 1"
            />
          </svg>
        ) : (
          <div className="absolute inset-6 rounded-2xl border border-white/80" />
        )}
      </div>
      {children}
    </div>
  );
}
