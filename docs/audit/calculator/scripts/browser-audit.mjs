#!/usr/bin/env node
/**
 * Agent 04 — Isolated Browser Verification Script (Playwright against :3102)
 *
 * Strictly isolated to local dev PostgreSQL (.env.local) and PORT=3102 with
 * JAS_LOCAL_E2E_AUTH_HARNESS=true. Never touches .env.neon*.
 * Cleans up synthetic E2E user rows and shuts down the temporary server in finally{}.
 */

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { Client } from "pg";

const REPO_ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../../../..");
const ENV_LOCAL_PATH = resolve(REPO_ROOT, ".env.local");
const OUTPUT_JSON_PATH = resolve(REPO_ROOT, "docs/audit/calculator/browser-test-results.json");
const PORT = 3102;
const BASE_URL = `http://localhost:${PORT}`;
const CACHED_HEADLESS_SHELL =
  "/Users/aryankaundilya/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell";

function loadLocalEnv() {
  if (!existsSync(ENV_LOCAL_PATH)) {
    throw new Error(".env.local is missing; refusing to run without local DB config.");
  }
  const envVars = {};
  const raw = readFileSync(ENV_LOCAL_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    envVars[key] = val;
  }
  const dbUrl = envVars.DATABASE_URL ?? process.env.DATABASE_URL ?? "";
  if (!dbUrl || (!dbUrl.includes("localhost") && !dbUrl.includes("127.0.0.1"))) {
    throw new Error("Refusing to run: DATABASE_URL must target localhost/127.0.0.1 only.");
  }
  return { ...envVars, DATABASE_URL: dbUrl };
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok || res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

async function cleanupSyntheticDbRows(dbUrl) {
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  try {
    await client.query(`DELETE FROM toolkit_users WHERE email LIKE 'e2e-%@example.com'`);
    await client.query(
      `DELETE FROM rate_limit_buckets WHERE bucket_key LIKE 'auth:%' OR bucket_key LIKE '%127.0.0.1%' OR bucket_key LIKE 'events:%'`
    );
  } finally {
    await client.end();
  }
}

async function setCaseInputs(page, tc) {
  await page.locator("#input-target-rev").fill(String(tc.targetRevenue));
  await page.locator("#input-expected-rev").fill(String(tc.currentExpectedRevenue));
  await page.locator("#input-deal-value").fill(String(tc.averageDealValue));
  await page.locator("#rate-booking-num").fill(String(tc.booking));
  await page.locator("#rate-attendance-num").fill(String(tc.attendance));
  await page.locator("#rate-qualification-num").fill(String(tc.qualification));
  await page.locator("#rate-win-num").fill(String(tc.win));
  await page.locator("#rate-win-num").blur();
}

async function verifyOverviewCounts(page, expected) {
  const panel = page.locator("#panel-overview");
  for (const val of expected) {
    const visible = await panel.getByText(val, { exact: true }).first().isVisible();
    if (!visible) {
      throw new Error(`Expected overview value "${val}" was not visible.`);
    }
  }
}

async function main() {
  const localEnv = loadLocalEnv();
  const serverLog = [];
  const serverProc = spawn(
    resolve(REPO_ROOT, "node_modules/.bin/next"),
    ["start", "-H", "0.0.0.0", "-p", String(PORT)],
    {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        ...localEnv,
        NODE_ENV: "production",
        PORT: String(PORT),
        JAS_LOCAL_E2E_AUTH_HARNESS: "true",
        AUTH_SESSION_SECRET: "local-audit-e2e-secret-do-not-use-in-prod-32c",
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  serverProc.stdout.on("data", (d) => serverLog.push(d.toString()));
  serverProc.stderr.on("data", (d) => serverLog.push(d.toString()));

  const results = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    status: "RUNNING",
    checks: [],
    error: null,
  };

  let browser;
  const pageErrors = [];
  const failedResponses = [];
  try {
    await waitForServer(BASE_URL, 15000);

    const launchOpts = { headless: true };
    if (existsSync(CACHED_HEADLESS_SHELL)) {
      launchOpts.executablePath = CACHED_HEADLESS_SHELL;
    }
    browser = await chromium.launch(launchOpts);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("response", (res) => {
      if (res.status() >= 400) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.addInitScript(() => {
      window.__copiedReportText = "";
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text) => {
            window.__copiedReportText = text;
          },
        },
      });
    });

    // 1. Register & onboard synthetic E2E user
    const email = `e2e-audit-${Date.now()}@example.com`;
    await page.goto(`${BASE_URL}/auth/sign-up?returnTo=%2Ffunnel`);
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="code"]').fill("123456");
    await page.getByRole("button", { name: /verify & create free account/i }).click();
    await page.locator('input[name="fullName"]').waitFor({ state: "visible", timeout: 15000 });
    await page.locator('input[name="fullName"]').fill("Audit Browser User");
    await page.locator('input[name="companyName"]').fill("Audit QA Corp");
    await page.locator('select[name="designationPreset"]').selectOption("Founder / Co-founder");
    await page.locator('input[name="acceptTerms"]').check();
    await page.locator('input[name="acknowledgePrivacy"]').check();
    await page.getByRole("button", { name: /complete profile & open toolkit/i }).click();
    await page.locator("#input-target-rev").waitFor({ state: "visible", timeout: 15000 });
    results.checks.push({ id: "AUTH-ONBOARD", passed: true });

    // Section 22 Case G: Empty first visit must initialize cleanly with zeros & neutral guidance
    const initTarget = await page.locator("#input-target-rev").inputValue();
    const initDeal = await page.locator("#input-deal-value").inputValue();
    const buildPlanVisible = await page.getByText("Build your sales plan").isVisible();
    if (initTarget !== "0" || initDeal !== "0" || !buildPlanVisible) {
      throw new Error(
        `Section 22 Case G failed: target=${initTarget}, deal=${initDeal}, buildPlan=${buildPlanVisible}`
      );
    }
    results.checks.push({ id: "Sec22-Case-G-EmptyInit", passed: true });

    const modeGroup = page.getByRole("group", { name: "Planning mode" });
    const cases = [
      {
        id: "Case A",
        targetRevenue: 100000,
        currentExpectedRevenue: 40000,
        averageDealValue: 10000,
        booking: 10,
        attendance: 80,
        qualification: 25,
        win: 20,
        gap: ["1,500", "150", "120", "30", "6"],
        total: ["2,500", "250", "200", "50", "10"],
      },
      {
        id: "Case B",
        targetRevenue: 150000,
        currentExpectedRevenue: 30000,
        averageDealValue: 15000,
        booking: 25,
        attendance: 80,
        qualification: 50,
        win: 20,
        gap: ["400", "100", "80", "40", "8"],
        total: ["500", "125", "100", "50", "10"],
      },
      {
        id: "Case C",
        targetRevenue: 87500,
        currentExpectedRevenue: 20000,
        averageDealValue: 12000,
        booking: 15,
        attendance: 70,
        qualification: 35,
        win: 25,
        gap: ["660", "99", "69", "24", "6"],
        total: ["880", "132", "92", "32", "8"],
      },
      {
        id: "Case D",
        targetRevenue: 100000,
        currentExpectedRevenue: 40000,
        averageDealValue: 10000,
        booking: 12,
        attendance: 80,
        qualification: 25,
        win: 20,
        gap: ["1,250", "150", "120", "30", "6"],
        total: ["2,084", "250", "200", "50", "10"],
      },
      {
        id: "Case E",
        targetRevenue: 150000,
        currentExpectedRevenue: 30000,
        averageDealValue: 15000,
        booking: 20,
        attendance: 80,
        qualification: 50,
        win: 25,
        gap: ["400", "80", "64", "32", "8"],
        total: ["500", "100", "80", "40", "10"],
      },
      {
        id: "Case F",
        targetRevenue: 500000,
        currentExpectedRevenue: 150000,
        averageDealValue: 25000,
        booking: 10,
        attendance: 80,
        qualification: 25,
        win: 40,
        gap: ["1,750", "175", "140", "35", "14"],
        total: ["2,500", "250", "200", "50", "20"],
      },
      {
        id: "Case G",
        targetRevenue: 100000,
        currentExpectedRevenue: 125000,
        averageDealValue: 10000,
        booking: 10,
        attendance: 80,
        qualification: 25,
        win: 20,
        gap: ["0"],
        total: ["2,500", "250", "200", "50", "10"],
      },
    ];

    for (const tc of cases) {
      await modeGroup.getByRole("button", { name: "Remaining revenue gap" }).click();
      await setCaseInputs(page, tc);
      await verifyOverviewCounts(page, tc.gap);
      await modeGroup.getByRole("button", { name: "Total revenue target" }).click();
      await verifyOverviewCounts(page, tc.total);
      results.checks.push({ id: tc.id, passed: true });
    }

    // Section 22 Case D (zero gap: 100k / 100k), Case E (surplus: 100k / 130k), Case F (impossible: win=0%), Case H (scenario 10% -> 15%)
    await modeGroup.getByRole("button", { name: "Remaining revenue gap" }).click();
    await setCaseInputs(page, {
      targetRevenue: 100000,
      currentExpectedRevenue: 100000,
      averageDealValue: 10000,
      booking: 10,
      attendance: 80,
      qualification: 25,
      win: 20,
    });
    await page.locator("#main-content").getByText("100%", { exact: true }).first().waitFor({ state: "visible" });
    await verifyOverviewCounts(page, ["0"]);
    results.checks.push({ id: "Sec22-Case-D-ZeroGap", passed: true });

    await setCaseInputs(page, {
      targetRevenue: 100000,
      currentExpectedRevenue: 130000,
      averageDealValue: 10000,
      booking: 10,
      attendance: 80,
      qualification: 25,
      win: 20,
    });
    await page.locator("#main-content").getByText("130%", { exact: true }).first().waitFor({ state: "visible" });
    await page.locator("#main-content").getByText(/\$30,000/).first().waitFor({ state: "visible" });
    await verifyOverviewCounts(page, ["0"]);
    results.checks.push({ id: "Sec22-Case-E-Surplus", passed: true });

    await setCaseInputs(page, {
      targetRevenue: 100000,
      currentExpectedRevenue: 40000,
      averageDealValue: 10000,
      booking: 10,
      attendance: 80,
      qualification: 25,
      win: 0,
    });
    const impossibleVisible = await page.locator("#impossible-warning").isVisible();
    if (!impossibleVisible) {
      throw new Error("Section 22 Case F failed: impossible warning not visible when win=0%.");
    }
    results.checks.push({ id: "Sec22-Case-F-Impossible", passed: true });

    await setCaseInputs(page, cases[0]);
    await page.getByRole("tablist", { name: "Analytical views" }).getByRole("tab", { name: "Scenarios" }).click();
    await page.locator("#scenario-preset").selectOption("CUSTOM");
    await page.locator("#custom-booking-rate").fill("15");
    await page.locator("#custom-booking-rate").blur();
    const sec22HText = await page.locator("#panel-scenarios").innerText();
    if (!sec22HText.includes("1,500") || !sec22HText.includes("1,000") || !sec22HText.includes("500") || !sec22HText.includes("33.3%")) {
      throw new Error(`Section 22 Case H scenario mismatch: ${sec22HText.slice(0, 300)}`);
    }
    results.checks.push({ id: "Sec22-Case-H-Scenario", passed: true });

    await page.getByRole("tablist", { name: "Analytical views" }).getByRole("tab", { name: "Overview" }).click();

    // Case H: Full rich economics + capacity + cycle + comparison
    await modeGroup.getByRole("button", { name: "Remaining revenue gap" }).click();
    await setCaseInputs(page, cases[0]);
    await page.locator("#input-sales-cycle").fill("120");
    await page.locator("#accordion-economics summary").click();
    await page.locator("#econ-spend").fill("12000");
    await page.locator("#econ-margin").fill("70");
    await page.locator("#econ-reps").fill("3");
    await page.locator("#econ-rep-capacity").fill("35");
    await verifyOverviewCounts(page, cases[0].gap);
    results.checks.push({ id: "Case H", passed: true });

    // Rapid input mutation, repeated scenario switching, currency & period switching, reset, example, localStorage, copy & print
    await page.locator("#input-currency").selectOption("INR");
    await page.locator("#input-currency").selectOption("GBP");
    await page.locator("#input-currency").selectOption("EUR");
    await page.locator("#input-currency").selectOption("USD");
    await page.locator("#input-period").selectOption("monthly");
    await page.locator("#input-period").selectOption("annual");
    await page.locator("#input-period").selectOption("quarterly");

    await page.getByRole("tablist", { name: "Analytical views" }).getByRole("tab", { name: "Scenarios" }).click();
    await page.locator("#scenario-preset").selectOption("IMPROVED_CONVERSION");
    await page.locator("#scenario-preset").selectOption("CUSTOM");
    await page.locator("#custom-booking-rate").fill("20");
    await page.locator("#panel-scenarios").getByRole("button", { name: "Reset" }).click();

    await page.getByRole("button", { name: "Copy report" }).click();
    const copied = await page.evaluate(() => window.__copiedReportText);
    if (!copied.includes("1,500")) {
      throw new Error("Copy report did not contain live 1,500 prospects.");
    }

    await page.emulateMedia({ media: "print" });
    const printVisible = await page.getByRole("region", { name: "Printable sales funnel report" }).isVisible();
    if (!printVisible) throw new Error("Printable report not visible in print media.");
    await page.emulateMedia({ media: "screen" });

    // Reset + Try an example + localStorage persistence (illustrative examples are not silently persisted; user edits persist)
    await page.getByRole("button", { name: "Reset" }).first().click();
    await page.getByRole("button", { name: "Try an example", exact: true }).click();
    await page.locator("#input-target-rev").fill("120000");
    await page.locator("#input-target-rev").blur();
    await page.getByRole("button", { name: "Settings" }).click();
    const drawer = page.getByRole("dialog", { name: "Calculator settings" });
    await drawer.getByLabel("Remember inputs on this device").check();
    await drawer.getByRole("button", { name: "Done" }).click();
    await page.reload();
    await page.getByText(/Restored saved inputs/i).waitFor({ state: "visible" });
    const restoredVal = await page.locator("#input-target-rev").inputValue();
    if (!restoredVal.includes("120")) {
      throw new Error(`Expected restored targetRevenue ~120000, got ${restoredVal}`);
    }
    await page.getByRole("button", { name: "Settings" }).click();
    await drawer.getByRole("button", { name: "Clear stored device data" }).click();
    await drawer.getByRole("button", { name: "Done" }).click();

    const bodyText = await page.locator("body").innerText();
    if (/\bNaN\b|\bInfinity\b/.test(bodyText)) {
      throw new Error("Detected NaN or Infinity in DOM!");
    }
    if (pageErrors.length > 0) {
      throw new Error(`Uncaught page errors: ${pageErrors.join("; ")}`);
    }

    results.checks.push({ id: "UI-LIFECYCLE-AND-EXPORTS", passed: true });
    results.status = "PASSED";
  } catch (err) {
    results.status = "FAILED_OR_BLOCKED";
    results.error = err instanceof Error ? `${err.message}\n${err.stack}` : String(err);
    results.failedResponses = typeof failedResponses !== "undefined" ? failedResponses : [];
    results.serverLogTail = serverLog.slice(-20).join("");
  } finally {
    if (browser) await browser.close().catch(() => {});
    serverProc.kill("SIGTERM");
    await cleanupSyntheticDbRows(localEnv.DATABASE_URL).catch((e) => {
      results.cleanupWarning = e.message;
    });
    writeFileSync(OUTPUT_JSON_PATH, `${JSON.stringify(results, null, 2)}\n`, "utf8");
    console.log(JSON.stringify({ status: results.status, checks: results.checks, error: results.error }, null, 2));
  }
}

main();
