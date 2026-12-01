import { Container } from "@mantine/core";
import { useLocation } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { useVerifyEmail } from "@/features/auth/hooks/useVerifyEmail";
import { tokenFromSearch } from "@/features/auth/lib/token-from-search";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { VERIFY_EMAIL_VIEW_TEXT } from "./model/constants";
import { VerifyEmailStatus } from "./ui/VerifyEmailStatus/VerifyEmailStatus";
import classes from "./VerifyEmailView.module.scss";

export function VerifyEmailView() {
  useDocumentTitle(VERIFY_EMAIL_VIEW_TEXT.documentTitle);
  const token = tokenFromSearch(useLocation().search);
  const { state, error } = useVerifyEmail(token);
  const { user, isPending } = useCurrentUser();
  // A bad link reads differently for a guest and for an account, so it waits for the session
  const shown = state === "invalid" && isPending ? "pending" : state;

  return (
    <Container className={classes.page}>
      <VerifyEmailStatus state={shown} error={error} user={user} />
    </Container>
  );
}
