"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, RefreshCw, ShieldAlert } from "lucide-react";
import { AlertBanner, Button, Input } from "@/components/ui";

export interface LocalAuthHarnessFormProps {
  mode: "sign-in" | "sign-up";
  returnTo: string;
}

interface HarnessVerifySuccess {
  ok: true;
  data: {
    nextUrl: string;
    profileCompleted: boolean;
  };
}

interface HarnessVerifyError {
  ok: false;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

export function LocalAuthHarnessForm({ mode, returnTo }: LocalAuthHarnessFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const isSignUp = mode === "sign-up";
  const alternateHref = `${isSignUp ? "/auth/sign-in" : "/auth/sign-up"}?returnTo=${encodeURIComponent(
    returnTo
  )}`;

  function handleRequestCode() {
    setErrorMessage(null);
    setResendNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldErrors({ email: ["Please enter a valid work email address first."] });
      return;
    }
    setFieldErrors({});
    setCodeSent(true);
    setResendNotice(
      `Local test verification ready for ${trimmedEmail}. Enter any 6-digit verification code to continue.`
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setResendNotice(null);

    const nextErrors: Record<string, string[]> = {};
    const trimmedEmail = email.trim();
    const trimmedCode = code.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = ["A valid email address is required."];
    }
    if (!/^\d{6}$/.test(trimmedCode)) {
      nextErrors.code = ["Enter a 6-digit verification code (e.g. 123456)."];
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/harness-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          code: trimmedCode,
          returnTo,
        }),
      });

      const payload = (await response.json()) as HarnessVerifySuccess | HarnessVerifyError;

      if (!response.ok || !payload.ok) {
        const err = !payload.ok ? payload.error : undefined;
        if (err?.details) {
          setFieldErrors(err.details);
        }
        if (response.status === 429) {
          setErrorMessage(
            err?.message || "Too many verification attempts. Please wait before trying again."
          );
        } else if (response.status === 403) {
          setErrorMessage(
            err?.message || "This account is restricted or deleted and cannot sign in."
          );
        } else if (response.status === 503) {
          setErrorMessage(
            err?.message ||
              "Database is currently unavailable for verification. Please try again shortly."
          );
        } else {
          setErrorMessage(
            err?.message || "Verification failed. Please check your email and 6-digit code."
          );
        }
        return;
      }

      router.push(payload.data.nextUrl);
      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying your code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="p-3.5 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-[#2C4A2B] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-[13px] leading-[18px] text-[#2C4A2B]">
          <p className="font-bold">Local Verification Harness (WorkOS Pending)</p>
          <p className="mt-0.5 text-[#444651]">
            WorkOS AuthKit is not configured in this environment. Enter your email and any 6-digit
            code to test verified session creation and onboarding.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <AlertBanner variant="error" title="Verification could not be completed">
          {errorMessage}
        </AlertBanner>
      ) : null}

      {resendNotice ? (
        <AlertBanner variant="success" title="Verification code ready">
          {resendNotice}
        </AlertBanner>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Input
          label="Work email"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: [] }));
            }
          }}
          error={fieldErrors.email?.[0]}
        />

        <div className="flex flex-col gap-2">
          <Input
            label="6-digit verification code"
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            placeholder="123456"
            value={code}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(digitsOnly);
              if (fieldErrors.code) {
                setFieldErrors((prev) => ({ ...prev, code: [] }));
              }
            }}
            error={fieldErrors.code?.[0]}
            hint="In local harness mode, any 6-digit numeric code verifies the session."
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRequestCode}
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{codeSent ? "Resend verification code" : "Send verification code"}</span>
            </button>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          className="w-full mt-1"
        >
          {isSignUp ? (
            <>
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>Verify &amp; create free account</span>
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Verify &amp; sign in</span>
            </>
          )}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="pt-4 border-t border-[#D5D6E0] flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#444651]">
        <span>{isSignUp ? "Already have a JAS Tools account?" : "New to JAS Tools?"}</span>
        <Link
          href={alternateHref}
          className="font-bold text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
        >
          {isSignUp ? "Sign in instead" : "Create free account"}
        </Link>
      </div>
    </div>
  );
}
