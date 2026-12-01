import { z } from "zod";
import { EMAIL_TRANSPORTS } from "../email/types";
import { LOG_LEVELS } from "../http/logger";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string({ error: "is required" })
    .regex(/^mongodb(\+srv)?:\/\//, "must start with mongodb:// or mongodb+srv://"),
  // Overrides the database in the URI, e.g. storeseeker-demo for the seeded demo data
  MONGODB_DB_NAME: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,38}$/, "must be 1-38 letters, digits, _ or -")
    .optional(),
  // cors() compares the origin as an exact string, so "http://localhost:5173/" would block every request
  CLIENT_URL: z
    .url()
    .default("http://localhost:5173")
    .transform((value) => new URL(value).origin),
  LOG_LEVEL: z.enum(LOG_LEVELS).default("info"),
});

// The API sends account emails and the worker the price-drop digest; the scripts send none
const emailFields = {
  // Unset: smtp when both SMTP variables are set, otherwise log
  EMAIL_TRANSPORT: z.enum(EMAIL_TRANSPORTS).optional(),
  SMTP_USER: z.email("must be an email address").optional(),
  // Google shows app passwords in groups of four; the spaces are not part of it
  SMTP_APP_PASSWORD: z
    .string()
    .transform((value) => value.replace(/\s+/g, ""))
    .optional(),
  EMAIL_FROM_NAME: z.string().max(64).default("StoreSeeker"),
};

function requireSmtpVariables(
  env: { EMAIL_TRANSPORT?: string; SMTP_USER?: string; SMTP_APP_PASSWORD?: string },
  ctx: z.RefinementCtx,
) {
  if (env.EMAIL_TRANSPORT !== "smtp") return;
  for (const key of ["SMTP_USER", "SMTP_APP_PASSWORD"] as const) {
    if (!env[key])
      ctx.addIssue({ code: "custom", path: [key], message: "is required by EMAIL_TRANSPORT=smtp" });
  }
}

// Only the API server signs sessions, so the worker and the scripts need no secret
export const apiEnvSchema = envSchema
  .extend({
    JWT_SECRET: z.string({ error: "is required" }).min(32, "must be at least 32 characters"),
    ...emailFields,
  })
  .superRefine(requireSmtpVariables);

export const workerEnvSchema = envSchema.extend(emailFields).superRefine(requireSmtpVariables);

export type Env = z.infer<typeof envSchema>;
export type ApiEnv = z.infer<typeof apiEnvSchema>;
export type EmailEnv = Pick<
  ApiEnv,
  "EMAIL_TRANSPORT" | "SMTP_USER" | "SMTP_APP_PASSWORD" | "EMAIL_FROM_NAME"
>;
export type WorkerEnv = Env & EmailEnv;

function parseEnv<T>(schema: z.ZodType<T>, source: NodeJS.ProcessEnv): T {
  // Empty values (e.g. "MONGODB_URI=" in .env) count as missing, so defaults and "is required" apply
  const input = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(input);
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
  }
  return result.data;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return parseEnv(envSchema, source);
}

export function loadApiEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  return parseEnv(apiEnvSchema, source);
}

export function loadWorkerEnv(source: NodeJS.ProcessEnv = process.env): WorkerEnv {
  return parseEnv(workerEnvSchema, source);
}
