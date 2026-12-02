import { API_ERROR_CODES, type LinkJobDto } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { linkLabel, pendingLinkText } from "../pending-link-text";

const job = (overrides: Partial<LinkJobDto>): LinkJobDto => ({
  id: "6744a1f0c2b9e1a2b3c4d5e6",
  url: "https://www.links.hr/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711",
  status: "queued",
  queuePosition: 0,
  error: null,
  createdAt: "2026-12-02T16:00:00Z",
  workerOnline: true,
  ...overrides,
});

describe("pendingLinkText", () => {
  it("gives the place in the queue, counting from one", () => {
    expect(pendingLinkText(job({ queuePosition: 1 }))).toBe("U redu, 2.");
    expect(pendingLinkText(job({ queuePosition: 0 }))).toBe("U redu, 1.");
  });

  it("says the worker is not running while the link waits", () => {
    expect(pendingLinkText(job({ queuePosition: 3, workerOnline: false }))).toBe(
      "Radnik nije pokrenut, dohvat čeka u redu.",
    );
  });

  it("says the product is being read while the job runs", () => {
    expect(pendingLinkText(job({ status: "running", queuePosition: null }))).toBe(
      "Dohvaćam proizvod…",
    );
  });

  it("words each failure as one sentence of its own", () => {
    const sentences = API_ERROR_CODES.map((error) =>
      pendingLinkText(job({ status: "failed", queuePosition: null, error })),
    );
    for (const sentence of sentences) expect(sentence).toMatch(/^[A-ZČĆŠŽĐ][^]*\.$/u);
    const byCode = Object.fromEntries(API_ERROR_CODES.map((code, i) => [code, sentences[i]]));
    expect(byCode.robots_forbidden).toBe(
      "Trgovina ne dopušta botovima da otvore ovu stranicu, pa je ne pratimo.",
    );
    expect(byCode.not_found).toBe("Trgovina javlja da ova stranica ne postoji.");
    expect(byCode.not_a_product).toBe("Na ovoj stranici nismo našli proizvod s cijenom.");
    expect(byCode.shop_unavailable).toBe("Trgovina nije odgovorila. Pokušaj ponovo kasnije.");
    expect(byCode.wishlist_full).toBe("Lista želja je bila puna kad je poveznica došla na red.");
    expect(byCode.no_shops).toBe("Ta trgovina je trenutno isključena.");
  });

  it("gives a general sentence for a failure without a code", () => {
    expect(pendingLinkText(job({ status: "failed", queuePosition: null, error: null }))).toBe(
      "Dohvat nije uspio. Makni poveznicu i pokušaj ponovo.",
    );
  });
});

describe("linkLabel", () => {
  it("drops the scheme and www, so the product part of a long link fits", () => {
    expect(linkLabel("https://www.emmezeta.hr/tcl-65c6k-696821.html")).toBe(
      "emmezeta.hr/tcl-65c6k-696821.html",
    );
  });
});
