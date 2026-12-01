import { Alert, Anchor, Button, TextInput } from "@mantine/core";
import { IconMailCheck } from "@tabler/icons-react";
import { forgotPasswordBodySchema } from "@storeseeker/shared";
import { Link } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useAuthForm } from "../../hooks/useAuthForm";
import { useForgotPassword } from "../../hooks/useForgotPassword";
import { AUTH_TEXT } from "../../model/constants";
import { AuthCard } from "../AuthCard/AuthCard";
import { AuthError } from "../AuthError/AuthError";
import { AuthStateSwap } from "../AuthStateSwap/AuthStateSwap";
import classes from "./ForgotPasswordForm.module.scss";

/** Asks for a reset link; the answer never says whether the address has an account. */
export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const { field, handleSubmit } = useAuthForm(
    forgotPasswordBodySchema,
    { email: "" },
    {
      onSubmit: (values) => forgot.mutate(values),
      onEdit: () => {
        if (forgot.isError) forgot.reset();
      },
    },
  );

  return (
    <AuthCard
      title={AUTH_TEXT.forgotTitle}
      lead={AUTH_TEXT.forgotLead}
      footer={
        <Anchor component={Link} to={ROUTES.login} inherit>
          {AUTH_TEXT.backToLogin}
        </Anchor>
      }
    >
      <AuthStateSwap stateKey={forgot.isSuccess ? "sent" : "form"}>
        {forgot.isSuccess ? (
          <Alert
            role="status"
            color="drop"
            variant="light"
            icon={<IconMailCheck aria-hidden />}
            className={classes.sent}
          >
            {AUTH_TEXT.forgotSent}
          </Alert>
        ) : (
          <form noValidate onSubmit={handleSubmit} className={classes.form}>
            <TextInput
              {...field("email")}
              type="email"
              label={AUTH_TEXT.email}
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              required
            />
            <AuthError message={forgot.isError ? apiErrorMessage(forgot.error) : null} />
            <Button type="submit" loading={forgot.isPending} fullWidth>
              {AUTH_TEXT.forgotSubmit}
            </Button>
          </form>
        )}
      </AuthStateSwap>
    </AuthCard>
  );
}
