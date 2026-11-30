import type { Logger } from "../http/logger";
import type { Mailer } from "./types";

/** Writes the message to the log instead of sending it: the text holds the link, never the address. */
export function createLogMailer(logger: Logger): Mailer {
  return {
    transport: "log",
    async send({ subject, text }) {
      logger.info({ subject, text }, "email not sent (log transport)");
    },
  };
}
