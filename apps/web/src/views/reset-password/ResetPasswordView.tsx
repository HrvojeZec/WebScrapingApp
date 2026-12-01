import { Container } from "@mantine/core";
import { useLocation } from "react-router";
import { tokenFromSearch } from "@/features/auth/lib/token-from-search";
import { ResetPasswordForm } from "@/features/auth/ui/ResetPasswordForm/ResetPasswordForm";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { RESET_PASSWORD_VIEW_TEXT } from "./model/constants";
import classes from "./ResetPasswordView.module.scss";

export function ResetPasswordView() {
  useDocumentTitle(RESET_PASSWORD_VIEW_TEXT.documentTitle);
  const token = tokenFromSearch(useLocation().search);

  return (
    <Container className={classes.page}>
      <ResetPasswordForm token={token} />
    </Container>
  );
}
