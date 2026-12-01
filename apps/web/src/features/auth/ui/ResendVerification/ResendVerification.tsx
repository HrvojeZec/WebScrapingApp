import { Button, Text } from "@mantine/core";
import { IconMailForward } from "@tabler/icons-react";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useResendVerification } from "../../hooks/useResendVerification";
import { AUTH_TEXT } from "../../model/constants";
import { AuthError } from "../AuthError/AuthError";
import { AuthStateSwap } from "../AuthStateSwap/AuthStateSwap";
import classes from "./ResendVerification.module.scss";

/** "Pošalji novu poveznicu" for the signed-in account; the API spaces the emails out. */
export function ResendVerification() {
  const resend = useResendVerification();

  return (
    <div className={classes.root}>
      <AuthStateSwap stateKey={resend.isSuccess ? "sent" : "button"}>
        {resend.isSuccess ? (
          <Text role="status" className={classes.sent}>
            {AUTH_TEXT.resendSent}
          </Text>
        ) : (
          <Button
            variant="default"
            loading={resend.isPending}
            onClick={() => resend.mutate()}
            leftSection={<IconMailForward aria-hidden className={classes.icon} />}
          >
            {AUTH_TEXT.resend}
          </Button>
        )}
      </AuthStateSwap>
      <AuthError message={resend.isError ? apiErrorMessage(resend.error) : null} />
    </div>
  );
}
