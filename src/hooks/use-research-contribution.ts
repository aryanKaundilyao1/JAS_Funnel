"use client";

import { useCallback, useMemo, useState } from "react";
import { normalizeResearchContribution } from "@/lib/calculator";
import { saveConfirmationContext } from "@/lib/client/a11y";
import { submitResearchContribution, type ResearchSubmissionResponse } from "@/lib/client/research";
import {
  researchSubmissionSchema,
  type ResearchContributionInput,
  type ResearchSubmissionInput,
} from "@/lib/validation/research";
import type { CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";
import { useSubmission } from "./use-submission";

export interface UseResearchContributionOptions {
  noticeVersion?: string;
}

const DEFAULT_NOTICE_VERSION = "2026-12-v1";

/**
 * Typed controller for voluntary, banded research contributions using
 * `normalizeResearchContribution` and `submitResearchContribution` with an
 * explicit `researchConsent: false` default.
 */
export function useResearchContribution(
  input: CalculatorInput,
  analysis: FullCalculatorAnalysis,
  options?: UseResearchContributionOptions
) {
  const noticeVersion = options?.noticeVersion ?? DEFAULT_NOTICE_VERSION;

  // Explicit opt-in consent is always false by default.
  const [researchConsent, setResearchConsent] = useState<boolean>(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const normalizedPreview: ResearchContributionInput = useMemo(() => {
    const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
    return normalizeResearchContribution({
      input,
      result: activeResult,
      diagnostics: analysis.diagnostics,
      noticeVersion,
    });
  }, [analysis.diagnostics, analysis.incrementalGap, analysis.totalTarget, input, noticeVersion]);

  const submission = useSubmission<ResearchSubmissionInput, ResearchSubmissionResponse>(
    useCallback((payload) => submitResearchContribution(payload), [])
  );

  const updateConsent = useCallback((granted: boolean) => {
    setResearchConsent(granted);
    if (granted) {
      setConsentError(null);
    }
  }, []);

  const submit = useCallback(async (): Promise<ResearchSubmissionResponse | null> => {
    const parsed = researchSubmissionSchema.safeParse({
      ...normalizedPreview,
      researchConsent,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const message =
        flattened.researchConsent?.[0] ??
        "Explicit voluntary authorization is required to submit research data.";
      setConsentError(message);
      return null;
    }

    setConsentError(null);
    const result = await submission.submit(parsed.data);
    if (result) {
      saveConfirmationContext({
        submissionType: "RESEARCH",
        referenceCode: result.id,
        status: result.status,
        submittedAt: result.createdAt,
      });
    }
    return result;
  }, [normalizedPreview, researchConsent, submission]);

  const reset = useCallback(() => {
    setResearchConsent(false);
    setConsentError(null);
    submission.reset();
  }, [submission]);

  return {
    normalizedPreview,
    researchConsent,
    setResearchConsent: updateConsent,
    consentError,
    submit,
    reset,
    submission,
  };
}
