import type { MarkNotificationsReadBody, NotificationsDto } from "@storeseeker/shared";
import { API_ROUTES } from "@/shared/api/api-routes";
import { baseApi } from "@/shared/api/base-api";

/** The newest notifications of the signed-in account and how many of all of them are unread. */
export const fetchNotifications = (): Promise<NotificationsDto> =>
  baseApi.get<NotificationsDto>(API_ROUTES.notifications.list);

/** Ids of other accounts or of no notification are skipped by the API. */
export const markNotificationsRead = (body: MarkNotificationsReadBody): Promise<void> =>
  baseApi.post<void>(API_ROUTES.notifications.read, body);

export const markAllNotificationsRead = (): Promise<void> =>
  baseApi.post<void>(API_ROUTES.notifications.readAll);
