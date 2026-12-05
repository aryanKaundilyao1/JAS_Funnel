"use client";

import { AlertBanner, Button, Checkbox } from "@/components/ui";
import { useResearchContribution } from "@/hooks/use-research-contribution";
import { trackToolEvent } from "@/lib/client/analytics";
import { TOOL_ID } from "@/lib/calculator";
import type { CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";

export interface ResearchContributionCardProps {
  input: CalculatorInput;
  analysis: FullCalculatorAnalysis;
}

/**
 * Voluntary, banded research contribution card (`POST /api/research`).
 * Shows an explicit preview of the anonymized metric bands and requires an
 * unchecked-by-default consent checkbox.
 */
export function ResearchContributionCard({ input, analysis }: ResearchContributionCardProps) {
  const {
    normalizedPreview,
    researchConsent,
    setResearchConsent,
    consentError,
    submit,
    submission,
  } = useResearchContribution(input, analysis);

  async function handleSubmit() {
    const res = await submit();
    if (res) {
      void trackToolEvent({
        toolId: TOOL_ID,
        eventName: "research_contribution_submitted",
        metadata: {
          reportingPeriod: input.planningPeriod,
          currency: input.currency,
          mode: input.mode,
        },
      });
    }
  }

  return (
    <section
      aria-label="Voluntary research contribution"
      className="p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-3 no-print"
    >
      <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
        Help us understand business sales challenges
      </h3>
      <p className="text-[14px] leading-[20px] text-[#444651]">
        Voluntarily contribute broad business and sales metric ranges (industry category, company
        size band, deal value range, conversion-rate ranges) to help JAS understand common growth
        challenges. No names, emails, or company identifiers are collected.
      </p>

      <div className="p-3 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC] text-[12px] text-[#444651]">
        <p className="font-sans font-bold text-[#1A1B21] mb-1">
          Preview of banded ranges to be shared:
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono">
          <span>Deal band: {normalizedPreview.dealValueBand ?? "—"}</span>
          <span>Gap band: {normalizedPreview.revenueGapBand ?? "—"}</span>
          <span>Qual rate: {normalizedPreview.qualificationRateBand ?? "—"}</span>
          <span>Win rate: {normalizedPreview.winRateBand ?? "—"}</span>
          {normalizedPreview.primaryBottleneck ? (
            <span>Bottleneck: {normalizedPreview.primaryBottleneck}</span>
          ) : null}
        </div>
      </div>

      {submission.isSuccess && submission.data ? (
        <AlertBanner variant="success" title="Thank you for contributing">
          Banded research metrics recorded (reference:{" "}
          <span className="font-mono">{submission.data.id}</span>).
        </AlertBanner>
      ) : null}

      {submission.error ? (
        <AlertBanner variant="error" title="Could not submit research contribution">
          {submission.error.message}
        </AlertBanner>
      ) : null}

      {consentError ? (
        <p className="text-[13px] font-bold text-[#B91C1C]" role="alert">
          {consentError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <Checkbox
          label="I consent to sharing broad metric bands for research."
          checked={researchConsent}
          onChange={(e) => setResearchConsent(e.target.checked)}
        />

        <Button
          type="button"
          variant="secondary"
          size="sm"
          isLoading={submission.isSubmitting}
          disabled={submission.isSuccess}
          onClick={handleSubmit}
        >
          {submission.isSuccess ? "Contributed" : "Contribute to research"}
        </Button>
      </div>
    </section>
  );
}
