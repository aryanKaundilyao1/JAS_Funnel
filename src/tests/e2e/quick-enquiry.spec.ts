import { expect, test } from "@playwright/test";

test.describe("JAS Funnel Independent QA: Calculator, Quick Enquiry, Handoff, Responsive & Privacy", () => {
  test("1. Case A (default /funnel) & Case B (mutated inputs) in Incremental Gap and Total Target modes", async ({
    page,
  }) => {
    await page.goto("/funnel");
    await expect(page.getByRole("heading", { name: "JAS Funnel" })).toBeVisible();

    const modeGroup = page.getByRole("group", { name: "Planning mode" });
    const overviewPanel = page.locator("#panel-overview");

    // Case A: default /funnel (Incremental Gap mode)
    await expect(modeGroup.getByRole("button", { name: "Remaining revenue gap" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$60,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("1,500")).toBeVisible();
    await expect(overviewPanel.getByText("150", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("120", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("30", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("6", { exact: true })).toBeVisible();

    // Case A: toggle to Total Target mode
    await modeGroup.getByRole("button", { name: "Total revenue target" }).click();
    await expect(overviewPanel.getByText("$100,000", { exact: true })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$500,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("2,500")).toBeVisible();
    await expect(overviewPanel.getByText("250", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("200", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("50", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("10", { exact: true })).toBeVisible();

    // Switch back to Incremental Gap mode for Case B
    await modeGroup.getByRole("button", { name: "Remaining revenue gap" }).click();

    // Case B: mutate inputs in browser
    await page.locator("#input-target-rev").fill("150000");
    await page.locator("#input-expected-rev").fill("30000");
    await page.locator("#input-deal-value").fill("15000");
    await page.locator("#rate-booking-num").fill("25");
    await page.locator("#rate-attendance-num").fill("80");
    await page.locator("#rate-qualification-num").fill("50");
    await page.locator("#rate-win-num").fill("20");

    // Case B: Incremental Gap mode -> Gap 120,000, Deals 8, Opps 40, Attended 80, Booked 100, Prospects 400
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$120,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("400", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("100", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("80", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("40", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("8", { exact: true })).toBeVisible();

    // Case B: Total Target mode -> 150,000, Deals 10, Opps 50, Attended 100, Booked 125, Prospects 500
    await modeGroup.getByRole("button", { name: "Total revenue target" }).click();
    await expect(overviewPanel.getByText("$150,000", { exact: true })).toBeVisible();
    await expect(page.getByRole("paragraph").filter({ hasText: /^\$750,000$/ })).toBeVisible();
    await expect(overviewPanel.getByText("500", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("125", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("100", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("50", { exact: true })).toBeVisible();
    await expect(overviewPanel.getByText("10", { exact: true })).toBeVisible();
  });

  test("2. Tabs, 5 chart views, dynamic scenario simulator, Copy report & Print", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Stub window.print so clicking Print / PDF doesn't block in headless mode
    await page.addInitScript(() => {
      (window as unknown as { __printCalls: number }).__printCalls = 0;
      window.print = () => {
        (window as unknown as { __printCalls: number }).__printCalls += 1;
      };
    });

    await page.goto("/funnel");
    const tablist = page.getByRole("tablist", { name: "Analytical views" });

    // 5 chart views on Funnel tab
    await tablist.getByRole("tab", { name: "Funnel" }).click();
    await expect(page.locator("#panel-funnel")).toBeVisible();

    const chartSelector = page.getByRole("group", { name: "Chart type selector" });
    await chartSelector.getByRole("button", { name: "Funnel" }).click();
    await expect(page.getByRole("region", { name: "Required sales funnel chart" })).toBeVisible();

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

    // Scenarios tab & dynamic update
    await tablist.getByRole("tab", { name: "Scenarios" }).click();
    const scenariosPanel = page.locator("#panel-scenarios");
    await expect(scenariosPanel).toBeVisible();
    const prospectsRow = scenariosPanel.locator("tbody tr", { hasText: "Required prospects" });
    await expect(prospectsRow).toContainText("1,500");

    await scenariosPanel.locator("#scenario-preset").selectOption("IMPROVED_CONVERSION");
    await expect(prospectsRow).toContainText("940");
    await expect(prospectsRow).toContainText("-560 (-37.3%)");

    // Economics & Action Plan & back to Overview
    await tablist.getByRole("tab", { name: "Economics" }).click();
    await expect(page.locator("#panel-economics")).toBeVisible();

    await tablist.getByRole("tab", { name: "Action Plan" }).click();
    await expect(page.locator("#panel-action-plan")).toBeVisible();

    await tablist.getByRole("tab", { name: "Overview" }).click();
    await expect(page.locator("#panel-overview")).toBeVisible();

    // Copy report & Print / PDF buttons exist and trigger without errors
    const copyButton = page.getByRole("button", { name: "Copy report" });
    const printButton = page.getByRole("button", { name: "Print / PDF" });
    await expect(copyButton).toBeVisible();
    await expect(printButton).toBeVisible();

    await copyButton.click();
    await printButton.click();

    const printCalls = await page.evaluate(
      () => (window as unknown as { __printCalls: number }).__printCalls
    );
    expect(printCalls).toBe(1);
    expect(pageErrors).toEqual([]);
  });

  test("3. Quick Business Enquiry -> PostgreSQL (optional note, real referenceCode, no fake confirmation)", async ({
    page,
  }) => {
    const testEmail = `e2e-quick-${Date.now()}@example.com`;
    await page.goto("/funnel");

    const quickSection = page.getByRole("region", { name: "Need help hitting this target?" });
    await expect(quickSection).toBeVisible();

    // Ensure no confirmation banner before submitting
    await expect(quickSection.getByText("Enquiry received")).toHaveCount(0);

    // Verify diagnostic attachment is unchecked by default
    await expect(page.locator("#quick-attach-diagnostic")).not.toBeChecked();

    // Fill required fields, leave optional note empty
    await page.locator("#quick-full-name").fill("E2E Quick Tester");
    await page.locator("#quick-email").fill(testEmail);
    await page.locator("#quick-company").fill("E2E Quick Corp");
    await page.locator("#quick-category").selectOption("Qualified meeting generation");
    await expect(page.locator("#quick-note")).toHaveValue("");

    // Check required contact consent
    await page.locator("#quick-contact-consent").check();

    // Intercept POST /api/requirements and submit
    const responsePromise = page.waitForResponse(
      (res) => res.url().includes("/api/requirements") && res.request().method() === "POST"
    );
    await quickSection.getByRole("button", { name: "Send quick enquiry" }).click();

    const response = await responsePromise;
    expect(response.status()).toBe(201);
    const body = (await response.json()) as {
      ok: boolean;
      data: {
        referenceCode?: string;
        status?: string;
      };
    };
    expect(body.ok).toBe(true);
    expect(body.data.referenceCode).toMatch(/^REQ-\d{4}-[A-Z0-9]+$/);

    // Inline confirmation displays the exact server-returned referenceCode
    await expect(quickSection.getByText("Enquiry received")).toBeVisible();
    await expect(quickSection.getByText(body.data.referenceCode!)).toBeVisible();
  });

  test("4. Quick -> Detailed Handoff to /requirements prefills partial fields", async ({
    page,
  }) => {
    await page.goto("/funnel");

    await page.locator("#quick-full-name").fill("Handoff Tester");
    await page.locator("#quick-email").fill("e2e-handoff@example.com");
    await page.locator("#quick-company").fill("Handoff Co");
    await page.locator("#quick-category").selectOption("Lead generation");
    await page.locator("#quick-note").fill("Need qualified B2B meetings in Q2.");

    await page.getByRole("button", { name: "Have a detailed requirement? Submit here." }).click();
    await page.waitForURL("**/requirements");

    // Step 1: category & description prefilled
    await expect(page.locator("#req-desc")).toHaveValue("Need qualified B2B meetings in Q2.");

    // Advance to Step 2: business details prefilled
    await page.getByRole("button", { name: "Continue to business details" }).click();
    await expect(page.locator("#biz-name")).toHaveValue("Handoff Tester");
    await expect(page.locator("#biz-email")).toHaveValue("e2e-handoff@example.com");
    await expect(page.locator("#biz-company")).toHaveValue("Handoff Co");
  });

  test("5. Responsive overflow check (375px & 1440px) and /api/events (/api/analytics) privacy check", async ({
    page,
  }) => {
    const analyticsPayloads: string[] = [];
    page.on("request", (request) => {
      if (
        (request.url().includes("/api/events") || request.url().includes("/api/analytics")) &&
        request.method() === "POST"
      ) {
        analyticsPayloads.push(request.postData() ?? "");
      }
    });

    // Desktop 1440px overflow check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/funnel");
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(desktopOverflow).toBe(true);

    // Mobile 375px overflow check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/funnel");
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    expect(mobileOverflow).toBe(true);

    // Mutate calculator inputs + type in Quick Enquiry to trigger analytics events
    await page.locator("#input-target-rev").fill("150000");
    await page.locator("#input-expected-rev").fill("30000");
    await page.locator("#input-deal-value").fill("15000");
    await page.locator("#quick-full-name").fill("Privacy Check User");
    await page.locator("#quick-email").fill("e2e-privacy@example.com");
    await page.locator("#quick-company").fill("Privacy Check Ltd");

    // Switch tab to trigger tab_changed analytics event
    await page
      .getByRole("tablist", { name: "Analytical views" })
      .getByRole("tab", { name: "Scenarios" })
      .click();

    // Give fire-and-forget analytics requests a brief moment to dispatch
    await page.waitForTimeout(300);

    expect(analyticsPayloads.length).toBeGreaterThan(0);
    for (const payload of analyticsPayloads) {
      expect(payload).not.toContain("e2e-privacy@example.com");
      expect(payload).not.toContain("Privacy Check User");
      expect(payload).not.toContain("Privacy Check Ltd");
      expect(payload).not.toContain("150000");
      expect(payload).not.toContain("30000");
      expect(payload).not.toContain("15000");
      expect(payload).not.toContain("fullName");
      expect(payload).not.toContain("companyName");
      expect(payload).not.toContain("email");
    }
  });
});
