import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LoadingSpinner } from "./LoadingSpinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1F3B8F] text-white border border-transparent hover:bg-[#002374] disabled:bg-[#1F3B8F]/50",
  secondary:
    "bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] hover:bg-[#F4F3F8] hover:border-[#1F3B8F] disabled:opacity-50",
  ghost:
    "bg-transparent text-[#444651] border border-transparent hover:bg-[#F4F3F8] hover:text-[#1A1B21] disabled:opacity-50",
  danger:
    "bg-[#B91C1C] text-white border border-transparent hover:bg-[#991B1B] disabled:bg-[#B91C1C]/50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-[13px] leading-[18px]",
  md: "min-h-[44px] px-4 py-2 text-[15px] leading-[20px]",
  lg: "min-h-[48px] px-6 py-2.5 text-[15px] leading-[20px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={`inline-flex items-center justify-center gap-2 rounded-[8px] font-sans font-bold transition-all duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <LoadingSpinner
            size="sm"
            className={
              variant === "primary" || variant === "danger" ? "text-white" : "text-[#1F3B8F]"
            }
          />
        ) : (
          leftIcon
        )}
        <span className="inline-flex items-center justify-center gap-2">{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
