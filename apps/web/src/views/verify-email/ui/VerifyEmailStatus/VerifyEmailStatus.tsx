import { Anchor, Button, Loader } from "@mantine/core";
import type { UserDto } from "@storeseeker/shared";
import { Link } from "react-router";
import type { VerifyEmailState } from "@/features/auth/hooks/useVerifyEmail";
import { AuthCard } from "@/features/auth/ui/AuthCard/AuthCard";
import { AuthStateSwap } from "@/features/auth/ui/AuthStateSwap/AuthStateSwap";
import { ResendVerification } from "@/features/auth/ui/ResendVerification/ResendVerification";
import { ROUTES } from "@/shared/constants/routes";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { VERIFY_EMAIL_VIEW_TEXT as TEXT } from "../../model/constants";
import classes from "./VerifyEmailStatus.module.scss";

type Props = {
  state: VerifyEmailState;
  error: unknown;
  /** The signed-in account, if any: the link may open in a browser without a session */
  user: UserDto | null;
};

const homeLink = (
  <Anchor component={Link} to={ROUTES.home} inherit>
    {TEXT.home}
  </Anchor>
);

function InvalidLink({ user }: { user: UserDto | null }) {
  if (!user) {
    return (
      <AuthCard title={TEXT.invalidTitle} lead={TEXT.invalidLeadGuest} footer={homeLink}>
        <Button component={Link} to={ROUTES.loginWith(ROUTES.account)} fullWidth>
          {TEXT.toLogin}
        </Button>
      </AuthCard>
    );
  }
  if (user.emailVerified) {
    return (
      <AuthCard title={TEXT.invalidTitle} lead={TEXT.invalidLeadVerified} footer={homeLink}>
        <Button component={Link} to={ROUTES.account} variant="default" fullWidth>
          {TEXT.toAccount}
        </Button>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={TEXT.invalidTitle} lead={TEXT.invalidLeadUnverified} footer={homeLink}>
      <ResendVerification />
    </AuthCard>
  );
}

function StatusCard({ state, error, user }: Props) {
  switch (state) {
    case "pending":
      return (
        <AuthCard title={TEXT.pendingTitle} lead={TEXT.pendingLead} footer={homeLink}>
          <div role="status" className={classes.pending}>
            <Loader size="sm" aria-label={TEXT.pendingLead} />
          </div>
        </AuthCard>
      );
    case "verified":
      return (
        <AuthCard title={TEXT.verifiedTitle} lead={TEXT.verifiedLead} footer={homeLink}>
          <Button component={Link} to={ROUTES.search} fullWidth>
            {TEXT.toSearch}
          </Button>
        </AuthCard>
      );
    case "failed":
      return (
        <AuthCard title={TEXT.failedTitle} lead={apiErrorMessage(error)} footer={homeLink}>
          <Button onClick={() => window.location.reload()} variant="default" fullWidth>
            {TEXT.retry}
          </Button>
        </AuthCard>
      );
    case "invalid":
      return <InvalidLink user={user} />;
  }
}

/** The verification page's card: confirming, confirmed, a bad link, or the API down. */
export function VerifyEmailStatus(props: Props) {
  return (
    <AuthStateSwap stateKey={props.state}>
      <StatusCard {...props} />
    </AuthStateSwap>
  );
}
