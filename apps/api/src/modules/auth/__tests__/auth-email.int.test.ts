import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import type { AppOptions } from "../../../app";
import { AuthToken } from "../../../db/models/auth-token";
import { CapturedEmail } from "../../../db/models/captured-email";
import { User } from "../../../db/models/user";
import type { Mailer } from "../../../email/types";
import { testAgent } from "../../../test/agent";
import { createTestApp } from "../../../test/app";
import { insertUser, TEST_PASSWORD } from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { SESSION_COOKIE } from "../session";

const EMAIL = "ana@example.com";
const NEW_PASSWORD = "NovaLozinka456";
const SECOND_MS = 1000;
const INVALID_TOKEN = {
  error: {
    code: "invalid_token",
    message: "Poveznica nije ispravna ili je istekla. Zatraži novu.",
  },
};

beforeAll(async () => {
  await connectMemoryMongoDB();
  await Promise.all([User.init(), AuthToken.init()]);
});
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

/** An app on a clock the test moves; it starts at real time, so the TTL monitor stays out of it. */
function clockedApp(overrides: Partial<AppOptions> = {}) {
  let time = Date.now();
  const app = createTestApp({ now: () => new Date(time), ...overrides });
  return {
    app,
    advance: (ms: number) => {
      time += ms;
    },
    at: () => new Date(time),
  };
}

const emailsTo = (to: string) => CapturedEmail.find({ to }).sort({ sentAt: 1, _id: 1 }).lean();

function tokenOf(email: { text: string } | undefined, path: string): string {
  const match = email?.text.match(new RegExp(`${path}\\?token=([a-f0-9]{64})`));
  if (!match?.[1]) throw new Error(`no ${path} link in the email`);
  return match[1];
}

const hasSessionCookie = (res: request.Response) => {
  const header = res.headers["set-cookie"] as string[] | string | undefined;
  const cookies = header === undefined ? [] : Array.isArray(header) ? header : [header];
  return cookies.some(
    (cookie) => cookie.startsWith(`${SESSION_COOKIE}=`) && !/Expires=Thu, 01 Jan 1970/.test(cookie),
  );
};

describe("verification email on registration", () => {
  test("registration sends exactly one email with the verification link", async () => {
    const { app } = clockedApp();
    await request(app)
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);

    const emails = await emailsTo(EMAIL);
    expect(emails).toHaveLength(1);
    expect(emails[0]?.subject).toBe("Potvrdi e-mail adresu za StoreSeeker");
    expect(emails[0]?.text).toMatch(
      /http:\/\/localhost:5173\/potvrda-emaila\?token=[a-f0-9]{64}(\s|$)/,
    );
  });

  test("a failing mailer still registers the account", async () => {
    const failing: Mailer = {
      transport: "smtp",
      send: async () => {
        throw new Error("SMTP down");
      },
    };
    const res = await request(createTestApp({ mailer: failing }))
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    expect(res.status).toBe(201);
    expect(await User.countDocuments({ email: EMAIL })).toBe(1);
  });
});

describe("POST /api/auth/verify", () => {
  async function registered() {
    const clock = clockedApp();
    const agent = testAgent(clock.app);
    await agent
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);
    const token = tokenOf((await emailsTo(EMAIL))[0], "/potvrda-emaila");
    return { ...clock, agent, token };
  }

  test("the link verifies the address once", async () => {
    const { agent, token } = await registered();

    const res = await agent.post("/api/auth/verify").send({ token });
    expect(res.status).toBe(204);
    expect((await agent.get("/api/auth/me")).body.user.emailVerified).toBe(true);

    const again = await agent.post("/api/auth/verify").send({ token });
    expect(again.status).toBe(400);
    expect(again.body).toEqual(INVALID_TOKEN);
  });

  test("works without a session, e.g. opened in another browser", async () => {
    const { app, token } = await registered();
    expect((await request(app).post("/api/auth/verify").send({ token })).status).toBe(204);
    expect((await User.findOne({ email: EMAIL }))?.emailVerifiedAt).toBeInstanceOf(Date);
  });

  test("a link older than 24 hours is refused", async () => {
    const { app, advance, token } = await registered();
    advance(LIMITS.verifyTokenTtlMs + SECOND_MS);
    const res = await request(app).post("/api/auth/verify").send({ token });
    expect(res.status).toBe(400);
    expect(res.body).toEqual(INVALID_TOKEN);
  });

  test("a password reset token does not verify the address", async () => {
    const { app, advance } = await registered();
    advance(LIMITS.authEmailCooldownMs);
    await request(app).post("/api/auth/forgot").send({ email: EMAIL }).expect(204);
    const resetToken = tokenOf((await emailsTo(EMAIL))[1], "/nova-lozinka");

    const res = await request(app).post("/api/auth/verify").send({ token: resetToken });
    expect(res.status).toBe(400);
    expect(res.body).toEqual(INVALID_TOKEN);
    expect((await User.findOne({ email: EMAIL }))?.emailVerifiedAt).toBeNull();
  });

  test("an unknown well-formed token gets invalid_token", async () => {
    const res = await request(createTestApp())
      .post("/api/auth/verify")
      .send({ token: "a".repeat(64) });
    expect(res.status).toBe(400);
    expect(res.body).toEqual(INVALID_TOKEN);
  });
});

describe("POST /api/auth/verify/resend", () => {
  test("sends a new link and the old one stops working", async () => {
    const { app, advance } = clockedApp();
    const agent = testAgent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);
    const oldToken = tokenOf((await emailsTo(EMAIL))[0], "/potvrda-emaila");

    advance(LIMITS.authEmailCooldownMs);
    expect((await agent.post("/api/auth/verify/resend")).status).toBe(204);

    const emails = await emailsTo(EMAIL);
    expect(emails).toHaveLength(2);
    const newToken = tokenOf(emails[1], "/potvrda-emaila");
    expect((await agent.post("/api/auth/verify").send({ token: oldToken })).status).toBe(400);
    expect((await agent.post("/api/auth/verify").send({ token: newToken })).status).toBe(204);
  });

  test("within 2 minutes of the last link gets 429 with resetAt", async () => {
    const { app, at } = clockedApp();
    const agent = testAgent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);
    const sentAt = at();

    const res = await agent.post("/api/auth/verify/resend");
    expect(res.status).toBe(429);
    expect(res.body.error).toEqual({
      code: "rate_limited",
      message: expect.any(String),
      resetAt: new Date(sentAt.getTime() + LIMITS.authEmailCooldownMs).toISOString(),
    });
    expect(await emailsTo(EMAIL)).toHaveLength(1);
  });

  test("an address already verified gets 204 and no email", async () => {
    await insertUser({ email: EMAIL, verified: true });
    const agent = testAgent(createTestApp());
    await agent.post("/api/auth/login").send({ email: EMAIL, password: TEST_PASSWORD }).expect(200);

    expect((await agent.post("/api/auth/verify/resend")).status).toBe(204);
    expect(await emailsTo(EMAIL)).toHaveLength(0);
  });

  test("a guest gets 401", async () => {
    const res = await request(createTestApp()).post("/api/auth/verify/resend");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthorized");
  });
});

describe("POST /api/auth/forgot", () => {
  test("an unknown address gets 204 and no email", async () => {
    const res = await request(createTestApp())
      .post("/api/auth/forgot")
      .send({ email: "nepoznat@example.com" });
    expect(res.status).toBe(204);
    expect(await CapturedEmail.countDocuments()).toBe(0);
  });

  test("a known address written in capitals gets 204 and a reset link", async () => {
    await insertUser({ email: EMAIL });
    const res = await request(createTestApp())
      .post("/api/auth/forgot")
      .send({ email: " ANA@Example.com " });
    expect(res.status).toBe(204);

    const emails = await emailsTo(EMAIL);
    expect(emails).toHaveLength(1);
    expect(emails[0]?.subject).toBe("Nova lozinka za StoreSeeker");
    expect(emails[0]?.text).toMatch(/http:\/\/localhost:5173\/nova-lozinka\?token=[a-f0-9]{64}/);
  });

  test("a second request within 2 minutes gets 204 without a second email", async () => {
    await insertUser({ email: EMAIL });
    const { app, advance } = clockedApp();
    await request(app).post("/api/auth/forgot").send({ email: EMAIL }).expect(204);
    advance(LIMITS.authEmailCooldownMs - SECOND_MS);
    await request(app).post("/api/auth/forgot").send({ email: EMAIL }).expect(204);
    expect(await emailsTo(EMAIL)).toHaveLength(1);

    advance(SECOND_MS);
    await request(app).post("/api/auth/forgot").send({ email: EMAIL }).expect(204);
    expect(await emailsTo(EMAIL)).toHaveLength(2);
  });

  test("the third email request from one IP over a limit of two gets 429", async () => {
    const app = createTestApp({ emailLimit: { max: 2, windowMs: 60 * 60 * SECOND_MS } });
    const forgot = (n: number) =>
      request(app)
        .post("/api/auth/forgot")
        .send({ email: `osoba${n}@example.com` });
    expect((await forgot(1)).status).toBe(204);
    expect((await forgot(2)).status).toBe(204);
    const third = await forgot(3);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe("rate_limited");
  });
});

describe("POST /api/auth/reset", () => {
  async function resetRequested() {
    const user = await insertUser({ email: EMAIL });
    const clock = clockedApp();
    await request(clock.app).post("/api/auth/forgot").send({ email: EMAIL }).expect(204);
    const token = tokenOf((await emailsTo(EMAIL))[0], "/nova-lozinka");
    return { ...clock, user, token };
  }

  test("sets the password, verifies the address and signs in", async () => {
    const { app, token } = await resetRequested();
    const agent = testAgent(app);

    const res = await agent.post("/api/auth/reset").send({ token, password: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: EMAIL, emailVerified: true });
    expect(hasSessionCookie(res)).toBe(true);
    expect((await agent.get("/api/auth/me")).body.user.email).toBe(EMAIL);
  });

  test("reset ends other sessions", async () => {
    const { app, token } = await resetRequested();
    const before = testAgent(app);
    await before
      .post("/api/auth/login")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(200);

    await request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD }).expect(200);

    expect((await before.get("/api/auth/me")).body).toEqual({ user: null });
  });

  test("the old password stops working and the new one works", async () => {
    const { app, token } = await resetRequested();
    await request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD }).expect(200);

    const login = (password: string) =>
      request(app).post("/api/auth/login").send({ email: EMAIL, password });
    expect((await login(TEST_PASSWORD)).status).toBe(401);
    expect((await login(NEW_PASSWORD)).status).toBe(200);
  });

  test("the same token twice: the second gets invalid_token", async () => {
    const { app, token } = await resetRequested();
    await request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD }).expect(200);
    const again = await request(app)
      .post("/api/auth/reset")
      .send({ token, password: "TrecaLozinka789" });
    expect(again.status).toBe(400);
    expect(again.body).toEqual(INVALID_TOKEN);
  });

  test("two requests with one token at once: exactly one 200", async () => {
    const { app, token } = await resetRequested();
    const reset = () =>
      request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD });
    const statuses = (await Promise.all([reset(), reset()])).map((res) => res.status);
    expect(statuses.sort()).toEqual([200, 400]);
  });

  test("a link older than 1 hour is refused", async () => {
    const { app, advance, token } = await resetRequested();
    advance(LIMITS.resetTokenTtlMs + SECOND_MS);
    const res = await request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body).toEqual(INVALID_TOKEN);
  });

  test("a weak password gets 400 and keeps the token valid", async () => {
    const { app, token } = await resetRequested();
    const weak = await request(app).post("/api/auth/reset").send({ token, password: "kratka" });
    expect(weak.status).toBe(400);
    expect(weak.body.error.message).toBe("Lozinka mora imati barem 8 znakova.");

    await request(app).post("/api/auth/reset").send({ token, password: NEW_PASSWORD }).expect(200);
  });

  test("a verification token does not reset the password", async () => {
    const { app } = clockedApp();
    await request(app)
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);
    const verifyToken = tokenOf((await emailsTo(EMAIL))[0], "/potvrda-emaila");

    const res = await request(app)
      .post("/api/auth/reset")
      .send({ token: verifyToken, password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body).toEqual(INVALID_TOKEN);
  });
});

describe("account deletion", () => {
  test("deletes the account's one-time links as well", async () => {
    const { app } = clockedApp();
    const agent = testAgent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(201);
    expect(await AuthToken.countDocuments()).toBe(1);

    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);
    expect(await AuthToken.countDocuments()).toBe(0);
  });
});
