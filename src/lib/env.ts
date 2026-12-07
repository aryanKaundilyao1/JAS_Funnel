import { z } from "zod";

const optionalNonEmptyString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

const optionalUrlString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine((val) => val === undefined || z.string().url().safeParse(val).success, {
    message: "Must be a valid URL when provided",
  });

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_JAS_WEBSITE_URL: z.string().url().default("https://www.jasconnect.co.in"),
  NEXT_PUBLIC_JAS_COMMUNITY_URL: z.string().url().default("https://www.jasconnect.co.in/community"),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalNonEmptyString,
  NEXT_PUBLIC_WORKOS_REDIRECT_URI: optionalUrlString,
});

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PRIVACY_NOTICE_VERSION: z.string().trim().min(1).default("1.0"),
  DATABASE_URL: optionalNonEmptyString,
  JAS_API_BASE_URL: optionalUrlString,
  JAS_API_SECRET: optionalNonEmptyString,
  TURNSTILE_SITE_KEY: optionalNonEmptyString,
  TURNSTILE_SECRET_KEY: optionalNonEmptyString,
  WORKOS_CLIENT_ID: optionalNonEmptyString,
  WORKOS_API_KEY: optionalNonEmptyString,
  WORKOS_COOKIE_PASSWORD: optionalNonEmptyString,
  AUTH_SESSION_SECRET: optionalNonEmptyString,
  JAS_LOCAL_E2E_AUTH_HARNESS: z.enum(["true", "false"]).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const publicEnv: PublicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_JAS_WEBSITE_URL: process.env.NEXT_PUBLIC_JAS_WEBSITE_URL || undefined,
  NEXT_PUBLIC_JAS_COMMUNITY_URL: process.env.NEXT_PUBLIC_JAS_COMMUNITY_URL || undefined,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  NEXT_PUBLIC_WORKOS_REDIRECT_URI: process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI || undefined,
});

let cachedServerEnv: ServerEnv | null = null;

/**
 * Validates and returns server-only environment variables.
 * Throws if invoked in a browser context to prevent secret leakage.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    PRIVACY_NOTICE_VERSION: process.env.PRIVACY_NOTICE_VERSION || undefined,
    DATABASE_URL: process.env.DATABASE_URL,
    JAS_API_BASE_URL: process.env.JAS_API_BASE_URL,
    JAS_API_SECRET: process.env.JAS_API_SECRET,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    WORKOS_CLIENT_ID: process.env.WORKOS_CLIENT_ID,
    WORKOS_API_KEY: process.env.WORKOS_API_KEY,
    WORKOS_COOKIE_PASSWORD: process.env.WORKOS_COOKIE_PASSWORD,
    AUTH_SESSION_SECRET: process.env.AUTH_SESSION_SECRET,
    JAS_LOCAL_E2E_AUTH_HARNESS: process.env.JAS_LOCAL_E2E_AUTH_HARNESS || undefined,
  });

  if (!parsed.success) {
    const issueKeys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid server environment configuration for: ${issueKeys}`);
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}

/**
 * Resets cached server env (useful in unit tests).
 */
export function resetServerEnvCache(): void {
  cachedServerEnv = null;
}

/**
 * Returns true only when WorkOS AuthKit credentials and a >= 32-char cookie
 * password are configured on the server.
 */
export function isWorkOsConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.WORKOS_CLIENT_ID &&
    env.WORKOS_API_KEY &&
    env.WORKOS_COOKIE_PASSWORD &&
    env.WORKOS_COOKIE_PASSWORD.length >= 32 &&
    publicEnv.NEXT_PUBLIC_WORKOS_REDIRECT_URI
  );
}

function isHostedRuntimeEnvironment(): boolean {
  if (
    process.env.RENDER === "true" ||
    Boolean(process.env.RENDER_SERVICE_ID) ||
    Boolean(process.env.RENDER_EXTERNAL_URL) ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.FLY_APP_NAME) ||
    Boolean(process.env.K_SERVICE)
  ) {
    return true;
  }

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl) {
    try {
      const host = new URL(configuredAppUrl).hostname.toLowerCase();
      if (host !== "localhost" && host !== "127.0.0.1" && host !== "::1") {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}

/**
 * Local test-harness auth is permitted ONLY on non-hosted environments when
 * WorkOS is unconfigured AND either NODE_ENV !== "production" or
 * JAS_LOCAL_E2E_AUTH_HARNESS === "true". Hosted environments always fail closed.
 */
export function isLocalAuthHarnessEnabled(): boolean {
  if (isWorkOsConfigured() || isHostedRuntimeEnvironment()) {
    return false;
  }
  const env = getServerEnv();
  return env.NODE_ENV !== "production" || env.JAS_LOCAL_E2E_AUTH_HARNESS === "true";
}
