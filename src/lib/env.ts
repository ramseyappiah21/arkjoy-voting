import { z } from "zod";

const serverSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  PAYSTACK_SECRET_KEY: z.string().min(1).optional(),
  PAYSTACK_PUBLIC_KEY: z.string().min(1).optional(),
  PAYSTACK_WEBHOOK_SECRET: z.string().min(1).optional(),
  PLATFORM_COMMISSION_PERCENT: z.coerce.number().min(0).max(100).default(30),
  USE_MOCK_DATA: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function resetEnvCache() {
  cached = null;
}

function shouldEnforceLiveConfig() {
  // Avoid breaking `next build` locally. Enforce on Vercel production or explicit flag.
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.ARKJOY_ENFORCE_LIVE === "true"
  );
}

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY,
    PAYSTACK_PUBLIC_KEY: process.env.PAYSTACK_PUBLIC_KEY,
    PAYSTACK_WEBHOOK_SECRET: process.env.PAYSTACK_WEBHOOK_SECRET,
    PLATFORM_COMMISSION_PERCENT: process.env.PLATFORM_COMMISSION_PERCENT,
    USE_MOCK_DATA: process.env.USE_MOCK_DATA ?? "true",
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.message}`);
  }

  const env = parsed.data;

  if (shouldEnforceLiveConfig()) {
    if (env.USE_MOCK_DATA) {
      throw new Error(
        "USE_MOCK_DATA=true is not allowed in live production. Set USE_MOCK_DATA=false.",
      );
    }
    const missing: string[] = [];
    if (!env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      missing.push("SUPABASE_SERVICE_ROLE_KEY");
    }
    if (!env.PAYSTACK_SECRET_KEY) missing.push("PAYSTACK_SECRET_KEY");
    if (!env.PAYSTACK_PUBLIC_KEY) missing.push("PAYSTACK_PUBLIC_KEY");
    if (!env.PAYSTACK_WEBHOOK_SECRET) missing.push("PAYSTACK_WEBHOOK_SECRET");
    if (
      !env.NEXT_PUBLIC_APP_URL ||
      env.NEXT_PUBLIC_APP_URL.includes("localhost")
    ) {
      missing.push("NEXT_PUBLIC_APP_URL (public HTTPS URL)");
    }
    if (missing.length > 0) {
      throw new Error(
        `Production misconfigured. Missing: ${missing.join(", ")}`,
      );
    }
  }

  cached = env;
  return cached;
}

export function hasSupabase(): boolean {
  const env = getEnv();
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      !env.USE_MOCK_DATA,
  );
}

export function hasPaystack(): boolean {
  const env = getEnv();
  return Boolean(env.PAYSTACK_SECRET_KEY && !env.USE_MOCK_DATA);
}
