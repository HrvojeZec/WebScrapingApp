import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { LIMITS } from "@storeseeker/shared";
import type { Mailer } from "./email/types";
import { errorHandler, notFoundHandler } from "./http/error-handler";
import type { Logger } from "./http/logger";
import { createRateLimiter, type RateLimit } from "./http/rate-limit";
import { rateLimitedHandler, type ApiRateLimit } from "./http/rate-limit-api";
import { checkOrigin, requireJson } from "./http/security";
import { csrfProtection } from "./modules/auth/csrf";
import { createSessions } from "./modules/auth/session";
import { createApiRouter } from "./routes";

const HOUR_MS = 60 * 60 * 1000;

export type AppOptions = {
  clientUrl: string;
  logger: Logger;
  apiRateLimit?: ApiRateLimit;
  now?: () => Date;
  /** New "Osvježi cijene" jobs per IP; default LIMITS.refreshesPerIpPerHour in one hour. */
  refreshLimit?: RateLimit;
  jwtSecret: string;
  /** Secure session cookies (HTTPS only); on in production. */
  secureCookies?: boolean;
  /** Sign-in and registration attempts per IP; default LIMITS.loginAttempts. */
  loginLimit?: RateLimit;
  mailer: Mailer;
  /** Requests that send email per IP; default LIMITS.authEmailsPerIpPerHour in one hour. */
  emailLimit?: RateLimit;
};

// Takes its settings as arguments instead of reading env, so tests can build it without a database
export function createApp({
  clientUrl,
  logger,
  apiRateLimit = LIMITS.apiRequests,
  now = () => new Date(),
  refreshLimit = { max: LIMITS.refreshesPerIpPerHour, windowMs: HOUR_MS },
  jwtSecret,
  secureCookies = false,
  loginLimit = LIMITS.loginAttempts,
  mailer,
  emailLimit = { max: LIMITS.authEmailsPerIpPerHour, windowMs: HOUR_MS },
}: AppOptions): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: clientUrl }));
  app.use(
    pinoHttp({
      logger,
      // Method, URL and status only: headers carry cookies, and IP addresses are not logged
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  // Before body parsing, so a client over the limit costs as little as possible
  app.use(
    "/api",
    rateLimit({
      windowMs: apiRateLimit.windowMs,
      limit: apiRateLimit.max,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: rateLimitedHandler,
    }),
  );
  app.use(express.json({ limit: "10kb" }));
  app.use(checkOrigin(clientUrl));
  app.use(requireJson);
  app.use(cookieParser());
  app.use(csrfProtection);
  app.use(
    "/api",
    createApiRouter({
      now,
      refreshLimiter: createRateLimiter(refreshLimit),
      sessions: createSessions({ jwtSecret, secureCookies, now }),
      loginLimiter: createRateLimiter(loginLimit),
      emailLimiter: createRateLimiter(emailLimit),
      mailer,
      clientUrl,
    }),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
