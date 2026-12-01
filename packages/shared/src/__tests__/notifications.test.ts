import { describe, expect, test } from "vitest";
import { LIMITS, markNotificationsReadBodySchema } from "../index.js";

const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

const id = (n: number) => n.toString(16).padStart(24, "0");
const ids = (count: number) => Array.from({ length: count }, (_, i) => id(i + 1));

describe("markNotificationsReadBodySchema", () => {
  test("accepts one id", () => {
    expect(markNotificationsReadBodySchema.parse({ ids: [id(1)] })).toEqual({ ids: [id(1)] });
  });

  test("accepts as many ids as the list shows", () => {
    const body = { ids: ids(LIMITS.notificationsListMax) };
    expect(markNotificationsReadBodySchema.parse(body)).toEqual(body);
  });

  test("rejects an empty list with a Croatian message", () => {
    expect(firstMessage(markNotificationsReadBodySchema.safeParse({ ids: [] }))).toBe(
      "Odaberi barem jednu obavijest.",
    );
  });

  test("rejects more ids than the list shows", () => {
    const body = { ids: ids(LIMITS.notificationsListMax + 1) };
    expect(firstMessage(markNotificationsReadBodySchema.safeParse(body))).toBe(
      "Odjednom možeš označiti najviše 30 obavijesti.",
    );
  });

  test("rejects the same id twice", () => {
    expect(firstMessage(markNotificationsReadBodySchema.safeParse({ ids: [id(1), id(1)] }))).toBe(
      "Ista obavijest je navedena dvaput.",
    );
  });

  test("rejects an id that is not an ObjectId", () => {
    expect(firstMessage(markNotificationsReadBodySchema.safeParse({ ids: ["nope"] }))).toBe(
      "Neispravan ID.",
    );
  });
});
