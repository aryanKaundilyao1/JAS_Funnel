import { expect, test } from "@playwright/test";

test.describe("JAS Funnel Calculator E2E", () => {
  test("1. Reference calculation in Incremental Gap and Total Target modes", async ({ page }) => {
    await page.goto("/funnel");
    await expect(page.getByRole("heading", { name: "JAS Funnel" })).toBeVisible();

    // Click "Load example" to ensure reference inputs ($100k target, $40k expected, $10k deal, 10/80/25/20%)
    await page.getByRole("button", { name: "Load example" }).click();

    await expect(page.locator("#input-target-rev")).toHaveValue("100000");
    await expect(page.locator("#input-expected-rev")).toHaveValue("40000");
    await expect(page.locator("#input-deal-value")).toHaveValue("10000");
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
    await expect(overviewPanel.getByText("1,500")).toBeVisible();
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
    await expect(overviewPanel.getByText("2,500")).toBeVisible();
    await expect(overviewPanel.getByText("250", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("200", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("50", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("10", { exact: true })).toBeVisible();
  });

  test("2. All 5 tabs and 5 chart views preserve inputs", async ({ page }) => {
    await page.goto("/funnel");
    await page.getByRole("button", { name: "Load example" }).click();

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
    await expect(page.locator("#input-target-rev")).toHaveValue("100000");
    await expect(page.locator("#input-expected-rev")).toHaveValue("40000");
    await expect(page.locator("#input-deal-value")).toHaveValue("10000");
    await expect(page.locator("#rate-booking-num")).toHaveValue("10");
  });

  test("3. Scenario verification in Total Target mode and scenario reset", async ({ page }) => {
    await page.goto("/funnel");
    await page.getByRole("button", { name: "Load example" }).click();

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
    await page.getByRole("button", { name: "Load example" }).click();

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

    // Restore reference example via Reset button
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator("#input-target-rev")).toHaveValue("100000");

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

    // Verify PrintableReportView contains calculated values and methodology disclaimer
    await page.emulateMedia({ media: "print" });
    const printableReport = page.getByRole("region", { name: "Printable sales funnel report" });
    await expect(printableReport).toBeVisible();
    await expect(printableReport).toContainText("$100,000");
    await expect(printableReport).toContainText("$60,000");
    await expect(printableReport).toContainText("1,500");
    await expect(printableReport).toContainText("These figures are planning estimates");
  });
});
