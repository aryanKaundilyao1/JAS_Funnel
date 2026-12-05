"use client";

import Link from "next/link";
import { Checkbox } from "@/components/ui/FormControls";
import type { RequirementConsentState } from "@/hooks/use-requirement-form";

export interface ConsentCheckboxesProps {
  consents: RequirementConsentState;
  onConsentChange: <K extends keyof RequirementConsentState>(consent: K, granted: boolean) => void;
  requirementContactError?: string;
}

export function ConsentCheckboxes({
  consents,
  onConsentChange,
  requirementContactError,
}: ConsentCheckboxesProps) {
  return (
    <div className="flex flex-col gap-5">
      {/* Required Contact Authorization */}
      <div className="p-4 sm:p-5 rounded-[12px] border border-[#D5D6E0] bg-[#FFFFFF] flex flex-col gap-2">
        <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
          Permission to contact you
        </h3>
        <Checkbox
          id="consent-requirement-contact"
          required
          checked={consents.requirementContact}
          onChange={(e) => onConsentChange("requirementContact", e.target.checked)}
          label="I authorize JAS Connect to contact me regarding this business requirement."
          error={requirementContactError}
        />
        <p className="font-sans text-[14px] leading-[20px] text-[#6E707D] pl-8">
          This permission applies to reviewing and following up on the requirement you are
          submitting.{" "}
          <Link
            href="/privacy"
            className="text-[#1F3B8F] underline hover:text-[#002374] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[2px]"
          >
            Read our privacy notice
          </Link>
          .
        </p>
      </div>

      {/* Optional JAS Ecosystem Participation */}
      <div className="p-4 sm:p-5 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-3">
        <div>
          <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
            Explore more of the JAS ecosystem
          </h3>
          <p className="font-sans text-[14px] leading-[20px] text-[#6E707D]">
            You can also express interest in participating in the JAS business network. These
            selections are optional and unchecked by default.
          </p>
        </div>

        <Checkbox
          id="consent-community-interest"
          checked={consents.communityInterest}
          onChange={(e) => onConsentChange("communityInterest", e.target.checked)}
          label="JAS Community: I'm interested in learning more about JAS Community."
        />

        <Checkbox
          id="consent-contributor-interest"
          checked={consents.contributorInterest}
          onChange={(e) => onConsentChange("contributorInterest", e.target.checked)}
          label="Contributor network: I'm interested in becoming a JAS contributor."
        />

        <Checkbox
          id="consent-provider-interest"
          checked={consents.providerInterest}
          onChange={(e) => onConsentChange("providerInterest", e.target.checked)}
          label="Service-provider network: I'm interested in registering my business as a service provider."
        />
      </div>
    </div>
  );
}
