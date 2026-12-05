"use client";

import {
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AlertBanner } from "@/components/ui";
import { formatInteger } from "@/lib/calculator";
import type { PictorialSeries, PictorialVisualizationDataset } from "@/types/visualization";

export interface PictorialChartProps {
  dataset: PictorialVisualizationDataset;
}

const ICON_MAP: Record<PictorialSeries["iconName"], LucideIcon> = {
  users: Users,
  calendar: Calendar,
  briefcase: Briefcase,
  target: Target,
  building: Building2,
  dollar: DollarSign,
};

/**
 * Renders a pictorial unit chart using Lucide icons with explicit per-stage
 * unit scale disclosure (`scaleDisclosure`).
 */
export function PictorialChart({ dataset }: PictorialChartProps) {
  if (dataset.status !== "AVAILABLE") {
    return (
      <AlertBanner variant="warning" title="Pictorial chart unavailable">
        {dataset.reason ??
          "Provide a positive average deal value and non-zero conversion rates to render pictorial counts."}
      </AlertBanner>
    );
  }

  return (
    <div
      className="flex flex-col gap-4"
      role="region"
      aria-label="Pictorial pipeline representation"
    >
      {dataset.series.map((series) => {
        const Icon = ICON_MAP[series.iconName];
        const iconsToRender = Math.min(dataset.maxIconsPerRow, series.totalUnits);

        return (
          <div
            key={series.id}
            className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC] flex flex-col gap-2"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-sans text-[14px] font-bold text-[#1A1B21]">{series.label}</span>
              <span className="font-mono text-[14px] font-medium text-[#1F3B8F] tabular-nums">
                {formatInteger(series.exactValue)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
              {iconsToRender === 0 ? (
                <span className="text-[12px] text-[#6E707D]">0 units required</span>
              ) : (
                Array.from({ length: iconsToRender }).map((_, idx) => {
                  const isPartial = idx >= series.filledUnits && series.partialFraction > 0;
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-[4px] ${
                        isPartial
                          ? "bg-[#D8ECD6] text-[#2C4A2B] border border-[#2C4A2B]/30"
                          : "bg-[#1F3B8F] text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  );
                })
              )}
            </div>

            <p className="text-[12px] leading-[18px] text-[#444651]">{series.scaleDisclosure}</p>
          </div>
        );
      })}
    </div>
  );
}
