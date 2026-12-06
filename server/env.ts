import { z } from "zod";
import "dotenv/config";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DISCORD_CLIENT_ID: z.string().min(1, "DISCORD_CLIENT_ID is required"),
  DISCORD_CLIENT_SECRET: z.string().min(1, "DISCORD_CLIENT_SECRET is required"),
  DISCORD_BOT_TOKEN: z.string().min(1, "DISCORD_BOT_TOKEN is required"),
  DISCORD_REDIRECT_URI: z.string().url("DISCORD_REDIRECT_URI must be a valid URL"),
  DISCORD_GUILD_ID: z.string().optional().default(""),
  ALLOWED_ROLE_IDS: z.string().optional().default(""),
  OWNER_DISCORD_ID: z.string().min(1, "OWNER_DISCORD_ID is required"),
  FINDINGS_ENCRYPTION_KEY: z
    .string()
    .length(64, "FINDINGS_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  AUTH_TEST_MODE: z
    .string()
    .optional()
    .transform((val) => val === "true" || val === "1"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("FATAL: Environment validation failed:");
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;

// Security rule §8: The app refuses to start if AUTH_TEST_MODE is true in production
if (env.NODE_ENV === "production" && env.AUTH_TEST_MODE) {
  console.error("FATAL: AUTH_TEST_MODE cannot be enabled in production mode!");
  process.exit(1);
}

const allowedOrigins = new Set<string>([new URL(env.DISCORD_REDIRECT_URI).origin]);
if (env.NODE_ENV !== "production") {
  allowedOrigins.add(`http://localhost:${env.PORT}`);
  allowedOrigins.add(`http://127.0.0.1:${env.PORT}`);
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (allowedOrigins.has(origin)) return true;
  if (env.NODE_ENV !== "production") {
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  }
  return false;
}
