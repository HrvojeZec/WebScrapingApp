import { Router, type Request, type RequestHandler } from "express";
import {
  deleteAccountBodySchema,
  EMAIL_LINK_PATHS,
  forgotPasswordBodySchema,
  LIMITS,
  loginBodySchema,
  preferencesBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  tokenBodySchema,
  type DeleteAccountBody,
  type ForgotPasswordBody,
  type LoginBody,
  type PreferencesBody,
  type RegisterBody,
  type ResetPasswordBody,
  type SessionDto,
  type TokenBody,
  type UserResponse,
} from "@storeseeker/shared";
import { User, type UserDocument } from "../../db/models/user";
import { sendSafely } from "../../email/send-safely";
import { resetPasswordMessage, verifyEmailMessage } from "../../email/templates";
import type { Mailer } from "../../email/types";
import { AppError } from "../../http/errors";
import type { RateLimiter } from "../../http/rate-limit";
import { validate } from "../../http/validate";
import { issueAuthToken, lastIssuedAt, type AuthTokenType } from "./auth-tokens";
import {
  authenticate,
  deleteAccount,
  registerUser,
  resetPassword,
  verifyEmail,
} from "./auth.service";
import { verifyPassword } from "./passwords";
import { sessionUser, type Sessions } from "./session";
import { toUserDto } from "./to-dto";

export type AuthDeps = {
  sessions: Sessions;
  loginLimiter: RateLimiter;
  /** Requests that send email, per IP. */
  emailLimiter: RateLimiter;
  mailer: Mailer;
  /** The web origin the email links open. */
  clientUrl: string;
  now: () => Date;
};

const clientKey = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";
const wrongCredentials = () =>
  new AppError(401, "invalid_credentials", "Pogrešan e-mail ili lozinka.");
const rateLimited = (message: string, resetAt: Date) =>
  new AppError(429, "rate_limited", message, { resetAt: resetAt.toISOString() });

export function createAuthRouter({
  sessions,
  loginLimiter,
  emailLimiter,
  mailer,
  clientUrl,
  now,
}: AuthDeps): Router {
  const router = Router();

  // Counted before the body is checked, so every request costs an attempt whatever the answer
  const limitBy =
    (limiter: RateLimiter, message: string): RequestHandler =>
    (req, _res, next) => {
      const verdict = limiter.consume(clientKey(req), now());
      if (!verdict.ok) return next(rateLimited(message, verdict.resetAt));
      next();
    };
  const limitAttempts = limitBy(
    loginLimiter,
    "Previše pokušaja. Pokušaj ponovo za nekoliko minuta.",
  );
  const limitEmails = limitBy(emailLimiter, "Previše zahtjeva za e-mail. Pokušaj ponovo kasnije.");

  const linkTo = (path: string, token: string) => {
    const url = new URL(path, clientUrl);
    url.searchParams.set("token", token);
    return url.toString();
  };

  /** When the address may get the next email of this type, or null when it may get one now. */
  async function cooldownEndsAt(user: UserDocument, type: AuthTokenType): Promise<Date | null> {
    const last = await lastIssuedAt(user._id, type);
    if (!last) return null;
    const endsAt = new Date(last.getTime() + LIMITS.authEmailCooldownMs);
    return endsAt > now() ? endsAt : null;
  }

  async function sendLink(req: Request, user: UserDocument, type: AuthTokenType) {
    const token = await issueAuthToken(user._id, type, now());
    const message =
      type === "verify"
        ? verifyEmailMessage(user.email, linkTo(EMAIL_LINK_PATHS.verifyEmail, token))
        : resetPasswordMessage(user.email, linkTo(EMAIL_LINK_PATHS.resetPassword, token));
    // A mail failure must not fail the request: the user can ask for a new link
    await sendSafely(mailer, message, req.log);
  }

  router.post(
    "/auth/register",
    limitAttempts,
    limitEmails,
    validate({ body: registerBodySchema }),
    async (req, res) => {
      const { email, password } = res.locals.body as RegisterBody;
      const user = await registerUser(email, password);
      sessions.issue(res, user);
      req.log.info({ userId: user.id }, "account registered");
      await sendLink(req, user, "verify");
      const body: UserResponse = { user: toUserDto(user) };
      res.status(201).json(body);
    },
  );

  router.post(
    "/auth/login",
    limitAttempts,
    validate({ body: loginBodySchema }),
    async (_req, res) => {
      const { email, password } = res.locals.body as LoginBody;
      const user = await authenticate(email, password);
      if (!user) throw wrongCredentials();
      sessions.issue(res, user);
      const body: UserResponse = { user: toUserDto(user) };
      res.json(body);
    },
  );

  router.post("/auth/logout", (_req, res) => {
    sessions.clear(res);
    res.status(204).end();
  });

  router.get("/auth/me", async (req, res) => {
    const user = await sessions.currentUser(req);
    const body: SessionDto = { user: user ? toUserDto(user) : null };
    res.json(body);
  });

  // No session needed: the link may open in another browser
  router.post("/auth/verify", validate({ body: tokenBodySchema }), async (_req, res) => {
    const { token } = res.locals.body as TokenBody;
    await verifyEmail(token, now());
    res.status(204).end();
  });

  router.post("/auth/verify/resend", sessions.requireUser, limitEmails, async (req, res) => {
    const user = sessionUser(res);
    if (user.emailVerifiedAt != null) {
      res.status(204).end();
      return;
    }
    const endsAt = await cooldownEndsAt(user, "verify");
    if (endsAt) {
      throw rateLimited("Poveznica je upravo poslana. Pričekaj malo pa zatraži novu.", endsAt);
    }
    await sendLink(req, user, "verify");
    res.status(204).end();
  });

  // Always 204 without a body. The response time still differs for a known address, but that hides
  // nothing: registration answers 409 for a taken address anyway
  router.post(
    "/auth/forgot",
    limitEmails,
    validate({ body: forgotPasswordBodySchema }),
    async (req, res) => {
      const { email } = res.locals.body as ForgotPasswordBody;
      const user = await User.findOne({ email });
      if (user && !(await cooldownEndsAt(user, "reset"))) await sendLink(req, user, "reset");
      res.status(204).end();
    },
  );

  router.post("/auth/reset", validate({ body: resetPasswordBodySchema }), async (req, res) => {
    const { token, password } = res.locals.body as ResetPasswordBody;
    const user = await resetPassword(token, password, now());
    sessions.issue(res, user);
    req.log.info({ userId: user.id }, "password reset");
    const body: UserResponse = { user: toUserDto(user) };
    res.json(body);
  });

  router.patch(
    "/auth/preferences",
    sessions.requireUser,
    validate({ body: preferencesBodySchema }),
    async (_req, res) => {
      const user = sessionUser(res);
      const { emailAlerts } = res.locals.body as PreferencesBody;
      user.emailAlerts = emailAlerts;
      await user.save();
      const body: UserResponse = { user: toUserDto(user) };
      res.json(body);
    },
  );

  router.post(
    "/auth/delete",
    sessions.requireUser,
    limitAttempts,
    validate({ body: deleteAccountBodySchema }),
    async (req, res) => {
      const user = sessionUser(res);
      const { password } = res.locals.body as DeleteAccountBody;
      if (!(await verifyPassword(password, user.passwordHash))) throw wrongCredentials();
      await deleteAccount(user._id);
      sessions.clear(res);
      req.log.info({ userId: user.id }, "account deleted");
      res.status(204).end();
    },
  );

  return router;
}
