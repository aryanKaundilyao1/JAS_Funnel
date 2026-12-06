"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, LogOut, Save, Trash2 } from "lucide-react";
import { AlertBanner, Button, Input, Select } from "@/components/ui";
import { clearUserCalculatorStorage } from "@/hooks/use-calculator";
import type { AuthProvider, ToolkitUser, ToolkitUserProfile } from "@/types/auth";

export interface AccountSettingsClientProps {
  user: ToolkitUser;
  profile: ToolkitUserProfile | null;
  authMode: AuthProvider;
}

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

export function AccountSettingsClient({ user, profile, authMode }: AccountSettingsClientProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [companyName, setCompanyName] = useState(profile?.companyName ?? "");
  const [designation, setDesignation] = useState(profile?.designation ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [industry, setIndustry] = useState(profile?.industry ?? "");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteStatusMessage, setDeleteStatusMessage] = useState<string | null>(
    user.accountStatus === "DELETION_REQUESTED"
      ? "Your account deletion request has been recorded."
      : null
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isDeletionRequested =
    user.accountStatus === "DELETION_REQUESTED" || Boolean(deleteStatusMessage);

  function clearFieldError(field: string) {
    if (fieldErrors[field]?.length) {
      setFieldErrors((prev) => ({ ...prev, [field]: [] }));
    }
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveSuccess(null);
    setSaveError(null);

    const nextErrors: Record<string, string[]> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = ["Full name must be at least 2 characters."];
    }
    if (companyName.trim().length < 2) {
      nextErrors.companyName = ["Company name must be at least 2 characters."];
    }
    if (designation.trim().length < 2) {
      nextErrors.designation = ["Role or designation must be at least 2 characters."];
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          companyName: companyName.trim(),
          designation: designation.trim(),
          phone: phone.trim() ? phone.trim() : null,
          country: country.trim() ? country.trim() : null,
          industry: industry.trim() ? industry.trim() : null,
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
        setSaveError(payload.error?.message || "Unable to update profile settings.");
        return;
      }

      setSaveSuccess("Profile settings updated.");
      router.refresh();
    } catch {
      setSaveError("Network error while updating your profile.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleExportJson() {
    setExportError(null);
    setIsExporting(true);
    try {
      const response = await fetch("/api/auth/me?export=true", {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        ok: boolean;
        data?: unknown;
        error?: { message?: string };
      };

      if (!response.ok || !payload.ok) {
        setExportError(payload.error?.message || "Unable to export account data.");
        return;
      }

      const blob = new Blob([JSON.stringify(payload.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "jas-tools-account-export.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Network error while exporting your account data.");
    } finally {
      setIsExporting(false);
    }
  }

  async function handleRequestDeletion() {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const response = await fetch("/api/auth/me", {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        ok: boolean;
        data?: { message?: string };
        error?: { message?: string };
      };

      if (!response.ok || !payload.ok) {
        setDeleteError(payload.error?.message || "Unable to record account deletion request.");
        return;
      }

      clearUserCalculatorStorage(user.id);
      setDeleteStatusMessage(
        payload.data?.message || "Account deletion request has been recorded."
      );
      setDeleteConfirmOpen(false);
      router.refresh();
    } catch {
      setDeleteError("Network error while submitting deletion request.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      clearUserCalculatorStorage(user.id);
      router.push("/");
      router.refresh();
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Account Summary + Logout */}
      <div className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[11px] font-bold uppercase tracking-[0.8px] mb-2">
            {authMode === "workos" ? "WORKOS ACCOUNT" : "LOCAL HARNESS ACCOUNT"}
          </span>
          <h2 className="font-display text-[20px] font-semibold text-[#1A1B21]">{user.email}</h2>
          <p className="font-sans text-[14px] text-[#444651] mt-0.5">
            Account status: <strong className="text-[#1A1B21]">{user.accountStatus}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/funnel"
            className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[14px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6]"
          >
            Open JAS Funnel
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="md"
            isLoading={isLoggingOut}
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Log out</span>
          </Button>
        </div>
      </div>

      {/* Profile Settings Form */}
      <div className="p-6 sm:p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0]">
        <h2 className="font-display text-[22px] font-semibold text-[#1A1B21] mb-1">
          Profile settings
        </h2>
        <p className="font-sans text-[14px] text-[#444651] mb-5">
          These details are used to prefill your business requirement submissions.
        </p>

        {saveSuccess ? (
          <div className="mb-4">
            <AlertBanner variant="success" title="Saved">
              {saveSuccess}
            </AlertBanner>
          </div>
        ) : null}

        {saveError ? (
          <div className="mb-4">
            <AlertBanner variant="error" title="Update failed">
              {saveError}
            </AlertBanner>
          </div>
        ) : null}

        <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              name="fullName"
              required
              disabled={isDeletionRequested}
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
              disabled={isDeletionRequested}
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                clearFieldError("companyName");
              }}
              error={fieldErrors.companyName?.[0]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Role / designation"
              name="designation"
              required
              disabled={isDeletionRequested}
              value={designation}
              onChange={(e) => {
                setDesignation(e.target.value);
                clearFieldError("designation");
              }}
              error={fieldErrors.designation?.[0]}
            />
            <Select
              label="Industry (optional)"
              name="industry"
              disabled={isDeletionRequested}
              placeholder="Select industry (optional)"
              options={[...INDUSTRY_OPTIONS]}
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone number (optional)"
              name="phone"
              type="tel"
              disabled={isDeletionRequested}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              error={fieldErrors.phone?.[0]}
            />
            <Input
              label="Country / region (optional)"
              name="country"
              disabled={isDeletionRequested}
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                clearFieldError("country");
              }}
              error={fieldErrors.country?.[0]}
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSaving}
              disabled={isDeletionRequested}
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save profile changes</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Data Export & Account Deletion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-[18px] font-bold text-[#1A1B21]">
              Export your account data
            </h3>
            <p className="mt-1 font-sans text-[14px] leading-[20px] text-[#444651]">
              Download a JSON copy of your JAS Tools account, profile, and recorded toolkit
              activity.
            </p>
            {exportError ? (
              <div className="mt-3">
                <AlertBanner variant="error" title="Export failed">
                  {exportError}
                </AlertBanner>
              </div>
            ) : null}
          </div>

          <div>
            <Button
              type="button"
              variant="secondary"
              size="md"
              isLoading={isExporting}
              onClick={handleExportJson}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download JSON export</span>
            </Button>
          </div>
        </div>

        <div className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-[18px] font-bold text-[#1A1B21]">
              Request account deletion
            </h3>
            <p className="mt-1 font-sans text-[14px] leading-[20px] text-[#444651]">
              Record an account deletion request and clear any saved calculator state from this
              browser.
            </p>

            {deleteStatusMessage ? (
              <div className="mt-3">
                <AlertBanner variant="warning" title="Deletion requested">
                  {deleteStatusMessage}
                </AlertBanner>
              </div>
            ) : null}

            {deleteError ? (
              <div className="mt-3">
                <AlertBanner variant="error" title="Deletion request failed">
                  {deleteError}
                </AlertBanner>
              </div>
            ) : null}
          </div>

          {!isDeletionRequested ? (
            deleteConfirmOpen ? (
              <div className="p-3.5 rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] flex flex-col gap-3">
                <p className="font-sans text-[13px] font-bold text-[#991B1B]">
                  Are you sure you want to request deletion of your JAS Tools account?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    isLoading={isDeleting}
                    onClick={handleRequestDeletion}
                    className="bg-[#B91C1C] hover:bg-[#991B1B]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm deletion request</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setDeleteConfirmOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="text-[#991B1B] border-[#FECACA] hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Request account deletion</span>
                </Button>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
