import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { ReactNode } from "react";

export type AlertBannerVariant = "info" | "success" | "warning" | "error";

export interface AlertBannerProps {
  variant?: AlertBannerVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertBannerVariant,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    container: "bg-[#F4F3F8] border-[#D5D6E0] text-[#1A1B21]",
    iconColor: "text-[#1F3B8F]",
    Icon: Info,
  },
  success: {
    container: "bg-[#F2F8F1] border-[#D8ECD6] text-[#2C4A2B]",
    iconColor: "text-[#2E6B34]",
    Icon: CheckCircle2,
  },
  warning: {
    container: "bg-[#FEF3C7] border-[#9A5B00]/30 text-[#9A5B00]",
    iconColor: "text-[#9A5B00]",
    Icon: AlertTriangle,
  },
  error: {
    container: "bg-[#FEE2E2] border-[#B91C1C]/30 text-[#B91C1C]",
    iconColor: "text-[#B91C1C]",
    Icon: AlertCircle,
  },
};

export function AlertBanner({
  variant = "info",
  title,
  children,
  onDismiss,
  className = "",
}: AlertBannerProps) {
  const { container, iconColor, Icon } = VARIANT_STYLES[variant];
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`rounded-[8px] border p-4 flex items-start gap-3 ${container} ${className}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <div className="flex-1 min-w-0 font-sans text-[14px] leading-[20px]">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex items-center justify-center w-8 h-8 rounded-[4px] hover:bg-black/5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
