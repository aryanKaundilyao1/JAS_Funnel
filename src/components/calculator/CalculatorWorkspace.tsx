"use client";

import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  ExternalLink,
  Filter,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  Lock,
  Printer,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AuthenticatedProfilePrefill } from "@/components/auth/types";
import { RevenueDonutChart, VisualizationWorkspace } from "@/components/visualizations";
import { useCalculator } from "@/hooks/use-calculator";
import { useScenarios } from "@/hooks/use-scenarios";
import { useVisualization } from "@/hooks/use-visualization";
import { TOOL_ID, formatCurrency, formatInteger, formatPercentage } from "@/lib/calculator";
import { saveDiagnosticHandoff } from "@/lib/client/a11y";
import { trackToolEvent } from "@/lib/client/analytics";
import { formatSalesPlanText } from "@/lib/client/report-export";
import { buildRevenueProgressData } from "@/lib/visualization";
import type { CalculationMode, CalculatorResult, FullCalculatorAnalysis } from "@/types/calculator";
import { CalculatorInputPanel } from "./CalculatorInputPanel";
import { DiagnosticsActionPlanPanel } from "./DiagnosticsActionPlanPanel";
import { EconomicsCapacityPanel } from "./EconomicsCapacityPanel";
import { KpiSummaryCards } from "./KpiSummaryCards";
import { PrintableReportView } from "./PrintableReportView";
import { QuickEnquirySidebar } from "./QuickEnquirySidebar";
import { ResearchContributionCard } from "./ResearchContributionCard";
import { ScenarioSimulatorPanel } from "./ScenarioSimulatorPanel";
import { SettingsDrawer } from "./SettingsDrawer";

type WorkspaceTabId = "overview" | "funnel" | "scenarios" | "economics" | "action-plan";

const WORKSPACE_TABS: Array<{
  id: WorkspaceTabId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "funnel", label: "Funnel", icon: Filter },
  { id: "scenarios", label: "Scenarios", icon: SlidersHorizontal },
  { id: "economics", label: "Economics", icon: Wallet },
  { id: "action-plan", label: "Action Plan", icon: ListChecks },
];

function buildOverviewInsightText(
  analysis: FullCalculatorAnalysis,
  activeResult: CalculatorResult,
  mode: CalculationMode
): string {
  if (activeResult.status === "UNAVAILABLE") {
    return (
      activeResult.statusReason ??
      "Enter a positive average deal value to calculate required deals, meetings, and prospects."
    );
  }

  if (activeResult.status === "IMPOSSIBLE") {
    return (
      activeResult.statusReason ??
      "Target cannot be achieved under current assumptions because one or more conversion rates are 0%."
    );
  }

  const { revenueSummary } = analysis;
  const attainmentText =
    revenueSummary.attainmentPercentage !== null
      ? formatPercentage(revenueSummary.attainmentPercentage, 0)
      : null;
  const deals = formatInteger(activeResult.requiredFunnel.wonDeals);
  const booked = formatInteger(activeResult.requiredFunnel.bookedMeetings);
  const prospects = formatInteger(activeResult.requiredFunnel.prospects);

  if (mode === "gap" && revenueSummary.revenueGap === 0) {
    if (revenueSummary.revenueSurplus > 0) {
      const surplus = formatCurrency(revenueSummary.revenueSurplus, activeResult.currency);
      return attainmentText
        ? `Your expected revenue covers ${attainmentText} of your target with a ${surplus} surplus. No additional pipeline is needed in remaining-gap mode — switch to Total revenue target to model the full goal.`
        : `Your expected revenue exceeds your target by ${surplus}. No additional pipeline is needed in remaining-gap mode.`;
    }
    return "Your expected revenue covers 100% of your target. No remaining revenue gap needs to be closed under current assumptions.";
  }

  if (mode === "gap") {
    const gap = formatCurrency(revenueSummary.revenueGap, activeResult.currency);
    return attainmentText
      ? `Your expected revenue covers ${attainmentText} of your target. Under your current assumptions, closing the remaining ${gap} gap requires approximately ${deals} deals, ${booked} booked meetings and ${prospects} contacted prospects.`
      : `Under your current assumptions, closing the remaining ${gap} gap requires approximately ${deals} deals, ${booked} booked meetings and ${prospects} contacted prospects.`;
  }

  const target = formatCurrency(revenueSummary.targetRevenue, activeResult.currency);
  return attainmentText
    ? `Your expected revenue covers ${attainmentText} of your target. Modeling your full ${target} target requires approximately ${deals} deals, ${booked} booked meetings and ${prospects} contacted prospects.`
    : `Modeling your full ${target} target requires approximately ${deals} deals, ${booked} booked meetings and ${prospects} contacted prospects.`;
}

function recordToolkitActivity(
  activityType: "TOOL_ACCESSED" | "CALCULATOR_COMPLETED" | "REPORT_EXPORTED",
  metadata: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  void fetch("/api/auth/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      toolId: TOOL_ID,
      activityType,
      metadata,
    }),
    keepalive: true,
  }).catch(() => {
    // Non-blocking activity logging
  });
}

export interface CalculatorWorkspaceProps {
  userProfile?: AuthenticatedProfilePrefill | null;
}

/**
 * Top-level JAS Funnel workspace matching Stitch `02-calculator`
 * (`desktop_1440px.html` & `mobile_390px.html`).
 */
export function CalculatorWorkspace({ userProfile = null }: CalculatorWorkspaceProps) {
  const router = useRouter();
  const {
    input,
    updateInput,
    markFieldTouched,
    exampleState,
    isRestoredFromStorage,
    readiness,
    analysis,
    mode,
    setMode,
    saveLocallyEnabled,
    setSaveLocallyEnabled,
    clearStoredData,
    loadExample,
    resetCalculator,
    getDiagnosticHandoff,
  } = useCalculator({
    storageNamespace: userProfile?.userId,
  });

  const { baselineResult, scenarioResults, resetScenarios, previewScenario } = useScenarios(input);

  const {
    preferences,
    setShowLabels,
    setShowConversions,
    emitVisualizationChanged,
    emitScenarioComparisonViewed,
  } = useVisualization(analysis, scenarioResults);

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("overview");
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hasTrackedStartRef = useRef<boolean>(false);
  const hasTrackedCompletedActivityRef = useRef<boolean>(false);
  const economicsAccordionRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    void trackToolEvent({
      toolId: TOOL_ID,
      eventName: "tool_viewed",
      metadata: {
        sourceRoute: "/funnel",
        reportingPeriod: input.planningPeriod,
        currency: input.currency,
        mode: input.mode,
      },
    });
    if (userProfile) {
      recordToolkitActivity("TOOL_ACCESSED", {
        sourceRoute: "/funnel",
        reportingPeriod: input.planningPeriod,
        currency: input.currency,
        mode: input.mode,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      userProfile &&
      !hasTrackedCompletedActivityRef.current &&
      readiness.stage === "complete" &&
      exampleState !== "illustrative"
    ) {
      hasTrackedCompletedActivityRef.current = true;
      recordToolkitActivity("CALCULATOR_COMPLETED", {
        reportingPeriod: input.planningPeriod,
        currency: input.currency,
        mode: input.mode,
      });
    }
  }, [
    exampleState,
    input.currency,
    input.mode,
    input.planningPeriod,
    readiness.stage,
    userProfile,
  ]);

  const revenueProgressDataset = useMemo(() => buildRevenueProgressData(analysis), [analysis]);

  const activeResult = mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  }

  function handleFieldChanged(fieldName: string) {
    markFieldTouched(fieldName);
    if (!hasTrackedStartRef.current) {
      hasTrackedStartRef.current = true;
      void trackToolEvent({
        toolId: TOOL_ID,
        eventName: "calculator_started",
        metadata: {
          changedField: fieldName,
          reportingPeriod: input.planningPeriod,
          currency: input.currency,
          mode: input.mode,
        },
      });
    }
  }

  function handleLoadExample() {
    loadExample();
    showToast("Illustrative example ($100k target / $40k expected / $10k deal) loaded.");
  }

  function handleReset() {
    resetCalculator();
    resetScenarios();
    showToast("Calculator reset to neutral initial state.");
  }

  async function handleCopyReport() {
    if (readiness.stage !== "complete") {
      showToast("Complete your sales assumptions (or try an example) before exporting a plan.");
      return;
    }
    const text = formatSalesPlanText(analysis, input, {
      isIllustrativeExample: exampleState === "illustrative",
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast("Sales plan summary copied to clipboard.");
      void trackToolEvent({
        toolId: TOOL_ID,
        eventName: "report_exported",
        metadata: {
          exportType: "copy",
          reportingPeriod: input.planningPeriod,
          currency: input.currency,
          mode: input.mode,
        },
      });
      if (userProfile) {
        recordToolkitActivity("REPORT_EXPORTED", {
          exportType: "copy",
          reportingPeriod: input.planningPeriod,
          currency: input.currency,
          mode: input.mode,
        });
      }
    } catch {
      showToast("Unable to copy automatically — please use Print / Save PDF.");
    }
  }

  function handlePrintReport() {
    if (readiness.stage !== "complete") {
      showToast("Complete your sales assumptions (or try an example) before printing a plan.");
      return;
    }
    void trackToolEvent({
      toolId: TOOL_ID,
      eventName: "report_exported",
      metadata: {
        exportType: "print",
        reportingPeriod: input.planningPeriod,
        currency: input.currency,
        mode: input.mode,
      },
    });
    if (userProfile) {
      recordToolkitActivity("REPORT_EXPORTED", {
        exportType: "print",
        reportingPeriod: input.planningPeriod,
        currency: input.currency,
        mode: input.mode,
      });
    }
    window.print();
  }

  function handleTabChange(nextTab: WorkspaceTabId) {
    setActiveTab(nextTab);
    if (nextTab === "scenarios") {
      emitScenarioComparisonViewed();
    }
  }

  function handleJumpToEconomics() {
    const details = economicsAccordionRef.current;
    if (details) {
      details.open = true;
      details.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function handleCtaRequirement() {
    const handoff = getDiagnosticHandoff();
    saveDiagnosticHandoff({
      suggestedCategories: handoff.suggestedCategories.map((c) => c.category),
      safeSummary: { ...handoff.safeSummary },
      createdAt: new Date().toISOString(),
    });
    router.push("/requirements");
  }

  return (
    <>
      <div className="print:hidden">
        {/* Compact Calculator Page Header */}
        <section className="bg-white border-b border-[#D5D6E0] py-6">
          <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[#6E707D] mb-2">
              <Link href="/" className="text-[14px] hover:text-[#1F3B8F]">
                JAS Tools
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-[14px]">Sales &amp; Growth</span>
              <span aria-hidden="true">/</span>
              <span className="font-sans text-[13px] font-bold text-[#1A1B21]">JAS Funnel</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h1 className="font-display text-[32px] lg:text-[40px] leading-[38px] lg:leading-[46px] font-bold tracking-[-0.5px] text-[#1F3B8F]">
                    JAS Funnel
                  </h1>
                  <span className="font-display text-[18px] font-bold text-[#444651]">
                    Sales Funnel &amp; Revenue Gap Calculator
                  </span>
                  <span className="px-2.5 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold">
                    Know your gap. Plan your growth.
                  </span>
                </div>
                <p className="text-[16px] leading-[24px] text-[#444651] max-w-2xl">
                  Understand the prospects, meetings, qualified opportunities and deals your
                  business needs to achieve its revenue goals.
                </p>
                <ul className="flex flex-wrap items-center gap-4 pt-1 text-[#444651]">
                  <li className="inline-flex items-center gap-1.5 text-[14px]">
                    <CheckCircle2 className="w-4 h-4 text-[#1F3B8F]" aria-hidden="true" />
                    <span>Free to use.</span>
                  </li>
                  <li className="inline-flex items-center gap-1.5 text-[14px]">
                    <CheckCircle2 className="w-4 h-4 text-[#1F3B8F]" aria-hidden="true" />
                    <span>Free JAS account.</span>
                  </li>
                  <li className="inline-flex items-center gap-1.5 text-[14px]">
                    <Lock className="w-4 h-4 text-[#1F3B8F]" aria-hidden="true" />
                    <span>Browser-side calculations.</span>
                  </li>
                </ul>
              </div>

              {/* Header Actions */}
              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[8px] bg-white border border-[#D5D6E0] font-sans text-[13px] font-bold text-[#1A1B21] hover:bg-[#F4F3F8]"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadExample}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6]"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Try an example</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[8px] bg-white border border-[#D5D6E0] font-sans text-[13px] font-bold text-[#1A1B21] hover:bg-[#F4F3F8]"
                >
                  <Settings className="w-4 h-4" aria-hidden="true" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  disabled={readiness.stage !== "complete"}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[13px] font-bold hover:bg-[#002374] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ClipboardCopy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy report</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
                  disabled={readiness.stage !== "complete"}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[8px] bg-white border border-[#D5D6E0] font-sans text-[13px] font-bold text-[#1F3B8F] hover:bg-[#F4F3F8] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Responsive Workspace (2-col on lg, 3-col with sticky Quick Enquiry sidebar on xl+) */}
        <section className="py-8 border-b border-[#D5D6E0]">
          <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)_296px] 2xl:grid-cols-[360px_minmax(0,1fr)_316px] items-start gap-6">
              <div className="w-full lg:col-start-1 lg:row-start-1 lg:row-span-3 xl:row-span-2">
                <CalculatorInputPanel
                  input={input}
                  isExampleActive={exampleState !== "none"}
                  exampleState={exampleState}
                  isRestoredFromStorage={isRestoredFromStorage}
                  onUpdateInput={updateInput}
                  onFieldChanged={handleFieldChanged}
                  economicsAccordionRef={economicsAccordionRef}
                />
              </div>

              {/* Central Analytical Workspace */}
              <div className="min-w-0 w-full flex flex-col gap-6 lg:col-start-2 lg:row-start-1">
                <KpiSummaryCards
                  analysis={analysis}
                  mode={mode}
                  onModeChange={(nextMode) => setMode(nextMode)}
                  readiness={readiness}
                />

                {/* 5-Tab Results Workspace */}
                <div className="rounded-[12px] bg-white border border-[#D5D6E0] overflow-hidden">
                  <div
                    className="px-4 sm:px-5 border-b border-[#D5D6E0] flex flex-wrap items-center gap-x-4 2xl:gap-x-6 gap-y-1"
                    role="tablist"
                    aria-label="Analytical views"
                  >
                    {WORKSPACE_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const selected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          aria-controls={`panel-${tab.id}`}
                          id={`tab-${tab.id}`}
                          onClick={() => handleTabChange(tab.id)}
                          className={`inline-flex items-center gap-1.5 min-h-[46px] px-1 border-b-2 font-sans text-[13px] 2xl:text-[14px] font-bold whitespace-nowrap transition-colors ${
                            selected
                              ? "border-[#1F3B8F] text-[#1F3B8F]"
                              : "border-transparent text-[#444651] hover:text-[#1F3B8F]"
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab 1: Overview */}
                  {activeTab === "overview" ? (
                    <div
                      id="panel-overview"
                      role="tabpanel"
                      aria-labelledby="tab-overview"
                      className="p-6 flex flex-col gap-6"
                    >
                      {readiness.stage !== "complete" ? (
                        <div className="p-6 sm:p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] flex flex-col items-start gap-4">
                          <div>
                            <h3 className="font-display text-[20px] leading-[26px] font-bold text-[#1A1B21]">
                              Build your sales plan
                            </h3>
                            <p className="text-[14px] leading-[20px] text-[#444651] mt-1 max-w-2xl">
                              Enter your revenue target, average deal value and conversion
                              assumptions to calculate the sales activity your business needs.
                            </p>
                          </div>

                          {readiness.stage === "partial" ? (
                            <div className="w-full p-4 rounded-[8px] bg-white border border-[#D5D6E0] flex flex-col gap-2 text-[14px] text-[#444651]">
                              <p className="font-sans text-[12px] font-bold uppercase tracking-[0.6px] text-[#1F3B8F]">
                                Partial calculation preview
                              </p>
                              <div className="flex flex-wrap gap-x-6 gap-y-1">
                                <span>
                                  Revenue gap:{" "}
                                  <strong className="font-mono text-[#1A1B21]">
                                    {formatCurrency(
                                      analysis.revenueSummary.revenueGap,
                                      input.currency
                                    )}
                                  </strong>
                                </span>
                                <span>
                                  Attainment:{" "}
                                  <strong className="font-mono text-[#1A1B21]">
                                    {analysis.revenueSummary.attainmentPercentage !== null
                                      ? formatPercentage(
                                          analysis.revenueSummary.attainmentPercentage,
                                          0
                                        )
                                      : "—"}
                                  </strong>
                                </span>
                                <span>
                                  Required deals:{" "}
                                  <strong className="font-mono text-[#1A1B21]">
                                    {readiness.partialDeals !== null
                                      ? formatInteger(readiness.partialDeals)
                                      : "—"}
                                  </strong>
                                </span>
                              </div>
                              {readiness.missingFields.length > 0 ? (
                                <p className="text-[13px] text-[#6E707D]">
                                  Still needed for full funnel &amp; outreach counts:{" "}
                                  {readiness.missingFields.join(", ")}.
                                </p>
                              ) : null}
                            </div>
                          ) : null}

                          <button
                            type="button"
                            onClick={handleLoadExample}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
                          >
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                            <span>Try an example calculation</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            <div className="md:col-span-5">
                              <RevenueDonutChart dataset={revenueProgressDataset} />
                            </div>

                            <div className="md:col-span-7 flex flex-col gap-3">
                              <div className="flex items-center justify-between">
                                <h3 className="font-display text-[18px] font-bold text-[#1A1B21]">
                                  Required activity summary
                                </h3>
                                <span className="font-sans text-[12px] font-bold text-[#6E707D]">
                                  Planning estimates
                                </span>
                              </div>

                              <div className="divide-y divide-[#E5E4EC] border border-[#D5D6E0] rounded-[10px] overflow-hidden">
                                <div className="px-4 py-2.5 flex items-center justify-between">
                                  <span className="text-[15px] text-[#444651]">
                                    Prospects required
                                  </span>
                                  <span className="font-mono text-[15px] font-bold text-[#1F3B8F] tabular-nums">
                                    {activeResult.status === "VALID"
                                      ? formatInteger(activeResult.requiredFunnel.prospects)
                                      : "—"}
                                  </span>
                                </div>
                                <div className="px-4 py-2.5 flex items-center justify-between">
                                  <span className="text-[15px] text-[#444651]">
                                    Booked meetings required
                                  </span>
                                  <span className="font-mono text-[15px] font-bold text-[#1F3B8F] tabular-nums">
                                    {activeResult.status === "VALID"
                                      ? formatInteger(activeResult.requiredFunnel.bookedMeetings)
                                      : "—"}
                                  </span>
                                </div>
                                <div className="px-4 py-2.5 flex items-center justify-between">
                                  <span className="text-[15px] text-[#444651]">
                                    Attended meetings required
                                  </span>
                                  <span className="font-mono text-[15px] font-bold text-[#1F3B8F] tabular-nums">
                                    {activeResult.status === "VALID"
                                      ? formatInteger(activeResult.requiredFunnel.attendedMeetings)
                                      : "—"}
                                  </span>
                                </div>
                                <div className="px-4 py-2.5 flex items-center justify-between">
                                  <span className="text-[15px] text-[#444651]">
                                    Qualified opportunities required
                                  </span>
                                  <span className="font-mono text-[15px] font-bold text-[#1F3B8F] tabular-nums">
                                    {activeResult.status === "VALID"
                                      ? formatInteger(
                                          activeResult.requiredFunnel.qualifiedOpportunities
                                        )
                                      : "—"}
                                  </span>
                                </div>
                                <div className="px-4 py-2.5 flex items-center justify-between bg-[#F2F8F1]">
                                  <span className="font-sans text-[15px] font-bold text-[#2C4A2B]">
                                    Closed deals required
                                  </span>
                                  <span className="font-mono text-[15px] font-bold text-[#2C4A2B] tabular-nums">
                                    {activeResult.status === "VALID"
                                      ? formatInteger(activeResult.requiredFunnel.wonDeals)
                                      : "—"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex items-start gap-3">
                              <Lightbulb
                                className="w-5 h-5 text-[#1F3B8F] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <div>
                                <p className="font-sans text-[13px] font-bold text-[#1A1B21] mb-1">
                                  Key insight
                                </p>
                                <p className="text-[14px] leading-[20px] text-[#444651]">
                                  {buildOverviewInsightText(analysis, activeResult, mode)}
                                </p>
                              </div>
                            </div>

                            <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex items-start gap-3">
                              <Clock
                                className="w-5 h-5 text-[#6E707D] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <div>
                                <p className="font-sans text-[13px] font-bold text-[#1A1B21] mb-1">
                                  Sales-cycle timing note
                                </p>
                                <p className="text-[14px] leading-[20px] text-[#444651]">
                                  {analysis.salesCycle.status === "AVAILABLE" &&
                                  analysis.salesCycle.salesCycleDays !== null
                                    ? (analysis.salesCycle.warning ??
                                      `With a ${analysis.salesCycle.salesCycleDays}-day average sales cycle in a ${input.planningPeriod} period (${analysis.salesCycle.planningHorizonDays} days), newly sourced prospects later in the period may close in the next period.`)
                                    : "Supply an optional average sales cycle (days) to evaluate pipeline closing timing against your reporting period."}
                                </p>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : null}

                  {/* Tab 2: Funnel Visualizations */}
                  {activeTab === "funnel" ? (
                    <div
                      id="panel-funnel"
                      role="tabpanel"
                      aria-labelledby="tab-funnel"
                      className="p-6"
                    >
                      <VisualizationWorkspace
                        analysis={analysis}
                        mode={mode}
                        showLabels={preferences.showLabels}
                        showConversions={preferences.showConversions}
                        showComparison={preferences.showComparison}
                        onToggleLabels={setShowLabels}
                        onToggleConversions={setShowConversions}
                        onVisualizationChanged={(vizId, chartType) =>
                          emitVisualizationChanged(vizId, chartType, "REQUIRED_FUNNEL")
                        }
                        readiness={readiness}
                        onTryExample={handleLoadExample}
                      />
                    </div>
                  ) : null}

                  {/* Tab 3: Scenarios & Sensitivity */}
                  {activeTab === "scenarios" ? (
                    <div
                      id="panel-scenarios"
                      role="tabpanel"
                      aria-labelledby="tab-scenarios"
                      className="p-6"
                    >
                      <ScenarioSimulatorPanel
                        input={input}
                        baselineResult={baselineResult}
                        previewScenario={previewScenario}
                        readiness={readiness}
                        onTryExample={handleLoadExample}
                        onScenarioChanged={(scenarioType) => {
                          void trackToolEvent({
                            toolId: TOOL_ID,
                            eventName: "scenario_changed",
                            metadata: {
                              reportingPeriod: input.planningPeriod,
                              currency: input.currency,
                              mode: input.mode,
                              changedField: scenarioType,
                            },
                          });
                        }}
                      />
                    </div>
                  ) : null}

                  {/* Tab 4: Economics & Capacity */}
                  {activeTab === "economics" ? (
                    <div
                      id="panel-economics"
                      role="tabpanel"
                      aria-labelledby="tab-economics"
                      className="p-6"
                    >
                      <EconomicsCapacityPanel
                        economics={analysis.economics}
                        capacity={analysis.capacity}
                        onJumpToEconomics={handleJumpToEconomics}
                      />
                    </div>
                  ) : null}

                  {/* Tab 5: Action Plan & Diagnostics */}
                  {activeTab === "action-plan" ? (
                    <div
                      id="panel-action-plan"
                      role="tabpanel"
                      aria-labelledby="tab-action-plan"
                      className="p-6"
                    >
                      <DiagnosticsActionPlanPanel
                        diagnostics={analysis.diagnostics}
                        actionPlan={analysis.actionPlan}
                        getDiagnosticHandoff={getDiagnosticHandoff}
                        readiness={readiness}
                        onTryExample={handleLoadExample}
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Quick Business Enquiry (right sidebar on xl+, below 5-tab results on < xl) */}
              <div className="w-full min-w-0 lg:col-start-2 lg:row-start-2 xl:col-start-3 xl:row-start-1 xl:row-span-2 xl:sticky xl:top-6">
                <QuickEnquirySidebar
                  getDiagnosticHandoff={getDiagnosticHandoff}
                  bookedMeetings={activeResult.requiredFunnel.bookedMeetings}
                  calculationStatus={activeResult.status}
                  mode={mode}
                  hasCompleteCalculation={readiness.stage === "complete"}
                  exampleState={exampleState}
                  userProfile={userProfile}
                />
              </div>

              {/* Commercial CTA, Research & Community Cards */}
              <div className="min-w-0 w-full flex flex-col gap-6 lg:col-start-2 lg:row-start-3 xl:col-start-2 xl:row-start-2">
                {/* Persistent Commercial CTA Panel */}
                <div className="p-7 rounded-[12px] bg-[#1F3B8F] text-white flex flex-col md:flex-row md:items-center justify-between gap-6 no-print">
                  <div className="flex flex-col gap-1.5 max-w-xl">
                    <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#D8ECD6]">
                      FROM INSIGHT TO ACTION
                    </span>
                    <h3 className="font-display text-[24px] leading-[30px] font-semibold text-white">
                      Turn your sales plan into action.
                    </h3>
                    <p className="text-[15px] leading-[22px] text-[#D8ECD6]">
                      Need help generating qualified meetings, acquiring customers or finding
                      relevant business partners? Tell JAS what your business needs.
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2.5 py-0.5 rounded-[4px] bg-[#002374] font-sans text-[12px] font-bold text-[#D8ECD6]">
                        Customer acquisition
                      </span>
                      <span className="px-2.5 py-0.5 rounded-[4px] bg-[#002374] font-sans text-[12px] font-bold text-[#D8ECD6]">
                        Qualified meeting generation
                      </span>
                      <span className="px-2.5 py-0.5 rounded-[4px] bg-[#002374] font-sans text-[12px] font-bold text-[#D8ECD6]">
                        Sales consulting
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCtaRequirement}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[14px] font-bold hover:bg-white transition-colors"
                    >
                      <span>Submit your business requirement</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <a
                      href="https://www.jasconnect.co.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[36px] font-sans text-[13px] font-bold text-white underline underline-offset-4"
                    >
                      <span>Learn how JAS Connect works</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* Voluntary Banded Research Contribution */}
                <ResearchContributionCard input={input} analysis={analysis} />

                {/* Community Invitation */}
                <div className="p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
                  <div>
                    <h3 className="font-display text-[18px] font-bold text-[#2C4A2B]">
                      Grow with the JAS network
                    </h3>
                    <p className="text-[14px] text-[#444651]">
                      Connect with founders in JAS Community or explore how JAS Tools supports B2B
                      commercial teams.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href="https://www.jasconnect.co.in/community"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        void trackToolEvent({
                          toolId: TOOL_ID,
                          eventName: "community_link_clicked",
                          metadata: { sourceRoute: "/funnel" },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-white border border-[#D5D6E0] font-sans text-[13px] font-bold text-[#1F3B8F] hover:bg-[#F4F3F8]"
                    >
                      <span>Explore JAS Community</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <Link
                      href="/about"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[13px] font-bold hover:bg-[#002374]"
                    >
                      <span>About JAS Tools</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Educational Content & FAQs */}
        <section className="py-12 bg-white">
          <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-8">
              <h2 className="font-display text-[28px] lg:text-[36px] leading-[34px] lg:leading-[42px] font-semibold text-[#1A1B21] mb-3">
                How the sales funnel calculator works
              </h2>
              <p className="text-[16px] leading-[24px] text-[#444651]">
                JAS Funnel works backward from your revenue gap and average deal value to determine
                required closed deals, then divides by each stage conversion rate (win rate,
                qualification rate, attendance rate, and contact-to-booking rate).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <details className="p-4 rounded-[10px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <summary className="font-sans text-[15px] font-bold text-[#1A1B21] cursor-pointer">
                  What is a sales funnel gap?
                </summary>
                <p className="mt-2 text-[14px] leading-[20px] text-[#444651]">
                  It is the difference between your target revenue for the period and the revenue
                  you already expect to close from current pipeline.
                </p>
              </details>
              <details className="p-4 rounded-[10px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <summary className="font-sans text-[15px] font-bold text-[#1A1B21] cursor-pointer">
                  Does JAS store my calculator information?
                </summary>
                <p className="mt-2 text-[14px] leading-[20px] text-[#444651]">
                  No. All calculations run locally in your browser by default unless you explicitly
                  choose to submit a requirement or contribute broad metric bands.
                </p>
              </details>
              <details className="p-4 rounded-[10px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <summary className="font-sans text-[15px] font-bold text-[#1A1B21] cursor-pointer">
                  What is the difference between total target and remaining gap?
                </summary>
                <p className="mt-2 text-[14px] leading-[20px] text-[#444651]">
                  Remaining gap calculates only the additional pipeline needed beyond expected
                  revenue, whereas total target models the entire revenue goal from scratch.
                </p>
              </details>
              <details className="p-4 rounded-[10px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <summary className="font-sans text-[15px] font-bold text-[#1A1B21] cursor-pointer">
                  Can I export my sales plan for free?
                </summary>
                <p className="mt-2 text-[14px] leading-[20px] text-[#444651]">
                  Yes. You can copy your sales plan summary or print / save as PDF without
                  registration or payment.
                </p>
              </details>
            </div>
          </div>
        </section>

        <SettingsDrawer
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          saveLocallyEnabled={saveLocallyEnabled}
          onToggleSaveLocally={setSaveLocallyEnabled}
          onClearStoredData={() => {
            clearStoredData();
            showToast("Stored device data cleared.");
          }}
        />

        {toastMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-[8px] bg-[#002374] text-white shadow-lg font-sans text-[13px] font-bold flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        ) : null}
      </div>

      <PrintableReportView
        input={input}
        analysis={analysis}
        isIllustrativeExample={exampleState === "illustrative"}
        isIncomplete={readiness.stage !== "complete"}
      />
    </>
  );
}
