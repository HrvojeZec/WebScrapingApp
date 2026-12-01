import type { NotificationsDto } from "@storeseeker/shared";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { notificationKeys } from "@/entities/notification/api/query-keys";
import { notification, notifications } from "@/entities/notification/lib/__tests__/fixtures";
import { QUERY_DEFAULTS } from "@/shared/api/query-client";
import { removeUserQueries, USER_SCOPE } from "@/shared/api/user-queries";
import { markReadMutation } from "../read-mutations";

// The writes are held open, so the test decides when each one fails
const api = vi.hoisted(() => ({ pending: [] as { reject: (error: Error) => void }[] }));

vi.mock("@/entities/notification/api/notifications.api", () => {
  const call = () => new Promise<void>((_resolve, reject) => api.pending.push({ reject }));
  return {
    fetchNotifications: vi.fn(),
    markNotificationsRead: call,
    markAllNotificationsRead: call,
  };
});
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let client: QueryClient;
const run = (options: object, variables: unknown) =>
  void new MutationObserver(client, options as never).mutate(variables as never).catch(() => {});

beforeEach(() => {
  api.pending.length = 0;
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
});

const seed = (list: NotificationsDto) =>
  client
    .getQueryCache()
    .build(client, { queryKey: notificationKeys.list, meta: USER_SCOPE })
    .setData(list);

describe("markReadMutation", () => {
  it("puts the list back as it was when the write fails", async () => {
    seed(notifications(notification("a"), notification("b")));
    run(markReadMutation(client), "a");
    await flush();
    expect(client.getQueryData<NotificationsDto>(notificationKeys.list)?.unreadCount).toBe(1);

    api.pending[0]!.reject(new Error("offline"));
    await flush();
    expect(client.getQueryData<NotificationsDto>(notificationKeys.list)?.unreadCount).toBe(2);
  });

  // Signing out drops the account's queries; a write failing after that (401) must not bring the
  // old account's notifications back into the cache for the next person at this browser
  it("does not bring the list back after sign-out removed it", async () => {
    seed(notifications(notification("a")));
    run(markReadMutation(client), "a");
    await flush();

    removeUserQueries(client);
    api.pending[0]!.reject(new Error("401"));
    await flush();

    expect(client.getQueryData(notificationKeys.list)).toBeUndefined();
  });
});
