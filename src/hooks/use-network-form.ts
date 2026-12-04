"use client";

import { useCallback, useState } from "react";
import { TOOL_ID } from "@/lib/calculator";
import { saveConfirmationContext, type ConfirmationSubmissionType } from "@/lib/client/a11y";
import {
  submitNetworkInterest,
  type NetworkInterestSubmissionResponse,
} from "@/lib/client/network";
import { networkInterestSchema, type NetworkInterestInput } from "@/lib/validation/network";
import type { NetworkInterestType } from "@/types/network";
import { useSubmission } from "./use-submission";

export interface NetworkFormValues {
  interestType: NetworkInterestType;
  fullName: string;
  email: string;
  companyName: string;
  designation: string;
  phone: string;
  linkedinUrl: string;
  expertiseIndustries: string[];
  geographicCoverage: string[];
  opportunityCategories: string[];
  capabilitiesSummary: string;
  contributionPreferences: string;
  preferredCustomerTypes: string;
  targetMarkets: string;
  minEngagementValue: string;
  commercialPreferences: string;
  guidelinesAccepted: boolean;
  honeypot: string;
  turnstileToken: string;
}

export interface UseNetworkFormOptions {
  initialInterestType?: NetworkInterestType;
  sourceToolId?: string;
  noticeVersion?: string;
}

const DEFAULT_NOTICE_VERSION = "2026-12-v1";

const CONFIRMATION_TYPE_MAP: Record<NetworkInterestType, ConfirmationSubmissionType> = {
  COMMUNITY: "NETWORK_COMMUNITY",
  CONTRIBUTOR: "NETWORK_CONTRIBUTOR",
  SERVICE_PROVIDER: "NETWORK_SERVICE_PROVIDER",
};

function createInitialValues(options?: UseNetworkFormOptions): NetworkFormValues {
  return {
    interestType: options?.initialInterestType ?? "COMMUNITY",
    fullName: "",
    email: "",
    companyName: "",
    designation: "",
    phone: "",
    linkedinUrl: "",
    expertiseIndustries: [],
    geographicCoverage: [],
    opportunityCategories: [],
    capabilitiesSummary: "",
    contributionPreferences: "",
    preferredCustomerTypes: "",
    targetMarkets: "",
    minEngagementValue: "",
    commercialPreferences: "",
    guidelinesAccepted: false,
    honeypot: "",
    turnstileToken: "",
  };
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Typed form controller for `/network` (`COMMUNITY`, `CONTRIBUTOR`,
 * `SERVICE_PROVIDER`) using `networkInterestSchema`.
 */
export function useNetworkForm(options?: UseNetworkFormOptions) {
  const sourceToolId = options?.sourceToolId ?? TOOL_ID;
  const noticeVersion = options?.noticeVersion ?? DEFAULT_NOTICE_VERSION;

  const [values, setValues] = useState<NetworkFormValues>(() => createInitialValues(options));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const submission = useSubmission<NetworkInterestInput, NetworkInterestSubmissionResponse>(
    useCallback((payload) => submitNetworkInterest(payload), [])
  );

  const setFieldValue = useCallback(
    <K extends keyof NetworkFormValues>(field: K, value: NetworkFormValues[K]) => {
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

  const buildPayload = useCallback((): unknown => {
    return {
      interestType: values.interestType,
      fullName: values.fullName,
      email: values.email,
      companyName: values.companyName,
      designation: optionalText(values.designation),
      phone: optionalText(values.phone),
      linkedinUrl: values.linkedinUrl.trim() === "" ? "" : values.linkedinUrl.trim(),
      expertiseIndustries: values.expertiseIndustries,
      geographicCoverage: values.geographicCoverage,
      opportunityCategories: values.opportunityCategories,
      capabilitiesSummary: optionalText(values.capabilitiesSummary),
      contributionPreferences: optionalText(values.contributionPreferences),
      preferredCustomerTypes: optionalText(values.preferredCustomerTypes),
      targetMarkets: optionalText(values.targetMarkets),
      minEngagementValue: optionalText(values.minEngagementValue),
      commercialPreferences: optionalText(values.commercialPreferences),
      sourceToolId,
      guidelinesAccepted: values.guidelinesAccepted,
      noticeVersion,
      honeypot: values.honeypot,
      turnstileToken: optionalText(values.turnstileToken),
    };
  }, [noticeVersion, sourceToolId, values]);

  const validate = useCallback(() => {
    const parsed = networkInterestSchema.safeParse(buildPayload());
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

  const submit = useCallback(async (): Promise<NetworkInterestSubmissionResponse | null> => {
    const validation = validate();
    if (!validation.ok) {
      return null;
    }

    const result = await submission.submit(validation.data);
    if (result) {
      saveConfirmationContext({
        submissionType: CONFIRMATION_TYPE_MAP[result.interestType],
        referenceCode: result.referenceCode,
        status: result.status,
        submittedAt: new Date().toISOString(),
      });
    }
    return result;
  }, [submission, validate]);

  const resetForm = useCallback(() => {
    setValues(createInitialValues(options));
    setFieldErrors({});
    submission.reset();
  }, [options, submission]);

  return {
    values,
    setFieldValue,
    fieldErrors,
    validate,
    submit,
    resetForm,
    submission,
  };
}
