import { Container } from "@mantine/core";
import { IconBrandShopee } from "@tabler/icons-react";
import { Link, useMatch } from "react-router";
import { UserMenu } from "@/features/auth/ui/UserMenu/UserMenu";
import { SearchBox } from "@/features/search-products/ui/SearchBox/SearchBox";
import { ROUTES } from "@/shared/constants/routes";
import { SHELL_TEXT } from "../../model/constants";
import { NotificationBell } from "../NotificationBell/NotificationBell";
import { WishlistLink } from "../WishlistLink/WishlistLink";
import classes from "./Header.module.scss";

export function Header() {
  // The hero of the home page has its own big search right below
  const onHome = useMatch(ROUTES.home) !== null;

  return (
    <header className={classes.header}>
      <Container className={onHome ? `${classes.inner} ${classes.home}` : classes.inner}>
        <Link to={ROUTES.home} className={classes.logo} aria-label={SHELL_TEXT.homeLink}>
          <IconBrandShopee aria-hidden className={classes.logoIcon} />
          <span className={classes.logoName}>
            Store<span className={classes.logoAccent}>Seeker</span>
          </span>
        </Link>
        <div className={classes.search}>
          <SearchBox size="header" />
        </div>
        <div className={classes.account}>
          <NotificationBell />
          <WishlistLink />
          <UserMenu />
        </div>
      </Container>
    </header>
  );
}
