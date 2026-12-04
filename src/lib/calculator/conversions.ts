import { calculatorInputSchema } from "@/lib/validation/calculator";
import type { CalculatorInput } from "@/types/calculator";
import {
  CalculatorValidationError,
  INVALID_INPUT,
  NEGATIVE_VALUE,
  UNSAFE_NUMBER,
  type CalculatorErrorCode,
} from "./errors";

/**
 * Converts a percentage (0–100) to a clean decimal (0–1),
 * avoiding binary floating-point drift such as 10 / 100 -> 0.10000000000000001.
 */
export function percentageToDecimal(pct: number): number {
  if (!Number.isFinite(pct)) {
    throw new CalculatorValidationError(UNSAFE_NUMBER, "Percentage must be a finite number.");
  }
  const normalized = Number((pct / 100).toFixed(12));
  return normalized === 0 ? 0 : normalized;
}

/**
 * Divides two finite numbers safely, returning null when the denominator is 0
 * or when any operand/result is non-finite.
 */
export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  const result = numerator / denominator;
  if (!Number.isFinite(result)) {
    return null;
  }
  return result === 0 ? 0 : result;
}

/**
 * Rounds required activity counts upward to a whole integer while absorbing
 * tiny floating-point representation drift (e.g. 150.00000000000003 -> 150,
 * while 125 / 0.80 = 156.25 -> 157).
 */
export function ceilActivity(value: number): number {
  if (!Number.isFinite(value)) {
    throw new CalculatorValidationError(UNSAFE_NUMBER, "Activity count must be a finite number.");
  }
  if (value <= 0) {
    return 0;
  }
  const floored = Math.floor(value);
  const epsilon = Math.max(1e-9, Math.abs(value) * 1e-14);
  if (value - floored <= epsilon) {
    return floored;
  }
  return Math.ceil(value);
}

function mapZodIssueToErrorCode(message: string): CalculatorErrorCode {
  const lower = message.toLowerCase();
  if (lower.includes("negative")) {
    return NEGATIVE_VALUE;
  }
  if (lower.includes("finite") || lower.includes("exceed")) {
    return UNSAFE_NUMBER;
  }
  return INVALID_INPUT;
}

/**
 * Validates unknown input against calculatorInputSchema and returns a typed
 * CalculatorInput or throws a CalculatorValidationError.
 */
export function validateCalculatorInput(input: unknown): CalculatorInput {
  const parsed = calculatorInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const field = firstIssue?.path.join(".") || undefined;
    const message = firstIssue?.message ?? "Calculator input failed validation.";
    const code = mapZodIssueToErrorCode(message);
    throw new CalculatorValidationError(code, message, field, parsed.error.issues);
  }
  return parsed.data;
}
