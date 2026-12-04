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
});

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PRIVACY_NOTICE_VERSION: z.string().trim().min(1).default("1.0"),
  DATABASE_URL: optionalNonEmptyString,
  JAS_API_BASE_URL: optionalUrlString,
  JAS_API_SECRET: optionalNonEmptyString,
  TURNSTILE_SITE_KEY: optionalNonEmptyString,
  TURNSTILE_SECRET_KEY: optionalNonEmptyString,
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const publicEnv: PublicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_JAS_WEBSITE_URL: process.env.NEXT_PUBLIC_JAS_WEBSITE_URL || undefined,
  NEXT_PUBLIC_JAS_COMMUNITY_URL: process.env.NEXT_PUBLIC_JAS_COMMUNITY_URL || undefined,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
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
