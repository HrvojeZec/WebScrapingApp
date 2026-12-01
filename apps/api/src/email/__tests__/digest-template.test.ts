import { describe, expect, test } from "vitest";
import { priceDropDigestMessage, type DigestItem } from "../templates";

const TO = "ana@example.com";
const ACCOUNT_LINK = "http://localhost:5173/racun";
// Intl writes a no-break space between the amount and the euro sign
const EURO = " €";

const item = (overrides: Partial<DigestItem> = {}): DigestItem => ({
  title: "TV Nordtek 55",
  storeName: "Links",
  previousPriceCents: 103_999,
  priceCents: 89_999,
  link: "http://localhost:5173/proizvod/6740a1b2c3d4e5f6a7b8c9d0",
  ...overrides,
});

describe("priceDropDigestMessage", () => {
  test("has a fixed subject and is sent to the address", () => {
    const message = priceDropDigestMessage(TO, [item()], ACCOUNT_LINK);
    expect(message.to).toBe(TO);
    expect(message.subject).toBe("Pale su cijene na tvojoj listi želja");
  });

  test("the text and the html hold the title, the shop, both prices and the product link", () => {
    const one = item();
    const message = priceDropDigestMessage(TO, [one], ACCOUNT_LINK);
    for (const part of [message.text, message.html]) {
      expect(part).toContain("TV Nordtek 55");
      expect(part).toContain("Links");
      expect(part).toContain(`1.039,99${EURO}`);
      expect(part).toContain(`899,99${EURO}`);
    }
    expect(message.text).toContain(one.link);
    expect(message.html).toContain(`href="${one.link}"`);
  });

  test("a title with html is text in the html part and stays out of the subject", () => {
    const title = `<img src=x onerror=alert(1)> & "TV"`;
    const message = priceDropDigestMessage(TO, [item({ title })], ACCOUNT_LINK);
    expect(message.html).not.toContain("<img");
    expect(message.html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp; &quot;TV&quot;");
    expect(message.subject).not.toContain("img");
    expect(message.text).toContain(title);
  });

  test("15 items list the first 10 and count the other 5", () => {
    const items = Array.from({ length: 15 }, (_, i) => item({ title: `Proizvod ${i + 1}` }));
    const message = priceDropDigestMessage(TO, items, ACCOUNT_LINK);
    for (const part of [message.text, message.html]) {
      expect(part).toContain("Proizvod 10");
      expect(part).not.toContain("Proizvod 11");
      expect(part).toContain("i još 5");
    }
  });

  test("10 items need no count of the rest", () => {
    const items = Array.from({ length: 10 }, (_, i) => item({ title: `Proizvod ${i + 1}` }));
    const message = priceDropDigestMessage(TO, items, ACCOUNT_LINK);
    expect(message.text).not.toContain("i još");
    expect(message.html).not.toContain("i još");
  });

  // The text is dark, so a client with a dark default background must not show it on dark
  test("the html sets its own white background", () => {
    expect(priceDropDigestMessage(TO, [item()], ACCOUNT_LINK).html).toMatch(
      /<body style="[^"]*background-color: #ffffff/,
    );
  });

  test("both parts link to the account page to turn the emails off", () => {
    const message = priceDropDigestMessage(TO, [item()], ACCOUNT_LINK);
    expect(message.text).toContain(ACCOUNT_LINK);
    expect(message.html).toContain(`href="${ACCOUNT_LINK}"`);
  });
});
