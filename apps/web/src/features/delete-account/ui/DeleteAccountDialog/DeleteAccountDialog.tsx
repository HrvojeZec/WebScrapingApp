import { useState, type FormEvent } from "react";
import { Alert, Button, Modal, PasswordInput, Text } from "@mantine/core";
import { IconAlertTriangle, IconTrash } from "@tabler/icons-react";
import { deleteAccountBodySchema } from "@storeseeker/shared";
import { ApiError } from "@/shared/api/base-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useDeleteAccount } from "../../hooks/useDeleteAccount";
import { DELETE_ACCOUNT_TEXT } from "../../model/constants";
import classes from "./DeleteAccountDialog.module.scss";

type Props = { opened: boolean; onClose: () => void };

// The API answers a wrong password like a wrong sign-in; here only the password can be wrong
function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "invalid_credentials") {
    return DELETE_ACCOUNT_TEXT.wrongPassword;
  }
  return apiErrorMessage(error);
}

/** Asks for the password before the account and all its data are deleted. */
export function DeleteAccountDialog({ opened, onClose }: Props) {
  const remove = useDeleteAccount();
  const [password, setPassword] = useState("");
  const [missing, setMissing] = useState(false);

  const close = () => {
    if (remove.isPending) return;
    setPassword("");
    setMissing(false);
    remove.reset();
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = deleteAccountBodySchema.safeParse({ password });
    if (!result.success) {
      setMissing(true);
      const input = event.currentTarget.elements.namedItem("password");
      if (input instanceof HTMLElement) input.focus();
      return;
    }
    remove.mutate(result.data);
  };

  return (
    <Modal opened={opened} onClose={close} title={DELETE_ACCOUNT_TEXT.title} centered>
      <form noValidate onSubmit={handleSubmit} className={classes.form}>
        <Alert
          color="rise"
          variant="light"
          icon={<IconAlertTriangle aria-hidden />}
          className={classes.warning}
        >
          {DELETE_ACCOUNT_TEXT.explanation}
        </Alert>
        <PasswordInput
          name="password"
          label={DELETE_ACCOUNT_TEXT.password}
          description={DELETE_ACCOUNT_TEXT.passwordHint}
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.currentTarget.value);
            setMissing(false);
            if (remove.isError) remove.reset();
          }}
          error={missing ? DELETE_ACCOUNT_TEXT.passwordRequired : undefined}
          required
          data-autofocus
        />
        {remove.isError && (
          <Text role="alert" className={classes.error}>
            {errorMessage(remove.error)}
          </Text>
        )}
        <div className={classes.actions}>
          <Button variant="default" onClick={close} disabled={remove.isPending}>
            {DELETE_ACCOUNT_TEXT.cancel}
          </Button>
          <Button
            type="submit"
            color="rise"
            loading={remove.isPending}
            leftSection={<IconTrash aria-hidden className={classes.icon} />}
          >
            {DELETE_ACCOUNT_TEXT.confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
