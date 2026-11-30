import nodemailer from "nodemailer";
import type { Mailer } from "./types";

const GMAIL_SMTP = { host: "smtp.gmail.com", port: 465, secure: true } as const;

/** Gmail over implicit TLS with an app password; createTransport does not connect yet. */
export function createSmtpMailer(o: {
  user: string;
  appPassword: string;
  fromName: string;
}): Mailer {
  const transporter = nodemailer.createTransport({
    ...GMAIL_SMTP,
    auth: { user: o.user, pass: o.appPassword },
  });
  return {
    transport: "smtp",
    async send({ to, subject, text, html }) {
      await transporter.sendMail({
        from: { name: o.fromName, address: o.user },
        to,
        subject,
        text,
        html,
      });
    },
  };
}
