import { Anchor, Button, Container, Text, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconCircleCheck, IconLogout, IconTrash } from "@tabler/icons-react";
import { Link } from "react-router";
import { useCurrentUser } from "@/entities/user/hooks/useCurrentUser";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { ResendVerification } from "@/features/auth/ui/ResendVerification/ResendVerification";
import { DeleteAccountDialog } from "@/features/delete-account/ui/DeleteAccountDialog/DeleteAccountDialog";
import { EmailAlertsSwitch } from "@/features/email-alerts/ui/EmailAlertsSwitch/EmailAlertsSwitch";
import { ROUTES } from "@/shared/constants/routes";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { formatDate } from "@/shared/lib/format";
import { ACCOUNT_VIEW_TEXT as TEXT } from "./model/constants";
import { AccountSection } from "./ui/AccountSection/AccountSection";
import classes from "./AccountView.module.scss";

export function AccountView() {
  useDocumentTitle(TEXT.documentTitle);
  const { user } = useCurrentUser();
  const logout = useLogout();
  const [deleteOpened, deleteDialog] = useDisclosure(false);

  // RequireUser renders this page only for an account; a leaving copy may outlive the session
  if (!user) return null;

  return (
    <Container className={classes.page}>
      <header className={classes.header}>
        <Title order={1} className={classes.title}>
          {TEXT.title}
        </Title>
      </header>

      <AccountSection id="details" heading={TEXT.detailsHeading}>
        <dl className={classes.details}>
          <div className={classes.row}>
            <dt className={classes.term}>{TEXT.email}</dt>
            <dd className={classes.email}>{user.email}</dd>
          </div>
          <div className={classes.row}>
            <dt className={classes.term}>{TEXT.since}</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
          <div className={classes.row}>
            <dt className={classes.term}>{TEXT.verification}</dt>
            <dd className={classes.verification}>
              {user.emailVerified ? (
                <Text className={classes.verified}>
                  <IconCircleCheck aria-hidden className={classes.icon} />
                  {TEXT.verified}
                </Text>
              ) : (
                <>
                  <Text>{TEXT.unverified}</Text>
                  <ResendVerification />
                </>
              )}
            </dd>
          </div>
        </dl>
      </AccountSection>

      <AccountSection id="alerts" heading={TEXT.alertsHeading}>
        <EmailAlertsSwitch user={user} />
      </AccountSection>

      <AccountSection id="session" heading={TEXT.sessionHeading}>
        <Text className={classes.muted}>{TEXT.sessionText}</Text>
        <Button
          variant="default"
          onClick={() => logout.mutate()}
          loading={logout.isPending}
          leftSection={<IconLogout aria-hidden className={classes.icon} />}
          className={classes.action}
        >
          {TEXT.logout}
        </Button>
      </AccountSection>

      <AccountSection id="danger" heading={TEXT.dangerHeading} danger>
        <Text className={classes.muted}>
          {TEXT.dangerText}{" "}
          <Anchor component={Link} to={ROUTES.privacy} inherit>
            {TEXT.privacyLink}
          </Anchor>
          .
        </Text>
        <Button
          color="rise"
          variant="outline"
          onClick={deleteDialog.open}
          leftSection={<IconTrash aria-hidden className={classes.icon} />}
          className={classes.action}
        >
          {TEXT.deleteAccount}
        </Button>
      </AccountSection>

      <DeleteAccountDialog opened={deleteOpened} onClose={deleteDialog.close} />
    </Container>
  );
}
