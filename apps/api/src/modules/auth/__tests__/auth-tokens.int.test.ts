import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import { AuthToken } from "../../../db/models/auth-token";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { consumeAuthToken, issueAuthToken, lastIssuedAt } from "../auth-tokens";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

beforeAll(async () => {
  await connectMemoryMongoDB();
  await AuthToken.init();
});
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

// Real time, so MongoDB's TTL monitor never removes a token a test still expects to be valid
const now = () => new Date();

describe("issueAuthToken", () => {
  test("returns 64 hex characters and stores only their SHA-256", async () => {
    const userId = new Types.ObjectId();
    const issuedAt = now();
    const token = await issueAuthToken(userId, "verify", issuedAt);

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    const stored = await AuthToken.find().lean();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ userId, type: "verify", tokenHash: sha256(token) });
    expect(JSON.stringify(stored)).not.toContain(token);
    expect(stored[0]?.createdAt).toEqual(issuedAt);
    expect(stored[0]?.expiresAt).toEqual(new Date(issuedAt.getTime() + LIMITS.verifyTokenTtlMs));
  });

  test("a reset token lasts resetTokenTtlMs", async () => {
    const issuedAt = now();
    await issueAuthToken(new Types.ObjectId(), "reset", issuedAt);
    const stored = await AuthToken.findOne().lean();
    expect(stored?.expiresAt).toEqual(new Date(issuedAt.getTime() + LIMITS.resetTokenTtlMs));
  });

  test("a new token replaces older ones of its type only", async () => {
    const userId = new Types.ObjectId();
    const other = new Types.ObjectId();
    const first = await issueAuthToken(userId, "verify", now());
    await issueAuthToken(userId, "reset", now());
    await issueAuthToken(other, "verify", now());
    const second = await issueAuthToken(userId, "verify", now());

    expect(await consumeAuthToken(first, "verify", now())).toBeNull();
    expect(await consumeAuthToken(second, "verify", now())).toEqual(userId);
    expect(await AuthToken.countDocuments({ userId, type: "reset" })).toBe(1);
    expect(await AuthToken.countDocuments({ userId: other })).toBe(1);
  });

  test("the expiry has a TTL index", async () => {
    const indexes = await AuthToken.collection.indexes();
    expect(indexes.find((index) => index.key.expiresAt === 1)?.expireAfterSeconds).toBe(0);
    expect(indexes.find((index) => index.key.tokenHash === 1)?.unique).toBe(true);
  });
});

describe("consumeAuthToken", () => {
  test("works once", async () => {
    const userId = new Types.ObjectId();
    const token = await issueAuthToken(userId, "reset", now());
    expect(await consumeAuthToken(token, "reset", now())).toEqual(userId);
    expect(await consumeAuthToken(token, "reset", now())).toBeNull();
  });

  test("refuses a token of the other type and keeps it", async () => {
    const userId = new Types.ObjectId();
    const token = await issueAuthToken(userId, "reset", now());
    expect(await consumeAuthToken(token, "verify", now())).toBeNull();
    expect(await consumeAuthToken(token, "reset", now())).toEqual(userId);
  });

  test("refuses a token at its expiry, before the TTL monitor removes it", async () => {
    const issuedAt = now();
    const token = await issueAuthToken(new Types.ObjectId(), "reset", issuedAt);
    const expiry = new Date(issuedAt.getTime() + LIMITS.resetTokenTtlMs);
    expect(await consumeAuthToken(token, "reset", expiry)).toBeNull();
  });

  test("two consumers at once: exactly one gets the account", async () => {
    const userId = new Types.ObjectId();
    const token = await issueAuthToken(userId, "reset", now());
    const results = await Promise.all([
      consumeAuthToken(token, "reset", now()),
      consumeAuthToken(token, "reset", now()),
    ]);
    expect(results.filter((result) => result !== null)).toHaveLength(1);
  });
});

describe("lastIssuedAt", () => {
  test("gives the time of the live token of the type, or null", async () => {
    const userId = new Types.ObjectId();
    expect(await lastIssuedAt(userId, "verify")).toBeNull();
    const issuedAt = now();
    await issueAuthToken(userId, "verify", issuedAt);
    expect(await lastIssuedAt(userId, "verify")).toEqual(issuedAt);
    expect(await lastIssuedAt(userId, "reset")).toBeNull();
  });
});
