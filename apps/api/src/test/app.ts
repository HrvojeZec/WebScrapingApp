import type { Express } from "express";
import { createApp, type AppOptions } from "../app";
import { createCaptureMailer } from "../email/capture-mailer";
import { createLogger } from "../http/logger";

export const TEST_CLIENT_URL = "http://localhost:5173";
export const TEST_JWT_SECRET = "test-secret-that-is-at-least-32-characters";

export function createTestApp(overrides: Partial<AppOptions> = {}): Express {
  return createApp({
    clientUrl: TEST_CLIENT_URL,
    logger: createLogger("silent"),
    jwtSecret: TEST_JWT_SECRET,
    // Integration tests read the links from CapturedEmail
    mailer: createCaptureMailer(),
    ...overrides,
  });
}
