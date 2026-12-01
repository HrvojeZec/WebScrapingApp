import { Anchor, Button, TextInput } from "@mantine/core";
import { registerBodySchema } from "@storeseeker/shared";
import { Link } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useAuthForm } from "../../hooks/useAuthForm";
import { useRegister } from "../../hooks/useRegister";
import { AUTH_TEXT } from "../../model/constants";
import { AuthCard } from "../AuthCard/AuthCard";
import { AuthError } from "../AuthError/AuthError";
import { PasswordField } from "../PasswordField/PasswordField";
import classes from "./RegisterForm.module.scss";

type Props = {
  /** Where the page goes once the account is open; the link to sign-in keeps it */
  next: string;
};

export function RegisterForm({ next }: Props) {
  const register = useRegister();
  const { field, handleSubmit } = useAuthForm(
    registerBodySchema,
    { email: "", password: "" },
    {
      onSubmit: (values) => register.mutate(values),
      onEdit: () => {
        if (register.isError) register.reset();
      },
    },
  );

  return (
    <AuthCard
      title={AUTH_TEXT.registerTitle}
      lead={AUTH_TEXT.registerLead}
      footer={
        <>
          {AUTH_TEXT.toLogin}{" "}
          <Anchor component={Link} to={ROUTES.loginWith(next)} inherit>
            {AUTH_TEXT.toLoginLink}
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
          autoComplete="new-password"
          required
        />
        <AuthError message={register.isError ? apiErrorMessage(register.error) : null} />
        <Button type="submit" loading={register.isPending} fullWidth>
          {AUTH_TEXT.registerSubmit}
        </Button>
      </form>
    </AuthCard>
  );
}
