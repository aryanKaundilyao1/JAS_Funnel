"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { AlertBanner, Badge, Button } from "@/components/ui";
import type { CalculatorReadiness, DiagnosticHandoff } from "@/hooks/use-calculator";
import { saveDiagnosticHandoff } from "@/lib/client/a11y";
import type { ActionPlanItem, DiagnosticSeverity, SalesDiagnostic } from "@/types/calculator";

export interface DiagnosticsActionPlanPanelProps {
  diagnostics: SalesDiagnostic[];
  actionPlan: ActionPlanItem[];
  getDiagnosticHandoff: () => DiagnosticHandoff;
  readiness?: CalculatorReadiness;
  onTryExample?: () => void;
}

const SEVERITY_BADGE: Record<DiagnosticSeverity, "primary" | "warning" | "error"> = {
  info: "primary",
  warning: "warning",
  critical: "error",
};

function getDiagnosticClassification(diag: SalesDiagnostic): {
  label: string;
  toneClass: string;
} {
  if (diag.baselineOrComparison?.startsWith("Observed Performance Bottleneck")) {
    return {
      label: "Observed Performance Bottleneck",
      toneClass: "bg-[#FDECEC] text-[#B91C1C]",
    };
  }
  if (diag.baselineOrComparison?.startsWith("Modeled Improvement Opportunity")) {
    return {
      label: "Modeled Improvement Opportunity",
      toneClass: "bg-[#E8ECF8] text-[#1F3B8F]",
    };
  }
  if (diag.category === "INSUFFICIENT_DATA") {
    return {
      label: "Data Readiness / Limitation",
      toneClass: "bg-[#E5E4EC] text-[#444651]",
    };
  }
  if (diag.category === "TARGET_ALREADY_ACHIEVED") {
    return {
      label: "Revenue Objective Covered",
      toneClass: "bg-[#D8ECD6] text-[#2C4A2B]",
    };
  }
  return {
    label: "Planning Constraint",
    toneClass: "bg-[#FEF3C7] text-[#9A5B00]",
  };
}

/**
 * Displays deterministic sales diagnostics, prioritized action plan items,
 * and a contextual CTA that stores only a privacy-safe diagnostic handoff in
 * `sessionStorage` before navigating to `/requirements`.
 */
export function DiagnosticsActionPlanPanel({
  diagnostics,
  actionPlan,
  getDiagnosticHandoff,
  readiness,
  onTryExample,
}: DiagnosticsActionPlanPanelProps) {
  const router = useRouter();

  function handleNavigateToRequirements() {
    const handoff = getDiagnosticHandoff();
    saveDiagnosticHandoff({
      suggestedCategories: handoff.suggestedCategories.map((item) => item.category),
      safeSummary: { ...handoff.safeSummary },
      createdAt: new Date().toISOString(),
    });
    router.push("/requirements");
  }

  if (readiness && readiness.stage !== "complete") {
    return (
      <div className="p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] text-center flex flex-col items-center gap-3">
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Your personalized action plan will appear once you complete your sales assumptions.
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Remaining inputs: ${readiness.missingFields.join(", ")}.`
            : "Provide valid revenue, deal value, and positive conversion rates to generate tailored recommendations."}
        </p>
        {readiness.stage === "initial" && onTryExample ? (
          <button
            type="button"
            onClick={onTryExample}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Try an example calculation</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (readiness && readiness.stage !== "complete") {
    return (
      <div className="p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] text-center flex flex-col items-center gap-3">
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Your personalized action plan will appear once you complete your sales assumptions.
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Remaining inputs: ${readiness.missingFields.join(", ")}.`
            : "Provide valid revenue, deal value, and positive conversion rates to generate tailored recommendations."}
        </p>
        {readiness.stage === "initial" && onTryExample ? (
          <button
            type="button"
            onClick={onTryExample}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Try an example calculation</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Your sales action plan &amp; diagnostics
        </h3>
        <p className="text-[13px] text-[#6E707D]">
          Deterministic priorities derived from your funnel inputs — distinguishing observed
          performance bottlenecks from modeled improvement opportunities without invented
          benchmarks.
        </p>
      </div>

      {diagnostics.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h4 className="font-sans text-[13px] font-bold uppercase tracking-[0.6px] text-[#444651]">
            Diagnostic findings
          </h4>
          <div className="grid grid-cols-1 gap-3">
            {diagnostics.map((diag) => {
              const classification = getDiagnosticClassification(diag);
              return (
                <article
                  key={diag.id}
                  className="p-4 rounded-[10px] bg-[#FAF9FC] border border-[#D5D6E0] flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={SEVERITY_BADGE[diag.severity]}>
                        {diag.severity.toUpperCase()}
                      </Badge>
                      <span
                        className={`px-2 py-0.5 rounded-[4px] font-sans text-[11px] font-bold ${classification.toneClass}`}
                      >
                        {classification.label}
                      </span>
                    </div>
                    {diag.suggestedRequirementCategory ? (
                      <span className="text-[12px] font-sans font-bold text-[#6E707D]">
                        Related: {diag.suggestedRequirementCategory}
                      </span>
                    ) : null}
                  </div>
                  <h5 className="font-display text-[16px] font-bold text-[#1A1B21]">
                    {diag.title}
                  </h5>
                  <p className="text-[14px] leading-[20px] text-[#444651]">{diag.explanation}</p>
                  {diag.supportingEvidence.length > 0 ? (
                    <ul className="list-disc pl-5 text-[12px] text-[#6E707D] space-y-0.5">
                      {diag.supportingEvidence.map((ev) => (
                        <li key={ev}>{ev}</li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="text-[13px] font-bold text-[#1F3B8F]">
                    Recommended action: {diag.recommendedAction}
                  </p>
                  {diag.dataLimitations.length > 0 ? (
                    <p className="text-[11px] text-[#6E707D] italic">
                      Limitation: {diag.dataLimitations[0]}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <AlertBanner variant="info" title="No active bottlenecks flagged">
          Enter your target revenue, deal value, and conversion assumptions to generate tailored
          diagnostics.
        </AlertBanner>
      )}

      {actionPlan.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h4 className="font-sans text-[13px] font-bold uppercase tracking-[0.6px] text-[#444651]">
            Prioritized action plan
          </h4>
          <div className="flex flex-col gap-3">
            {actionPlan.map((item) => (
              <article
                key={item.priority}
                className="p-4 rounded-[10px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-[4px] font-sans text-[12px] font-bold ${
                      item.priority === 1
                        ? "bg-[#1F3B8F] text-white"
                        : "bg-[#D8ECD6] text-[#2C4A2B]"
                    }`}
                  >
                    Priority {item.priority}
                  </span>
                  <span className="font-mono text-[12px] text-[#6E707D]">
                    {item.numericalEvidence}
                  </span>
                </div>
                <h5 className="font-display text-[16px] font-bold text-[#1A1B21]">{item.title}</h5>
                <p className="text-[14px] leading-[20px] text-[#444651]">{item.explanation}</p>
                <p className="text-[13px] font-bold text-[#1F3B8F]">
                  Next step: {item.suggestedNextStep}
                </p>
                {item.potentialModeledBenefit ? (
                  <p className="text-[12px] text-[#2C4A2B] font-medium">
                    Modeled impact: {item.potentialModeledBenefit}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      ) : null}

      <div className="p-4 rounded-[10px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <p className="font-sans text-[14px] font-bold text-[#2C4A2B]">
            Want help executing this plan?
          </p>
          <p className="text-[13px] text-[#444651]">
            Share a requirement with JAS Connect. Only banded diagnostic categories are carried
            over—never your exact revenue or funnel numbers.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={handleNavigateToRequirements}
          className="shrink-0"
        >
          <span>Submit a requirement</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
