import type { HTMLAttributes, ReactNode } from "react";

export type BadgeVariant =
  | "default"
  | "primary"
  | "green"
  | "success"
  | "warning"
  | "error"
  | "outline";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[#EEEDF4] text-[#444651] border border-[#D5D6E0]",
  primary: "bg-[#1F3B8F] text-white border border-transparent",
  green: "bg-[#D8ECD6] text-[#2C4A2B] border border-[#D8ECD6]",
  success: "bg-[#F2F8F1] text-[#2E6B34] border border-[#2E6B34]/20",
  warning: "bg-[#FEF3C7] text-[#9A5B00] border border-[#9A5B00]/20",
  error: "bg-[#FEE2E2] text-[#B91C1C] border border-[#B91C1C]/20",
  outline: "bg-transparent text-[#444651] border border-[#D5D6E0]",
};

export function Badge({
  variant = "default",
  dot = false,
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px] ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full bg-current shrink-0"
        />
      )}
      <span>{children}</span>
    </span>
  );
}
