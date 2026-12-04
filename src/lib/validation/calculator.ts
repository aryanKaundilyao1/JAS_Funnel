import { z } from "zod";
import {
  CALCULATION_MODES,
  CURRENCIES,
  PLANNING_PERIODS,
  REVENUE_MEASUREMENTS,
} from "@/types/calculator";

export const MAX_MONETARY_VALUE = 1e12;
export const MAX_COUNT_VALUE = 1e9;

const safeMonetaryNumber = z
  .number()
  .finite("Must be a finite number")
  .min(0, "Cannot be negative")
  .max(MAX_MONETARY_VALUE, `Cannot exceed ${MAX_MONETARY_VALUE}`);

const safeRatePercentage = z
  .number()
  .finite("Must be a finite number")
  .min(0, "Rate cannot be negative")
  .max(100, "Rate cannot exceed 100%");

const safeCountNumber = z
  .number()
  .finite("Must be a finite number")
  .min(0, "Cannot be negative")
  .max(MAX_COUNT_VALUE, `Cannot exceed ${MAX_COUNT_VALUE}`);

export const conversionAssumptionsSchema = z.object({
  contactToBookingRate: safeRatePercentage,
  meetingAttendanceRate: safeRatePercentage,
  qualificationRate: safeRatePercentage,
  opportunityWinRate: safeRatePercentage,
});

export const businessContextSchema = z
  .object({
    industry: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    companySize: z.string().trim().max(64).optional(),
    businessModel: z.string().trim().max(64).optional(),
    salesCycleDays: z.number().int().min(0).max(3650).optional(),
    salesTeamSize: z.number().int().min(0).max(100000).optional(),
    currentComparisonConfirmed: z.boolean().optional(),
  })
  .strict();

export const currentActivitySchema = z
  .object({
    prospects: safeCountNumber.optional(),
    bookedMeetings: safeCountNumber.optional(),
    attendedMeetings: safeCountNumber.optional(),
    qualifiedOpportunities: safeCountNumber.optional(),
    wonDeals: safeCountNumber.optional(),
  })
  .strict();

export const calculatorInputSchema = z
  .object({
    currency: z.enum(CURRENCIES),
    planningPeriod: z.enum(PLANNING_PERIODS),
    revenueMeasurement: z.enum(REVENUE_MEASUREMENTS),
    mode: z.enum(CALCULATION_MODES),
    targetRevenue: safeMonetaryNumber,
    currentExpectedRevenue: safeMonetaryNumber,
    averageDealValue: safeMonetaryNumber,
    assumptions: conversionAssumptionsSchema,
    currentActivity: currentActivitySchema.optional(),
    businessContext: businessContextSchema.optional(),
  })
  .strict();

export type CalculatorInputSchema = z.infer<typeof calculatorInputSchema>;
