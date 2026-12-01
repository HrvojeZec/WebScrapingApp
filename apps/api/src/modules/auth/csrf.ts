import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { CSRF_HEADER } from "@storeseeker/shared";
import { AppError } from "../../http/errors";
import { SESSION_COOKIE } from "./session";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function tokensEqual(cookieToken: unknown, headerToken: string | undefined): boolean {
  if (typeof cookieToken !== "string" || cookieToken === "" || headerToken === undefined) {
    return false;
  }
  const expected = Buffer.from(cookieToken);
  const received = Buffer.from(headerToken);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Double-submit check for requests that carry the session cookie: only a page on our origin can
 * read the CSRF cookie and copy it into the header. Requests without a session have nothing to
 * forge, and SameSite=Lax with checkOrigin still covers sign-in.
 */
export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (!UNSAFE_METHODS.has(req.method) || req.cookies[SESSION_COOKIE] === undefined) return next();
  // Spelled out instead of CSRF_COOKIE: CodeQL recognizes a CSRF check by the property name
  const cookieToken: unknown = req.cookies.storeseeker_csrf;
  if (tokensEqual(cookieToken, req.get(CSRF_HEADER))) return next();
  next(
    new AppError(
      403,
      "invalid_csrf_token",
      "Sigurnosna provjera nije prošla. Osvježi stranicu i pokušaj ponovo.",
    ),
  );
};
