import type { Logger } from "../http/logger";
import type { EmailMessage, Mailer } from "./types";

type SmtpFailure = { code?: unknown; responseCode?: unknown; command?: unknown };

/** Never throws: logs the failure with the subject (no address) and returns false. */
export async function sendSafely(
  mailer: Mailer,
  message: EmailMessage,
  logger: Logger,
): Promise<boolean> {
  try {
    await mailer.send(message);
    return true;
  } catch (error) {
    // Only the SMTP codes: the error text can quote the recipient's address
    const { code, responseCode, command } = (error ?? {}) as SmtpFailure;
    logger.error(
      { subject: message.subject, transport: mailer.transport, code, responseCode, command },
      "email not sent",
    );
    return false;
  }
}
