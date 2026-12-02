import { Alert, Anchor, Button, Container, List, Text, Title, VisuallyHidden } from "@mantine/core";
import { IconExternalLink, IconInfoCircle } from "@tabler/icons-react";
import { LIMITS } from "@storeseeker/shared";
import { Link } from "react-router";
import { ROUTES } from "@/shared/constants/routes";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import {
  linkJobsKeptText,
  linkLifetimeText,
  notificationsKeptText,
  sessionCookieText,
  wishlistLimitText,
} from "./lib/privacy-facts";
import { PRIVACY_CONTACT_URL, PRIVACY_TEXT as TEXT } from "./model/constants";
import { PrivacySection } from "./ui/PrivacySection/PrivacySection";
import classes from "./PrivacyView.module.scss";

export function PrivacyView() {
  useDocumentTitle(TEXT.title);

  return (
    <Container className={classes.page}>
      <header className={classes.header}>
        <Title order={1} className={classes.title}>
          {TEXT.title}
        </Title>
        <Text className={classes.lead}>{TEXT.lead}</Text>
        <Alert
          color="ink"
          variant="light"
          icon={<IconInfoCircle aria-hidden />}
          className={classes.demo}
        >
          {TEXT.demoNote}
        </Alert>
      </header>

      <PrivacySection id="stored" heading={TEXT.storedHeading}>
        <List className={classes.list}>
          <List.Item>{TEXT.storedEmail}</List.Item>
          <List.Item>{TEXT.storedPassword}</List.Item>
          <List.Item>
            {TEXT.storedWishlist} {wishlistLimitText(LIMITS.wishlistMax)}
          </List.Item>
          <List.Item>{notificationsKeptText(LIMITS.notificationTtlDays)}</List.Item>
          <List.Item>{linkJobsKeptText(LIMITS.jobTtlDays)}</List.Item>
          <List.Item>{TEXT.storedCategories}</List.Item>
          <List.Item>{TEXT.storedLinks}</List.Item>
        </List>
        <Text>{TEXT.storedNothingElse}</Text>
      </PrivacySection>

      <PrivacySection id="not-stored" heading={TEXT.notStoredHeading}>
        <List className={classes.list}>
          <List.Item>{TEXT.notStoredIp}</List.Item>
          <List.Item>{TEXT.notStoredLog}</List.Item>
          <List.Item>
            {TEXT.notStoredTracking} {TEXT.notStoredImages}
          </List.Item>
        </List>
      </PrivacySection>

      <PrivacySection id="cookies" heading={TEXT.cookiesHeading}>
        <List className={classes.list}>
          <List.Item>{sessionCookieText(LIMITS.sessionTtlMs)}</List.Item>
          <List.Item>{TEXT.cookiesNone}</List.Item>
          <List.Item>{TEXT.cookiesRecent}</List.Item>
        </List>
      </PrivacySection>

      <PrivacySection id="email" heading={TEXT.emailHeading}>
        <Text>
          {TEXT.emailWhat} {linkLifetimeText(LIMITS.verifyTokenTtlMs, LIMITS.resetTokenTtlMs)}
        </Text>
        <Text>{TEXT.emailHow}</Text>
      </PrivacySection>

      <PrivacySection id="delete" heading={TEXT.deleteHeading}>
        <Text>
          {TEXT.deleteText}{" "}
          <Anchor component={Link} to={ROUTES.account} inherit>
            {TEXT.deleteLink}
          </Anchor>
          .
        </Text>
      </PrivacySection>

      <PrivacySection id="contact" heading={TEXT.contactHeading}>
        <Text>{TEXT.contactText}</Text>
        <Button
          component="a"
          href={PRIVACY_CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          variant="default"
          rightSection={<IconExternalLink aria-hidden className={classes.icon} />}
          className={classes.contact}
        >
          {TEXT.contactLink}
          <VisuallyHidden>{TEXT.newTab}</VisuallyHidden>
        </Button>
      </PrivacySection>
    </Container>
  );
}
