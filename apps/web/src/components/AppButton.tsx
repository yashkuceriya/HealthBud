import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ui } from "@/lib/ui-tokens";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
};

export function AppButton({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...rest
}: Props) {
  const base = `${ui.tapMin} ${ui.focus} inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[17px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed`;
  const styles = {
    primary:
      "bg-accent text-accent-ink hover:brightness-110 active:brightness-95",
    secondary:
      "bg-paper-raised text-ink border border-rule-strong hover:bg-paper",
    destructive:
      "bg-danger text-white hover:brightness-110 active:brightness-95",
    ghost: "text-ink-soft hover:text-ink",
  }[variant];

  return (
    <button type={type} className={`${base} ${styles} ${className}`} {...rest}>
      {children}
    </button>
  );
}
