import type { Request, Response } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CSRF_COOKIE, LIMITS } from "@storeseeker/shared";
import { User, type UserDocument } from "../../../db/models/user";
import { TEST_JWT_SECRET } from "../../../test/app";
import { insertUser } from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { createSessions, SESSION_COOKIE, type Sessions } from "../session";

const NOW = new Date("2026-11-30T10:00:00Z");
let now: Date;

const sessionsWith = (jwtSecret: string) =>
  createSessions({ jwtSecret, secureCookies: false, now: () => now });

// The token the session would set as its cookie
function issueToken(sessions: Sessions, user: UserDocument): string {
  let token = "";
  const res = {
    cookie: (name: string, value: string) => {
      expect([SESSION_COOKIE, CSRF_COOKIE]).toContain(name);
      if (name === SESSION_COOKIE) token = value;
    },
  } as unknown as Response;
  sessions.issue(res, user);
  return token;
}

const requestWith = (token?: string) =>
  ({ cookies: token === undefined ? {} : { [SESSION_COOKIE]: token } }) as unknown as Request;

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

describe("currentUser", () => {
  let sessions: Sessions;
  let user: UserDocument;

  beforeAll(connectMemoryMongoDB);
  afterAll(disconnectMemoryMongoDB);
  beforeEach(async () => {
    await clearDatabase();
    now = NOW;
    sessions = sessionsWith(TEST_JWT_SECRET);
    user = await insertUser();
  });

  test("is null without a cookie", async () => {
    expect(await sessions.currentUser(requestWith())).toBeNull();
  });

  test("gives the account for a valid cookie", async () => {
    const current = await sessions.currentUser(requestWith(issueToken(sessions, user)));
    expect(current?.id).toBe(user.id);
  });

  test("is null for a tampered signature", async () => {
    const token = issueToken(sessions, user);
    const tampered = token.slice(0, -2) + (token.endsWith("AA") ? "BB" : "AA");
    expect(await sessions.currentUser(requestWith(tampered))).toBeNull();
  });

  test("is null for a token signed with another secret", async () => {
    const token = issueToken(sessionsWith("x".repeat(32)), user);
    expect(await sessions.currentUser(requestWith(token))).toBeNull();
  });

  test("is null once the session is older than its lifetime", async () => {
    const token = issueToken(sessions, user);
    now = new Date(NOW.getTime() + LIMITS.sessionTtlMs - 1_000);
    expect(await sessions.currentUser(requestWith(token))).not.toBeNull();
    now = new Date(NOW.getTime() + LIMITS.sessionTtlMs + 1_000);
    expect(await sessions.currentUser(requestWith(token))).toBeNull();
  });

  test("old session after the session version changed", async () => {
    const token = issueToken(sessions, user);
    await User.updateOne({ _id: user._id }, { $inc: { sessionVersion: 1 } });
    expect(await sessions.currentUser(requestWith(token))).toBeNull();
  });

  test("is null for a deleted account", async () => {
    const token = issueToken(sessions, user);
    await User.deleteOne({ _id: user._id });
    expect(await sessions.currentUser(requestWith(token))).toBeNull();
  });

  test("rejects a token with the none algorithm", async () => {
    const issuedAt = Math.floor(NOW.getTime() / 1000);
    const unsigned = `${base64url({ alg: "none", typ: "JWT" })}.${base64url({
      sub: user.id,
      sv: 0,
      iat: issuedAt,
      exp: issuedAt + 3600,
    })}.`;
    expect(await sessions.currentUser(requestWith(unsigned))).toBeNull();
  });

  test("is null for a cookie that is not a token", async () => {
    expect(await sessions.currentUser(requestWith("not-a-token"))).toBeNull();
  });
});
