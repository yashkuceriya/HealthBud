import Link from "next/link";
import { Sparkline } from "@/components/Sparkline";
import { StateBadge, type DriftState } from "@/components/StateBadge";
import { ui } from "@/lib/ui-tokens";

type Props = {
  label: string;
  value: string | number | null;
  unit?: string;
  series: number[];
  state: DriftState;
  /** One-line plain-language note shown under the sparkline. */
  note?: string;
  /** If set, the whole card becomes a link. */
  href?: string;
};

export function MetricCard({ label, value, unit, series, state, note, href }: Props) {
  const Wrapper = href
    ? ({ children }: { children: React.ReactNode }) => (
        <Link href={href} className={`${ui.card} block transition-colors hover:bg-paper`}>
          {children}
        </Link>
      )
    : ({ children }: { children: React.ReactNode }) => (
        <div className={ui.card}>{children}</div>
      );
  return (
    <Wrapper>
      <div className="flex items-start justify-between gap-3">
        <span className="label-mono">{label}</span>
        <StateBadge state={state} />
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className={`${ui.textNumeric} text-[44px] leading-none text-ink`}>
          {value ?? "—"}
        </span>
        {unit && (
          <span className="label-mono" style={{ color: "var(--color-ink-mute)" }}>
            {unit}
          </span>
        )}
      </div>

      <div className="mt-4 -mx-1">
        <Sparkline values={series} width={340} height={56} />
      </div>

      {note && (
        <p className="mt-3 text-[14px] leading-snug text-ink-soft">{note}</p>
      )}
    </Wrapper>
  );
}
