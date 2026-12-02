import { Anchor, Button, Code, Container, List, Text, Title, VisuallyHidden } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import { LIMITS } from "@storeseeker/shared";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import {
  botUserAgentText,
  categoryCatalogText,
  linkedProductsText,
  refreshCooldownText,
  refreshesPerHourText,
  requestIntervalText,
} from "./lib/collection-facts";
import { ABOUT_TEXT, DATA_SOURCES_DOC_URL, REMOVAL_REQUEST_URL } from "./model/constants";
import { AboutSection } from "./ui/AboutSection/AboutSection";
import { ShopSources } from "./ui/ShopSources/ShopSources";
import classes from "./AboutView.module.scss";

export function AboutView() {
  useDocumentTitle(ABOUT_TEXT.title);

  return (
    <Container className={classes.page}>
      <header className={classes.header}>
        <Title order={1} className={classes.title}>
          {ABOUT_TEXT.title}
        </Title>
        <Text className={classes.lead}>{ABOUT_TEXT.lead}</Text>
      </header>

      <AboutSection id="sources" heading={ABOUT_TEXT.sourcesHeading}>
        <Text>{ABOUT_TEXT.sourcesText}</Text>
        <ShopSources />
      </AboutSection>

      <AboutSection id="bot" heading={ABOUT_TEXT.botHeading}>
        <Text>{ABOUT_TEXT.botText}</Text>
        <Code block className={classes.userAgent}>
          {botUserAgentText()}
        </Code>
      </AboutSection>

      <AboutSection id="rules" heading={ABOUT_TEXT.rulesHeading}>
        <List className={classes.list}>
          <List.Item>{ABOUT_TEXT.rulesRobots}</List.Item>
          <List.Item>{ABOUT_TEXT.rulesSearch}</List.Item>
          <List.Item>
            {ABOUT_TEXT.rulesInterval} {requestIntervalText(LIMITS.requestIntervalMs)}.
          </List.Item>
          <List.Item>{ABOUT_TEXT.rulesBrowser}</List.Item>
          <List.Item>{ABOUT_TEXT.rulesSchedule}</List.Item>
          <List.Item>
            {categoryCatalogText()} {ABOUT_TEXT.rulesTrack}
          </List.Item>
          <List.Item>{linkedProductsText(LIMITS.linkProductStaleDays)}</List.Item>
          <List.Item>
            {ABOUT_TEXT.rulesRefresh} {refreshCooldownText(LIMITS.refreshCooldownMs)}.{" "}
            {ABOUT_TEXT.rulesRefreshLimit} {refreshesPerHourText(LIMITS.refreshesPerIpPerHour)}.
          </List.Item>
          <List.Item>{ABOUT_TEXT.rulesBlocked}</List.Item>
        </List>
      </AboutSection>

      <AboutSection id="stored" heading={ABOUT_TEXT.storedHeading}>
        <Text>{ABOUT_TEXT.storedText}</Text>
        <List className={classes.list}>
          <List.Item>{ABOUT_TEXT.notStoredImages}</List.Item>
          <List.Item>{ABOUT_TEXT.notStoredDescriptions}</List.Item>
          <List.Item>{ABOUT_TEXT.notStoredPrices}</List.Item>
        </List>
      </AboutSection>

      <AboutSection id="not-affiliated" heading={ABOUT_TEXT.notAffiliatedHeading}>
        <Text>{ABOUT_TEXT.notAffiliatedText}</Text>
      </AboutSection>

      <AboutSection id="removal" heading={ABOUT_TEXT.removalHeading}>
        <Text>{ABOUT_TEXT.removalText}</Text>
        <Button
          component="a"
          href={REMOVAL_REQUEST_URL}
          target="_blank"
          rel="noopener noreferrer"
          variant="default"
          rightSection={<IconExternalLink aria-hidden className={classes.icon} />}
          className={classes.removal}
        >
          {ABOUT_TEXT.removalLink}
          <VisuallyHidden>{ABOUT_TEXT.newTab}</VisuallyHidden>
        </Button>
        <Text className={classes.docs}>
          {ABOUT_TEXT.docsText}{" "}
          <Anchor inherit href={DATA_SOURCES_DOC_URL} target="_blank" rel="noopener noreferrer">
            {ABOUT_TEXT.docsLink}
            <VisuallyHidden>{ABOUT_TEXT.newTab}</VisuallyHidden>
          </Anchor>
          .
        </Text>
      </AboutSection>
    </Container>
  );
}
