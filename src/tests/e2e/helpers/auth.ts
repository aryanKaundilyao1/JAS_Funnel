import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { Client } from "pg";

export interface E2eUserOptions {
  email?: string;
  code?: string;
  returnTo?: string;
  fullName?: string;
  companyName?: string;
  designation?: string;
  phone?: string;
  country?: string;
  industry?: string;
}

export interface E2eUserResult {
  email: string;
  fullName: string;
  companyName: string;
  designation: string;
}

export type PlaywrightStorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;

export function buildE2eEmail(tag = "user"): string {
  const safeTag = tag.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "user";
  const rand = Math.random().toString(36).slice(2, 7);
  return `e2e-${safeTag}-${Date.now()}-${rand}@example.com`;
}

/**
 * Authenticates and onboards a synthetic E2E user through the UI
 * (/auth/sign-up -> local harness verification -> /onboarding -> returnTo).
 */
export async function registerAndOnboardUser(
  page: Page,
  options: E2eUserOptions = {}
): Promise<E2eUserResult> {
  const email = options.email ?? buildE2eEmail();
  const code = options.code ?? "123456";
  const returnTo = options.returnTo ?? "/funnel";
  const fullName = options.fullName ?? "E2E Test User";
  const companyName = options.companyName ?? "E2E Test Corp";
  const designation = options.designation ?? "Founder / Co-founder";

  await page.goto(`/auth/sign-up?returnTo=${encodeURIComponent(returnTo)}`);

  const emailInput = page.locator('input[name="email"]');
  await expect(emailInput).toBeVisible();
  await emailInput.fill(email);

  const codeInput = page.locator('input[name="code"]');
  await codeInput.fill(code);

  await page.getByRole("button", { name: /verify & create free account/i }).click();
  await expect(page).toHaveURL(/\/onboarding/);

  await page.locator('input[name="fullName"]').fill(fullName);
  await page.locator('input[name="companyName"]').fill(companyName);
  await page.locator('select[name="designationPreset"]').selectOption(designation);

  if (options.industry) {
    await page.locator('select[name="industry"]').selectOption(options.industry);
  }
  if (options.phone) {
    await page.locator('input[name="phone"]').fill(options.phone);
  }
  if (options.country) {
    await page.locator('input[name="country"]').fill(options.country);
  }

  await page.locator('input[name="acceptTerms"]').check();
  await page.locator('input[name="acknowledgePrivacy"]').check();

  await page.getByRole("button", { name: /complete profile & open toolkit/i }).click();

  const escapedReturnTo = returnTo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await expect(page).toHaveURL(new RegExp(`${escapedReturnTo}$`));

  return {
    email,
    fullName,
    companyName,
    designation,
  };
}

/**
 * Registers + onboards one synthetic user in a temporary context and returns its
 * storageState so multiple tests in a suite can share an authenticated session
 * without exhausting /api/auth/harness-verify rate limits.
 */
export async function createAuthenticatedStorageState(
  browser: Browser,
  options: E2eUserOptions = {}
): Promise<{ storageState: PlaywrightStorageState; user: E2eUserResult }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    const user = await registerAndOnboardUser(page, options);
    const storageState = await context.storageState();
    return { storageState, user };
  } finally {
    await context.close();
  }
}

/**
 * Cleans up synthetic `e2e-%@example.com` users (cascading to profiles/activity)
 * and E2E rate-limit buckets from PostgreSQL when DATABASE_URL is configured.
 */
export async function cleanupE2eUsers(): Promise<void> {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) return;

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(`DELETE FROM toolkit_users WHERE email LIKE 'e2e-%@example.com'`);
    await client.query(
      `DELETE FROM rate_limit_buckets WHERE bucket_key LIKE 'auth:%' OR bucket_key LIKE '%127.0.0.1%' OR bucket_key LIKE 'events:%' OR bucket_key LIKE 'research:%'`
    );
  } finally {
    await client.end();
  }
}
