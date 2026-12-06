"use client";

import { useCallback, useState } from "react";
import { TOOL_ID, type SafeDiagnosticSummary } from "@/lib/calculator";
import { saveConfirmationContext } from "@/lib/client/a11y";
import { submitRequirement, type RequirementSubmissionResponse } from "@/lib/client/requirements";
import {
  requirementSubmissionSchema,
  type RequirementSubmissionInput,
} from "@/lib/validation/requirements";
import type { Currency } from "@/types/calculator";
import type { RequirementCategory } from "@/types/requirements";
import { useSubmission } from "./use-submission";

export interface RequirementFormValues {
  fullName: string;
  email: string;
  companyName: string;
  designation: string;
  phone: string;
  companyWebsite: string;
  industry: string;
  country: string;
  companySize: string;
  requirementCategory: RequirementCategory;
  requirementDescription: string;
  productsServices: string;
  targetCustomers: string;
  targetMarkets: string;
  budgetRange: string;
  budgetCurrency: Currency;
  purchaseTimeline: string;
  desiredOutcome: string;
  partnerReferral: string;
  honeypot: string;
  turnstileToken: string;
}

export interface RequirementConsentState {
  requirementContact: boolean;
  diagnosticAttachment: boolean;
  communityInterest: boolean;
  contributorInterest: boolean;
  providerInterest: boolean;
  marketingOptIn: boolean;
  thirdPartyIntro: boolean;
}

export interface UseRequirementFormOptions {
  sourceToolId?: string;
  toolVersion?: string;
  noticeVersion?: string;
  initialCategory?: RequirementCategory;
  initialCurrency?: Currency;
  diagnosticSummary?: SafeDiagnosticSummary | null;
  campaignAttribution?: RequirementSubmissionInput["campaignAttribution"];
  initialProfile?: {
    fullName?: string;
    email?: string;
    companyName?: string;
    designation?: string;
    phone?: string | null;
    country?: string | null;
    industry?: string | null;
  } | null;
}

const DEFAULT_NOTICE_VERSION = "2026-12-v1";
const DEFAULT_TOOL_VERSION = "0.1.0";

function createInitialValues(options?: UseRequirementFormOptions): RequirementFormValues {
  const profile = options?.initialProfile;
  return {
    fullName: profile?.fullName ?? "",
    email: profile?.email ?? "",
    companyName: profile?.companyName ?? "",
    designation: profile?.designation ?? "",
    phone: profile?.phone ?? "",
    companyWebsite: "",
    industry: profile?.industry ?? "",
    country: profile?.country ?? "",
    companySize: "",
    requirementCategory: options?.initialCategory ?? "Lead generation",
    requirementDescription: "",
    productsServices: "",
    targetCustomers: "",
    targetMarkets: "",
    budgetRange: "",
    budgetCurrency: options?.initialCurrency ?? "USD",
    purchaseTimeline: "",
    desiredOutcome: "",
    partnerReferral: "",
    honeypot: "",
    turnstileToken: "",
  };
}

function createInitialConsents(): RequirementConsentState {
  return {
    requirementContact: false,
    diagnosticAttachment: false,
    communityInterest: false,
    contributorInterest: false,
    providerInterest: false,
    marketingOptIn: false,
    thirdPartyIntro: false,
  };
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Typed form controller for `/requirements` using `requirementSubmissionSchema`,
 * with all optional consents defaulting to `false` and an explicit diagnostic
 * attachment preview toggle.
 */
export function useRequirementForm(options?: UseRequirementFormOptions) {
  const sourceToolId = options?.sourceToolId ?? TOOL_ID;
  const toolVersion = options?.toolVersion ?? DEFAULT_TOOL_VERSION;
  const noticeVersion = options?.noticeVersion ?? DEFAULT_NOTICE_VERSION;

  const [values, setValues] = useState<RequirementFormValues>(() => createInitialValues(options));
  const [consents, setConsents] = useState<RequirementConsentState>(() => createInitialConsents());
  const [attachDiagnostics, setAttachDiagnosticsState] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const submission = useSubmission<RequirementSubmissionInput, RequirementSubmissionResponse>(
    useCallback((payload, idempotencyKey) => submitRequirement(payload, idempotencyKey), [])
  );

  const setFieldValue = useCallback(
    <K extends keyof RequirementFormValues>(field: K, value: RequirementFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setFieldErrors((prev) => {
        if (!(field in prev)) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    []
  );

  const setConsent = useCallback(
    <K extends keyof RequirementConsentState>(consent: K, granted: boolean) => {
      setConsents((prev) => ({ ...prev, [consent]: granted }));
      if (consent === "diagnosticAttachment") {
        setAttachDiagnosticsState(granted);
      }
    },
    []
  );

  const setAttachDiagnostics = useCallback((enabled: boolean) => {
    setAttachDiagnosticsState(enabled);
    setConsents((prev) => ({ ...prev, diagnosticAttachment: enabled }));
  }, []);

  const buildPayload = useCallback((): unknown => {
    const shouldAttachDiagnostic =
      attachDiagnostics && consents.diagnosticAttachment && Boolean(options?.diagnosticSummary);

    return {
      fullName: values.fullName,
      email: values.email,
      companyName: values.companyName,
      designation: optionalText(values.designation),
      phone: optionalText(values.phone),
      companyWebsite: values.companyWebsite.trim() === "" ? "" : values.companyWebsite.trim(),
      industry: optionalText(values.industry),
      country: optionalText(values.country),
      companySize: optionalText(values.companySize),
      requirementCategory: values.requirementCategory,
      requirementDescription: values.requirementDescription,
      productsServices: optionalText(values.productsServices),
      targetCustomers: optionalText(values.targetCustomers),
      targetMarkets: optionalText(values.targetMarkets),
      budgetRange: optionalText(values.budgetRange),
      budgetCurrency: values.budgetCurrency,
      purchaseTimeline: optionalText(values.purchaseTimeline),
      desiredOutcome: optionalText(values.desiredOutcome),
      sourceToolId,
      toolVersion,
      ...(shouldAttachDiagnostic && options?.diagnosticSummary
        ? { diagnosticSummary: options.diagnosticSummary }
        : {}),
      ...(options?.campaignAttribution ? { campaignAttribution: options.campaignAttribution } : {}),
      partnerReferral: optionalText(values.partnerReferral),
      honeypot: values.honeypot,
      turnstileToken: optionalText(values.turnstileToken),
      consents: {
        ...consents,
        noticeVersion,
      },
    };
  }, [
    attachDiagnostics,
    consents,
    noticeVersion,
    options?.campaignAttribution,
    options?.diagnosticSummary,
    sourceToolId,
    toolVersion,
    values,
  ]);

  const validate = useCallback(() => {
    const parsed = requirementSubmissionSchema.safeParse(buildPayload());
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const nextErrors: Record<string, string[]> = {};
      for (const [key, messages] of Object.entries(flattened)) {
        if (Array.isArray(messages) && messages.length > 0) {
          nextErrors[key] = messages;
        }
      }
      setFieldErrors(nextErrors);
      return { ok: false as const, errors: nextErrors };
    }
    setFieldErrors({});
    return { ok: true as const, data: parsed.data };
  }, [buildPayload]);

  const submit = useCallback(async (): Promise<RequirementSubmissionResponse | null> => {
    const validation = validate();
    if (!validation.ok) {
      return null;
    }

    const result = await submission.submit(validation.data);
    if (result) {
      saveConfirmationContext({
        submissionType: "REQUIREMENT",
        referenceCode: result.referenceCode,
        status: result.status,
        submittedAt: new Date().toISOString(),
      });
    }
    return result;
  }, [submission, validate]);

  const resetForm = useCallback(() => {
    setValues(createInitialValues(options));
    setConsents(createInitialConsents());
    setAttachDiagnosticsState(false);
    setFieldErrors({});
    submission.reset();
  }, [options, submission]);

  return {
    values,
    setFieldValue,
    consents,
    setConsent,
    attachDiagnostics,
    setAttachDiagnostics,
    diagnosticPreview:
      attachDiagnostics && options?.diagnosticSummary ? options.diagnosticSummary : null,
    fieldErrors,
    validate,
    submit,
    resetForm,
    submission,
  };
}
