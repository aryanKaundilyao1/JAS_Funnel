"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import type { AuthenticatedProfilePrefill } from "@/components/auth/types";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { useRequirementForm } from "@/hooks/use-requirement-form";
import { TOOL_ID, type SafeDiagnosticSummary } from "@/lib/calculator";
import {
  clearDiagnosticHandoff,
  clearQuickEnquiryHandoff,
  readDiagnosticHandoff,
  readQuickEnquiryHandoff,
  saveConfirmationContext,
  type DiagnosticHandoffContext,
} from "@/lib/client/a11y";
import { trackToolEvent } from "@/lib/client/analytics";
import type { ApiClientError } from "@/lib/client/api";
import { CURRENCIES, type Currency } from "@/types/calculator";
import { REQUIREMENT_CATEGORIES, type RequirementCategory } from "@/types/requirements";
import { CategoryGrid } from "./CategoryGrid";
import { ConsentCheckboxes } from "./ConsentCheckboxes";
import { DiagnosticAttachmentPreview } from "./DiagnosticAttachmentPreview";

type WizardStep = 1 | 2 | 3;

const VALID_CATEGORY_SET = new Set<string>(REQUIREMENT_CATEGORIES);

const TIMELINE_OPTIONS = [
  { value: "Immediately", label: "Immediately" },
  { value: "Within 30 days", label: "Within 30 days" },
  { value: "Within 1–3 months", label: "Within 1–3 months" },
  { value: "Within 3–6 months", label: "Within 3–6 months" },
  { value: "More than 6 months", label: "More than 6 months" },
  { value: "Currently exploring", label: "Currently exploring" },
] as const;

const INDUSTRY_OPTIONS = [
  { value: "Software and SaaS", label: "Software and SaaS" },
  { value: "IT services and consulting", label: "IT services and consulting" },
  { value: "Manufacturing", label: "Manufacturing" },
  { value: "Retail and e-commerce", label: "Retail and e-commerce" },
  { value: "Marketing and advertising", label: "Marketing and advertising" },
  { value: "Financial services", label: "Financial services" },
  { value: "Healthcare", label: "Healthcare" },
  { value: "Professional services", label: "Professional services" },
  { value: "Other", label: "Other" },
] as const;

const COMPANY_SIZE_OPTIONS = [
  {
    value: "Individual or independent professional",
    label: "Individual or independent professional",
  },
  { value: "1–10 employees", label: "1–10 employees" },
  { value: "11–50 employees", label: "11–50 employees" },
  { value: "51–200 employees", label: "51–200 employees" },
  { value: "201–500 employees", label: "201–500 employees" },
  { value: "501–1,000 employees", label: "501–1,000 employees" },
  { value: "More than 1,000 employees", label: "More than 1,000 employees" },
] as const;

const CURRENCY_OPTIONS = CURRENCIES.map((currency) => ({
  value: currency,
  label: currency,
}));

function getApiErrorBannerContent(error: ApiClientError): {
  variant: "warning" | "error";
  title: string;
  message: string;
} {
  switch (error.status) {
    case 400:
      return {
        variant: "error",
        title: "Please review your submission",
        message:
          error.message ||
          "Some fields failed validation. Your entered information is preserved below.",
      };
    case 409:
      return {
        variant: "warning",
        title: "Duplicate or conflicting submission",
        message:
          error.message ||
          "A matching requirement submission was already recorded. Your form details remain intact.",
      };
    case 413:
      return {
        variant: "error",
        title: "Submission payload too large",
        message:
          error.message ||
          "Your submission exceeds the maximum allowed size. Please shorten long text fields and try again.",
      };
    case 415:
      return {
        variant: "error",
        title: "Unsupported submission format",
        message: error.message || "The server rejected the request format. Please try again.",
      };
    case 429:
      return {
        variant: "warning",
        title: "Too many submission attempts",
        message:
          error.message ||
          "Please wait a moment before trying again. Your form details are still here.",
      };
    case 503:
      return {
        variant: "warning",
        title: "Temporary service issue",
        message:
          error.message ||
          "We couldn't submit your requirement right now. Your details are still here, and you can try again.",
      };
    default:
      return {
        variant: "warning",
        title: "Unable to complete submission",
        message:
          error.message ||
          "We couldn't submit your requirement right now. Your details are still here, and you can try again.",
      };
  }
}

export interface RequirementStepperFormProps {
  userProfile?: AuthenticatedProfilePrefill | null;
}

export function RequirementStepperForm({ userProfile = null }: RequirementStepperFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>(1);
  const [handoff, setHandoff] = useState<DiagnosticHandoffContext | null>(null);
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const [localFieldErrors, setLocalFieldErrors] = useState<Record<string, string>>({});
  const hasPreselectedCategoryRef = useRef(false);
  const hasTrackedStartRef = useRef(false);

  const diagnosticSummary = (handoff?.safeSummary as SafeDiagnosticSummary | undefined) ?? null;

  const {
    values,
    setFieldValue,
    consents,
    setConsent,
    attachDiagnostics,
    setAttachDiagnostics,
    fieldErrors,
    submit,
    submission,
  } = useRequirementForm({
    diagnosticSummary,
    initialProfile: userProfile
      ? {
          fullName: userProfile.fullName,
          email: userProfile.email,
          companyName: userProfile.companyName,
          designation: userProfile.designation,
          phone: userProfile.phone,
          country: userProfile.country,
          industry: userProfile.industry,
        }
      : null,
  });

  useEffect(() => {
    const loaded = readDiagnosticHandoff();
    if (loaded) {
      setHandoff(loaded);
      if (!hasPreselectedCategoryRef.current) {
        const firstSuggested = loaded.suggestedCategories.find((cat): cat is RequirementCategory =>
          VALID_CATEGORY_SET.has(cat)
        );
        if (firstSuggested) {
          hasPreselectedCategoryRef.current = true;
          setFieldValue("requirementCategory", firstSuggested);
        }
      }
    }

    const quickEnquiry = readQuickEnquiryHandoff();
    if (quickEnquiry) {
      clearQuickEnquiryHandoff();
      if (quickEnquiry.fullName) {
        setFieldValue("fullName", quickEnquiry.fullName);
      }
      if (quickEnquiry.email) {
        setFieldValue("email", quickEnquiry.email);
      }
      if (quickEnquiry.phone) {
        setFieldValue("phone", quickEnquiry.phone);
      }
      if (quickEnquiry.companyName) {
        setFieldValue("companyName", quickEnquiry.companyName);
      }
      if (quickEnquiry.requirementDescription) {
        setFieldValue("requirementDescription", quickEnquiry.requirementDescription);
      }
      if (
        quickEnquiry.requirementCategory &&
        VALID_CATEGORY_SET.has(quickEnquiry.requirementCategory)
      ) {
        hasPreselectedCategoryRef.current = true;
        setFieldValue(
          "requirementCategory",
          quickEnquiry.requirementCategory as RequirementCategory
        );
      }
    }

    if (!hasTrackedStartRef.current) {
      hasTrackedStartRef.current = true;
      void trackToolEvent({
        toolId: TOOL_ID,
        eventName: "requirement_form_started",
        metadata: {
          entryPoint: quickEnquiry ? "quick_enquiry" : loaded ? "calculator" : "direct",
          sourceRoute: "/requirements",
        },
      });
    }
  }, [setFieldValue]);

  const clearStepValidation = () => {
    setStepErrors([]);
    setLocalFieldErrors({});
  };

  const getMergedFieldError = (field: string): string | undefined => {
    return (
      localFieldErrors[field] ?? fieldErrors[field]?.[0] ?? submission.error?.details?.[field]?.[0]
    );
  };

  const validateStep1 = (): boolean => {
    const errors: string[] = [];
    const nextLocal: Record<string, string> = {};

    const trimmedDesc = values.requirementDescription.trim();
    if (trimmedDesc.length < 10) {
      const msg = "Please describe your business requirement (at least 10 characters).";
      errors.push(msg);
      nextLocal.requirementDescription = msg;
    }

    setStepErrors(errors);
    setLocalFieldErrors(nextLocal);
    return errors.length === 0;
  };

  const validateStep2 = (): boolean => {
    const errors: string[] = [];
    const nextLocal: Record<string, string> = {};

    if (values.fullName.trim().length < 2) {
      const msg = "Full name is required (at least 2 characters).";
      errors.push(msg);
      nextLocal.fullName = msg;
    }

    const emailTrimmed = values.email.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      const msg = "Valid email address is required.";
      errors.push(msg);
      nextLocal.email = msg;
    }

    if (values.companyName.trim().length < 2) {
      const msg = "Company name is required (at least 2 characters).";
      errors.push(msg);
      nextLocal.companyName = msg;
    }

    const websiteTrimmed = values.companyWebsite.trim();
    if (websiteTrimmed.length > 0) {
      try {
        new URL(websiteTrimmed);
      } catch {
        const msg = "Company website must be a valid URL (e.g. https://example.com).";
        errors.push(msg);
        nextLocal.companyWebsite = msg;
      }
    }

    setStepErrors(errors);
    setLocalFieldErrors(nextLocal);
    return errors.length === 0;
  };

  const goToStep = (targetStep: WizardStep) => {
    if (targetStep === step) return;

    if (targetStep < step) {
      clearStepValidation();
      setStep(targetStep);
      return;
    }

    if (step === 1 && !validateStep1()) {
      return;
    }

    if (targetStep === 3 && !validateStep2()) {
      if (step === 1) {
        setStep(2);
      }
      return;
    }

    clearStepValidation();
    setStep(targetStep);
  };

  const handleFinalSubmit = async () => {
    clearStepValidation();

    const result = await submit();
    if (!result) {
      return;
    }

    saveConfirmationContext({
      submissionType: "REQUIREMENT",
      referenceCode: result.referenceCode,
      status: result.status,
      submittedAt: new Date().toISOString(),
    });
    clearDiagnosticHandoff();

    void trackToolEvent({
      toolId: TOOL_ID,
      eventName: "requirement_submitted",
      metadata: {
        category: values.requirementCategory,
        diagnosticAttached: attachDiagnostics && consents.diagnosticAttachment && Boolean(handoff),
        sourceRoute: "/requirements",
      },
    });

    router.push("/thank-you");
  };

  // Collect validation errors from client Zod check or server 400 response
  const serverValidationDetails =
    submission.error?.status === 400 && submission.error.details
      ? Object.entries(submission.error.details).flatMap(([, msgs]) => msgs)
      : [];
  const hookValidationMessages = Object.values(fieldErrors).flat();
  const allValidationSummaryErrors =
    stepErrors.length > 0
      ? stepErrors
      : hookValidationMessages.length > 0
        ? hookValidationMessages
        : serverValidationDetails;

  const apiBanner = submission.error ? getApiErrorBannerContent(submission.error) : null;

  const categoryDisplayLabel =
    values.requirementCategory === "Other commercial requirements"
      ? "Other (Other commercial requirements)"
      : values.requirementCategory;

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      noValidate
      className="p-5 sm:p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0]"
    >
      {/* Honeypot field for bot protection */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="req-honeypot">Leave this field empty</label>
        <input
          id="req-honeypot"
          type="text"
          name="website_url_confirm"
          tabIndex={-1}
          autoComplete="off"
          value={values.honeypot}
          onChange={(e) => setFieldValue("honeypot", e.target.value)}
        />
      </div>

      {/* Three-Step Horizontal Progress Indicator */}
      <div className="mb-8">
        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-2">
          {(
            [
              { num: 1 as WizardStep, label: "1. Your requirement" },
              { num: 2 as WizardStep, label: "2. Your business" },
              { num: 3 as WizardStep, label: "3. Review and submit" },
            ] as const
          ).map((item) => {
            const isActiveOrComplete = item.num <= step;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => goToStep(item.num)}
                aria-current={step === item.num ? "step" : undefined}
                className={`text-left pt-2 border-t-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[2px] ${
                  isActiveOrComplete ? "border-[#1F3B8F]" : "border-[#D5D6E0]"
                }`}
              >
                <span
                  className={`block font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] ${
                    isActiveOrComplete ? "text-[#1F3B8F]" : "text-[#6E707D]"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
        <p className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D]">
          Step {step} of 3
        </p>
      </div>

      {/* Validation Error Summary Banner */}
      {allValidationSummaryErrors.length > 0 && (
        <AlertBanner
          variant="error"
          title="Please check the following before continuing:"
          className="mb-6"
        >
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            {allValidationSummaryErrors.map((msg, index) => (
              <li key={`${msg}-${index}`}>{msg}</li>
            ))}
          </ul>
        </AlertBanner>
      )}

      {/* API Error Banner with Retry */}
      {apiBanner && (
        <AlertBanner variant={apiBanner.variant} title={apiBanner.title} className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p>{apiBanner.message}</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              isLoading={submission.isSubmitting}
              onClick={handleFinalSubmit}
              className="shrink-0"
            >
              Try again
            </Button>
          </div>
        </AlertBanner>
      )}

      {/* STEP 1: YOUR REQUIREMENT */}
      {step === 1 && (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1F3B8F] mb-1">
              What does your business need?
            </h2>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
              Choose the category that best describes your current business requirement.
            </p>
          </div>

          <CategoryGrid
            value={values.requirementCategory}
            onChange={(cat) => setFieldValue("requirementCategory", cat)}
            suggestedCategories={handoff?.suggestedCategories}
            error={getMergedFieldError("requirementCategory")}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#6E707D]">
                Requirement details
              </span>
              <span className="font-mono text-[13px] font-medium text-[#6E707D] tabular-nums">
                {values.requirementDescription.length} / 4000
              </span>
            </div>
            <Textarea
              id="req-desc"
              label="Describe your business requirement"
              required
              rows={4}
              maxLength={4000}
              value={values.requirementDescription}
              onChange={(e) => {
                setFieldValue("requirementDescription", e.target.value);
                if (localFieldErrors.requirementDescription) {
                  setLocalFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.requirementDescription;
                    return next;
                  });
                }
              }}
              placeholder="Tell us what you are looking for, what problem you are trying to solve and what a successful outcome would look like."
              error={getMergedFieldError("requirementDescription")}
            />
            <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
              <span className="font-bold uppercase text-[12px] tracking-[0.8px] text-[#6E707D]">
                Illustrative example:
              </span>{" "}
              We are a software development company looking to generate qualified meetings with
              mid-sized businesses in the United States.
            </p>
            <p className="font-sans text-[13px] leading-[18px] text-[#6E707D]">
              Please avoid sharing passwords, confidential documents or personal information about
              other people.
            </p>
          </div>

          {/* Optional Commercial Context Accordion */}
          <details className="rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
            <summary className="p-4 cursor-pointer flex items-center justify-between list-none">
              <div>
                <span className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21] block">
                  Add more details to your requirement
                </span>
                <span className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Optional — outcome, target markets, budget, and timeline
                </span>
              </div>
              <ChevronDown className="w-5 h-5 text-[#6E707D] shrink-0" aria-hidden="true" />
            </summary>
            <div className="p-4 pt-3 border-t border-[#D5D6E0] flex flex-col gap-4">
              <Input
                id="req-outcome"
                label="Desired outcome (optional)"
                value={values.desiredOutcome}
                onChange={(e) => setFieldValue("desiredOutcome", e.target.value)}
                placeholder="e.g. Generate qualified sales meetings with relevant decision-makers."
                error={getMergedFieldError("desiredOutcome")}
              />
              <Input
                id="req-markets"
                label="Target markets (optional)"
                value={values.targetMarkets}
                onChange={(e) => setFieldValue("targetMarkets", e.target.value)}
                placeholder="e.g. North America, India, UK"
                error={getMergedFieldError("targetMarkets")}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="req-products"
                  label="Products or services (optional)"
                  value={values.productsServices}
                  onChange={(e) => setFieldValue("productsServices", e.target.value)}
                  placeholder="e.g. B2B SaaS platform"
                  error={getMergedFieldError("productsServices")}
                />
                <Input
                  id="req-customers"
                  label="Target customers (optional)"
                  value={values.targetCustomers}
                  onChange={(e) => setFieldValue("targetCustomers", e.target.value)}
                  placeholder="e.g. Mid-market operations leaders"
                  error={getMergedFieldError("targetCustomers")}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  id="req-currency"
                  label="Currency"
                  options={CURRENCY_OPTIONS}
                  value={values.budgetCurrency}
                  onChange={(e) => setFieldValue("budgetCurrency", e.target.value as Currency)}
                  error={getMergedFieldError("budgetCurrency")}
                />
                <Input
                  id="req-budget"
                  label="Estimated budget (optional)"
                  value={values.budgetRange}
                  onChange={(e) => setFieldValue("budgetRange", e.target.value)}
                  placeholder="Not decided"
                  error={getMergedFieldError("budgetRange")}
                />
                <Select
                  id="req-timeline"
                  label="Purchasing timeline (optional)"
                  placeholder="Not decided"
                  options={TIMELINE_OPTIONS}
                  value={values.purchaseTimeline}
                  onChange={(e) => setFieldValue("purchaseTimeline", e.target.value)}
                  error={getMergedFieldError("purchaseTimeline")}
                />
              </div>
            </div>
          </details>

          <div className="pt-4 border-t border-[#E5E4EC] flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/funnel"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[14px] font-bold text-[#444651] hover:text-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to JAS Funnel</span>
            </Link>
            <Button
              type="button"
              variant="primary"
              rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
              onClick={() => goToStep(2)}
            >
              Continue to business details
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2: YOUR BUSINESS */}
      {step === 2 && (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1F3B8F] mb-1">
              Tell us about your business.
            </h2>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
              Help JAS understand the organization behind this requirement and who we may contact
              regarding it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="biz-name"
              label="Full name"
              required
              autoComplete="name"
              value={values.fullName}
              onChange={(e) => setFieldValue("fullName", e.target.value)}
              placeholder="Your full name"
              error={getMergedFieldError("fullName")}
            />
            <Input
              id="biz-email"
              type="email"
              label="Email address"
              required
              autoComplete="email"
              value={values.email}
              onChange={(e) => setFieldValue("email", e.target.value)}
              placeholder="you@company.com"
              error={getMergedFieldError("email")}
            />
            <Input
              id="biz-company"
              label="Company name"
              required
              autoComplete="organization"
              value={values.companyName}
              onChange={(e) => setFieldValue("companyName", e.target.value)}
              placeholder="Your organization"
              error={getMergedFieldError("companyName")}
            />
            <Input
              id="biz-role"
              label="Designation or role (optional)"
              autoComplete="organization-title"
              value={values.designation}
              onChange={(e) => setFieldValue("designation", e.target.value)}
              placeholder="e.g. Founder, Sales Manager"
              error={getMergedFieldError("designation")}
            />
            <Input
              id="biz-website"
              type="url"
              label="Company website (optional)"
              autoComplete="url"
              value={values.companyWebsite}
              onChange={(e) => setFieldValue("companyWebsite", e.target.value)}
              placeholder="https://example.com"
              error={getMergedFieldError("companyWebsite")}
            />
            <Input
              id="biz-phone"
              type="tel"
              label="Phone number (optional)"
              autoComplete="tel"
              value={values.phone}
              onChange={(e) => setFieldValue("phone", e.target.value)}
              placeholder="+1 555 0100"
              error={getMergedFieldError("phone")}
            />
            <Select
              id="biz-industry"
              label="Industry (optional)"
              placeholder="Select industry"
              options={INDUSTRY_OPTIONS}
              value={values.industry}
              onChange={(e) => setFieldValue("industry", e.target.value)}
              error={getMergedFieldError("industry")}
            />
            <Select
              id="biz-size"
              label="Company size (optional)"
              placeholder="Prefer not to specify"
              options={COMPANY_SIZE_OPTIONS}
              value={values.companySize}
              onChange={(e) => setFieldValue("companySize", e.target.value)}
              error={getMergedFieldError("companySize")}
            />
            <Input
              id="biz-country"
              label="Country (optional)"
              autoComplete="country-name"
              value={values.country}
              onChange={(e) => setFieldValue("country", e.target.value)}
              placeholder="e.g. India, United States, UK"
              error={getMergedFieldError("country")}
            />
            <Input
              id="biz-referral"
              label="Partner referral code (optional)"
              value={values.partnerReferral}
              onChange={(e) => setFieldValue("partnerReferral", e.target.value)}
              placeholder="Optional referral reference"
              error={getMergedFieldError("partnerReferral")}
            />
          </div>

          <div className="pt-4 border-t border-[#E5E4EC] flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
              onClick={() => goToStep(1)}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="primary"
              rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
              onClick={() => goToStep(3)}
            >
              Review requirement
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW AND SUBMIT */}
      {step === 3 && (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1F3B8F] mb-1">
              Review your business requirement.
            </h2>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
              Confirm the information you want to share with JAS Connect.
            </p>
          </div>

          <DiagnosticAttachmentPreview
            handoff={handoff}
            attachDiagnostics={attachDiagnostics}
            onToggleAttach={setAttachDiagnostics}
            selectedCategory={values.requirementCategory}
            onSelectSuggestedCategory={(cat) => setFieldValue("requirementCategory", cat)}
            error={getMergedFieldError("diagnosticSummary")}
          />

          {/* Summary Cards */}
          <div className="p-4 sm:p-5 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#D5D6E0]">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Requirement summary
              </h3>
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="font-sans text-[13px] font-bold text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px] px-1"
              >
                Edit
              </button>
            </div>
            <p className="font-sans text-[14px] leading-[20px]">
              <span className="text-[#6E707D]">Category:</span>{" "}
              <strong className="text-[#1A1B21]">{categoryDisplayLabel}</strong>
            </p>
            <p className="font-sans text-[14px] leading-[20px]">
              <span className="text-[#6E707D]">Description:</span>{" "}
              <span className="text-[#1A1B21] whitespace-pre-wrap">
                {values.requirementDescription.trim() || "Not provided"}
              </span>
            </p>
            {(values.budgetRange.trim() ||
              values.purchaseTimeline.trim() ||
              values.targetMarkets.trim()) && (
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                {values.budgetRange.trim() && (
                  <span className="mr-3">
                    <span className="text-[#6E707D]">Budget:</span> {values.budgetCurrency}{" "}
                    {values.budgetRange.trim()}
                  </span>
                )}
                {values.purchaseTimeline.trim() && (
                  <span className="mr-3">
                    <span className="text-[#6E707D]">Timeline:</span>{" "}
                    {values.purchaseTimeline.trim()}
                  </span>
                )}
                {values.targetMarkets.trim() && (
                  <span>
                    <span className="text-[#6E707D]">Markets:</span> {values.targetMarkets.trim()}
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="p-4 sm:p-5 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#D5D6E0]">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Business summary
              </h3>
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="font-sans text-[13px] font-bold text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px] px-1"
              >
                Edit
              </button>
            </div>
            <p className="font-sans text-[14px] leading-[20px]">
              <span className="text-[#6E707D]">Contact:</span>{" "}
              <span className="text-[#1A1B21]">
                {values.fullName.trim() || values.email.trim()
                  ? `${values.fullName.trim()} (${values.email.trim()})`
                  : "Not provided"}
              </span>
            </p>
            <p className="font-sans text-[14px] leading-[20px]">
              <span className="text-[#6E707D]">Organization:</span>{" "}
              <span className="text-[#1A1B21]">{values.companyName.trim() || "Not provided"}</span>
            </p>
          </div>

          <ConsentCheckboxes
            consents={consents}
            onConsentChange={setConsent}
            requirementContactError={
              getMergedFieldError("consents") ?? getMergedFieldError("requirementContact")
            }
          />

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                leftIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
                onClick={() => goToStep(2)}
                disabled={submission.isSubmitting}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={submission.isSubmitting}
                onClick={handleFinalSubmit}
                className="flex-1"
              >
                {submission.isSubmitting
                  ? "Submitting requirement…"
                  : "Submit business requirement"}
              </Button>
            </div>
            <p className="font-sans text-[13px] leading-[18px] text-[#6E707D] text-center">
              Your requirement will be submitted to JAS Connect for review.{" "}
              <Link href="/privacy" className="underline hover:text-[#1F3B8F]">
                Privacy policy
              </Link>{" "}
              ·{" "}
              <Link href="/terms" className="underline hover:text-[#1F3B8F]">
                Terms of use
              </Link>
              .
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
