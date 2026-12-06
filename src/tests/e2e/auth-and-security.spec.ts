import { expect, test } from "@playwright/test";
import { buildE2eEmail, cleanupE2eUsers, registerAndOnboardUser } from "./helpers/auth";

test.describe("JAS Tools Authentication, Privacy & Security QA", () => {
  test.afterAll(async () => {
    await cleanupE2eUsers();
  });

  test("1. Guest access to public routes & unauthenticated protection on private routes and APIs", async ({
    page,
    request,
  }) => {
    const publicRoutes = [
      { path: "/", heading: /Better decisions\./i },
      { path: "/about", heading: /Better business decisions/i },
      { path: "/privacy", heading: /Privacy Policy/i },
      { path: "/terms", heading: /Terms of Use/i },
    ];

    for (const route of publicRoutes) {
      const response = await page.goto(route.path, { waitUntil: "load" });
      expect(response?.status(), `Unexpected status on ${route.path}`).toBeLessThan(400);
      await expect(page).toHaveURL(new RegExp(`${route.path === "/" ? "\\/$" : route.path}$`));
      await expect(page.locator("h1").first()).toContainText(route.heading);
    }

    const protectedRoutes = ["/funnel", "/requirements", "/thank-you", "/account"];
    for (const route of protectedRoutes) {
      await page.goto(route, { waitUntil: "load" });
      await expect(page).toHaveURL(
        new RegExp(`/auth/sign-in\\?returnTo=${encodeURIComponent(route)}`)
      );
    }

    const meRes = await request.get("/api/auth/me");
    expect(meRes.status()).toBe(401);

    const reqRes = await request.post("/api/requirements", {
      data: {
        submissionEntryPoint: "detailed_form",
        category: "Lead generation",
        description: "Unauthenticated attempt should be rejected with 401.",
        contactName: "Guest User",
        contactEmail: "guest@example.com",
        companyName: "Guest Co",
        consentRequirementContact: true,
      },
    });
    expect(reqRes.status()).toBe(401);
  });

  test("2. Open-redirect rejection on auth returnTo & neutral /funnel after registration + onboarding", async ({
    page,
  }) => {
    const email = buildE2eEmail("openredir");
    await page.goto("/auth/sign-up?returnTo=https%3A%2F%2Fevil.example%2Fphish");

    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="code"]').fill("123456");
    await page.getByRole("button", { name: /verify & create free account/i }).click();

    await expect(page).toHaveURL(/\/onboarding\?returnTo=%2Ffunnel$/);

    await page.locator('input[name="fullName"]').fill("Neutral Check User");
    await page.locator('input[name="companyName"]').fill("Neutral Check Co");
    await page.locator('select[name="designationPreset"]').selectOption("Founder / Co-founder");
    await page.locator('input[name="acceptTerms"]').check();
    await page.locator('input[name="acknowledgePrivacy"]').check();
    await page.getByRole("button", { name: /complete profile & open toolkit/i }).click();

    // Must land on safe /funnel, never external origin
    await expect(page).toHaveURL(/\/funnel$/);
    await expect(page.getByRole("heading", { name: "JAS Funnel" })).toBeVisible();

    // Neutral calculator state on first load (no pre-populated target revenue or fake leads)
    await expect(page.locator("#input-target-rev")).toHaveValue("0");
    await expect(page.locator("#input-expected-rev")).toHaveValue("0");
    await expect(page.locator("#input-deal-value")).toHaveValue("0");
  });

  test("3. Two-user isolation: profile prefill, /api/auth/me, and localStorage separation", async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();

    const userA = await registerAndOnboardUser(pageA, {
      email: buildE2eEmail("usera"),
      fullName: "Alice Isolation",
      companyName: "Alpha Ventures",
      designation: "Founder / Co-founder",
    });

    // Enable "Remember inputs on this device" for User A and enter custom values
    await pageA.getByRole("button", { name: "Settings", exact: true }).click();
    await pageA.getByLabel("Remember inputs on this device").check();
    await pageA.getByRole("button", { name: /close/i }).first().click();

    await pageA.locator("#input-target-rev").fill("250000");
    await pageA.locator("#input-target-rev").blur();
    await expect(pageA.locator("#input-target-rev")).toHaveValue("250,000");

    // Verify User A's localStorage key exists
    const keysA = await pageA.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.startsWith("jas_funnel_state_v2"))
    );
    expect(keysA.length).toBeGreaterThan(0);

    // User B in separate context must not see User A's session, profile, or calculator state
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();

    const userB = await registerAndOnboardUser(pageB, {
      email: buildE2eEmail("userb"),
      fullName: "Bob Isolation",
      companyName: "Beta Industries",
      designation: "Consultant / Advisor",
    });

    const meB = await pageB.evaluate(async () => {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      return { status: res.status, json: await res.json() };
    });
    expect(meB.status).toBe(200);
    expect(meB.json.data.user.email).toBe(userB.email);
    expect(meB.json.data.user.email).not.toBe(userA.email);
    expect(meB.json.data.profile.fullName).toBe("Bob Isolation");

    // User B's /funnel is neutral (does not inherit Alice's 250,000)
    await expect(pageB.locator("#input-target-rev")).toHaveValue("0");

    // User B's /requirements step 2 prefills Bob's profile, not Alice's
    await pageB.goto("/requirements");
    await pageB.getByRole("radio", { name: /lead generation/i }).click();
    await pageB
      .locator("#req-desc")
      .fill("Isolation verification requirement for Beta Industries.");
    await pageB.getByRole("button", { name: /continue to business details/i }).click();

    await expect(pageB.locator("#biz-name")).toHaveValue("Bob Isolation");
    await expect(pageB.locator("#biz-email")).toHaveValue(userB.email);
    await expect(pageB.locator("#biz-company")).toHaveValue("Beta Industries");

    await contextA.close();
    await contextB.close();
  });

  test("4. Account management: profile update, JSON export, logout storage isolation & deletion request", async ({
    page,
  }) => {
    const user = await registerAndOnboardUser(page, {
      email: buildE2eEmail("account"),
      fullName: "Account QA User",
      companyName: "Account QA Corp",
      designation: "Founder / Co-founder",
    });

    // Save local calculator inputs to verify logout clears user-namespaced localStorage
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByLabel("Remember inputs on this device").check();
    await page.getByRole("button", { name: /close/i }).first().click();
    await page.locator("#input-target-rev").fill("120000");

    // Navigate to /account and update profile
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: /Account & privacy settings/i })).toBeVisible();

    await page.locator('input[name="fullName"]').fill("Account QA Updated");
    await page.locator('input[name="country"]').fill("India");
    await page.getByRole("button", { name: /save profile changes/i }).click();
    await expect(page.getByText("Profile settings updated.")).toBeVisible();

    // Verify JSON export endpoint returns user's own data
    const exportPayload = await page.evaluate(async () => {
      const res = await fetch("/api/auth/me?export=true", { cache: "no-store" });
      return { status: res.status, json: await res.json() };
    });
    expect(exportPayload.status).toBe(200);
    expect(exportPayload.json.ok).toBe(true);
    expect(exportPayload.json.data.user.email).toBe(user.email);
    expect(exportPayload.json.data.profile.fullName).toBe("Account QA Updated");

    // Log out and verify user-namespaced localStorage is cleared & /account redirects to sign-in
    await page.getByRole("button", { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/$/);

    const remainingKeys = await page.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.startsWith("jas_funnel_state_v2"))
    );
    expect(remainingKeys).toEqual([]);

    await page.goto("/account");
    await expect(page).toHaveURL(/\/auth\/sign-in\?returnTo=%2Faccount/);

    // Sign back in via /auth/sign-in (existing active user goes straight to /account)
    await page.locator('input[name="email"]').fill(user.email);
    await page.locator('input[name="code"]').fill("123456");
    await page.getByRole("button", { name: /verify & sign in/i }).click();
    await expect(page).toHaveURL(/\/account$/);

    // Request account deletion -> DELETION_REQUESTED -> restricted on /funnel & 403 on PATCH /api/auth/me
    await page.getByRole("button", { name: /request account deletion/i }).click();
    await page.getByRole("button", { name: /confirm deletion request/i }).click();
    await expect(page.getByText(/account deletion request has been recorded/i)).toBeVisible();

    const patchAfterDelete = await page.evaluate(async () => {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Should Fail",
          companyName: "Should Fail Co",
          designation: "Founder / Co-founder",
        }),
      });
      return res.status;
    });
    expect(patchAfterDelete).toBe(403);

    await page.goto("/funnel");
    await expect(page.getByText(/DELETION_REQUESTED|restricted|deletion/i).first()).toBeVisible();
  });
});
