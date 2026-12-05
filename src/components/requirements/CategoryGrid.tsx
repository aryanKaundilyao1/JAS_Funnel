"use client";

import {
  BadgeCheck,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Code2,
  Handshake,
  Landmark,
  LayoutGrid,
  Megaphone,
  MoreHorizontal,
  Package,
  Target,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { RequirementCategory } from "@/types/requirements";

export interface CategoryTileOption {
  value: RequirementCategory;
  label: string;
  description: string;
  Icon: LucideIcon;
}

export const REQUIREMENT_CATEGORY_TILES: readonly CategoryTileOption[] = [
  {
    value: "Customer acquisition",
    label: "Customer acquisition",
    description: "New customers or expansion",
    Icon: UserPlus,
  },
  {
    value: "Lead generation",
    label: "Lead generation",
    description: "Relevant prospect discovery",
    Icon: Target,
  },
  {
    value: "Qualified meeting generation",
    label: "Qualified meeting generation",
    description: "Conversations with buyers",
    Icon: CalendarCheck,
  },
  {
    value: "Marketing services",
    label: "Marketing services",
    description: "Campaign or growth support",
    Icon: Megaphone,
  },
  {
    value: "CRM and sales software",
    label: "CRM and sales software",
    description: "Sales technology evaluation",
    Icon: LayoutGrid,
  },
  {
    value: "Software development",
    label: "Software development",
    description: "Application or tech services",
    Icon: Code2,
  },
  {
    value: "Recruitment",
    label: "Recruitment",
    description: "Talent or hiring partners",
    Icon: BadgeCheck,
  },
  {
    value: "Suppliers and procurement",
    label: "Suppliers and procurement",
    description: "Products, materials, vendors",
    Icon: Package,
  },
  {
    value: "Business partnerships",
    label: "Business partnerships",
    description: "Commercial collaboration",
    Icon: Handshake,
  },
  {
    value: "Business consulting",
    label: "Business consulting",
    description: "Advisory or specialist help",
    Icon: Briefcase,
  },
  {
    value: "Funding connections",
    label: "Funding connections",
    description: "Relevant capital exploration",
    Icon: Landmark,
  },
  {
    value: "Other commercial requirements",
    label: "Other",
    description: "Other commercial need",
    Icon: MoreHorizontal,
  },
] as const;

export interface CategoryGridProps {
  value: RequirementCategory;
  onChange: (category: RequirementCategory) => void;
  suggestedCategories?: readonly string[];
  error?: string;
}

export function CategoryGrid({
  value,
  onChange,
  suggestedCategories = [],
  error,
}: CategoryGridProps) {
  const suggestedSet = new Set(suggestedCategories);

  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label="Requirement category"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
      >
        {REQUIREMENT_CATEGORY_TILES.map((tile) => {
          const isSelected = value === tile.value;
          const isSuggested = suggestedSet.has(tile.value);
          const { Icon } = tile;

          return (
            <button
              key={tile.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(tile.value)}
              className={`text-left p-4 rounded-[8px] transition-colors duration-150 flex flex-col gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2 ${
                isSelected
                  ? "border-2 border-[#1F3B8F] bg-[#F2F8F1]"
                  : "border border-[#D5D6E0] bg-[#FFFFFF] hover:border-[#1F3B8F]"
              }`}
            >
              <div className="flex items-center justify-between w-full gap-2">
                <Icon className="w-5 h-5 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                <div className="flex items-center gap-1.5">
                  {isSuggested && (
                    <span className="px-1.5 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[11px] font-bold leading-[14px]">
                      Suggested
                    </span>
                  )}
                  {isSelected && (
                    <CheckCircle2
                      className="w-[18px] h-[18px] text-[#1F3B8F] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
              <span className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#1A1B21]">
                {tile.label}
              </span>
              <span
                className={`font-sans text-[14px] leading-[20px] ${
                  isSelected ? "text-[#444651]" : "text-[#6E707D]"
                }`}
              >
                {tile.description}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="font-sans text-[13px] font-bold leading-[18px] text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  );
}
