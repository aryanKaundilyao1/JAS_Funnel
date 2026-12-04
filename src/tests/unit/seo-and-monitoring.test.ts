import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { logApiError, logApiEvent } from "@/lib/monitoring/logger";
import { DEFAULT_APP_URL, ROUTE_SEO_DEFAULTS, buildPageMetadata } from "@/lib/seo/metadata";

describe("SEO foundation (robots, sitemap, metadata)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("robots()", () => {
    it("disallows all indexing by default in non-production environments", () => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_ALLOW_INDEXING", "false");

      const result = robots();
      expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
      expect(result.sitemap).toBeUndefined();
    });

    it("disallows all indexing in production when NEXT_PUBLIC_ALLOW_INDEXING is not 'true'", () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_ALLOW_INDEXING", "false");

      const result = robots();
      expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
      expect(result.sitemap).toBeUndefined();
    });

    it("allows indexing only when NODE_ENV=production and NEXT_PUBLIC_ALLOW_INDEXING=true", () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_ALLOW_INDEXING", "true");
      vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://tools.jasconnect.co.in");

      const result = robots();
      expect(result.rules).toEqual([
        {
          userAgent: "*",
          allow: "/",
          disallow: ["/api/", "/thank-you"],
        },
      ]);
      expect(result.sitemap).toBe("https://tools.jasconnect.co.in/sitemap.xml");
    });
  });

  describe("sitemap()", () => {
    it("returns an empty sitemap when indexing is disabled", () => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_ALLOW_INDEXING", "true");

      expect(sitemap()).toEqual([]);
    });

    it("lists public routes and excludes /thank-you and /api/* when indexing is enabled", () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_ALLOW_INDEXING", "true");
      vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://tools.jasconnect.co.in");

      const entries = sitemap();
      const urls = entries.map((entry) => entry.url);

      expect(urls).toEqual([
        "https://tools.jasconnect.co.in/",
        "https://tools.jasconnect.co.in/funnel",
        "https://tools.jasconnect.co.in/requirements",
        "https://tools.jasconnect.co.in/network",
        "https://tools.jasconnect.co.in/about",
        "https://tools.jasconnect.co.in/privacy",
        "https://tools.jasconnect.co.in/terms",
      ]);

      expect(urls.some((url) => url.includes("/thank-you"))).toBe(false);
      expect(urls.some((url) => url.includes("/api"))).toBe(false);
    });
  });

  describe("buildPageMetadata() & ROUTE_SEO_DEFAULTS", () => {
    it("builds canonical URL and OpenGraph defaults using DEFAULT_APP_URL", () => {
      vi.stubEnv("NEXT_PUBLIC_APP_URL", "");

      const meta = buildPageMetadata(ROUTE_SEO_DEFAULTS["/funnel"]);
      expect(meta.title).toBe(ROUTE_SEO_DEFAULTS["/funnel"].title);
      expect(meta.description).toBe(ROUTE_SEO_DEFAULTS["/funnel"].description);
      expect(meta.alternates?.canonical).toBe(`${DEFAULT_APP_URL}/funnel`);
      expect(meta.openGraph).toMatchObject({
        title: ROUTE_SEO_DEFAULTS["/funnel"].title,
        description: ROUTE_SEO_DEFAULTS["/funnel"].description,
        url: `${DEFAULT_APP_URL}/funnel`,
        siteName: "JAS Tools",
        type: "website",
      });
      expect(meta.robots).toBeUndefined();
    });

    it("uses NEXT_PUBLIC_APP_URL when configured and applies noIndex when requested", () => {
      vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://staging.jasconnect.co.in/");

      const meta = buildPageMetadata(ROUTE_SEO_DEFAULTS["/thank-you"]);
      expect(meta.alternates?.canonical).toBe("https://staging.jasconnect.co.in/thank-you");
      expect(meta.robots).toEqual({
        index: false,
        follow: false,
      });
    });

    it("defines SEO defaults for all required routes with noIndex on /thank-you", () => {
      const expectedRoutes = [
        "/",
        "/funnel",
        "/requirements",
        "/network",
        "/about",
        "/privacy",
        "/terms",
        "/thank-you",
      ] as const;

      for (const route of expectedRoutes) {
        expect(ROUTE_SEO_DEFAULTS[route]).toBeDefined();
        expect(ROUTE_SEO_DEFAULTS[route].path).toBe(route);
      }
      expect(ROUTE_SEO_DEFAULTS["/thank-you"].noIndex).toBe(true);
    });
  });
});

describe("Operational structured logger (logApiEvent & logApiError)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits structured JSON with required Cloud Logging fields and redacts PII/financials/secrets", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const entry = logApiEvent({
      event: "requirement_submitted",
      requestId: "req-123",
      route: "/api/requirements",
      status: 201,
      durationMs: 42.7,
      meta: {
        email: "founder@example.com",
        fullName: "Jane Doe",
        targetRevenue: 5000000,
        dealValue: 25000,
        prospects: 1200,
        description: "Confidential project brief",
        rawBody: '{"secret":"value"}',
        DATABASE_URL: "postgres://user:pass@localhost:5432/jas",
        safeFlag: "ok",
      },
    });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    const loggedRaw = String(infoSpy.mock.calls[0]?.[0] ?? "");
    const parsed = JSON.parse(loggedRaw);

    expect(parsed).toMatchObject({
      level: "info",
      service: "jas-funnel",
      event: "requirement_submitted",
      requestId: "req-123",
      route: "/api/requirements",
      status: 201,
      durationMs: 43,
      errorCategory: null,
    });
    expect(typeof parsed.timestamp).toBe("string");
    expect(entry).toEqual(parsed);

    expect(loggedRaw).not.toContain("founder@example.com");
    expect(loggedRaw).not.toContain("Jane Doe");
    expect(loggedRaw).not.toContain("5000000");
    expect(loggedRaw).not.toContain("25000");
    expect(loggedRaw).not.toContain("1200");
    expect(loggedRaw).not.toContain("Confidential project brief");
    expect(loggedRaw).not.toContain("postgres://user:pass");
    expect(parsed.meta).toEqual({
      email: "[REDACTED]",
      fullName: "[REDACTED]",
      targetRevenue: "[REDACTED]",
      dealValue: "[REDACTED]",
      prospects: "[REDACTED]",
      description: "[REDACTED]",
      rawBody: "[REDACTED]",
      DATABASE_URL: "[REDACTED]",
      safeFlag: "ok",
    });
  });

  it("emits structured error JSON without stack traces or raw error messages", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const err = new Error(
      "Connection failed for postgres://admin:supersecret@db.internal:5432/prod"
    );

    const entry = logApiError({
      event: "requirement_db_error",
      requestId: "req-456",
      route: "/api/requirements",
      status: 500,
      durationMs: 18,
      errorCategory: "DATABASE_UNAVAILABLE",
      error: err,
      meta: {
        calculatorInputs: { wonDeals: 10 },
        turnstileToken: "tok_live_123",
      },
    });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const loggedRaw = String(errorSpy.mock.calls[0]?.[0] ?? "");
    const parsed = JSON.parse(loggedRaw);

    expect(parsed).toMatchObject({
      level: "error",
      service: "jas-funnel",
      event: "requirement_db_error",
      requestId: "req-456",
      route: "/api/requirements",
      status: 500,
      durationMs: 18,
      errorCategory: "DATABASE_UNAVAILABLE",
    });
    expect(entry).toEqual(parsed);
    expect(loggedRaw).not.toContain("supersecret");
    expect(loggedRaw).not.toContain("tok_live_123");
    expect(loggedRaw).not.toContain("wonDeals");
    expect(parsed.meta).toEqual({
      calculatorInputs: "[REDACTED]",
      turnstileToken: "[REDACTED]",
    });
  });
});
