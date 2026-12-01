import { Container } from "@mantine/core";
import { Navigate, useMatch, useSearchParams } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { safeNextPath } from "@/features/auth/lib/safe-next-path";
import { RegisterForm } from "@/features/auth/ui/RegisterForm/RegisterForm";
import { NEXT_PARAM, ROUTES } from "@/shared/constants/routes";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { REGISTER_VIEW_TEXT } from "./model/constants";
import classes from "./RegisterView.module.scss";

export function RegisterView() {
  useDocumentTitle(REGISTER_VIEW_TEXT.documentTitle);
  const [searchParams] = useSearchParams();
  const next = safeNextPath(searchParams.get(NEXT_PARAM));
  const { user, isPending } = useCurrentUser();
  const onThisPage = useMatch(ROUTES.register) !== null;

  // Also how a new account leaves: registration puts it into the session cache. The leaving
  // copy of this page stays mounted while it fades out and already sees the next location
  // without `next`, so only the page on its own route may redirect.
  if (user && onThisPage) return <Navigate to={next} replace />;

  return (
    <Container className={classes.page}>{!isPending && <RegisterForm next={next} />}</Container>
  );
}
