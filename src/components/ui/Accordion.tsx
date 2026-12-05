"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

export interface AccordionItemProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export function AccordionItem({
  title,
  children,
  defaultOpen = false,
  className = "",
}: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen);
  const buttonId = useId();
  const panelId = useId();

  return (
    <div className={`border-b border-[#D5D6E0] ${className}`}>
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[48px] py-3.5 px-1 flex items-center justify-between gap-4 text-left font-sans text-[15px] font-bold text-[#1A1B21] hover:text-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`w-5 h-5 shrink-0 text-[#444651] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="pb-4 px-1 font-sans text-[14px] leading-[22px] text-[#444651]"
      >
        {children}
      </div>
    </div>
  );
}

export interface AccordionProps {
  children: ReactNode;
  className?: string;
}

export function Accordion({ children, className = "" }: AccordionProps) {
  return (
    <div
      className={`rounded-[12px] border border-[#D5D6E0] bg-[#FFFFFF] px-5 divide-y-0 ${className}`}
    >
      {children}
    </div>
  );
}
