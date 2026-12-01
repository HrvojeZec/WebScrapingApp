import { Container } from "@mantine/core";
import { useLinkToken } from "@/features/auth/hooks/useLinkToken";
import { ResetPasswordForm } from "@/features/auth/ui/ResetPasswordForm/ResetPasswordForm";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { RESET_PASSWORD_VIEW_TEXT } from "./model/constants";
import classes from "./ResetPasswordView.module.scss";

export function ResetPasswordView() {
  useDocumentTitle(RESET_PASSWORD_VIEW_TEXT.documentTitle);
  const token = useLinkToken();

  return (
    <Container className={classes.page}>
      <ResetPasswordForm token={token} />
    </Container>
  );
}
