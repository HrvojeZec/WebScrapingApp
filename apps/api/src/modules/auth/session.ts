import { randomBytes } from "node:crypto";
import type { CookieOptions, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { isValidObjectId } from "mongoose";
import { CSRF_COOKIE, LIMITS } from "@storeseeker/shared";
import { User, type UserDocument } from "../../db/models/user";
import { AppError } from "../../http/errors";

export const SESSION_COOKIE = "storeseeker_session";
const ALGORITHM = "HS256";
const SECOND_MS = 1000;
const CSRF_TOKEN_BYTES = 32;

export type Sessions = {
  issue(res: Response, user: UserDocument): void;
  clear(res: Response): void;
  /** null: no cookie, bad signature, expired, unknown account or an older sessionVersion */
  currentUser(req: Request): Promise<UserDocument | null>;
  /** puts the account in res.locals.user, or 401 unauthorized "Prijavi se za ovo." */
  requireUser: RequestHandler;
};

type SessionClaims = { sub: string; sv: number };

function isSessionClaims(payload: unknown): payload is SessionClaims {
  const claims = payload as Partial<SessionClaims> | null;
  return (
    typeof claims?.sub === "string" && isValidObjectId(claims.sub) && typeof claims.sv === "number"
  );
}

export function createSessions(o: {
  jwtSecret: string;
  secureCookies: boolean;
  now: () => Date;
}): Sessions {
  // Path /api: the browser sends the session to the API only, never with pages or assets
  const cookieOptions: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    path: "/api",
    secure: o.secureCookies,
  };
  // Readable by the page (no httpOnly) on every path, because the web copies it into a header
  const csrfCookieOptions: CookieOptions = {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: o.secureCookies,
  };
  const nowSeconds = () => Math.floor(o.now().getTime() / SECOND_MS);

  async function currentUser(req: Request): Promise<UserDocument | null> {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== "string" || token === "") return null;
    let claims: unknown;
    try {
      // Pinning the algorithm refuses unsigned ("none") and differently signed tokens
      claims = jwt.verify(token, o.jwtSecret, {
        algorithms: [ALGORITHM],
        clockTimestamp: nowSeconds(),
      });
    } catch {
      return null;
    }
    if (!isSessionClaims(claims)) return null;
    const user = await User.findById(claims.sub);
    return user && user.sessionVersion === claims.sv ? user : null;
  }

  return {
    issue(res, user) {
      // iat from the injected clock, so expiry follows now() in tests as well
      const claims = { sub: user.id, sv: user.sessionVersion, iat: nowSeconds() };
      const token = jwt.sign(claims, o.jwtSecret, {
        algorithm: ALGORITHM,
        expiresIn: LIMITS.sessionTtlMs / SECOND_MS,
      });
      res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: LIMITS.sessionTtlMs });
      res.cookie(CSRF_COOKIE, randomBytes(CSRF_TOKEN_BYTES).toString("hex"), {
        ...csrfCookieOptions,
        maxAge: LIMITS.sessionTtlMs,
      });
    },
    clear(res) {
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      res.clearCookie(CSRF_COOKIE, csrfCookieOptions);
    },
    currentUser,
    requireUser: async (req, res, next) => {
      const user = await currentUser(req);
      if (!user) return next(new AppError(401, "unauthorized", "Prijavi se za ovo."));
      res.locals.user = user;
      next();
    },
  };
}

export function sessionUser(res: Response): UserDocument {
  const user = res.locals.user as UserDocument | undefined;
  if (!user) throw new Error("sessionUser() needs requireUser before it");
  return user;
}
