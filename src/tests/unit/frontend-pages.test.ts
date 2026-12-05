import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(process.cwd(), "src");
const APP_ROOT = path.join(SRC_ROOT, "app");
const COMPONENTS_ROOT = path.join(SRC_ROOT, "components");

function collectFiles(dir: string, extensions: readonly string[]): string[] {
  if (!existsSync(dir)) return [];

  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      results.push(...collectFiles(fullPath, extensions));
    } else if (extensions.some((ext) => fullPath.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Frontend pages, static & security QA invariants", () => {
  it("defines all 7 required public/confirmation routes", () => {
    const requiredRoutes = [
      "/",
      "/funnel",
      "/requirements",
      "/about",
      "/privacy",
      "/terms",
      "/thank-you",
    ];

    for (const route of requiredRoutes) {
      const pagePath =
        route === "/"
          ? path.join(APP_ROOT, "page.tsx")
          : path.join(APP_ROOT, route.slice(1), "page.tsx");
      expect(existsSync(pagePath), `Missing route page: ${pagePath}`).toBe(true);
    }
  });

  it("keeps legacy /sales-funnel-calculator redirect to /funnel", () => {
    const legacyPagePath = path.join(APP_ROOT, "sales-funnel-calculator", "page.tsx");
    expect(existsSync(legacyPagePath)).toBe(true);
    const content = readFileSync(legacyPagePath, "utf8");
    expect(content).toContain('permanentRedirect("/funnel")');
  });

  it("has zero /network links or route references in UI pages and components", () => {
    const uiFiles = [
      ...collectFiles(APP_ROOT, [".ts", ".tsx"]).filter(
        (file) => !file.startsWith(path.join(APP_ROOT, "api") + path.sep)
      ),
      ...collectFiles(COMPONENTS_ROOT, [".ts", ".tsx"]),
    ];

    const networkLinkPattern = /["'`]\/network(?:\/[^"'`]*)?["'`]/;

    for (const file of uiFiles) {
      const content = readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      expect(networkLinkPattern.test(content), `Found /network reference in ${rel}`).toBe(false);
    }
  });

  it("has zero external Tailwind/Google Fonts/Material Symbols CDN references in src/", () => {
    const srcFiles = collectFiles(SRC_ROOT, [".ts", ".tsx", ".css", ".mjs", ".js"]).filter(
      (file) => !file.startsWith(path.join(SRC_ROOT, "tests") + path.sep)
    );
    const forbiddenCdns = ["cdn.tailwindcss.com", "fonts.googleapis.com", "Material+Symbols"];

    for (const file of srcFiles) {
      const content = readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      for (const cdn of forbiddenCdns) {
        expect(content.includes(cdn), `Found forbidden CDN '${cdn}' in ${rel}`).toBe(false);
      }
    }
  });

  it("has zero server-only imports in src/components/ and src/app/**/page.tsx", () => {
    const componentFiles = collectFiles(COMPONENTS_ROOT, [".ts", ".tsx"]);
    const pageFiles = collectFiles(APP_ROOT, [".tsx"]).filter(
      (file) =>
        path.basename(file) === "page.tsx" &&
        file !== path.join(APP_ROOT, "sales-funnel-calculator", "page.tsx")
    );

    const serverOnlyPatterns = [
      /@\/lib\/database/,
      /from\s+["']pg["']/,
      /drizzle-orm/,
      /\bgetServerEnv\b/,
    ];

    for (const file of [...componentFiles, ...pageFiles]) {
      const content = readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      for (const pattern of serverOnlyPatterns) {
        expect(pattern.test(content), `Found server-only import (${pattern}) in ${rel}`).toBe(
          false
        );
      }
    }
  });
});
