"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AlertBanner, Button, Input, Select } from "@/components/ui";
import { DEFAULT_POLICY_VERSION } from "@/lib/validation/profile";

export interface OnboardingFormProps {
  email: string;
  returnTo: string;
}

const DESIGNATION_PRESETS = [
  { value: "Founder / Co-founder", label: "Founder / Co-founder" },
  { value: "Business Owner / Managing Director", label: "Business Owner / Managing Director" },
  { value: "Consultant / Advisor", label: "Consultant / Advisor" },
  {
    value: "Freelancer / Independent Professional",
    label: "Freelancer / Independent Professional",
  },
  { value: "Sales / Business Development Leader", label: "Sales / Business Development Leader" },
  { value: "Marketing / Growth Leader", label: "Marketing / Growth Leader" },
  { value: "Operations / Procurement Leader", label: "Operations / Procurement Leader" },
  { value: "Technology / Engineering Leader", label: "Technology / Engineering Leader" },
  { value: "Other", label: "Other (specify role)" },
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

export function OnboardingForm({ email, returnTo }: OnboardingFormProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [designationPreset, setDesignationPreset] = useState("");
  const [customDesignation, setCustomDesignation] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [industry, setIndustry] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acknowledgePrivacy, setAcknowledgePrivacy] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const effectiveDesignation =
    designationPreset === "Other" ? customDesignation.trim() : designationPreset.trim();

  function clearFieldError(field: string) {
    if (fieldErrors[field]?.length) {
      setFieldErrors((prev) => ({ ...prev, [field]: [] }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const nextErrors: Record<string, string[]> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = ["Full name is required (at least 2 characters)."];
    }
    if (companyName.trim().length < 2) {
      nextErrors.companyName = ["Company or business name is required (at least 2 characters)."];
    }
    if (effectiveDesignation.length < 2) {
      nextErrors.designation = ["Please select or enter your role or designation."];
    }
    if (!acceptTerms) {
      nextErrors.acceptTerms = ["You must accept the Terms of Use to continue."];
    }
    if (!acknowledgePrivacy) {
      nextErrors.acknowledgePrivacy = ["You must acknowledge the Privacy Policy to continue."];
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          companyName: companyName.trim(),
          designation: effectiveDesignation,
          phone: phone.trim() ? phone.trim() : null,
          country: country.trim() ? country.trim() : null,
          industry: industry.trim() ? industry.trim() : null,
          acceptTerms: true,
          acknowledgePrivacy: true,
          policyVersion: DEFAULT_POLICY_VERSION,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        error?: { message?: string; details?: Record<string, string[]> };
      };

      if (!response.ok || !payload.ok) {
        if (payload.error?.details) {
          setFieldErrors(payload.error.details);
        }
        setErrorMessage(
          payload.error?.message || "Unable to complete onboarding. Please review your details."
        );
        return;
      }

      router.push(returnTo);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving your profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {errorMessage ? (
        <AlertBanner variant="error" title="Please review your profile details">
          {errorMessage}
        </AlertBanner>
      ) : null}

      <div className="p-3.5 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex items-center justify-between gap-3">
        <div>
          <span className="block font-sans text-[12px] font-bold uppercase tracking-[0.6px] text-[#6E707D]">
            Verified Account Email
          </span>
          <span className="font-sans text-[15px] font-bold text-[#1A1B21]">{email}</span>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Verified</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Full name"
          name="fullName"
          required
          autoComplete="name"
          placeholder="e.g. Priya Sharma"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearFieldError("fullName");
          }}
          error={fieldErrors.fullName?.[0]}
        />

        <Input
          label="Company / business name"
          name="companyName"
          required
          autoComplete="organization"
          placeholder="e.g. Acme Solutions or Independent"
          value={companyName}
          onChange={(e) => {
            setCompanyName(e.target.value);
            clearFieldError("companyName");
          }}
          error={fieldErrors.companyName?.[0]}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Role / designation"
          name="designationPreset"
          required
          placeholder="Select your role..."
          options={[...DESIGNATION_PRESETS]}
          value={designationPreset}
          onChange={(e) => {
            setDesignationPreset(e.target.value);
            clearFieldError("designation");
          }}
          error={designationPreset !== "Other" ? fieldErrors.designation?.[0] : undefined}
        />

        {designationPreset === "Other" ? (
          <Input
            label="Specify your role / designation"
            name="customDesignation"
            required
            placeholder="e.g. Fractional CRO, Independent Consultant"
            value={customDesignation}
            onChange={(e) => {
              setCustomDesignation(e.target.value);
              clearFieldError("designation");
            }}
            error={fieldErrors.designation?.[0]}
          />
        ) : (
          <Select
            label="Industry (optional)"
            name="industry"
            placeholder="Select industry (optional)"
            options={[...INDUSTRY_OPTIONS]}
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          />
        )}
      </div>

      {designationPreset === "Other" ? (
        <Select
          label="Industry (optional)"
          name="industry"
          placeholder="Select industry (optional)"
          options={[...INDUSTRY_OPTIONS]}
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
        />
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Phone number (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+1 555 010 2030"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            clearFieldError("phone");
          }}
          error={fieldErrors.phone?.[0]}
          hint="Include country code if outside your local region (6–15 digits)."
        />

        <Input
          label="Country / region (optional)"
          name="country"
          autoComplete="country-name"
          placeholder="e.g. India, United States, UK"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            clearFieldError("country");
          }}
          error={fieldErrors.country?.[0]}
        />
      </div>

      <div className="pt-3 border-t border-[#D5D6E0] flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 min-h-[44px] py-1 cursor-pointer">
            <input
              type="checkbox"
              name="acceptTerms"
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked);
                clearFieldError("acceptTerms");
              }}
              aria-invalid={fieldErrors.acceptTerms?.[0] ? true : undefined}
              className="mt-0.5 w-5 h-5 shrink-0 rounded-[4px] border border-[#6E707D] text-[#1F3B8F] accent-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
            />
            <span className="font-sans text-[14px] leading-[20px] text-[#1A1B21]">
              I accept the{" "}
              <a
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#1F3B8F] underline hover:text-[#002374]"
              >
                Terms of Use
              </a>{" "}
              for JAS Tools.
            </span>
          </label>
          {fieldErrors.acceptTerms?.[0] ? (
            <p className="font-sans text-[13px] text-[#B91C1C] pl-8" role="alert">
              {fieldErrors.acceptTerms[0]}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 min-h-[44px] py-1 cursor-pointer">
            <input
              type="checkbox"
              name="acknowledgePrivacy"
              checked={acknowledgePrivacy}
              onChange={(e) => {
                setAcknowledgePrivacy(e.target.checked);
                clearFieldError("acknowledgePrivacy");
              }}
              aria-invalid={fieldErrors.acknowledgePrivacy?.[0] ? true : undefined}
              className="mt-0.5 w-5 h-5 shrink-0 rounded-[4px] border border-[#6E707D] text-[#1F3B8F] accent-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
            />
            <span className="font-sans text-[14px] leading-[20px] text-[#1A1B21]">
              I acknowledge the{" "}
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#1F3B8F] underline hover:text-[#002374]"
              >
                Privacy Policy
              </a>{" "}
              and understand that calculator financial inputs remain in my browser by default.
            </span>
          </label>
          {fieldErrors.acknowledgePrivacy?.[0] ? (
            <p className="font-sans text-[13px] text-[#B91C1C] pl-8" role="alert">
              {fieldErrors.acknowledgePrivacy[0]}
            </p>
          ) : null}
        </div>
      </div>

      <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full">
        <span>Complete profile &amp; open toolkit</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
