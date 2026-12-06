"use client";

import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AlertBanner, Button, Checkbox, Input, Select, Textarea } from "@/components/ui";
import type { AuthenticatedProfilePrefill } from "@/components/auth/types";
import type { DiagnosticHandoff, ExampleState } from "@/hooks/use-calculator";
import { useSubmission } from "@/hooks/use-submission";
import { CALCULATION_VERSION, TOOL_ID, formatInteger } from "@/lib/calculator";
import { saveDiagnosticHandoff, saveQuickEnquiryHandoff } from "@/lib/client/a11y";
import { trackToolEvent } from "@/lib/client/analytics";
import type { ApiClientError } from "@/lib/client/api";
import { submitRequirement, type RequirementSubmissionResponse } from "@/lib/client/requirements";
import {
  requirementSubmissionSchema,
  type RequirementSubmissionInput,
} from "@/lib/validation/requirements";
import type { CalculationMode, CalculationStatus } from "@/types/calculator";
import { REQUIREMENT_CATEGORIES, type RequirementCategory } from "@/types/requirements";

export interface QuickEnquirySidebarProps {
  getDiagnosticHandoff: () => DiagnosticHandoff;
  bookedMeetings?: number;
  calculationStatus?: CalculationStatus;
  mode?: CalculationMode;
  hasCompleteCalculation?: boolean;
  exampleState?: ExampleState;
  userProfile?: AuthenticatedProfilePrefill | null;
}

const VALID_CATEGORY_SET = new Set<string>(REQUIREMENT_CATEGORIES);
const NOTICE_VERSION = "2026-12-v1";

const CATEGORY_OPTIONS = REQUIREMENT_CATEGORIES.map((category) => ({
  value: category,
  label:
    category === "Other commercial requirements"
      ? "Other (Other commercial requirements)"
      : category,
}));

function getQuickEnquiryErrorBanner(error: ApiClientError): {
  variant: "warning" | "error";
  title: string;
  message: string;
} {
  switch (error.status) {
    case 400:
      return {
        variant: "error",
        title: "Please review your enquiry",
        message:
          error.message ||
          "Some fields failed validation. Your entered details have been preserved.",
      };
    case 409:
      return {
        variant: "warning",
        title: "Duplicate enquiry detected",
        message:
          error.message ||
          "A matching business enquiry was already received recently. Your details remain intact.",
      };
    case 429:
      return {
        variant: "warning",
        title: "Too many submission attempts",
        message:
          error.message ||
          "Please wait a moment before trying again. Your details have been preserved.",
      };
    case 503:
      return {
        variant: "warning",
        title: "Temporary service issue",
        message:
          error.message ||
          "We couldn't submit your enquiry right now. Your details are still here — please try again.",
      };
    default:
      return {
        variant: "warning",
        title: "Unable to submit enquiry",
        message:
          error.message ||
          "We couldn't complete your enquiry right now. Your details are still here — please try again.",
      };
  }
}

/**
 * Compact Quick Business Enquiry card integrated into `/funnel` so visitors can
 * submit a low-friction commercial enquiry without leaving the calculator, or
 * hand off partial details to `/requirements`.
 */
export function QuickEnquirySidebar({
  getDiagnosticHandoff,
  bookedMeetings,
  calculationStatus,
  mode,
  hasCompleteCalculation = false,
  exampleState = "none",
  userProfile = null,
}: QuickEnquirySidebarProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState(userProfile?.fullName ?? "");
  const [email, setEmail] = useState(userProfile?.email ?? "");
  const [phone, setPhone] = useState(userProfile?.phone ?? "");
  const [companyName, setCompanyName] = useState(userProfile?.companyName ?? "");
  const [requirementCategory, setRequirementCategory] =
    useState<RequirementCategory>("Customer acquisition");
  const [requirementDescription, setRequirementDescription] = useState("");
  const [attachDiagnostic, setAttachDiagnostic] = useState(false);
  const [diagnosticPreviewOpen, setDiagnosticPreviewOpen] = useState(false);
  const [contactConsent, setContactConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const hasUserSelectedCategoryRef = useRef(false);
  const hasTrackedStartRef = useRef(false);

  // Ensure diagnostic attachment cannot remain checked when no valid calculation is ready.
  useEffect(() => {
    if (!hasCompleteCalculation && attachDiagnostic) {
      setAttachDiagnostic(false);
      setDiagnosticPreviewOpen(false);
    }
  }, [attachDiagnostic, hasCompleteCalculation]);

  // Sync suggested category from calculator diagnostics until the user chooses one manually.
  useEffect(() => {
    if (!hasCompleteCalculation || hasUserSelectedCategoryRef.current) return;
    const handoff = getDiagnosticHandoff();
    const firstSuggested = handoff.suggestedCategories.find((item) =>
      VALID_CATEGORY_SET.has(item.category)
    );
    if (firstSuggested) {
      setRequirementCategory(firstSuggested.category);
    }
  }, [getDiagnosticHandoff, hasCompleteCalculation]);

  const submission = useSubmission<RequirementSubmissionInput, RequirementSubmissionResponse>(
    useCallback((payload, idempotencyKey) => submitRequirement(payload, idempotencyKey), [])
  );

  const trackStartedOnce = useCallback(() => {
    if (hasTrackedStartRef.current) return;
    hasTrackedStartRef.current = true;
    void trackToolEvent({
      toolId: TOOL_ID,
      eventName: "requirement_form_started",
      metadata: {
        entryPoint: "quick_enquiry",
        sourceRoute: "/funnel",
      },
    });
  }, []);

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const getFieldError = (field: string): string | undefined => {
    return fieldErrors[field]?.[0] ?? submission.error?.details?.[field]?.[0];
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    trackStartedOnce();

    const handoff = attachDiagnostic ? getDiagnosticHandoff() : null;

    const rawPayload = {
      fullName,
      email,
      phone: phone.trim() || undefined,
      companyName,
      requirementCategory,
      requirementDescription,
      submissionEntryPoint: "quick_enquiry" as const,
      sourceToolId: TOOL_ID,
      toolVersion: CALCULATION_VERSION,
      ...(hasCompleteCalculation && attachDiagnostic && handoff
        ? { diagnosticSummary: handoff.safeSummary }
        : {}),
      honeypot,
      consents: {
        requirementContact: contactConsent,
        diagnosticAttachment: hasCompleteCalculation && attachDiagnostic,
        communityInterest: false,
        contributorInterest: false,
        providerInterest: false,
        marketingOptIn: false,
        thirdPartyIntro: false,
        noticeVersion: NOTICE_VERSION,
      },
    };

    const parsed = requirementSubmissionSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const nextErrors: Record<string, string[]> = {};
      for (const [key, messages] of Object.entries(flattened)) {
        if (Array.isArray(messages) && messages.length > 0) {
          nextErrors[key] = messages;
        }
      }
      if (!contactConsent && !nextErrors.requirementContact) {
        nextErrors.requirementContact = [
          "Consent to be contacted about this requirement is required.",
        ];
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    const result = await submission.submit(parsed.data);
    if (!result) {
      return;
    }

    void trackToolEvent({
      toolId: TOOL_ID,
      eventName: "requirement_submitted",
      metadata: {
        entryPoint: "quick_enquiry",
        category: requirementCategory,
        diagnosticAttached: attachDiagnostic,
        sourceRoute: "/funnel",
      },
    });
  }

  function handleDetailedRequirementHandoff() {
    const handoff = getDiagnosticHandoff();
    saveDiagnosticHandoff({
      suggestedCategories: handoff.suggestedCategories.map((c) => c.category),
      safeSummary: { ...handoff.safeSummary },
      createdAt: new Date().toISOString(),
    });
    saveQuickEnquiryHandoff({
      ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
      requirementCategory,
      ...(requirementDescription.trim()
        ? { requirementDescription: requirementDescription.trim() }
        : {}),
      createdAt: new Date().toISOString(),
    });
    router.push("/requirements");
  }

  const errorBanner = submission.error ? getQuickEnquiryErrorBanner(submission.error) : null;
  const consentError = getFieldError("requirementContact") ?? getFieldError("consents");
  const previewSummary = getDiagnosticHandoff().safeSummary;

  return (
    <section
      aria-labelledby="quick-enquiry-heading"
      className="p-5 sm:p-6 xl:p-5 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4 no-print min-w-0"
    >
      <div className="flex flex-col sm:flex-row xl:flex-col sm:items-start justify-between gap-2">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[11px] font-bold uppercase tracking-[0.8px] mb-2">
            Quick business enquiry
          </span>
          <h3
            id="quick-enquiry-heading"
            className="font-display text-[20px] leading-[26px] font-bold text-[#1A1B21]"
          >
            Need help hitting this target?
          </h3>
          <p className="text-[14px] leading-[20px] text-[#444651] mt-1">
            Share a quick note with JAS Connect. Your profile contact details are prefilled — no
            lengthy brief required.
          </p>
          {hasCompleteCalculation &&
          exampleState !== "illustrative" &&
          calculationStatus === "VALID" &&
          typeof bookedMeetings === "number" &&
          bookedMeetings > 0 ? (
            <p className="mt-2.5 px-3 py-2 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC] text-[13px] leading-[18px] text-[#444651]">
              Your plan calls for approximately{" "}
              <strong className="font-mono text-[#1F3B8F] tabular-nums">
                {formatInteger(bookedMeetings)}
              </strong>{" "}
              booked meetings{mode === "gap" ? " to close your remaining gap" : ""}. Explore how JAS
              Connect may support your customer acquisition efforts.
            </p>
          ) : null}
        </div>
      </div>

      {submission.isSuccess && submission.data ? (
        <AlertBanner variant="success" title="Enquiry received">
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2C4A2B]" aria-hidden="true" />
              <span>
                Your business enquiry was recorded with reference{" "}
                <strong className="font-mono text-[#1A1B21]">
                  {submission.data.referenceCode}
                </strong>
                .
              </span>
            </p>
            <p className="text-[13px] text-[#2C4A2B]">
              Status: <span className="font-mono font-bold">{submission.data.status}</span>
            </p>
          </div>
        </AlertBanner>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {/* Honeypot field for bot protection */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="quick-enquiry-honeypot">Leave this field empty</label>
            <input
              id="quick-enquiry-honeypot"
              type="text"
              name="website_url_confirm"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {errorBanner && (
            <AlertBanner variant={errorBanner.variant} title={errorBanner.title}>
              {errorBanner.message}
            </AlertBanner>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4">
            <Input
              id="quick-full-name"
              label="Full name"
              required
              maxLength={160}
              placeholder="e.g. Asha Mehta"
              value={fullName}
              onChange={(e) => {
                trackStartedOnce();
                setFullName(e.target.value);
                clearFieldError("fullName");
              }}
              error={getFieldError("fullName")}
            />

            <Input
              id="quick-email"
              label="Business email"
              type="email"
              required
              maxLength={255}
              placeholder="asha@company.com"
              value={email}
              onChange={(e) => {
                trackStartedOnce();
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              error={getFieldError("email")}
            />

            <Input
              id="quick-phone"
              label="Phone number (optional)"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              placeholder="+91 98765 43210 or +1 555 234 5678"
              value={phone}
              onChange={(e) => {
                trackStartedOnce();
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              error={getFieldError("phone")}
            />

            <Input
              id="quick-company"
              label="Company name"
              required
              maxLength={200}
              placeholder="e.g. Acme B2B"
              value={companyName}
              onChange={(e) => {
                trackStartedOnce();
                setCompanyName(e.target.value);
                clearFieldError("companyName");
              }}
              error={getFieldError("companyName")}
            />

            <div className="md:col-span-2 xl:col-span-1">
              <Select
                id="quick-category"
                label="What does your business need?"
                required
                options={CATEGORY_OPTIONS}
                value={requirementCategory}
                onChange={(e) => {
                  trackStartedOnce();
                  hasUserSelectedCategoryRef.current = true;
                  setRequirementCategory(e.target.value as RequirementCategory);
                  clearFieldError("requirementCategory");
                }}
                error={getFieldError("requirementCategory")}
              />
            </div>
          </div>

          <Textarea
            id="quick-note"
            label="Short requirement note (optional)"
            rows={3}
            maxLength={4000}
            placeholder="Briefly describe your target market, timeline, or goal (optional)"
            value={requirementDescription}
            onChange={(e) => {
              trackStartedOnce();
              setRequirementDescription(e.target.value);
              clearFieldError("requirementDescription");
            }}
            error={getFieldError("requirementDescription")}
          />

          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-col gap-1.5">
              <Checkbox
                id="quick-attach-diagnostic"
                label="Include a limited summary of my calculator results."
                disabled={!hasCompleteCalculation}
                checked={hasCompleteCalculation && attachDiagnostic}
                onChange={(e) => {
                  trackStartedOnce();
                  const checked = e.target.checked;
                  setAttachDiagnostic(checked);
                  setDiagnosticPreviewOpen(checked);
                  clearFieldError("diagnosticSummary");
                }}
              />
              <p className="text-[12px] leading-[17px] text-[#444651] pl-7">
                {hasCompleteCalculation
                  ? "Includes selected metric ranges and diagnostic categories. Exact financial inputs are not included."
                  : "Complete your calculator assumptions to enable attaching a limited summary."}
              </p>
              <details
                open={diagnosticPreviewOpen}
                onToggle={(e) => setDiagnosticPreviewOpen(e.currentTarget.open)}
                className="ml-7 rounded-[8px] border border-[#E5E4EC] bg-[#F8F8FB] px-3 py-2 text-[12px] leading-[17px] text-[#444651]"
              >
                <summary className="cursor-pointer font-sans font-bold text-[#1F3B8F] select-none">
                  Preview included summary
                </summary>
                <dl className="mt-2 grid grid-cols-1 gap-1 border-t border-[#E5E4EC] pt-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Reporting period</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.reportingPeriod}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Currency</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.currency}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Selected mode</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.selectedMode}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Revenue gap band</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.revenueGapBand}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Meetings band</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.meetingRequirementBand}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="text-[#6E707D]">Deal value band</dt>
                    <dd className="font-mono font-semibold text-[#1A1B21]">
                      {previewSummary.dealValueBand}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5 pt-0.5">
                    <dt className="text-[#6E707D]">Diagnostic categories</dt>
                    <dd className="font-sans font-medium text-[#1A1B21]">
                      {previewSummary.bottleneckCategories.length > 0
                        ? previewSummary.bottleneckCategories.join(", ")
                        : "None flagged"}
                    </dd>
                  </div>
                </dl>
              </details>
            </div>

            <Checkbox
              id="quick-contact-consent"
              label="I agree to be contacted by JAS Connect regarding this business requirement."
              required
              checked={contactConsent}
              onChange={(e) => {
                trackStartedOnce();
                setContactConsent(e.target.checked);
                clearFieldError("requirementContact");
                clearFieldError("consents");
              }}
              error={consentError}
            />
          </div>

          <div className="flex flex-col sm:flex-row xl:flex-col-reverse sm:items-center xl:items-stretch justify-between gap-3 pt-3 border-t border-[#E5E4EC]">
            <button
              type="button"
              onClick={handleDetailedRequirementHandoff}
              className="inline-flex items-center justify-start xl:justify-center gap-1.5 min-h-[36px] font-sans text-[13px] font-bold text-[#1F3B8F] hover:text-[#002374] underline underline-offset-4 text-left leading-[18px]"
            >
              <span>Have a detailed requirement? Submit here.</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={submission.isSubmitting}
              className="shrink-0 xl:w-full justify-center whitespace-normal text-center"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submission.error ? "Retry enquiry" : "Send quick enquiry"}</span>
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
