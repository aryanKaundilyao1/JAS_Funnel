import { describe, expect, it } from "vitest";
import { analyticsEventSchema } from "@/lib/validation/analytics";
import { calculatorInputSchema } from "@/lib/validation/calculator";
import { networkInterestSchema } from "@/lib/validation/network";
import { requirementSubmissionSchema } from "@/lib/validation/requirements";
import { researchContributionSchema } from "@/lib/validation/research";

describe("Validation Contracts", () => {
  describe("calculatorInputSchema", () => {
    const validCalculatorInput = {
      currency: "USD" as const,
      planningPeriod: "quarterly" as const,
      revenueMeasurement: "booked_arr" as const,
      mode: "gap" as const,
      targetRevenue: 500000,
      currentExpectedRevenue: 200000,
      averageDealValue: 25000,
      assumptions: {
        contactToBookingRate: 10,
        meetingAttendanceRate: 75,
        qualificationRate: 50,
        opportunityWinRate: 25,
      },
    };

    it("accepts valid calculator inputs", () => {
      const result = calculatorInputSchema.safeParse(validCalculatorInput);
      expect(result.success).toBe(true);
    });

    it("rejects negative monetary values and over-100% conversion rates", () => {
      const negativeRevenue = calculatorInputSchema.safeParse({
        ...validCalculatorInput,
        targetRevenue: -100,
      });
      expect(negativeRevenue.success).toBe(false);

      const over100Rate = calculatorInputSchema.safeParse({
        ...validCalculatorInput,
        assumptions: {
          ...validCalculatorInput.assumptions,
          opportunityWinRate: 105,
        },
      });
      expect(over100Rate.success).toBe(false);

      const negativeRate = calculatorInputSchema.safeParse({
        ...validCalculatorInput,
        assumptions: {
          ...validCalculatorInput.assumptions,
          contactToBookingRate: -1,
        },
      });
      expect(negativeRate.success).toBe(false);
    });

    it("rejects unexpected keys in strict mode", () => {
      const result = calculatorInputSchema.safeParse({
        ...validCalculatorInput,
        email: "leak@example.com",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("requirementSubmissionSchema", () => {
    const validRequirement = {
      fullName: "Asha Mehta",
      email: "asha@acme.example",
      companyName: "Acme B2B",
      requirementCategory: "Qualified meeting generation" as const,
      requirementDescription: "Need qualified B2B enterprise meetings in North America.",
      sourceToolId: "JAS-TOOL-001",
      toolVersion: "0.1.0",
      honeypot: "",
      consents: {
        requirementContact: true as const,
        diagnosticAttachment: false,
        communityInterest: false,
        contributorInterest: false,
        providerInterest: false,
        marketingOptIn: false,
        thirdPartyIntro: false,
        noticeVersion: "2026-12-v1",
      },
    };

    it("accepts valid requirement submission with required contact consent", () => {
      const result = requirementSubmissionSchema.safeParse(validRequirement);
      expect(result.success).toBe(true);
    });

    it("rejects submission when requirementContact is false", () => {
      const result = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        consents: {
          ...validRequirement.consents,
          requirementContact: false,
        },
      });
      expect(result.success).toBe(false);
    });

    it("rejects submission when honeypot is non-empty", () => {
      const result = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        honeypot: "bot-filled-value",
      });
      expect(result.success).toBe(false);
    });

    it("allows optional empty requirementDescription when submissionEntryPoint is quick_enquiry", () => {
      const result = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        submissionEntryPoint: "quick_enquiry",
        requirementDescription: "",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.submissionEntryPoint).toBe("quick_enquiry");
        expect(result.data.requirementDescription).toBe("");
      }
    });

    it("requires at least 10 characters in requirementDescription for detailed_form", () => {
      const result = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        submissionEntryPoint: "detailed_form",
        requirementDescription: "Short",
      });
      expect(result.success).toBe(false);
    });

    it("validates optional international phone numbers", () => {
      const validIntl = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        phone: "+91 98765 43210",
      });
      expect(validIntl.success).toBe(true);

      const emptyPhone = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        phone: "",
      });
      expect(emptyPhone.success).toBe(true);

      const omittedPhone = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        phone: undefined,
      });
      expect(omittedPhone.success).toBe(true);

      const invalidPhone = requirementSubmissionSchema.safeParse({
        ...validRequirement,
        phone: "abc",
      });
      expect(invalidPhone.success).toBe(false);
    });
  });

  describe("networkInterestSchema", () => {
    const validNetworkInterest = {
      interestType: "SERVICE_PROVIDER" as const,
      fullName: "Rohan Kapoor",
      email: "rohan@partner.example",
      companyName: "Growth Partners LLP",
      guidelinesAccepted: true as const,
      noticeVersion: "2026-12-v1",
      honeypot: "",
    };

    it("accepts valid network interest registration", () => {
      const result = networkInterestSchema.safeParse(validNetworkInterest);
      expect(result.success).toBe(true);
    });

    it("rejects when guidelinesAccepted is false or honeypot is filled", () => {
      const noGuidelines = networkInterestSchema.safeParse({
        ...validNetworkInterest,
        guidelinesAccepted: false,
      });
      expect(noGuidelines.success).toBe(false);

      const botHoneypot = networkInterestSchema.safeParse({
        ...validNetworkInterest,
        honeypot: "spam",
      });
      expect(botHoneypot.success).toBe(false);
    });
  });

  describe("researchContributionSchema", () => {
    it("accepts banded benchmark payload and rejects unbanded/extra fields", () => {
      const valid = researchContributionSchema.safeParse({
        toolId: "JAS-TOOL-001",
        industry: "B2B SaaS",
        companySizeBand: "51-200",
        dealValueBand: "25k-50k",
        revenueGapBand: "250k-500k",
        noticeVersion: "2026-12-v1",
      });
      expect(valid.success).toBe(true);

      const extraField = researchContributionSchema.safeParse({
        toolId: "JAS-TOOL-001",
        noticeVersion: "2026-12-v1",
        email: "user@example.com",
      });
      expect(extraField.success).toBe(false);
    });
  });

  describe("analyticsEventSchema", () => {
    it("accepts allowlisted non-PII analytics events", () => {
      const result = analyticsEventSchema.safeParse({
        toolId: "JAS-TOOL-001",
        eventName: "calculator_completed",
        metadata: {
          reportingPeriod: "quarterly",
          currency: "USD",
          mode: "gap",
          hasDiagnostics: true,
        },
      });
      expect(result.success).toBe(true);
    });

    it("rejects raw calculator financials and PII in analytics payloads", () => {
      const withFinancials = analyticsEventSchema.safeParse({
        toolId: "JAS-TOOL-001",
        eventName: "calculator_completed",
        metadata: {
          targetRevenue: 500000,
        },
      });
      expect(withFinancials.success).toBe(false);

      const withFunnelCounts = analyticsEventSchema.safeParse({
        toolId: "JAS-TOOL-001",
        eventName: "calculator_completed",
        metadata: {
          prospects: 1200,
        },
      });
      expect(withFunnelCounts.success).toBe(false);

      const withPii = analyticsEventSchema.safeParse({
        toolId: "JAS-TOOL-001",
        eventName: "requirement_submitted",
        metadata: {
          email: "lead@company.com",
        },
      });
      expect(withPii.success).toBe(false);
    });
  });
});
