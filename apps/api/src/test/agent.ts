import type { Express } from "express";
import request from "supertest";
import { CSRF_COOKIE, CSRF_HEADER } from "@storeseeker/shared";

const csrfCookiePattern = new RegExp(`^${CSRF_COOKIE}=([^;]*)`);

/** A supertest agent that, like the web client, echoes the CSRF cookie in the CSRF header. */
export function testAgent(app: Express) {
  const agent = request.agent(app);
  let token: string | undefined;
  agent.use((req: request.Request) => {
    if (token) req.set(CSRF_HEADER, token);
    req.on("response", (res: { headers: Record<string, string[] | string | undefined> }) => {
      const header = res.headers["set-cookie"];
      const cookies = header === undefined ? [] : Array.isArray(header) ? header : [header];
      for (const cookie of cookies) {
        const match = cookie.match(csrfCookiePattern);
        if (match) token = match[1];
      }
    });
  });
  return agent;
}
