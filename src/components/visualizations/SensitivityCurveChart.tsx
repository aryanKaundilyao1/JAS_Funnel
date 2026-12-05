"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertBanner } from "@/components/ui";
import { formatInteger } from "@/lib/calculator";
import type { SensitivityVariable, SensitivityVisualizationDataset } from "@/types/visualization";

export interface SensitivityCurveChartProps {
  dataset: SensitivityVisualizationDataset;
  baselineLabel?: string;
}

const VARIABLE_LABELS: Record<SensitivityVariable, string> = {
  contactToBookingRate: "Contact-to-booking rate",
  meetingAttendanceRate: "Meeting attendance rate",
  qualificationRate: "Qualification rate",
  opportunityWinRate: "Opportunity win rate",
  averageDealValue: "Average deal value",
};

/**
 * Renders the mathematical sensitivity curve (`sensitivity_line`) showing how
 * required booked meetings change as the selected assumption varies.
 */
export function SensitivityCurveChart({ dataset, baselineLabel }: SensitivityCurveChartProps) {
  const validPoints = dataset.points.filter(
    (point) => point.status === "AVAILABLE" && point.requiredBookedMeetings !== null
  );

  const variableLabel = VARIABLE_LABELS[dataset.independentVariable];

  return (
    <div className="p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-sans text-[15px] font-bold text-[#1A1B21]">
            How conversion changes your pipeline requirements
          </h4>
          <p className="text-[13px] text-[#6E707D]">
            Mathematical sensitivity curve ({variableLabel} vs. Required booked meetings)
          </p>
        </div>
        {baselineLabel ? (
          <span className="px-2.5 py-1 rounded-[4px] bg-white border border-[#D5D6E0] font-sans text-[12px] font-bold text-[#1F3B8F]">
            Baseline: {baselineLabel}
          </span>
        ) : null}
      </div>

      {validPoints.length < 2 ? (
        <AlertBanner variant="info" title="Sensitivity curve unavailable">
          Provide a positive revenue requirement and valid non-zero assumptions to plot the
          sensitivity curve.
        </AlertBanner>
      ) : (
        <div className="w-full h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={validPoints} margin={{ top: 10, right: 20, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E4EC" />
              <XAxis dataKey="label" tick={{ fill: "#444651", fontSize: 12 }} />
              <YAxis
                tickFormatter={(val: number) => formatInteger(val)}
                tick={{ fill: "#444651", fontSize: 12 }}
                width={56}
              />
              <Tooltip
                formatter={(value: number | string) => [
                  typeof value === "number" ? formatInteger(value) : value,
                  "Required booked meetings",
                ]}
                labelFormatter={(label: string) => `${variableLabel}: ${label}`}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#D5D6E0",
                  borderRadius: "8px",
                  fontSize: "13px",
                }}
              />
              <Line
                type="monotone"
                dataKey="requiredBookedMeetings"
                name="Required booked meetings"
                stroke="#1F3B8F"
                strokeWidth={3}
                dot={{ r: 4, fill: "#1F3B8F", stroke: "#FFFFFF", strokeWidth: 2 }}
                activeDot={{ r: 6, fill: "#002374" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-[12px] leading-[18px] text-[#6E707D]">{dataset.disclaimer}</p>
    </div>
  );
}
