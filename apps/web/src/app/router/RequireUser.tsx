import { useState, type ReactNode } from "react";
import { Container, Skeleton } from "@mantine/core";
import { Navigate, useLocation } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { ROUTES } from "@/shared/constants/routes";
import classes from "./RequireUser.module.scss";

/** A page for a signed-in account; a guest goes to sign-in and comes back afterwards. */
export function RequireUser({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUser();
  const { pathname, search } = useLocation();
  // PageTransition keeps the leaving page mounted while it fades, and that copy already sees the
  // next location: only the page on its own path may send a guest to sign-in
  const [ownPath] = useState(pathname);

  if (isPending) {
    return (
      <Container className={classes.page} aria-busy>
        <Skeleton className={classes.title} />
        <Skeleton className={classes.block} />
      </Container>
    );
  }
  if (user) return children;
  if (pathname !== ownPath) return null;
  return <Navigate to={ROUTES.loginWith(`${pathname}${search}`)} replace />;
}
