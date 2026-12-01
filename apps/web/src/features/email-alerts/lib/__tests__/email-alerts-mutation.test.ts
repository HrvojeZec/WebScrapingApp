import { notifications as notices } from "@mantine/notifications";
import type { UserDto } from "@storeseeker/shared";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userKeys } from "@/entities/user/api/query-keys";
import { QUERY_DEFAULTS } from "@/shared/api/query-client";
import { emailAlertsMutation, setEmailAlertsUnlessSaving } from "../email-alerts-mutation";

// The writes are held open, so the test decides when each one settles
const api = vi.hoisted(() => ({
  pending: [] as { resolve: (user: UserDto) => void; reject: (error: Error) => void }[],
}));

vi.mock("@/entities/user/api/auth.api", () => ({
  updatePreferences: () =>
    new Promise<UserDto>((resolve, reject) => api.pending.push({ resolve, reject })),
}));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const user = (overrides: Partial<UserDto> = {}): UserDto => ({
  id: "u1",
  email: "ana@example.com",
  emailVerified: true,
  emailAlerts: true,
  createdAt: "2026-11-30T09:00:00.000Z",
  ...overrides,
});

let client: QueryClient;
const run = (emailAlerts: boolean) =>
  void new MutationObserver(client, emailAlertsMutation(client) as never)
    .mutate(emailAlerts as never)
    .catch(() => {});
const session = () => client.getQueryData<UserDto | null>(userKeys.session);

beforeEach(() => {
  api.pending.length = 0;
  vi.mocked(notices.show).mockClear();
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  client.setQueryData(userKeys.session, user());
});

describe("emailAlertsMutation", () => {
  it("shows the new value at once, before the API answers", async () => {
    run(false);
    await flush();
    expect(session()?.emailAlerts).toBe(false);
  });

  it("keeps the account the API returns", async () => {
    run(false);
    await flush();
    api.pending[0]!.resolve(user({ emailAlerts: false, emailVerified: false }));
    await flush();
    expect(session()).toEqual(user({ emailAlerts: false, emailVerified: false }));
  });

  it("goes back and says why when the write fails", async () => {
    run(false);
    await flush();
    api.pending[0]!.reject(new Error("offline"));
    await flush();
    expect(session()?.emailAlerts).toBe(true);
    expect(notices.show).toHaveBeenCalledOnce();
  });

  // Sign-out sets the session to null; a write failing after that (401) must not bring the old
  // account back for the next person at this browser
  it("does not bring the account back after sign-out", async () => {
    run(false);
    await flush();
    client.setQueryData(userKeys.session, null);
    api.pending[0]!.reject(new Error("401"));
    await flush();
    expect(session()).toBeNull();
  });

  // Off then on before the API answers: had both been sent and both failed, the second would go
  // back to the first one's optimistic value and show off while the server keeps on
  it("ignores a change while one is saving, so a failure goes back to the saved value", async () => {
    const mutate = (emailAlerts: boolean) => run(emailAlerts);
    const set = setEmailAlertsUnlessSaving(client, mutate);
    set(false);
    await flush();
    set(true);
    await flush();
    expect(api.pending).toHaveLength(1);

    api.pending[0]!.reject(new Error("offline"));
    await flush();
    expect(session()?.emailAlerts).toBe(true);

    set(false);
    await flush();
    expect(api.pending).toHaveLength(2);
  });

  it("an answer that arrives after sign-out does not sign the account back in", async () => {
    run(false);
    await flush();
    client.setQueryData(userKeys.session, null);
    api.pending[0]!.resolve(user({ emailAlerts: false }));
    await flush();
    expect(session()).toBeNull();
  });
});
