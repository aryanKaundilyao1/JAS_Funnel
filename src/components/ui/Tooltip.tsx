"use client";

import { useId, useState, type ReactNode } from "react";

export interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: "top" | "bottom";
  className?: string;
}

export function Tooltip({
  content,
  children,
  position = "top",
  className = "",
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const tooltipId = useId();

  const positionClasses =
    position === "top"
      ? "bottom-full left-1/2 -translate-x-1/2 mb-2"
      : "top-full left-1/2 -translate-x-1/2 mt-2";

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocusCapture={() => setVisible(true)}
      onBlurCapture={() => setVisible(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setVisible(false);
        }
      }}
    >
      <span aria-describedby={visible ? tooltipId : undefined} className="inline-flex items-center">
        {children}
      </span>

      {visible && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 w-max max-w-[240px] px-3 py-1.5 rounded-[6px] bg-[#1A1B21] text-white font-sans text-[12px] leading-[16px] shadow-sm ${positionClasses}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
