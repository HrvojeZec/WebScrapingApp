import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CategoryState } from "../../../db/models/category-state";
import { User } from "../../../db/models/user";
import { testAgent } from "../../../test/agent";
import { createTestApp, TEST_CLIENT_URL } from "../../../test/app";
import { insertUser, TEST_PASSWORD } from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { USER_DATA_MODELS } from "../auth.service";
import { SESSION_COOKIE } from "../session";

const EMAIL = "ana@example.com";
const WRONG_CREDENTIALS = {
  error: { code: "invalid_credentials", message: "Pogrešan e-mail ili lozinka." },
};

const setCookies = (res: request.Response): string[] => {
  const header = res.headers["set-cookie"] as string[] | string | undefined;
  return header === undefined ? [] : Array.isArray(header) ? header : [header];
};
const sessionCookie = (res: request.Response) =>
  setCookies(res).find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
const isCleared = (cookie: string | undefined) =>
  cookie !== undefined && (/Max-Age=0/.test(cookie) || /Expires=Thu, 01 Jan 1970/.test(cookie));

beforeAll(async () => {
  await connectMemoryMongoDB();
  // The unique index on email must exist before the concurrent registration test
  await User.init();
});
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

describe("POST /api/auth/register", () => {
  test("creates an unverified account and signs it in with a session cookie", async () => {
    const res = await request(createTestApp())
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      user: {
        id: expect.any(String),
        email: EMAIL,
        emailVerified: false,
        emailAlerts: true,
        createdAt: expect.any(String),
      },
    });
    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\/api(;|$)/);
    expect(cookie).toMatch(/Max-Age=604800/);
    expect(cookie).not.toMatch(/Secure/);

    const stored = await User.findOne({ email: EMAIL }).lean();
    expect(stored?.passwordHash.startsWith("$2")).toBe(true);
    expect(stored?.passwordHash).not.toContain(TEST_PASSWORD);
  });

  test("marks the cookie Secure when secureCookies is on", async () => {
    const res = await request(createTestApp({ secureCookies: true }))
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    expect(sessionCookie(res)).toMatch(/Secure/);
  });

  test("the same address written differently is taken", async () => {
    const app = createTestApp();
    const first = await request(app)
      .post("/api/auth/register")
      .send({ email: " Ana@Example.COM ", password: TEST_PASSWORD });
    expect(first.status).toBe(201);
    expect(first.body.user.email).toBe(EMAIL);

    const second = await request(app)
      .post("/api/auth/register")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("email_taken");
    expect(sessionCookie(second)).toBeUndefined();
  });

  test("two registrations of one address at once give one 201 and one 409", async () => {
    const app = createTestApp();
    const register = () =>
      request(app).post("/api/auth/register").send({ email: EMAIL, password: TEST_PASSWORD });
    const statuses = (await Promise.all([register(), register()])).map((res) => res.status);
    expect(statuses.sort()).toEqual([201, 409]);
    expect(await User.countDocuments({ email: EMAIL })).toBe(1);
  });

  test("rejects a short password", async () => {
    const res = await request(createTestApp())
      .post("/api/auth/register")
      .send({ email: EMAIL, password: "kratka" });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Lozinka mora imati barem 8 znakova.");
  });
});

describe("POST /api/auth/login", () => {
  test("signs in with the right password", async () => {
    await insertUser({ email: EMAIL });
    const res = await request(createTestApp())
      .post("/api/auth/login")
      .send({ email: " ANA@example.com", password: TEST_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(EMAIL);
    expect(sessionCookie(res)).toBeDefined();
  });

  test("a wrong password and an unknown address get the same 401", async () => {
    await insertUser({ email: EMAIL });
    const app = createTestApp();
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, password: "Pogresna123" });
    const unknown = await request(app)
      .post("/api/auth/login")
      .send({ email: "nepoznat@example.com", password: TEST_PASSWORD });

    for (const res of [wrongPassword, unknown]) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(WRONG_CREDENTIALS);
      expect(sessionCookie(res)).toBeUndefined();
    }
  });

  test("the third attempt over a limit of two gets 429 with resetAt", async () => {
    const app = createTestApp({ loginLimit: { max: 2, windowMs: 60_000 } });
    const attempt = () =>
      request(app).post("/api/auth/login").send({ email: EMAIL, password: "Pogresna123" });
    await attempt();
    await attempt();
    const res = await attempt();
    expect(res.status).toBe(429);
    expect(res.body.error).toEqual({
      code: "rate_limited",
      message: expect.any(String),
      resetAt: expect.any(String),
    });
  });

  test("a request from another origin is refused", async () => {
    await insertUser({ email: EMAIL });
    const res = await request(createTestApp())
      .post("/api/auth/login")
      .set("Origin", "https://evil.example")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("forbidden_origin");
  });
});

describe("GET /api/auth/me and POST /api/auth/logout", () => {
  test("a guest gets 200 with no user", async () => {
    const res = await request(createTestApp()).get("/api/auth/me");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  test("a signed-in user gets the account without the password hash, until signing out", async () => {
    await insertUser({ email: EMAIL, verified: true });
    const agent = testAgent(createTestApp());
    await agent
      .post("/api/auth/login")
      .set("Origin", TEST_CLIENT_URL)
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(200);

    const me = await agent.get("/api/auth/me");
    expect(me.body).toEqual({
      user: {
        id: expect.any(String),
        email: EMAIL,
        emailVerified: true,
        emailAlerts: true,
        createdAt: expect.any(String),
      },
    });
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash|\$2/);

    const logout = await agent.post("/api/auth/logout");
    expect(logout.status).toBe(204);
    expect(isCleared(sessionCookie(logout))).toBe(true);
    expect((await agent.get("/api/auth/me")).body).toEqual({ user: null });
  });
});

describe("PATCH /api/auth/preferences", () => {
  async function signedIn() {
    await insertUser({ email: EMAIL, verified: true });
    const agent = testAgent(createTestApp());
    await agent.post("/api/auth/login").send({ email: EMAIL, password: TEST_PASSWORD }).expect(200);
    return agent;
  }

  test("turns email alerts off, and me returns the new value", async () => {
    const agent = await signedIn();
    const res = await agent.patch("/api/auth/preferences").send({ emailAlerts: false });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: EMAIL, emailAlerts: false });
    expect((await agent.get("/api/auth/me")).body.user.emailAlerts).toBe(false);
    expect((await User.findOne({ email: EMAIL }).lean())?.emailAlerts).toBe(false);

    const back = await agent.patch("/api/auth/preferences").send({ emailAlerts: true });
    expect(back.body.user.emailAlerts).toBe(true);
  });

  test("a guest gets 401", async () => {
    const res = await request(createTestApp())
      .patch("/api/auth/preferences")
      .send({ emailAlerts: false });
    expect(res.status).toBe(401);
  });

  test("a non-boolean value and an extra field get 400 and change nothing", async () => {
    const agent = await signedIn();
    const wrongType = await agent.patch("/api/auth/preferences").send({ emailAlerts: "no" });
    expect(wrongType.status).toBe(400);
    const extra = await agent
      .patch("/api/auth/preferences")
      .send({ emailAlerts: false, emailVerifiedAt: null });
    expect(extra.status).toBe(400);
    expect((await User.findOne({ email: EMAIL }).lean())?.emailAlerts).toBe(true);
  });
});

describe("POST /api/auth/delete", () => {
  async function signedIn() {
    const user = await insertUser({ email: EMAIL });
    const agent = testAgent(createTestApp());
    await agent.post("/api/auth/login").send({ email: EMAIL, password: TEST_PASSWORD }).expect(200);
    return { user, agent };
  }

  test("a guest gets 401 unauthorized", async () => {
    const res = await request(createTestApp())
      .post("/api/auth/delete")
      .send({ password: TEST_PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: "unauthorized", message: "Prijavi se za ovo." });
  });

  test("a wrong password gets 401 invalid_credentials and keeps the account", async () => {
    const { agent } = await signedIn();
    const res = await agent.post("/api/auth/delete").send({ password: "Pogresna123" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("invalid_credentials");
    expect(await User.countDocuments()).toBe(1);
  });

  test("the right password deletes the account and ends the session", async () => {
    const { agent } = await signedIn();
    const res = await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD });
    expect(res.status).toBe(204);
    expect(isCleared(sessionCookie(res))).toBe(true);
    expect(await User.countDocuments()).toBe(0);

    const login = await request(createTestApp())
      .post("/api/auth/login")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    expect(login.status).toBe(401);
  });

  test("USER_DATA_MODELS lists every model with a userId, and none keeps the user's data", async () => {
    const withUserId = mongoose
      .modelNames()
      .filter((name) => mongoose.model(name).schema.path("userId") !== undefined)
      .sort();
    expect(USER_DATA_MODELS.map((model) => model.modelName).sort()).toEqual(withUserId);

    const { user, agent } = await signedIn();
    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);
    for (const model of USER_DATA_MODELS) {
      expect(await model.countDocuments({ userId: user._id })).toBe(0);
    }
  });

  test("deleting the account keeps the category tracked but forgets who added it", async () => {
    const { user, agent } = await signedIn();
    const since = new Date("2026-12-01T10:00:00Z");
    await CategoryState.create({ _id: "mreza", trackedSince: since, trackedBy: user._id });
    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);
    const state = await CategoryState.findById("mreza").lean();
    expect(state?.trackedSince).toEqual(since);
    expect(state?.trackedBy).toBeNull();
  });
});

describe("CSRF protection", () => {
  const csrfCookie = (res: request.Response) =>
    setCookies(res).find((cookie) => cookie.startsWith("storeseeker_csrf="));

  async function signedInWithoutHeader() {
    await insertUser({ email: EMAIL });
    // A plain agent keeps the cookies but never sends the token header, like a forged form
    const agent = request.agent(createTestApp());
    const login = await agent
      .post("/api/auth/login")
      .send({ email: EMAIL, password: TEST_PASSWORD })
      .expect(200);
    const token = csrfCookie(login)?.match(/^storeseeker_csrf=([^;]*)/)?.[1] ?? "";
    return { agent, token };
  }

  test("signing in sets a CSRF cookie the page can read", async () => {
    await insertUser({ email: EMAIL });
    const res = await request(createTestApp())
      .post("/api/auth/login")
      .send({ email: EMAIL, password: TEST_PASSWORD });
    const cookie = csrfCookie(res);
    expect(cookie).toMatch(/^storeseeker_csrf=[a-f0-9]{64};/);
    expect(cookie).not.toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/(;|$)/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=604800/);
  });

  test("a request with the session cookie but without the header gets 403 and changes nothing", async () => {
    const { agent } = await signedInWithoutHeader();
    const res = await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("invalid_csrf_token");
    expect(await User.countDocuments()).toBe(1);
  });

  test("a wrong token gets 403", async () => {
    const { agent } = await signedInWithoutHeader();
    const res = await agent
      .post("/api/auth/delete")
      .set("X-CSRF-Token", "0".repeat(64))
      .send({ password: TEST_PASSWORD });
    expect(res.status).toBe(403);
    expect(await User.countDocuments()).toBe(1);
  });

  test("the token from the cookie in the header lets the request through", async () => {
    const { agent, token } = await signedInWithoutHeader();
    const res = await agent
      .post("/api/auth/delete")
      .set("X-CSRF-Token", token)
      .send({ password: TEST_PASSWORD });
    expect(res.status).toBe(204);
  });

  test("GET needs no token", async () => {
    const { agent } = await signedInWithoutHeader();
    expect((await agent.get("/api/auth/me")).body.user.email).toBe(EMAIL);
  });

  test("signing out clears the CSRF cookie as well", async () => {
    const { agent, token } = await signedInWithoutHeader();
    const res = await agent.post("/api/auth/logout").set("X-CSRF-Token", token);
    expect(res.status).toBe(204);
    expect(isCleared(csrfCookie(res))).toBe(true);
  });
});
