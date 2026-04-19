import Link from "next/link";
import type { ReactNode } from "react";
import { ui } from "@/lib/ui-tokens";

type Props = {
  title: ReactNode;
  /** Small tag above the title (e.g. "MORNING LEDGER"). */
  eyebrow?: string;
  back?: { href: string; label?: string };
  /** Right-side icon button (typically the voice-guide toggle). */
  rightSlot?: ReactNode;
};

/** Sticky-ish top bar: brand mark + optional voice-guide affordance. */
export function PageHeader({ title, eyebrow, back, rightSlot }: Props) {
  return (
    <header className="px-5 pt-6 pb-2">
      <div className="mx-auto flex max-w-[420px] items-center justify-between">
        {back ? (
          <Link
            href={back.href}
            className={`${ui.tapMin} -ml-2 inline-flex items-center justify-center px-2 text-ink ${ui.focus}`}
            aria-label={back.label ?? "Back"}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        ) : (
          <span className="font-bold text-[18px] tracking-tight">HealthBud</span>
        )}
        <div className="flex items-center gap-2">{rightSlot}</div>
      </div>
      {(eyebrow || title) && (
        <div className="mx-auto mt-6 max-w-[420px]">
          {eyebrow && <p className="label-mono mb-2">{eyebrow}</p>}
          {title && <h1 className={`${ui.textDisplay} text-ink`}>{title}</h1>}
        </div>
      )}
    </header>
  );
}
