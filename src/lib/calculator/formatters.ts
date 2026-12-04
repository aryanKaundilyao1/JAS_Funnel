import type { Currency } from "@/types/calculator";

const CURRENCY_LOCALES: Record<Currency, string> = {
  USD: "en-US",
  INR: "en-IN",
  GBP: "en-GB",
  EUR: "en-IE",
};

/**
 * Formats a numeric monetary value for display using the specified currency.
 */
export function formatCurrency(
  value: number | null | undefined,
  currency: Currency,
  maximumFractionDigits = 0
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
    style: "currency",
    currency,
    maximumFractionDigits,
  }).format(value);
}

/**
 * Formats a percentage value (already on a 0–100 scale) for display.
 */
export function formatPercentage(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${value.toFixed(decimals)}%`;
}

/**
 * Formats an integer count with grouping separators.
 */
export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}
