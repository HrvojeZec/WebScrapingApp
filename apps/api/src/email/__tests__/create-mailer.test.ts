import { describe, expect, test } from "vitest";
import { loadApiEnv } from "../../config/env";
import { createCaptureLogger } from "../../test/capture-logger";
import { createLogMailer } from "../log-mailer";
import { createMailer, resolveEmailTransport } from "../create-mailer";

const BASE = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/storeseeker",
  JWT_SECRET: "x".repeat(32),
};
const SMTP = { SMTP_USER: "storeseeker.demo@gmail.com", SMTP_APP_PASSWORD: "abcd efgh ijkl mnop" };

describe("resolveEmailTransport", () => {
  test("EMAIL_TRANSPORT=capture gives capture", () => {
    expect(resolveEmailTransport(loadApiEnv({ ...BASE, EMAIL_TRANSPORT: "capture" }))).toBe(
      "capture",
    );
  });

  test("SMTP_USER and SMTP_APP_PASSWORD without EMAIL_TRANSPORT give smtp", () => {
    expect(resolveEmailTransport(loadApiEnv({ ...BASE, ...SMTP }))).toBe("smtp");
  });

  test("nothing set gives log", () => {
    expect(resolveEmailTransport(loadApiEnv(BASE))).toBe("log");
  });

  test("one SMTP variable alone still gives log", () => {
    expect(resolveEmailTransport(loadApiEnv({ ...BASE, SMTP_USER: SMTP.SMTP_USER }))).toBe("log");
  });

  test("EMAIL_TRANSPORT=smtp without the SMTP variables fails loadApiEnv and names SMTP_USER", () => {
    expect(() => loadApiEnv({ ...BASE, EMAIL_TRANSPORT: "smtp" })).toThrow(/SMTP_USER/);
  });

  test("rejects an unknown transport", () => {
    expect(() => loadApiEnv({ ...BASE, EMAIL_TRANSPORT: "sendgrid" })).toThrow(/EMAIL_TRANSPORT/);
  });

  test("EMAIL_FROM_NAME defaults to StoreSeeker", () => {
    expect(loadApiEnv(BASE).EMAIL_FROM_NAME).toBe("StoreSeeker");
  });
});

describe("createMailer", () => {
  test("builds the resolved transport without connecting", () => {
    const { logger } = createCaptureLogger();
    expect(createMailer(loadApiEnv({ ...BASE, ...SMTP }), logger).transport).toBe("smtp");
    expect(createMailer(loadApiEnv(BASE), logger).transport).toBe("log");
    expect(
      createMailer(loadApiEnv({ ...BASE, EMAIL_TRANSPORT: "capture" }), logger).transport,
    ).toBe("capture");
  });
});

describe("log mailer", () => {
  test("writes the subject and the link to the log, without the address", async () => {
    const { logger, output } = createCaptureLogger();
    const link = `http://localhost:5173/potvrda-emaila?token=${"a".repeat(64)}`;
    await createLogMailer(logger).send({
      to: "ana@example.com",
      subject: "Potvrdi e-mail adresu za StoreSeeker",
      text: `Otvori ${link}`,
      html: `<a href="${link}">Potvrdi</a>`,
    });
    expect(output()).toContain(link);
    expect(output()).toContain("Potvrdi e-mail adresu za StoreSeeker");
    expect(output()).not.toContain("ana@example.com");
  });
});
