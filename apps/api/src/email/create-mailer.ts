import type { EmailEnv } from "../config/env";
import type { Logger } from "../http/logger";
import { createCaptureMailer } from "./capture-mailer";
import { createLogMailer } from "./log-mailer";
import { createSmtpMailer } from "./smtp-mailer";
import type { EmailTransport, Mailer } from "./types";

export function resolveEmailTransport(env: EmailEnv): EmailTransport {
  if (env.EMAIL_TRANSPORT) return env.EMAIL_TRANSPORT;
  return env.SMTP_USER && env.SMTP_APP_PASSWORD ? "smtp" : "log";
}

export function createMailer(env: EmailEnv, logger: Logger): Mailer {
  const transport = resolveEmailTransport(env);
  switch (transport) {
    case "smtp":
      // loadApiEnv and loadWorkerEnv refuse EMAIL_TRANSPORT=smtp without both variables
      return createSmtpMailer({
        user: env.SMTP_USER ?? "",
        appPassword: env.SMTP_APP_PASSWORD ?? "",
        fromName: env.EMAIL_FROM_NAME,
      });
    case "log":
      return createLogMailer(logger);
    case "capture":
      return createCaptureMailer();
  }
}
