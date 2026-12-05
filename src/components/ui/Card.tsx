import type { HTMLAttributes, ReactNode } from "react";

export type CardVariant = "default" | "elevated" | "tint" | "muted";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: "bg-[#FFFFFF] border border-[#D5D6E0]",
  elevated:
    "bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_12px_32px_rgba(26,27,33,0.06)]",
  tint: "bg-[#F2F8F1] border border-[#D8ECD6]",
  muted: "bg-[#F4F3F8] border border-[#D5D6E0]",
};

export function Card({
  variant = "default",
  interactive = false,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-[12px] p-6 ${VARIANT_CLASSES[variant]} ${
        interactive
          ? "transition-colors duration-200 hover:border-[#1F3B8F]"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`flex flex-col gap-1.5 mb-4 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-display text-[20px] font-semibold leading-[28px] tracking-[-0.1px] text-[#1A1B21] ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`font-sans text-[14px] leading-[20px] text-[#444651] ${className}`}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`mt-4 pt-4 border-t border-[#D5D6E0] flex items-center justify-between gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
