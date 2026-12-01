import { Switch } from "@mantine/core";
import type { UserDto } from "@storeseeker/shared";
import { useEmailAlerts } from "../../hooks/useEmailAlerts";
import { EMAIL_ALERTS_TEXT as TEXT } from "../../model/constants";
import classes from "./EmailAlertsSwitch.module.scss";

type Props = { user: UserDto };

/** "Obavijesti e-mailom" on the account page; until the address is confirmed none are sent. */
export function EmailAlertsSwitch({ user }: Props) {
  const alerts = useEmailAlerts(user);
  const description = alerts.verified ? TEXT.description : `${TEXT.description} ${TEXT.unverified}`;

  return (
    <Switch
      checked={alerts.enabled}
      onChange={(event) => alerts.set(event.currentTarget.checked)}
      label={TEXT.label}
      description={description}
      classNames={{ label: classes.label, description: classes.description }}
    />
  );
}
