import type { ReactNode } from "react";

/** Mono-typeface bordered note for disclaimers and constraints. */
export function NoteCard({
  tag = "Note",
  children,
}: {
  tag?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="rounded-xl border-l-2 border-accent bg-paper-raised p-4"
      style={{ borderLeftColor: "var(--color-accent)" }}
    >
      <p
        className="font-mono text-[12px] leading-relaxed uppercase tracking-[0.12em]"
        style={{ color: "var(--color-ink-soft)" }}
      >
        <span style={{ color: "var(--color-ink-mute)" }}>[{tag}] </span>
        {children}
      </p>
    </div>
  );
}
