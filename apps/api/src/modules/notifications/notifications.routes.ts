import { Router } from "express";
import { Types } from "mongoose";
import {
  markNotificationsReadBodySchema,
  type MarkNotificationsReadBody,
  type NotificationsDto,
} from "@storeseeker/shared";
import { validate } from "../../http/validate";
import { sessionUser, type Sessions } from "../auth/session";
import { listNotifications, markAllRead, markRead } from "./notifications.service";

// requireUser comes first, so a guest gets 401 whatever the request holds
export function createNotificationsRouter({
  sessions,
  now,
}: {
  sessions: Sessions;
  now: () => Date;
}): Router {
  const router = Router();

  router.get("/notifications", sessions.requireUser, async (_req, res) => {
    const body: NotificationsDto = await listNotifications(sessionUser(res)._id);
    res.json(body);
  });

  router.post(
    "/notifications/read",
    sessions.requireUser,
    validate({ body: markNotificationsReadBodySchema }),
    async (_req, res) => {
      const { ids } = res.locals.body as MarkNotificationsReadBody;
      await markRead(
        sessionUser(res)._id,
        ids.map((id) => new Types.ObjectId(id)),
        now(),
      );
      res.status(204).end();
    },
  );

  router.post("/notifications/read-all", sessions.requireUser, async (_req, res) => {
    await markAllRead(sessionUser(res)._id, now());
    res.status(204).end();
  });

  return router;
}
