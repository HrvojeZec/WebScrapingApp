import { Anchor, Button } from "@mantine/core";
import { resetPasswordBodySchema } from "@storeseeker/shared";
import { Link } from "react-router";
import { ApiError } from "@/shared/api/base-api";
import { ROUTES } from "@/shared/constants/routes";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useAuthForm } from "../../hooks/useAuthForm";
import { useResetPassword } from "../../hooks/useResetPassword";
import { AUTH_TEXT } from "../../model/constants";
import { AuthCard } from "../AuthCard/AuthCard";
import { AuthError } from "../AuthError/AuthError";
import { AuthStateSwap } from "../AuthStateSwap/AuthStateSwap";
import { PasswordField } from "../PasswordField/PasswordField";
import classes from "./ResetPasswordForm.module.scss";

type Props = {
  /** The link's token, or null when the link carries none the API would take */
  token: string | null;
};

const backToLogin = (
  <Anchor component={Link} to={ROUTES.login} inherit>
    {AUTH_TEXT.backToLogin}
  </Anchor>
);

function InvalidLink() {
  return (
    <AuthCard title={AUTH_TEXT.invalidLink} lead={AUTH_TEXT.invalidResetLead} footer={backToLogin}>
      <Button component={Link} to={ROUTES.forgotPassword} fullWidth>
        {AUTH_TEXT.requestNewLink}
      </Button>
    </AuthCard>
  );
}

function NewPasswordForm({ token }: { token: string }) {
  const reset = useResetPassword();
  const { field, handleSubmit } = useAuthForm(
    resetPasswordBodySchema,
    { token, password: "" },
    {
      onSubmit: (values) => reset.mutate(values),
      onEdit: () => {
        if (reset.isError) reset.reset();
      },
    },
  );
  // A used or expired token is known only once the API answers
  const linkRefused = reset.error instanceof ApiError && reset.error.code === "invalid_token";

  return (
    <AuthStateSwap stateKey={linkRefused ? "invalid" : "form"}>
      {linkRefused ? (
        <InvalidLink />
      ) : (
        <AuthCard title={AUTH_TEXT.resetTitle} lead={AUTH_TEXT.resetLead} footer={backToLogin}>
          <form noValidate onSubmit={handleSubmit} className={classes.form}>
            <PasswordField
              {...field("password")}
              label={AUTH_TEXT.newPassword}
              autoComplete="new-password"
              required
            />
            <AuthError message={reset.isError ? apiErrorMessage(reset.error) : null} />
            <Button type="submit" loading={reset.isPending} fullWidth>
              {AUTH_TEXT.resetSubmit}
            </Button>
          </form>
        </AuthCard>
      )}
    </AuthStateSwap>
  );
}

/** Sets a new password from the email link; a missing or refused token offers a new link. */
export function ResetPasswordForm({ token }: Props) {
  return token ? <NewPasswordForm token={token} /> : <InvalidLink />;
}
