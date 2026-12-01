export const EMAIL_TRANSPORTS = ["smtp", "log", "capture"] as const;
export type EmailTransport = (typeof EMAIL_TRANSPORTS)[number];

export type EmailMessage = { to: string; subject: string; text: string; html: string };

export type Mailer = {
  readonly transport: EmailTransport;
  send(message: EmailMessage): Promise<void>;
};
