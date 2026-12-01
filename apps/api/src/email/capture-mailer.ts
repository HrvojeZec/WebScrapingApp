import { CapturedEmail } from "../db/models/captured-email";
import type { Mailer } from "./types";

/** Stores each message in MongoDB, so tests (and later E2E) can read the links. */
export function createCaptureMailer(): Mailer {
  return {
    transport: "capture",
    async send(message) {
      await CapturedEmail.create({ ...message, sentAt: new Date() });
    },
  };
}
