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
  .int("Activity counts must be whole numbers")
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
    targetMarkets: z.string().trim().max(160).optional(),
    companySize: z.string().trim().max(64).optional(),
    businessModel: z.string().trim().max(64).optional(),
    customerAcquisitionModel: z.string().trim().max(64).optional(),
    salesCycleDays: z.number().int().min(0).max(3650).optional(),
    salesTeamSize: z.number().int().min(0).max(100000).optional(),
    repCapacityPerPeriod: safeCountNumber.optional(),
    currentComparisonConfirmed: z.boolean().optional(),
    historicalCohortConfirmed: z.boolean().optional(),
    targetAssumptions: conversionAssumptionsSchema.partial().optional(),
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

export const extendedActivitySchema = z
  .object({
    repliesReceived: safeCountNumber.optional(),
    positiveReplies: safeCountNumber.optional(),
    proposalsSent: safeCountNumber.optional(),
    revenueGenerated: safeMonetaryNumber.optional(),
  })
  .strict();

export const economicsInputSchema = z
  .object({
    acquisitionSpend: safeMonetaryNumber.optional(),
    grossMarginRate: safeRatePercentage.optional(),
    costPerBookedMeeting: safeMonetaryNumber.optional(),
    costPerQualifiedOpportunity: safeMonetaryNumber.optional(),
    expectedCac: safeMonetaryNumber.optional(),
    customerValueHorizonMonths: z.number().int().min(1).max(120).optional(),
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
    extendedActivity: extendedActivitySchema.optional(),
    economics: economicsInputSchema.optional(),
    businessContext: businessContextSchema.optional(),
  })
  .strict();

export type CalculatorInputSchema = z.infer<typeof calculatorInputSchema>;
