import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  buildE2eEmail,
  cleanupE2eUsers,
  createAuthenticatedStorageState,
  type PlaywrightStorageState,
} from "./helpers/auth";

const BASE_ORIGIN = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3100";
const SCREENSHOT_DIR = path.resolve(process.cwd(), ".playwright-qa/screenshots");

const UNAUTHENTICATED_PUBLIC_ROUTES = [
  { slug: "01-home", path: "/" },
  { slug: "04-about", path: "/about" },
  { slug: "05-privacy", path: "/privacy" },
  { slug: "06-terms", path: "/terms" },
] as const;

const PROTECTED_TOOL_ROUTES = [
  { slug: "02-funnel", path: "/funnel" },
  { slug: "03-requirements", path: "/requirements" },
  { slug: "07-thank-you", path: "/thank-you" },
] as const;

const ALL_ROUTES = [...UNAUTHENTICATED_PUBLIC_ROUTES, ...PROTECTED_TOOL_ROUTES] as const;

const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "tablet-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

interface RouteDiagnostics {
  consoleErrors: string[];
  pageErrors: string[];
  failedSameOriginRequests: string[];
  all4xx5xxResponses: string[];
}

function attachDiagnostics(page: Page): RouteDiagnostics {
  const diagnostics: RouteDiagnostics = {
    consoleErrors: [],
    pageErrors: [],
    failedSameOriginRequests: [],
    all4xx5xxResponses: [],
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      diagnostics.consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    diagnostics.pageErrors.push(String(err));
  });

  page.on("requestfailed", (req) => {
    const url = req.url();
    const errText = req.failure()?.errorText ?? "unknown";
    if (
      url.startsWith(BASE_ORIGIN) &&
      !(url.includes("hot-update") && errText === "net::ERR_ABORTED")
    ) {
      diagnostics.failedSameOriginRequests.push(`FAILED ${req.method()} ${url}: ${errText}`);
    }
  });

  page.on("response", (res) => {
    const url = res.url();
    if (res.status() >= 400) {
      diagnostics.all4xx5xxResponses.push(`HTTP ${res.status()} ${url}`);
      if (url.startsWith(BASE_ORIGIN)) {
        diagnostics.failedSameOriginRequests.push(`HTTP ${res.status()} ${url}`);
      }
    }
  });

  return diagnostics;
}

test.describe("JAS Funnel — Visual Fidelity, Motion, Responsive & Accessibility QA", () => {
  let authState: PlaywrightStorageState;

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const res = await createAuthenticatedStorageState(browser, {
      email: buildE2eEmail("visual"),
    });
    authState = res.storageState;
  });

  test.afterAll(async () => {
    await cleanupE2eUsers();
  });

  test("1. All 7 routes (4 public unauthenticated + 3 protected authenticated) + /sales-funnel-calculator redirect, links, noindex & navigation timings", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const timings: Array<{
      route: string;
      domContentLoadedMs: number;
      loadEventEndMs: number;
    }> = [];
    const routeFindings: Array<{
      route: string;
      consoleErrors: string[];
      pageErrors: string[];
      failedSameOriginRequests: string[];
      all4xx5xxResponses: string[];
    }> = [];

    for (const route of UNAUTHENTICATED_PUBLIC_ROUTES) {
      const diag = attachDiagnostics(page);
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);

      await expect(page).toHaveURL(new RegExp(`${route.path === "/" ? "\\/$" : route.path}$`));
      routeFindings.push({ route: route.path, ...diag });

      // Zero /network links in DOM
      const networkLinks = await page.locator('a[href*="/network"]').count();
      expect.soft(networkLinks, `Unexpected /network links on ${route.path}`).toBe(0);

      // All non-TOC Community links point to https://www.jasconnect.co.in/community
      const communityHrefs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a:not([href^="#"])'))
          .filter((a) => (a.textContent ?? "").toLowerCase().includes("community"))
          .map((a) => a.getAttribute("href"));
      });
      for (const href of communityHrefs) {
        expect
          .soft(href, `Community link href on ${route.path}`)
          .toBe("https://www.jasconnect.co.in/community");
      }

      const navTiming = await page.evaluate(() => {
        const entry = performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined;
        if (!entry) {
          return { domContentLoadedMs: -1, loadEventEndMs: -1 };
        }
        return {
          domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd),
          loadEventEndMs: Math.round(entry.loadEventEnd),
        };
      });
      timings.push({ route: route.path, ...navTiming });
    }

    await context.addCookies(authState.cookies);

    for (const route of PROTECTED_TOOL_ROUTES) {
      const diag = attachDiagnostics(page);
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);

      await expect(page).toHaveURL(new RegExp(`${route.path}$`));
      routeFindings.push({ route: route.path, ...diag });

      // Zero /network links in DOM
      const networkLinks = await page.locator('a[href*="/network"]').count();
      expect.soft(networkLinks, `Unexpected /network links on ${route.path}`).toBe(0);

      // All non-TOC Community links point to https://www.jasconnect.co.in/community
      const communityHrefs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a:not([href^="#"])'))
          .filter((a) => (a.textContent ?? "").toLowerCase().includes("community"))
          .map((a) => a.getAttribute("href"));
      });
      for (const href of communityHrefs) {
        expect
          .soft(href, `Community link href on ${route.path}`)
          .toBe("https://www.jasconnect.co.in/community");
      }

      if (route.path === "/thank-you") {
        const robotsMeta = page.locator('meta[name="robots"]');
        await expect.soft(robotsMeta).toHaveAttribute("content", /noindex/i);
      }

      const navTiming = await page.evaluate(() => {
        const entry = performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined;
        if (!entry) {
          return { domContentLoadedMs: -1, loadEventEndMs: -1 };
        }
        return {
          domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd),
          loadEventEndMs: Math.round(entry.loadEventEnd),
        };
      });
      timings.push({ route: route.path, ...navTiming });
    }

    // Verify /sales-funnel-calculator redirects to /funnel
    await page.goto("/sales-funnel-calculator", { waitUntil: "load" });
    await expect.soft(page).toHaveURL(/\/funnel$/);

    console.log("NAVIGATION_TIMINGS_JSON=" + JSON.stringify(timings));
    console.log("ROUTE_DIAGNOSTICS_JSON=" + JSON.stringify(routeFindings));

    for (const f of routeFindings) {
      expect(f.consoleErrors, `Console errors on ${f.route}`).toEqual([]);
      expect(f.pageErrors, `Page errors on ${f.route}`).toEqual([]);
      expect(f.failedSameOriginRequests, `Failed same-origin requests on ${f.route}`).toEqual([]);
    }
  });

  test("2. Homepage motion & interactions (Hero, HeroProductPreview tabs, SpotlightSurface, reduced motion)", async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(250);

    // Hero headline immediately visible
    const h1 = page.locator("h1");
    await expect(h1).toBeVisible();
    await expect(h1).toContainText("Better decisions.");
    await expect(h1).toContainText("Better business.");

    // HeroProductPreview tabs: Funnel, Gap, Scenarios
    const funnelTab = page.getByRole("tab", { name: "Funnel" });
    const gapTab = page.getByRole("tab", { name: "Gap" });
    const scenariosTab = page.getByRole("tab", { name: "Scenarios" });

    await expect(funnelTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Incremental pipeline required")).toBeVisible();

    await gapTab.click();
    await expect(gapTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Revenue gap decomposition (illustrative)")).toBeVisible();

    await scenariosTab.click();
    await expect(scenariosTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("What-if sensitivity levers (illustrative)")).toBeVisible();

    await funnelTab.click();
    await expect(funnelTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Incremental pipeline required")).toBeVisible();

    // SpotlightSurface updates --spot-x / --spot-y on pointer move and resets on pointer leave
    const spotlight = page.locator("section").first().locator('div[style*="--spot-x"]').first();
    await expect(spotlight).toBeVisible();

    const box = await spotlight.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + 120, box.y + 80);
      await page.waitForTimeout(80);

      const activeSpot = await spotlight.evaluate((el) => {
        const style = (el as HTMLElement).style;
        return {
          x: style.getPropertyValue("--spot-x"),
          y: style.getPropertyValue("--spot-y"),
          opacity: style.getPropertyValue("--spot-opacity"),
        };
      });
      expect(activeSpot.x).toMatch(/^\d+(\.\d+)?px$/);
      expect(activeSpot.y).toMatch(/^\d+(\.\d+)?px$/);
      expect(activeSpot.opacity).toBe("1");

      // Move real mouse outside SpotlightSurface into top-left header to trigger pointerleave
      await page.mouse.move(5, 5);
      await page.waitForTimeout(80);

      const resetSpot = await spotlight.evaluate((el) => {
        return (el as HTMLElement).style.getPropertyValue("--spot-opacity");
      });
      expect(resetSpot).toBe("0");
    }

    // Reduced motion context renders cleanly
    const reducedContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const reducedPage = await reducedContext.newPage();
    const reducedDiag = attachDiagnostics(reducedPage);
    await reducedPage.goto(`${BASE_ORIGIN}/`, { waitUntil: "load" });
    await reducedPage.waitForTimeout(200);
    await expect(reducedPage.locator("h1")).toBeVisible();
    await expect(reducedPage.getByRole("link", { name: /Explore tools/i })).toBeVisible();
    expect(reducedDiag.pageErrors).toEqual([]);
    await reducedContext.close();
  });

  test("3. Responsive overflow across 5 viewports, mobile drawer, keyboard Tab, h1 & form labels", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);

    // 3a. Horizontal overflow check across all 7 routes x 5 viewports
    // Check public routes unauthenticated first, then protected routes authenticated
    for (const route of UNAUTHENTICATED_PUBLIC_ROUTES) {
      await page.goto(route.path, { waitUntil: "load" });
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(60);
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route.path} at ${vp.name} (${vp.width}x${vp.height}): scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
        ).toBeLessThanOrEqual(overflow.innerWidth);
      }
    }

    await context.addCookies(authState.cookies);

    for (const route of PROTECTED_TOOL_ROUTES) {
      await page.goto(route.path, { waitUntil: "load" });
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(60);
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route.path} at ${vp.name} (${vp.width}x${vp.height}): scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
        ).toBeLessThanOrEqual(overflow.innerWidth);
      }
    }

    // 3b. Mobile navigation drawer open & close at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(250);
    const openBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    const closeBtn = page.getByRole("button", { name: "Close navigation menu" });
    await expect(closeBtn).toHaveAttribute("aria-expanded", "true");

    await closeBtn.click();
    await expect(mobileNav).toBeHidden();
    await expect(openBtn).toHaveAttribute("aria-expanded", "false");

    // 3c. Desktop accessibility: h1 presence, keyboard Tab navigation, form label associations
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ALL_ROUTES) {
      await page.goto(route.path, { waitUntil: "load" });

      // h1 presence
      const h1 = page.locator("h1").first();
      await expect(h1, `Missing visible h1 on ${route.path}`).toBeVisible();
      const h1Text = (await h1.innerText()).trim();
      expect(h1Text.length, `Empty h1 on ${route.path}`).toBeGreaterThan(0);

      // Keyboard Tab navigation moves focus off body
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
      expect(activeTag, `Keyboard Tab did not focus an element on ${route.path}`).not.toBe("BODY");

      // Form label associations on interactive form pages
      if (route.path === "/funnel" || route.path === "/requirements") {
        const unlabeledControls = await page.evaluate(() => {
          const controls = Array.from(
            document.querySelectorAll("input, select, textarea")
          ) as Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
          const missing: string[] = [];

          for (const el of controls) {
            if (el instanceof HTMLInputElement && el.type === "hidden") continue;
            const style = window.getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden") continue;

            const ariaLabel = el.getAttribute("aria-label")?.trim() ?? "";
            const ariaLabelledBy = el.getAttribute("aria-labelledby")?.trim() ?? "";
            const hasWrappingLabel = Boolean(el.closest("label"));
            const hasForLabel = Boolean(
              el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
            );

            if (!ariaLabel && !ariaLabelledBy && !hasWrappingLabel && !hasForLabel) {
              missing.push(
                `${el.tagName.toLowerCase()}[name="${el.getAttribute("name") ?? ""}"][id="${el.id}"]`
              );
            }
          }
          return missing;
        });

        expect(unlabeledControls, `Unlabeled form controls on ${route.path}`).toEqual([]);
      }
    }
  });

  test("4. Capture 1440px desktop and 390px mobile screenshots of all 7 routes", async ({
    page,
    context,
  }) => {
    for (const route of UNAUTHENTICATED_PUBLIC_ROUTES) {
      // 1440px desktop
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${route.slug}-desktop-1440.png`),
        fullPage: true,
      });

      // 390px mobile
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${route.slug}-mobile-390.png`),
        fullPage: true,
      });
    }

    await context.addCookies(authState.cookies);

    for (const route of PROTECTED_TOOL_ROUTES) {
      // 1440px desktop
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${route.slug}-desktop-1440.png`),
        fullPage: true,
      });

      // 390px mobile
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(route.path, { waitUntil: "load" });
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${route.slug}-mobile-390.png`),
        fullPage: true,
      });
    }
  });
});
