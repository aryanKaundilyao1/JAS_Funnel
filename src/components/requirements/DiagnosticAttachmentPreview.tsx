"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/FormControls";
import { readDiagnosticHandoff, type DiagnosticHandoffContext } from "@/lib/client/a11y";
import { REQUIREMENT_CATEGORIES, type RequirementCategory } from "@/types/requirements";

export interface DiagnosticAttachmentPreviewProps {
  handoff?: DiagnosticHandoffContext | null;
  attachDiagnostics: boolean;
  onToggleAttach: (enabled: boolean) => void;
  selectedCategory: RequirementCategory;
  onSelectSuggestedCategory: (category: RequirementCategory) => void;
  error?: string;
}

const VALID_CATEGORY_SET = new Set<string>(REQUIREMENT_CATEGORIES);

function formatFieldLabel(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (char) => char.toUpperCase());
}

function formatFieldValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "None";
  }
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }
  return String(value);
}

export function DiagnosticAttachmentPreview({
  handoff: controlledHandoff,
  attachDiagnostics,
  onToggleAttach,
  selectedCategory,
  onSelectSuggestedCategory,
  error,
}: DiagnosticAttachmentPreviewProps) {
  const [localHandoff, setLocalHandoff] = useState<DiagnosticHandoffContext | null>(null);

  useEffect(() => {
    if (controlledHandoff !== undefined) {
      setLocalHandoff(controlledHandoff);
      return;
    }
    setLocalHandoff(readDiagnosticHandoff());
  }, [controlledHandoff]);

  const activeHandoff = controlledHandoff !== undefined ? controlledHandoff : localHandoff;

  if (!activeHandoff) {
    return null;
  }

  const validSuggestions = activeHandoff.suggestedCategories.filter(
    (cat): cat is RequirementCategory => VALID_CATEGORY_SET.has(cat)
  );
  const summaryEntries = Object.entries(activeHandoff.safeSummary);

  return (
    <div className="p-5 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
          Include your JAS Funnel insights
        </h3>
        <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
          You can optionally share a limited summary of your calculator analysis to help JAS
          understand your requirement. Exact financial and funnel inputs are omitted.
        </p>
      </div>

      {validSuggestions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#2C4A2B]">
            Suggested categories from your diagnostic (editable)
          </span>
          <div className="flex flex-wrap gap-2">
            {validSuggestions.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectSuggestedCategory(cat)}
                  className={`px-3 py-1.5 rounded-[8px] font-sans text-[13px] font-bold leading-[18px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] ${
                    isSelected
                      ? "bg-[#1F3B8F] text-white"
                      : "bg-[#FFFFFF] text-[#2C4A2B] border border-[#D8ECD6] hover:border-[#1F3B8F]"
                  }`}
                >
                  {cat === "Other commercial requirements" ? "Other" : cat}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Checkbox
        id="attach-diagnostic-summary"
        checked={attachDiagnostics}
        onChange={(e) => onToggleAttach(e.target.checked)}
        label="Include a summary of my calculator results."
        description="Unchecked by default. Only the previewed safe diagnostic summary below will be attached."
        error={error}
      />

      <details className="rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6]">
        <summary className="px-3.5 py-2.5 cursor-pointer flex items-center justify-between font-sans text-[13px] font-bold leading-[18px] text-[#1F3B8F] list-none">
          <span>
            {attachDiagnostics
              ? "Previewing attached SafeDiagnosticSummary"
              : "View information that would be shared"}
          </span>
          <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
        </summary>
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#D8ECD6] flex flex-col gap-3">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans text-[13px] leading-[18px]">
            {summaryEntries.map(([key, val]) => (
              <div key={key} className="p-2 rounded-[6px] bg-[#FAF9FC] border border-[#D5D6E0]">
                <dt className="font-bold text-[#444651]">{formatFieldLabel(key)}</dt>
                <dd className="font-mono text-[12px] text-[#1A1B21] mt-0.5 break-words">
                  {formatFieldValue(val)}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-1">
            <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#444651]">
              Live JSON payload preview
            </span>
            <pre className="p-3 rounded-[6px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[12px] leading-[18px] text-[#1A1B21] overflow-x-auto">
              {JSON.stringify(activeHandoff.safeSummary, null, 2)}
            </pre>
          </div>
        </div>
      </details>
    </div>
  );
}
