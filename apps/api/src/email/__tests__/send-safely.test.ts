import { describe, expect, test } from "vitest";
import { createCaptureLogger } from "../../test/capture-logger";
import { sendSafely } from "../send-safely";
import type { EmailMessage, Mailer } from "../types";

const MESSAGE: EmailMessage = {
  to: "ana@example.com",
  subject: "Nova lozinka za StoreSeeker",
  text: "tekst",
  html: "<p>tekst</p>",
};

describe("sendSafely", () => {
  test("returns true when the mailer sends", async () => {
    const sent: EmailMessage[] = [];
    const mailer: Mailer = { transport: "log", send: async (m) => void sent.push(m) };
    expect(await sendSafely(mailer, MESSAGE, createCaptureLogger().logger)).toBe(true);
    expect(sent).toEqual([MESSAGE]);
  });

  test("a failing mailer gives false and logs the subject, but not the address", async () => {
    const { logger, output } = createCaptureLogger();
    const failure = Object.assign(new Error("550 Recipient ana@example.com rejected"), {
      code: "EENVELOPE",
    });
    const mailer: Mailer = {
      transport: "smtp",
      send: async () => {
        throw failure;
      },
    };

    expect(await sendSafely(mailer, MESSAGE, logger)).toBe(false);
    expect(output()).toContain("Nova lozinka za StoreSeeker");
    expect(output()).toContain("EENVELOPE");
    expect(output()).not.toContain("ana@example.com");
  });
});
