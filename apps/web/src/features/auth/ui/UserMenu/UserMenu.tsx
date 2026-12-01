import { Button, Menu } from "@mantine/core";
import { IconChevronDown, IconLogout, IconSettings, IconUserCircle } from "@tabler/icons-react";
import { Link, useLocation } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { ROUTES } from "@/shared/constants/routes";
import { useLogout } from "../../hooks/useLogout";
import { returnPathFrom } from "../../lib/safe-next-path";
import { AUTH_TEXT } from "../../model/constants";
import classes from "./UserMenu.module.scss";

/** The header's account corner: "Prijava" for a guest, the email and "Odjava" for an account. */
export function UserMenu() {
  const location = useLocation();
  const { user, isPending } = useCurrentUser();
  const logout = useLogout();

  // Nothing until the session is known, so an account never sees "Prijava" flash
  if (isPending) return <div className={classes.placeholder} />;

  if (!user) {
    return (
      <Button
        component={Link}
        to={ROUTES.loginWith(returnPathFrom(location))}
        variant="white"
        leftSection={<IconUserCircle aria-hidden className={classes.icon} />}
        className={classes.login}
      >
        {AUTH_TEXT.login}
      </Button>
    );
  }

  return (
    <Menu position="bottom-end">
      <Menu.Target>
        <Button
          variant="subtle"
          color="gray"
          aria-label={`${AUTH_TEXT.accountMenu}: ${user.email}`}
          leftSection={<IconUserCircle aria-hidden className={classes.icon} />}
          rightSection={<IconChevronDown aria-hidden className={classes.chevron} />}
          className={classes.account}
        >
          <span className={classes.email}>{user.email}</span>
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label className={classes.menuEmail}>{user.email}</Menu.Label>
        <Menu.Item
          component={Link}
          to={ROUTES.account}
          leftSection={<IconSettings aria-hidden className={classes.icon} />}
        >
          {AUTH_TEXT.account}
        </Menu.Item>
        <Menu.Item
          leftSection={<IconLogout aria-hidden className={classes.icon} />}
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {AUTH_TEXT.logout}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
