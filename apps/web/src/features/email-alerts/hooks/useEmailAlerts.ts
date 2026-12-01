import type { UserDto } from "@storeseeker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { emailAlertsMutation, setEmailAlertsUnlessSaving } from "../lib/email-alerts-mutation";

/** The account's email alerts setting and a setter that shows the change at once. */
export function useEmailAlerts(user: UserDto): {
  enabled: boolean;
  verified: boolean;
  set: (enabled: boolean) => void;
} {
  const queryClient = useQueryClient();
  const { mutate } = useMutation(emailAlertsMutation(queryClient));
  return {
    enabled: user.emailAlerts,
    verified: user.emailVerified,
    set: setEmailAlertsUnlessSaving(queryClient, mutate),
  };
}
