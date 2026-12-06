import { expect, test } from "@playwright/test";
import {
  buildE2eEmail,
  cleanupE2eUsers,
  createAuthenticatedStorageState,
  type PlaywrightStorageState,
} from "./helpers/auth";

test.describe("JAS Funnel Calculator E2E", () => {
  let authState: PlaywrightStorageState;

  test.beforeAll(async ({ browser }) => {
    const res = await createAuthenticatedStorageState(browser, {
      email: buildE2eEmail("calc"),
    });
    authState = res.storageState;
  });

  test.beforeEach(async ({ context }) => {
    await context.addCookies(authState.cookies);
  });

  test.afterAll(async () => {
    await cleanupE2eUsers();
  });

  test("1. Reference calculation in Incremental Gap and Total Target modes", async ({ page }) => {
    await page.goto("/funnel");
    await expect(page.getByRole("heading", { name: "JAS Funnel" })).toBeVisible();

    // Click "Try an example" to ensure reference inputs ($100k target, $40k expected, $10k deal, 10/80/25/20%)
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    await expect(page.locator("#input-target-rev")).toHaveValue("100,000");
    await expect(page.locator("#input-expected-rev")).toHaveValue("40,000");
    await expect(page.locator("#input-deal-value")).toHaveValue("10,000");
    await expect(page.locator("#rate-booking-num")).toHaveValue("10");
    await expect(page.locator("#rate-attendance-num")).toHaveValue("80");
    await expect(page.locator("#rate-qualification-num")).toHaveValue("25");
    await expect(page.locator("#rate-win-num")).toHaveValue("20");

    // Verify Incremental Gap mode (default)
    const modeGroup = page.getByRole("group", { name: "Planning mode" });
    await expect(modeGroup.getByRole("button", { name: "Remaining revenue gap" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await expect(page.getByRole("paragraph").filter({ hasText: /^\$60,000$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^40%$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$300,000$/ })).toBeVisible();

    const overviewPanel = page.locator("#panel-overview");
    await expect(overviewPanel.getByText("1,500", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("150", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("120", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("30", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("6", { exact: true })).toBeVisible();

    // Toggle to Total Target mode
    await modeGroup.getByRole("button", { name: "Total revenue target" }).click();
    await expect(modeGroup.getByRole("button", { name: "Total revenue target" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await expect(page.getByRole("paragraph").filter({ hasText: /^\$500,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("2,500", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("250", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("200", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("50", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("10", { exact: true })).toBeVisible();
  });

  test("2. All 5 tabs and 5 chart views preserve inputs", async ({ page }) => {
    await page.goto("/funnel");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    const tablist = page.getByRole("tablist", { name: "Analytical views" });
    await expect(tablist.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    // Switch to Funnel tab and cycle through all 5 chart views
    await tablist.getByRole("tab", { name: "Funnel" }).click();
    await expect(page.locator("#panel-funnel")).toBeVisible();

    const chartSelector = page.getByRole("group", { name: "Chart type selector" });

    // Funnel view
    await chartSelector.getByRole("button", { name: "Funnel" }).click();
    await expect(page.getByRole("region", { name: "Required sales funnel chart" })).toBeVisible();

    // H-Bar view
    await chartSelector.getByRole("button", { name: "H-Bar" }).click();
    await expect(page.getByRole("region", { name: "Pipeline stage bar chart" })).toBeVisible();

    // V-Bar view
    await chartSelector.getByRole("button", { name: "V-Bar" }).click();
    await expect(page.getByRole("region", { name: "Pipeline stage bar chart" })).toBeVisible();

    // Pictorial view (verify scale disclosure)
    await chartSelector.getByRole("button", { name: "Pictorial" }).click();
    const pictorialRegion = page.getByRole("region", {
      name: "Pictorial pipeline representation",
    });
    await expect(pictorialRegion).toBeVisible();
    await expect(pictorialRegion).toContainText(/Each icon represents \d+/i);

    // Table view (accessible data table)
    await chartSelector.getByRole("button", { name: "Table" }).click();
    const table = page.locator("#panel-funnel table");
    await expect(table).toBeVisible();
    await expect(table.locator("tbody tr")).toHaveCount(5);

    // Switch through remaining tabs: Scenarios, Economics, Action Plan, and back to Overview
    await tablist.getByRole("tab", { name: "Scenarios" }).click();
    await expect(page.locator("#panel-scenarios")).toBeVisible();

    await tablist.getByRole("tab", { name: "Economics" }).click();
    await expect(page.locator("#panel-economics")).toBeVisible();

    await tablist.getByRole("tab", { name: "Action Plan" }).click();
    await expect(page.locator("#panel-action-plan")).toBeVisible();

    await tablist.getByRole("tab", { name: "Overview" }).click();
    await expect(page.locator("#panel-overview")).toBeVisible();

    // Confirm inputs are preserved across all tab/view switches
    await expect(page.locator("#input-target-rev")).toHaveValue("100,000");
    await expect(page.locator("#input-expected-rev")).toHaveValue("40,000");
    await expect(page.locator("#input-deal-value")).toHaveValue("10,000");
    await expect(page.locator("#rate-booking-num")).toHaveValue("10");
  });

  test("3. Scenario verification in Total Target mode and scenario reset", async ({ page }) => {
    await page.goto("/funnel");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    // Switch to Total Target mode
    await page
      .getByRole("group", { name: "Planning mode" })
      .getByRole("button", { name: "Total revenue target" })
      .click();

    // Open Scenarios tab
    await page
      .getByRole("tablist", { name: "Analytical views" })
      .getByRole("tab", { name: "Scenarios" })
      .click();

    const scenariosPanel = page.locator("#panel-scenarios");
    await expect(scenariosPanel).toBeVisible();

    // Select "Improved qualification (25% → 40%)"
    await scenariosPanel.locator("#scenario-preset").selectOption("IMPROVED_CONVERSION");

    // Verify scenario table rows
    const prospectsRow = scenariosPanel.locator("tbody tr", { hasText: "Required prospects" });
    await expect(prospectsRow).toContainText("1,570");

    const bookedRow = scenariosPanel.locator("tbody tr", { hasText: "Required booked meetings" });
    await expect(bookedRow).toContainText("157");
    await expect(bookedRow).toContainText("-93 (-37.2%)");

    const attendedRow = scenariosPanel.locator("tbody tr", {
      hasText: "Required attended meetings",
    });
    await expect(attendedRow).toContainText("125");

    const qualifiedRow = scenariosPanel.locator("tbody tr", {
      hasText: "Required qualified opportunities",
    });
    await expect(qualifiedRow).toContainText("50");

    const dealsRow = scenariosPanel.locator("tbody tr", { hasText: "Required deals" });
    await expect(dealsRow).toContainText("10");

    // Reset scenario and verify it returns to Baseline
    await scenariosPanel.getByRole("button", { name: "Reset" }).click();
    await expect(scenariosPanel.locator("#scenario-preset")).toHaveValue("BASELINE");
    await expect(prospectsRow).toContainText("2,500");
    await expect(bookedRow).toContainText("0 (0.0%)");
  });

  test("4. Edge cases, settings/accordions, privacy, and printable report", async ({ page }) => {
    const postPayloads: Array<{ url: string; body: string | null }> = [];
    page.on("request", (request) => {
      if (request.method() === "POST") {
        postPayloads.push({
          url: request.url(),
          body: request.postData(),
        });
      }
    });

    await page.goto("/funnel");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    // Edge case 1: Zero deal value -> #deal-value-error, no NaN/Infinity
    await page.locator("#input-deal-value").fill("0");
    await expect(page.locator("#deal-value-error")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/NaN|Infinity/);

    // Restore deal value
    await page.locator("#input-deal-value").fill("10000");
    await expect(page.locator("#deal-value-error")).toBeHidden();

    // Edge case 2: Zero conversion rate -> #impossible-warning, no NaN/Infinity
    await page.locator("#rate-booking-num").fill("0");
    await expect(page.locator("#impossible-warning")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/NaN|Infinity/);

    // Restore conversion rate
    await page.locator("#rate-booking-num").fill("10");
    await expect(page.locator("#impossible-warning")).toBeHidden();

    // Edge case 3: Zero revenue target -> 0 activity, no NaN/Infinity
    await page.locator("#input-target-rev").fill("0");
    await page.locator("#input-expected-rev").fill("0");
    const overviewPanel = page.locator("#panel-overview");
    await expect(overviewPanel.getByText("0", { exact: true }).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/NaN|Infinity/);

    // Reset restores clean initial state ("0"), then Try an example loads "100,000"
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator("#input-target-rev")).toHaveValue("0");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    await expect(page.locator("#input-target-rev")).toHaveValue("100,000");

    // Open Settings drawer, toggle local persistence & clear stored data
    await page.getByRole("button", { name: "Settings" }).click();
    const drawer = page.getByRole("dialog", { name: "Calculator settings" });
    await expect(drawer).toBeVisible();

    const rememberCheckbox = drawer.getByLabel("Remember inputs on this device");
    await rememberCheckbox.check();
    await expect(rememberCheckbox).toBeChecked();

    await drawer.getByRole("button", { name: "Clear stored device data" }).click();
    await expect(rememberCheckbox).not.toBeChecked();

    await drawer.getByRole("button", { name: "Done" }).click();
    await expect(drawer).toBeHidden();

    // Test Current Funnel & Economics accordions
    const currentFunnelSummary = page.locator("details summary", {
      hasText: "Current funnel performance",
    });
    await currentFunnelSummary.click();
    await expect(page.locator("#hist-prospects")).toBeVisible();
    await page.locator("#hist-prospects").fill("500");
    await expect(page.locator("#hist-prospects")).toHaveValue("500");

    const economicsAccordion = page.locator("#accordion-economics");
    await economicsAccordion.locator("summary").click();
    await expect(page.locator("#econ-spend")).toBeVisible();
    await page.locator("#econ-spend").fill("15000");
    await expect(page.locator("#econ-spend")).toHaveValue("15000");

    // Verify zero outgoing POST requests transmit targetRevenue or averageDealValue values
    for (const req of postPayloads) {
      const body = req.body ?? "";
      const parsed = JSON.parse(body) as {
        metadata?: Record<string, unknown>;
        [key: string]: unknown;
      };
      expect(Object.hasOwn(parsed, "targetRevenue")).toBe(false);
      expect(Object.hasOwn(parsed, "averageDealValue")).toBe(false);
      expect(Object.hasOwn(parsed.metadata ?? {}, "targetRevenue")).toBe(false);
      expect(Object.hasOwn(parsed.metadata ?? {}, "averageDealValue")).toBe(false);
      expect(body).not.toContain("100000");
      expect(body).not.toContain("15000");
    }

    // Verify PrintableReportView blocks empty print, then contains calculated values once example is loaded
    await page.emulateMedia({ media: "print" });
    const printableReport = page.getByRole("region", { name: "Printable sales funnel report" });
    await expect(printableReport).toBeVisible();
    await expect(printableReport).toContainText("Complete your revenue target");
    await page.emulateMedia({ media: "screen" });
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    await page.emulateMedia({ media: "print" });
    await expect(printableReport).toContainText("$100,000");
    await expect(printableReport).toContainText("$60,000");
    await expect(printableReport).toContainText("1,500");
    await expect(printableReport).toContainText("These figures are planning estimates");
  });

  test("5. Screenshot Acceptance Case, Case C, Section 23 Scenarios, Formatted Inputs, Dynamic BI & Live Export", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __copiedReportText: string }).__copiedReportText = "";
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            (window as unknown as { __copiedReportText: string }).__copiedReportText = text;
          },
        },
      });
    });

    await page.goto("/funnel");
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    const modeGroup = page.getByRole("group", { name: "Planning mode" });
    const overviewPanel = page.locator("#panel-overview");
    const tablist = page.getByRole("tablist", { name: "Analytical views" });

    // Formatted number input handling: entering "150,000" with commas works cleanly without NaN/Infinity
    await page.locator("#input-target-rev").fill("150,000");
    await page.locator("#input-target-rev").blur();
    await expect(page.locator("#input-target-rev")).toHaveValue("150,000");
    await expect(page.locator("body")).not.toContainText(/NaN|Infinity/);
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$110,000$/ })).toBeVisible();

    // 1. Screenshot Acceptance Case: 100,000 / 40,000 / 10,000 / 12% / 80% / 25% / 20%
    await page.locator("#input-target-rev").fill("100,000");
    await page.locator("#input-expected-rev").fill("40,000");
    await page.locator("#input-deal-value").fill("10,000");
    await page.locator("#rate-booking-num").fill("12");
    await page.locator("#rate-attendance-num").fill("80");
    await page.locator("#rate-qualification-num").fill("25");
    await page.locator("#rate-win-num").fill("20");
    await page.locator("#rate-win-num").blur();

    // Remaining revenue gap mode
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$60,000$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^40%$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$300,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("1,250", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("150", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("120", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("30", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("6", { exact: true })).toBeVisible();
    await expect(overviewPanel).toContainText(
      "closing the remaining $60,000 gap requires approximately 6 deals, 150 booked meetings and 1,250 contacted prospects"
    );

    // Total revenue target mode on Screenshot Acceptance Case
    await modeGroup.getByRole("button", { name: "Total revenue target" }).click();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$500,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("2,084", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("250", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("200", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("50", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("10", { exact: true })).toBeVisible();

    // Switch back to Remaining revenue gap for Section 23 Scenarios
    await modeGroup.getByRole("button", { name: "Remaining revenue gap" }).click();

    // Verify keyboard Tab navigation across /funnel tabs
    await tablist.getByRole("tab", { name: "Overview" }).focus();
    await page.keyboard.press("Tab");
    await expect(tablist.getByRole("tab", { name: "Funnel" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#panel-funnel")).toBeVisible();

    // Funnel stage explanations reflect 12.0% booking rate -> 150 booked meetings
    await expect(page.locator("#panel-funnel")).toContainText(
      "Based on your 12.0% booking rate, approximately 150 booked meetings are expected."
    );

    // Cycle all 5 chart views on Funnel tab
    const chartSelector = page.getByRole("group", { name: "Chart type selector" });
    await chartSelector.getByRole("button", { name: "H-Bar" }).click();
    await expect(page.getByRole("region", { name: "Pipeline stage bar chart" })).toBeVisible();
    await chartSelector.getByRole("button", { name: "V-Bar" }).click();
    await expect(page.getByRole("region", { name: "Pipeline stage bar chart" })).toBeVisible();
    await chartSelector.getByRole("button", { name: "Pictorial" }).click();
    await expect(
      page.getByRole("region", { name: "Pictorial pipeline representation" })
    ).toBeVisible();
    await chartSelector.getByRole("button", { name: "Table" }).click();
    await expect(page.locator("#panel-funnel table tbody tr")).toHaveCount(5);

    // Section 23 Scenario Acceptance on Screenshot Case
    await tablist.getByRole("tab", { name: "Scenarios" }).click();
    const scenariosPanel = page.locator("#panel-scenarios");
    await expect(scenariosPanel).toBeVisible();
    const prospectsRow = scenariosPanel.locator("tbody tr", { hasText: "Required prospects" });
    const bookedRow = scenariosPanel.locator("tbody tr", { hasText: "Required booked meetings" });

    // Qualification 25% -> 40% (IMPROVED_CONVERSION preset)
    await scenariosPanel.locator("#scenario-preset").selectOption("IMPROVED_CONVERSION");
    await expect(bookedRow).toContainText("94");
    await expect(prospectsRow).toContainText("784");

    // Booking 12% -> 15% (CUSTOM scenario)
    await scenariosPanel.locator("#scenario-preset").selectOption("CUSTOM");
    await scenariosPanel.locator("#custom-booking-rate").fill("15");
    await expect(prospectsRow).toContainText("1,000");
    await expect(prospectsRow).toContainText("-250 (-20.0%)");

    // Verify 0.48% overall prospect-to-win rate in live Copy report
    await page.getByRole("button", { name: "Copy report" }).click();
    const screenshotCopied = await page.evaluate(
      () => (window as unknown as { __copiedReportText: string }).__copiedReportText
    );
    expect(screenshotCopied).toContain("Overall Prospect-to-Win Rate: 0.48%");
    expect(screenshotCopied).toContain("Prospects / Accounts Contacted: 1,250");

    // 2. Case C: 87,500 / 20,000 / 12,000 / 15% / 70% / 35% / 25%
    await tablist.getByRole("tab", { name: "Overview" }).click();
    await page.locator("#input-target-rev").fill("87,500");
    await page.locator("#input-expected-rev").fill("20,000");
    await page.locator("#input-deal-value").fill("12,000");
    await page.locator("#rate-booking-num").fill("15");
    await page.locator("#rate-attendance-num").fill("70");
    await page.locator("#rate-qualification-num").fill("35");
    await page.locator("#rate-win-num").fill("25");
    await page.locator("#rate-win-num").blur();

    await expect(page.getByRole("paragraph").filter({ hasText: /^\$67,500$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$288,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("660", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("99", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("69", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("24", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("6", { exact: true })).toBeVisible();
    await expect(overviewPanel).toContainText(
      "closing the remaining $67,500 gap requires approximately 6 deals, 99 booked meetings and 660 contacted prospects"
    );

    // Dynamic Funnel stage explanation after Case C mutation
    await tablist.getByRole("tab", { name: "Funnel" }).click();
    await chartSelector.getByRole("button", { name: "Funnel" }).click();
    await expect(page.locator("#panel-funnel")).toContainText(
      "Based on your 15.0% booking rate, approximately 99 booked meetings are expected."
    );

    // Dynamic Diagnostics / Action Plan updates on Action Plan tab
    await tablist.getByRole("tab", { name: "Action Plan" }).click();
    const actionPlanPanel = page.locator("#panel-action-plan");
    await expect(actionPlanPanel).toBeVisible();
    const initialActionPlanText = await actionPlanPanel.innerText();
    await page.locator("#rate-booking-num").fill("5");
    await page.locator("#rate-booking-num").blur();
    await expect(actionPlanPanel).not.toHaveText(initialActionPlanText);
    await expect(actionPlanPanel).toContainText("1,980 contacted prospects");

    // Restore Case C booking rate (15%) and verify Copy report & PrintableReportView reflect live Case C values
    await page.locator("#rate-booking-num").fill("15");
    await page.locator("#rate-booking-num").blur();

    await page.getByRole("button", { name: "Copy report" }).click();
    const caseCCopied = await page.evaluate(
      () => (window as unknown as { __copiedReportText: string }).__copiedReportText
    );
    expect(caseCCopied).toContain("Revenue Gap: $67,500");
    expect(caseCCopied).toContain("Prospects / Accounts Contacted: 660");
    expect(caseCCopied).toContain("Nominal Qualified Pipeline Required: $288,000");

    await page.emulateMedia({ media: "print" });
    const printableReport2 = page.getByRole("region", { name: "Printable sales funnel report" });
    await expect(printableReport2).toBeVisible();
    await expect(printableReport2).toContainText("$87,500");
    await expect(printableReport2).toContainText("$67,500");
    await expect(printableReport2).toContainText("660");
    await expect(printableReport2).toContainText("$288,000");
  });

  test("6. Clean initial state, partial input, complete input, example, reset, genuine zeros & local persistence (Tests A-G)", async ({
    page,
  }) => {
    const screenshotDir =
      "/Users/aryankaundilya/.gemini/antigravity/brain/94d1d8f0-cddb-4aba-9288-a966c5b9bd78";

    // Test A: First visit in fresh context
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/funnel");

    await expect(page.locator("#input-target-rev")).toHaveValue("0");
    await expect(page.locator("#input-expected-rev")).toHaveValue("0");
    await expect(page.locator("#input-deal-value")).toHaveValue("0");
    await expect(page.locator("#rate-booking-num")).toHaveValue("0");
    await expect(page.locator("#rate-attendance-num")).toHaveValue("0");
    await expect(page.locator("#rate-qualification-num")).toHaveValue("0");
    await expect(page.locator("#rate-win-num")).toHaveValue("0");
    await expect(page.getByText("Illustrative example")).toHaveCount(0);
    await expect(page.locator("#deal-value-error")).toHaveCount(0);
    await expect(page.locator("#impossible-warning")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Build your sales plan" })).toBeVisible();
    await expect(page.locator("#quick-attach-diagnostic")).toBeDisabled();
    await expect(page.locator("#quick-attach-diagnostic")).not.toBeChecked();

    await page.screenshot({ path: `${screenshotDir}/funnel-clean-initial.png`, fullPage: false });

    // Empty states on Funnel, Scenarios, Action Plan tabs
    const tablist = page.getByRole("tablist", { name: "Analytical views" });
    await tablist.getByRole("tab", { name: "Funnel" }).click();
    await expect(
      page.getByRole("heading", { name: "Funnel visualization awaits your sales assumptions" })
    ).toBeVisible();
    await tablist.getByRole("tab", { name: "Scenarios" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Complete your baseline sales assumptions to explore improvement scenarios.",
      })
    ).toBeVisible();
    await tablist.getByRole("tab", { name: "Action Plan" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Your personalized action plan will appear once you complete your sales assumptions.",
      })
    ).toBeVisible();
    await tablist.getByRole("tab", { name: "Overview" }).click();

    // Test B: Partial input (100,000 target, 40,000 expected -> $60,000 gap, 40% attainment, downstream unavailable)
    await page.locator("#input-target-rev").fill("100000");
    await page.locator("#input-target-rev").blur();
    await page.locator("#input-expected-rev").fill("40000");
    await page.locator("#input-expected-rev").blur();

    await expect(page.getByRole("paragraph").filter({ hasText: /^\$60,000$/ })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^40%$/ })).toBeVisible();
    await expect(page.getByText("Partial calculation preview")).toBeVisible();
    await expect(page.locator("#deal-value-error")).toHaveCount(0);

    await page.screenshot({ path: `${screenshotDir}/funnel-clean-partial.png`, fullPage: false });

    // Test C: Complete calculation (10k deal, 10%, 80%, 25%, 20% -> 6 deals, 30 opps, 120 attended, 150 booked, 1,500 prospects)
    await page.locator("#input-deal-value").fill("10000");
    await page.locator("#input-deal-value").blur();
    await page.locator("#rate-booking-num").fill("10");
    await page.locator("#rate-attendance-num").fill("80");
    await page.locator("#rate-qualification-num").fill("25");
    await page.locator("#rate-win-num").fill("20");
    await page.locator("#rate-win-num").blur();

    const overviewPanel = page.locator("#panel-overview");
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$300,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("1,500", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("150", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("120", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("30", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("6", { exact: true })).toBeVisible();
    await expect(page.locator("#quick-attach-diagnostic")).toBeEnabled();

    await page.screenshot({ path: `${screenshotDir}/funnel-clean-complete.png`, fullPage: false });

    // Test F: Genuine zero inputs (explicit 0 deal value -> #deal-value-error; explicit 0% booking -> #impossible-warning)
    await page.locator("#input-deal-value").fill("0");
    await page.locator("#input-deal-value").blur();
    await expect(page.locator("#deal-value-error")).toBeVisible();
    await page.locator("#input-deal-value").fill("10000");
    await page.locator("#input-deal-value").blur();
    await page.locator("#rate-booking-num").fill("0");
    await page.locator("#rate-booking-num").blur();
    await expect(page.locator("#impossible-warning")).toBeVisible();

    // Test E: Reset preserves independent Quick Enquiry inputs and restores clean initial calculator state
    await page.locator("#quick-full-name").fill("Preserved Visitor");
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator("#input-target-rev")).toHaveValue("0");
    await expect(page.locator("#rate-booking-num")).toHaveValue("0");
    await expect(page.getByRole("heading", { name: "Build your sales plan" })).toBeVisible();
    await expect(page.locator("#quick-full-name")).toHaveValue("Preserved Visitor");

    // Test D: Explicit example loading
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    await expect(page.getByText("Illustrative example").first()).toBeVisible();
    await expect(page.locator("#input-target-rev")).toHaveValue("100,000");

    // Test G: Opt-in local persistence, restoration, and clearing
    await page.getByRole("button", { name: "Reset" }).click();
    await page.locator("#input-target-rev").fill("125000");
    await page.locator("#input-target-rev").blur();
    await page.getByRole("button", { name: "Settings" }).click();
    const settingsDrawer = page.getByRole("dialog", { name: "Calculator settings" });
    await settingsDrawer.getByLabel("Remember inputs on this device").check();
    await settingsDrawer.getByRole("button", { name: "Done" }).click();
    await page.reload();
    await expect(page.locator("#input-target-rev")).toHaveValue("125,000");
    await expect(page.getByText("Restored saved inputs")).toBeVisible();

    await page.getByRole("button", { name: "Settings" }).click();
    await settingsDrawer.getByRole("button", { name: "Clear stored device data" }).click();
    await settingsDrawer.getByRole("button", { name: "Done" }).click();
    await expect(page.locator("#input-target-rev")).toHaveValue("0");
    await expect(page.getByRole("heading", { name: "Build your sales plan" })).toBeVisible();
  });
});
