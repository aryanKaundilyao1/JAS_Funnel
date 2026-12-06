"use client";

import { AlertBanner } from "@/components/ui";
import { formatInteger, formatPercentage } from "@/lib/calculator";
import type { FunnelChartStageDatum, FunnelVisualizationDataset } from "@/types/visualization";

export interface FunnelChartProps {
  dataset: FunnelVisualizationDataset;
  showLabels?: boolean;
  showConversions?: boolean;
  showComparison?: boolean;
}

const STAGE_BG_CLASSES = [
  "bg-[#1F3B8F] text-white",
  "bg-[#1F3B8F]/85 text-white",
  "bg-[#1F3B8F]/70 text-white",
  "bg-[#2C4A2B] text-white",
  "bg-[#1E3A1D] text-white",
] as const;

function buildStageExplanation(
  stage: FunnelChartStageDatum,
  nextStage: FunnelChartStageDatum | undefined,
  mode: FunnelVisualizationDataset["mode"]
): string {
  if (stage.conversionRateToNextPct !== null && nextStage) {
    const rate = formatPercentage(stage.conversionRateToNextPct, 1);
    const nextCount = formatInteger(nextStage.required);
    switch (stage.stageId) {
      case "prospects":
        return `Based on your ${rate} booking rate, approximately ${nextCount} booked meetings are expected.`;
      case "bookedMeetings":
        return `Based on your ${rate} attendance assumption, approximately ${nextCount} meetings are expected to take place.`;
      case "attendedMeetings":
        return `Based on your ${rate} qualification rate, approximately ${nextCount} qualified opportunities are expected.`;
      case "qualifiedOpportunities":
        return `Based on your ${rate} win rate, approximately ${nextCount} closed-won deals are expected.`;
      default:
        return stage.explanation;
    }
  }

  return `Upward-rounded planning estimate to achieve your ${
    mode === "gap" ? "remaining revenue gap" : "total revenue target"
  }.`;
}

/**
 * Renders the 5-stage horizontal tapered sales funnel visualization using
 * `buildFunnelVisualizationData` output.
 */
export function FunnelChart({
  dataset,
  showLabels = true,
  showConversions = true,
  showComparison = true,
}: FunnelChartProps) {
  if (dataset.status !== "AVAILABLE") {
    return (
      <AlertBanner variant="warning" title="Funnel visualization unavailable">
        {dataset.reason ??
          "Provide a positive average deal value and non-zero conversion rates to render the required funnel."}
      </AlertBanner>
    );
  }

  return (
    <div className="flex flex-col gap-3" role="region" aria-label="Required sales funnel chart">
      <div className="flex flex-col gap-2.5">
        {dataset.stages.map((stage, index) => {
          const barClass = STAGE_BG_CLASSES[index] ?? "bg-[#1F3B8F] text-white";
          const widthPct = Math.max(18, stage.illustrativeWidthPct);
          const hasCurrent =
            showComparison && stage.status === "AVAILABLE" && stage.current !== null;
          const stageNote = buildStageExplanation(stage, dataset.stages[index + 1], dataset.mode);

          return (
            <div
              key={stage.stageId}
              className="grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-2 md:gap-4"
            >
              <div className="md:col-span-4 flex flex-col gap-0.5">
                <span className="font-sans text-[14px] font-bold text-[#1A1B21]">
                  {stage.label}
                </span>
                {showConversions && stage.conversionRateToNextPct !== null ? (
                  <span className="font-mono text-[12px] text-[#444651] tabular-nums">
                    {formatPercentage(stage.conversionRateToNextPct, 1)} to next stage
                  </span>
                ) : null}
                <span className="text-[12px] leading-[16px] text-[#6E707D]">{stageNote}</span>
              </div>

              <div className="md:col-span-8 flex flex-col gap-1">
                <div className="w-full bg-[#F4F3F8] rounded-[8px] p-1 border border-[#E5E4EC]">
                  <div
                    className={`min-h-[40px] rounded-[6px] px-3 py-2 flex items-center justify-between gap-2 transition-all duration-200 ${barClass}`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <span className="font-mono text-[14px] font-medium tabular-nums">
                      {formatInteger(stage.required)}
                    </span>
                    {showLabels ? (
                      <span className="font-sans text-[12px] opacity-90 truncate">
                        {stage.proportionalWidthPct}% of top
                      </span>
                    ) : null}
                  </div>
                </div>

                {hasCurrent ? (
                  <div className="flex flex-wrap items-center gap-3 px-1 text-[12px] font-mono tabular-nums text-[#444651]">
                    <span>Current: {formatInteger(stage.current)}</span>
                    {stage.shortfall !== null && stage.shortfall > 0 ? (
                      <span className="text-[#9A5B00] font-bold">
                        Shortfall: {formatInteger(stage.shortfall)}
                      </span>
                    ) : (
                      <span className="text-[#2E6B34] font-bold">On target</span>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-[12px] leading-[18px] text-[#6E707D] pt-2 border-t border-[#E5E4EC] flex flex-col gap-1">
        <p>
          Required activity figures are upward-rounded planning estimates. Stylized funnel widths
          represent stage progression rather than proportional linear scale (H-Bar and V-Bar charts
          show exact quantitative scale).
        </p>
        <p>{dataset.widthScalingNote}</p>
      </div>
    </div>
  );
}
