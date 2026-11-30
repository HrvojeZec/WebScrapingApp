import { Router, type Request, type RequestHandler } from "express";
import {
  deleteAccountBodySchema,
  loginBodySchema,
  registerBodySchema,
  type DeleteAccountBody,
  type LoginBody,
  type RegisterBody,
  type SessionDto,
  type UserResponse,
} from "@storeseeker/shared";
import { AppError } from "../../http/errors";
import type { RateLimiter } from "../../http/rate-limit";
import { validate } from "../../http/validate";
import { authenticate, deleteAccount, registerUser } from "./auth.service";
import { verifyPassword } from "./passwords";
import { sessionUser, type Sessions } from "./session";
import { toUserDto } from "./to-dto";

export type AuthDeps = { sessions: Sessions; loginLimiter: RateLimiter; now: () => Date };

const clientKey = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";
const wrongCredentials = () =>
  new AppError(401, "invalid_credentials", "Pogrešan e-mail ili lozinka.");

export function createAuthRouter({ sessions, loginLimiter, now }: AuthDeps): Router {
  const router = Router();

  // Counted before the password is checked, so every guess costs an attempt whatever the answer
  const limitAttempts: RequestHandler = (req, _res, next) => {
    const verdict = loginLimiter.consume(clientKey(req), now());
    if (!verdict.ok) {
      return next(
        new AppError(429, "rate_limited", "Previše pokušaja. Pokušaj ponovo za nekoliko minuta.", {
          resetAt: verdict.resetAt.toISOString(),
        }),
      );
    }
    next();
  };

  router.post(
    "/auth/register",
    limitAttempts,
    validate({ body: registerBodySchema }),
    async (req, res) => {
      const { email, password } = res.locals.body as RegisterBody;
      const user = await registerUser(email, password);
      sessions.issue(res, user);
      req.log.info({ userId: user.id }, "account registered");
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
