"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export interface ModalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  variant?: "modal" | "drawer";
  children: ReactNode;
  className?: string;
}

export function ModalDrawer({
  open,
  onClose,
  title,
  description,
  variant = "modal",
  children,
  className = "",
}: ModalDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const positionClasses =
    variant === "drawer"
      ? "ml-auto mr-0 my-0 h-full max-h-full w-full max-w-[440px] rounded-l-[12px] rounded-r-none"
      : "m-auto w-[calc(100%-2rem)] max-w-[560px] rounded-[12px]";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`p-0 bg-[#FFFFFF] text-[#1A1B21] border border-[#D5D6E0] shadow-[0_12px_32px_rgba(26,27,33,0.16)] backdrop:bg-[#1A1B21]/40 ${positionClasses} ${className}`}
    >
      <div className="flex flex-col h-full max-h-[90vh]">
        <div className="flex items-start justify-between gap-4 p-5 border-b border-[#D5D6E0]">
          <div className="flex flex-col gap-1">
            <h2
              id={titleId}
              className="font-display text-[20px] font-semibold leading-[28px] text-[#1A1B21]"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="font-sans text-[14px] leading-[20px] text-[#444651]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] text-[#444651] hover:bg-[#F4F3F8] hover:text-[#1A1B21] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </dialog>
  );
}
