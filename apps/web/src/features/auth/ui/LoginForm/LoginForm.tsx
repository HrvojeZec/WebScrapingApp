import { Anchor, Button, TextInput } from "@mantine/core";
import { loginBodySchema } from "@storeseeker/shared";
import { Link } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useAuthForm } from "../../hooks/useAuthForm";
import { useLogin } from "../../hooks/useLogin";
import { AUTH_TEXT } from "../../model/constants";
import { AuthCard } from "../AuthCard/AuthCard";
import { AuthError } from "../AuthError/AuthError";
import { PasswordField } from "../PasswordField/PasswordField";
import classes from "./LoginForm.module.scss";

type Props = {
  /** Where the page goes once the account is signed in; the link to registration keeps it */
  next: string;
};

export function LoginForm({ next }: Props) {
  const login = useLogin();
  const { field, handleSubmit } = useAuthForm(
    loginBodySchema,
    { email: "", password: "" },
    {
      onSubmit: (values) => login.mutate(values),
      onEdit: () => {
        if (login.isError) login.reset();
      },
    },
  );

  return (
    <AuthCard
      title={AUTH_TEXT.loginTitle}
      lead={AUTH_TEXT.loginLead}
      footer={
        <>
          {AUTH_TEXT.toRegister}{" "}
          <Anchor component={Link} to={ROUTES.registerWith(next)} inherit>
            {AUTH_TEXT.toRegisterLink}
          </Anchor>
        </>
      }
    >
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
        <PasswordField
          {...field("password")}
          label={AUTH_TEXT.password}
          autoComplete="current-password"
          required
        />
        <Anchor component={Link} to={ROUTES.forgotPassword} className={classes.forgot}>
          {AUTH_TEXT.forgotLink}
        </Anchor>
        <AuthError message={login.isError ? apiErrorMessage(login.error) : null} />
        <Button type="submit" loading={login.isPending} fullWidth>
          {AUTH_TEXT.loginSubmit}
        </Button>
      </form>
    </AuthCard>
  );
}
