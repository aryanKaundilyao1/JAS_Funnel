import { expect, test } from "@playwright/test";
import {
  buildE2eEmail,
  cleanupE2eUsers,
  createAuthenticatedStorageState,
  type PlaywrightStorageState,
} from "./helpers/auth";

test.describe("Commercial Workflow, DB Persistence & Privacy QA", () => {
  let authState: PlaywrightStorageState;

  test.beforeAll(async ({ browser }) => {
    const res = await createAuthenticatedStorageState(browser, {
      email: buildE2eEmail("reqpriv"),
    });
    authState = res.storageState;
  });

  test.beforeEach(async ({ context }) => {
    await context.addCookies(authState.cookies);
  });

  test.afterAll(async () => {
    await cleanupE2eUsers();
  });

  test("1. End-to-End Browser-to-DB Journey (with Diagnostic Attachment)", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    // Visit / and click Launch calculator -> /funnel
    await page.goto("/");
    await page
      .getByRole("link", { name: /launch calculator/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/funnel$/);

    // Load reference values
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    // Switch to Funnel tab and switch chart representation
    await page.getByRole("tab", { name: /^funnel$/i }).click();
    const hbarButton = page
      .getByRole("group", { name: /chart type selector/i })
      .getByRole("button", { name: /h-bar/i });
    await hbarButton.click();
    await expect(hbarButton).toHaveAttribute("aria-pressed", "true");

    // Click contextual requirement CTA -> /requirements
    await page.getByRole("button", { name: /submit your business requirement/i }).click();
    await expect(page).toHaveURL(/\/requirements$/);

    // Verify no raw financial figures in URL query string
    const reqUrl = new URL(page.url());
    expect(reqUrl.search).toBe("");
    expect(page.url()).not.toMatch(/100000|40000|10000|targetRevenue/i);

    // Step 1: select category and enter synthetic description >= 10 chars
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await page.getByRole("radio", { name: /lead generation/i }).click();
    await page
      .locator("#req-desc")
      .fill("Synthetic E2E diagnostic requirement to generate qualified B2B meetings.");
    await page.getByRole("button", { name: /continue to business details/i }).click();

    // Step 2: synthetic business contact details
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await page.locator("#biz-name").fill("E2E Test User");
    await page.locator("#biz-email").fill("e2e-diag@example.com");
    await page.locator("#biz-company").fill("E2E Test Corp");
    await page.getByRole("button", { name: /review requirement/i }).click();

    // Step 3: verify optional diagnostic attachment & 3 optional ecosystem checkboxes are unchecked by default
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    const attachCheckbox = page.locator("#attach-diagnostic-summary");
    const contactConsent = page.locator("#consent-requirement-contact");
    const communityConsent = page.locator("#consent-community-interest");
    const contributorConsent = page.locator("#consent-contributor-interest");
    const providerConsent = page.locator("#consent-provider-interest");

    await expect(attachCheckbox).not.toBeChecked();
    await expect(contactConsent).not.toBeChecked();
    await expect(communityConsent).not.toBeChecked();
    await expect(contributorConsent).not.toBeChecked();
    await expect(providerConsent).not.toBeChecked();

    // Check diagnostic attachment and verify preview appears
    await attachCheckbox.check();
    await expect(attachCheckbox).toBeChecked();
    const previewSummary = page.getByText("Previewing attached SafeDiagnosticSummary");
    await expect(previewSummary).toBeVisible();
    await previewSummary.click();
    await expect(page.getByText("Live JSON payload preview")).toBeVisible();

    // Check required contact authorization and submit
    await contactConsent.check();

    const requirementRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/requirements") && req.method() === "POST") {
        requirementRequests.push(req.url());
      }
    });

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/requirements") && res.request().method() === "POST"
      ),
      page.getByRole("button", { name: /submit business requirement/i }).click(),
    ]);

    expect(postRes.status()).toBe(201);
    const postBody = (await postRes.json()) as {
      ok: boolean;
      data: { referenceCode: string; status: string };
    };
    const postJson = postBody.data;
    expect(postJson.referenceCode).toMatch(/^REQ-/);
    expect(postJson.status).toBe("PENDING_VERIFICATION");
    console.log("Test 1 REQ reference:", postJson.referenceCode);

    // Lands on /thank-you with genuine REQ-... reference & PENDING_VERIFICATION
    await expect(page).toHaveURL(/\/thank-you$/);
    const refLocator = page.locator("#reference-code");
    await expect(refLocator).toHaveText(postJson.referenceCode);
    await expect(page.getByText("PENDING_VERIFICATION")).toBeVisible();

    // Test Copy Reference button
    await page.locator("#copy-ref-btn").click();
    await expect(page.locator("#copy-ref-btn")).toContainText("Copied");
    await expect(page.getByRole("status")).toContainText("Reference copied.");

    // Test page refresh (must NOT resubmit)
    const countBeforeReload = requirementRequests.length;
    await page.reload();
    await expect(page).toHaveURL(/\/thank-you$/);
    await expect(page.locator("#reference-code")).toHaveText(postJson.referenceCode);
    expect(requirementRequests.length).toBe(countBeforeReload);
  });

  test("2. Standalone Requirement Journey (No Calculator)", async ({ page }) => {
    await page.goto("/requirements");
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    // Step 1
    await page.getByRole("radio", { name: /business consulting/i }).click();
    await page
      .locator("#req-desc")
      .fill("Synthetic standalone requirement submitted directly without calculator.");
    await page.getByRole("button", { name: /continue to business details/i }).click();

    // Step 2
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await page.locator("#biz-name").fill("E2E Standalone User");
    await page.locator("#biz-email").fill("e2e-standalone@example.com");
    await page.locator("#biz-company").fill("E2E Standalone Corp");
    await page.getByRole("button", { name: /review requirement/i }).click();

    // Step 3: no diagnostic attachment preview should be rendered
    await expect(page.getByText("Step 3 of 3")).toBeVisible();
    await expect(page.locator("#attach-diagnostic-summary")).toHaveCount(0);

    await page.locator("#consent-requirement-contact").check();

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/requirements") && res.request().method() === "POST"
      ),
      page.getByRole("button", { name: /submit business requirement/i }).click(),
    ]);

    expect(postRes.status()).toBe(201);
    const postBody = (await postRes.json()) as {
      ok: boolean;
      data: { referenceCode: string };
    };
    const postJson = postBody.data;
    expect(postJson.referenceCode).toMatch(/^REQ-/);
    console.log("Test 2 REQ reference:", postJson.referenceCode);

    await expect(page).toHaveURL(/\/thank-you$/);
    await expect(page.locator("#reference-code")).toHaveText(postJson.referenceCode);
  });

  test("3. Direct /thank-you Visit & Form Error Recovery (Section 14 & 15)", async ({ page }) => {
    // Direct visit to /thank-you in fresh context -> neutral state
    await page.goto("/thank-you");
    await expect(page.locator("#state-missing")).toBeVisible();
    await expect(page.getByRole("heading", { name: "No confirmation available." })).toBeVisible();

    // Navigate to /requirements for validation & error recovery checks
    await page.goto("/requirements");
    await expect(page.getByText("Step 1 of 3")).toBeVisible();

    // Step 1 validation error on missing description
    await page.getByRole("button", { name: /continue to business details/i }).click();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await expect(
      page.getByText("Please describe your business requirement (at least 10 characters).").first()
    ).toBeVisible();

    const descriptionText =
      "Synthetic E2E error recovery requirement description preserved across steps.";
    await page.locator("#req-desc").fill(descriptionText);
    await page.getByRole("button", { name: /continue to business details/i }).click();
    await expect(page.getByText("Step 2 of 3")).toBeVisible();

    // Step 2 validation errors on missing fields & invalid email (clear profile prefills first)
    await page.locator("#biz-name").fill("");
    await page.locator("#biz-company").fill("");
    await page.locator("#biz-email").fill("invalid-email-format");
    await page.getByRole("button", { name: /review requirement/i }).click();
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await expect(
      page.getByText("Full name is required (at least 2 characters).").first()
    ).toBeVisible();
    await expect(page.getByText("Valid email address is required.").first()).toBeVisible();
    await expect(
      page.getByText("Company name is required (at least 2 characters).").first()
    ).toBeVisible();

    // Fill valid Step 2 fields
    await page.locator("#biz-name").fill("E2E Recovery User");
    await page.locator("#biz-email").fill("e2e-recovery@example.com");
    await page.locator("#biz-company").fill("E2E Recovery Corp");

    // Backward & forward step navigation preserves entered values
    await page.getByRole("button", { name: /^back$/i }).click();
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
    await expect(page.locator("#req-desc")).toHaveValue(descriptionText);

    await page.getByRole("button", { name: /continue to business details/i }).click();
    await expect(page.getByText("Step 2 of 3")).toBeVisible();
    await expect(page.locator("#biz-name")).toHaveValue("E2E Recovery User");
    await expect(page.locator("#biz-email")).toHaveValue("e2e-recovery@example.com");
    await expect(page.locator("#biz-company")).toHaveValue("E2E Recovery Corp");

    await page.getByRole("button", { name: /review requirement/i }).click();
    await expect(page.getByText("Step 3 of 3")).toBeVisible();

    // Simulate 503 error on POST /api/requirements
    await page.route("**/api/requirements", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: "Service temporarily unavailable",
            message: "Simulated 503 error for E2E recovery test.",
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.locator("#consent-requirement-contact").check();
    await page.getByRole("button", { name: /submit business requirement/i }).click();

    // Non-destructive error banner displayed and form inputs preserved
    await expect(page.getByText("Temporary service issue")).toBeVisible();
    await expect(page).toHaveURL(/\/requirements$/);
    await expect(page.getByText(descriptionText)).toBeVisible();
    await expect(page.getByText("E2E Recovery User (e2e-recovery@example.com)")).toBeVisible();
    await expect(page.getByText("E2E Recovery Corp")).toBeVisible();

    // Unmock and retry -> succeeds with 201 and lands on /thank-you
    await page.unroute("**/api/requirements");

    const [retryRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/requirements") && res.request().method() === "POST"
      ),
      page.getByRole("button", { name: /try again/i }).click(),
    ]);

    expect(retryRes.status()).toBe(201);
    const retryBody = (await retryRes.json()) as {
      ok: boolean;
      data: { referenceCode: string };
    };
    const retryJson = retryBody.data;
    expect(retryJson.referenceCode).toMatch(/^REQ-/);
    console.log("Test 3 REQ reference:", retryJson.referenceCode);

    await expect(page).toHaveURL(/\/thank-you$/);
    await expect(page.locator("#reference-code")).toHaveText(retryJson.referenceCode);
  });

  test("4. Voluntary Research Contribution (Section 16)", async ({ page }) => {
    await page.goto("/funnel");

    // Load reference values so metrics are populated
    await page.getByRole("button", { name: "Try an example", exact: true }).click();

    const researchCard = page.locator('section[aria-label="Voluntary research contribution"]');
    await researchCard.scrollIntoViewIfNeeded();

    const consentCheckbox = researchCard.getByRole("checkbox", {
      name: /I consent to sharing broad metric bands for research/i,
    });
    await expect(consentCheckbox).not.toBeChecked();

    await consentCheckbox.check();
    await expect(consentCheckbox).toBeChecked();

    const [researchRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/research") && res.request().method() === "POST"
      ),
      researchCard.getByRole("button", { name: /contribute to research/i }).click(),
    ]);

    expect(researchRes.status()).toBe(201);

    const requestBody = researchRes.request().postDataJSON() as Record<string, unknown>;
    expect(requestBody).not.toHaveProperty("email");
    expect(requestBody).not.toHaveProperty("fullName");
    expect(requestBody).not.toHaveProperty("targetRevenue");
    expect(JSON.stringify(requestBody)).not.toContain("email");
    expect(JSON.stringify(requestBody)).not.toContain("fullName");
    expect(JSON.stringify(requestBody)).not.toContain("targetRevenue");

    await expect(researchCard.getByText("Thank you for contributing")).toBeVisible();
  });
});
