"use client";

import type { AccessibleChartSummary } from "@/types/visualization";

export interface AccessibleDataTableProps {
  summary: AccessibleChartSummary;
}

/**
 * Renders a semantic, keyboard-readable data table paired with any
 * visualization dataset via `buildAccessibleChartSummary`.
 */
export function AccessibleDataTable({ summary }: AccessibleDataTableProps) {
  return (
    <div className="flex flex-col gap-3" role="region" aria-label={summary.ariaLabel}>
      <p className="text-[13px] leading-[20px] text-[#444651]">{summary.summaryText}</p>

      <div className="overflow-x-auto border border-[#D5D6E0] rounded-[8px] bg-white">
        <table className="w-full text-left border-collapse">
          <caption className="sr-only">{summary.title}</caption>
          <thead className="bg-[#F4F3F8] border-b border-[#D5D6E0]">
            <tr>
              {summary.headers.map((header, idx) => (
                <th
                  key={header}
                  scope="col"
                  className={`px-4 py-3 font-sans text-[12px] font-bold uppercase tracking-[0.5px] text-[#444651] ${
                    idx === 0 ? "text-left" : "text-right"
                  }`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E4EC] text-[14px]">
            {summary.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-[#FAF9FC]">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={`px-4 py-3 ${
                      cellIndex === 0
                        ? "font-sans font-bold text-[#1A1B21]"
                        : "text-right font-mono tabular-nums text-[#444651]"
                    }`}
                  >
                    {typeof cell === "number" ? cell.toLocaleString("en-US") : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {summary.notes.length > 0 ? (
        <ul className="flex flex-col gap-1 text-[12px] leading-[18px] text-[#6E707D]">
          {summary.notes.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
