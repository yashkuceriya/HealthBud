/** Reusable class-string tokens. Colors come from tailwind theme (globals.css). */
export const ui = {
  tapMin: "min-h-[48px] min-w-[48px]",

  textDisplay: "text-[44px] leading-[1.05] font-bold tracking-[-0.02em]",
  textTitle: "text-[28px] leading-tight font-semibold tracking-[-0.01em]",
  textBody: "text-[17px] leading-relaxed text-ink-soft",
  textBodyInk: "text-[17px] leading-relaxed text-ink",
  textNumeric: "numeric font-semibold",

  card: "rounded-2xl border border-rule bg-paper-raised p-6",
  cardFlat: "rounded-2xl border border-rule p-6",

  focus:
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper",

  pageWrap: "mx-auto w-full max-w-[420px] px-5",
} as const;
