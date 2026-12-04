import type { CalculationMode } from "@/types/calculator";
import type { AccessibleChartSummary } from "@/types/visualization";

export const JAS_FUNNEL_CHART_ATTRIBUTION =
  "Generated with JAS Funnel — tools.jasconnect.co.in/funnel";

export interface ChartExportMetadata {
  title: string;
  subtitle: string;
  unitLabel: string;
  mode: CalculationMode;
  disclaimer: string;
  attribution: string;
  exportedAt: string;
}

/**
 * Escapes a single CSV cell according to RFC 4180.
 */
function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCsvRow(cells: Array<string | number>): string {
  return cells.map(escapeCsvCell).join(",");
}

/**
 * Builds a properly escaped CSV export from an `AccessibleChartSummary`,
 * including title, column headers, data rows, methodology notes, and
 * discreet JAS Funnel attribution.
 */
export function buildChartCsv(summary: AccessibleChartSummary): string {
  const lines: string[] = [
    formatCsvRow([summary.title]),
    formatCsvRow([summary.summaryText]),
    "",
    formatCsvRow(summary.headers),
    ...summary.rows.map((row) => formatCsvRow(row)),
  ];

  if (summary.notes.length > 0) {
    lines.push("", formatCsvRow(["Notes"]));
    for (const note of summary.notes) {
      lines.push(formatCsvRow([note]));
    }
  }

  lines.push("", formatCsvRow(["Attribution", JAS_FUNNEL_CHART_ATTRIBUTION]));

  return lines.join("\n");
}

/**
 * Builds structured metadata for chart SVG/PNG/print exports.
 */
export function buildChartExportMetadata(params: {
  title: string;
  unitLabel: string;
  mode: CalculationMode;
  disclaimer: string;
}): ChartExportMetadata {
  const modeLabel = params.mode === "gap" ? "Incremental Gap" : "Total Target";
  return {
    title: params.title,
    subtitle: `${modeLabel} • ${params.unitLabel}`,
    unitLabel: params.unitLabel,
    mode: params.mode,
    disclaimer: params.disclaimer,
    attribution: JAS_FUNNEL_CHART_ATTRIBUTION,
    exportedAt: new Date().toISOString(),
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Prepares standalone, browser-safe SVG markup for download/export without
 * server-side dependencies. Ensures XML declaration, `xmlns`, `<title>`,
 * `<desc>` (with subtitle and attribution), and strips any `<script>` blocks.
 */
export function prepareSvgExportMarkup(
  svgMarkup: string,
  metadata: { title: string; subtitle?: string; attribution: string }
): string {
  const sanitized = svgMarkup
    .trim()
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .trim();

  const openTagMatch = sanitized.match(/^<svg\b([^>]*)>/i);
  if (!openTagMatch) {
    throw new Error("Invalid SVG markup: missing root <svg> element.");
  }

  const rawAttrs = openTagMatch[1] ?? "";
  const hasXmlns = /\bxmlns\s*=/i.test(rawAttrs);
  const updatedOpenTag = hasXmlns
    ? `<svg${rawAttrs}>`
    : `<svg${rawAttrs} xmlns="http://www.w3.org/2000/svg">`;

  const innerContent = sanitized
    .slice(openTagMatch[0].length)
    .replace(/<title\b[\s\S]*?<\/title>/i, "")
    .replace(/<desc\b[\s\S]*?<\/desc>/i, "")
    .trim();

  const descParts = [metadata.subtitle, metadata.attribution].filter((part): part is string =>
    Boolean(part && part.trim().length > 0)
  );

  const metadataNodes = [
    `<title>${escapeXml(metadata.title)}</title>`,
    `<desc>${escapeXml(descParts.join(" — "))}</desc>`,
  ].join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>\n${updatedOpenTag}\n  ${metadataNodes}\n  ${innerContent}`;
}
