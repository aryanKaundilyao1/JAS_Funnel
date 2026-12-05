"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertBanner } from "@/components/ui";
import { formatInteger } from "@/lib/calculator";
import type {
  ChartOrientation,
  ComparisonVisualizationDataset,
  FunnelVisualizationDataset,
} from "@/types/visualization";

export interface ComparisonBarChartProps {
  funnelDataset: FunnelVisualizationDataset;
  comparisonDataset: ComparisonVisualizationDataset;
  orientation: ChartOrientation;
  showComparison?: boolean;
}

interface BarChartRow {
  name: string;
  required: number;
  current: number | null;
}

/**
 * Renders horizontal (`hbar`) or vertical (`vbar`) Recharts bar chart
 * comparing required funnel stages (and optional confirmed current activity).
 */
export function ComparisonBarChart({
  funnelDataset,
  comparisonDataset,
  orientation,
  showComparison = true,
}: ComparisonBarChartProps) {
  if (funnelDataset.status !== "AVAILABLE") {
    return (
      <AlertBanner variant="warning" title="Bar chart unavailable">
        {funnelDataset.reason ??
          "Provide a positive average deal value and non-zero conversion rates to render stage volumes."}
      </AlertBanner>
    );
  }

  const showCurrentSeries = showComparison && comparisonDataset.hasCompatibleCurrentData;

  const data: BarChartRow[] = comparisonDataset.items.map((item) => ({
    name: item.label.replace(" / Accounts Contacted", ""),
    required: item.required,
    current: showCurrentSeries ? item.current : null,
  }));

  const isHorizontal = orientation === "horizontal";

  return (
    <div className="flex flex-col gap-3" role="region" aria-label="Pipeline stage bar chart">
      <div className="w-full h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          {isHorizontal ? (
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E4EC" />
              <XAxis
                type="number"
                tickFormatter={(val: number) => formatInteger(val)}
                tick={{ fill: "#444651", fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={145}
                tick={{ fill: "#1A1B21", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number | string) =>
                  typeof value === "number" ? formatInteger(value) : value
                }
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#D5D6E0",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
              />
              {showCurrentSeries ? <Legend /> : null}
              <Bar dataKey="required" name="Required" fill="#1F3B8F" radius={[0, 4, 4, 0]} />
              {showCurrentSeries ? (
                <Bar dataKey="current" name="Current" fill="#2C4A2B" radius={[0, 4, 4, 0]} />
              ) : null}
            </BarChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 20, left: 12, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E4EC" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#1A1B21", fontSize: 11 }}
                interval={0}
                angle={-12}
                textAnchor="end"
                height={48}
              />
              <YAxis
                tickFormatter={(val: number) => formatInteger(val)}
                tick={{ fill: "#444651", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number | string) =>
                  typeof value === "number" ? formatInteger(value) : value
                }
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#D5D6E0",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
              />
              {showCurrentSeries ? <Legend /> : null}
              <Bar dataKey="required" name="Required" fill="#1F3B8F" radius={[4, 4, 0, 0]} />
              {showCurrentSeries ? (
                <Bar dataKey="current" name="Current" fill="#2C4A2B" radius={[4, 4, 0, 0]} />
              ) : null}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {showComparison && !comparisonDataset.hasCompatibleCurrentData && comparisonDataset.reason ? (
        <p className="text-[12px] leading-[18px] text-[#6E707D]">{comparisonDataset.reason}</p>
      ) : null}
    </div>
  );
}
