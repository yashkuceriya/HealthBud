"use client";

import { ui } from "@/lib/ui-tokens";

type Props = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  required?: boolean;
};

export function ConsentToggle({
  label,
  description,
  checked,
  onChange,
  required,
}: Props) {
  return (
    <label
      className={`flex items-start gap-4 rounded-2xl border border-rule bg-paper-raised p-4 ${ui.focus}`}
    >
      <span className="flex-1">
        <span className="flex items-center gap-2 text-[17px] font-semibold text-ink">
          {label}
          {required && (
            <span
              className="label-mono"
              style={{ color: "var(--color-ink-mute)" }}
            >
              Required
            </span>
          )}
        </span>
        {description && (
          <span className="mt-1 block text-[14px] leading-snug text-ink-soft">
            {description}
          </span>
        )}
      </span>
      <span className="relative mt-1 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={required && checked}
          aria-label={label}
        />
        <span
          aria-hidden
          className="block h-7 w-12 rounded-full border border-rule-strong bg-paper transition-colors peer-checked:border-accent peer-checked:bg-accent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-paper-raised shadow-sm transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}
