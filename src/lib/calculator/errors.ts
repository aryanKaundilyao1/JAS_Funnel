export const INVALID_INPUT = "INVALID_INPUT" as const;
export const ZERO_DEAL_VALUE = "ZERO_DEAL_VALUE" as const;
export const ZERO_CONVERSION_RATE = "ZERO_CONVERSION_RATE" as const;
export const UNSAFE_NUMBER = "UNSAFE_NUMBER" as const;
export const NEGATIVE_VALUE = "NEGATIVE_VALUE" as const;

export const CALCULATOR_ERROR_CODES = {
  INVALID_INPUT,
  ZERO_DEAL_VALUE,
  ZERO_CONVERSION_RATE,
  UNSAFE_NUMBER,
  NEGATIVE_VALUE,
} as const;

export type CalculatorErrorCode =
  (typeof CALCULATOR_ERROR_CODES)[keyof typeof CALCULATOR_ERROR_CODES];

export class CalculatorValidationError extends Error {
  public readonly code: CalculatorErrorCode;
  public readonly field?: string;
  public readonly details?: unknown;

  constructor(code: CalculatorErrorCode, message: string, field?: string, details?: unknown) {
    super(message);
    this.name = "CalculatorValidationError";
    this.code = code;
    this.field = field;
    this.details = details;
  }
}
