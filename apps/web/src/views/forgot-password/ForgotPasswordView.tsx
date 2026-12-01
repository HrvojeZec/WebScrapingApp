import { Container } from "@mantine/core";
import { ForgotPasswordForm } from "@/features/auth/ui/ForgotPasswordForm/ForgotPasswordForm";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { FORGOT_PASSWORD_VIEW_TEXT } from "./model/constants";
import classes from "./ForgotPasswordView.module.scss";

export function ForgotPasswordView() {
  useDocumentTitle(FORGOT_PASSWORD_VIEW_TEXT.documentTitle);

  return (
    <Container className={classes.page}>
      <ForgotPasswordForm />
    </Container>
  );
}
