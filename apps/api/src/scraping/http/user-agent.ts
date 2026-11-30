import { BOT_TOKEN, REPOSITORY_URL } from "@storeseeker/shared";

// An honest bot name with a link, so a store can see who we are and how to reach us
export function botUserAgent(version = process.env.npm_package_version ?? "0"): string {
  return `${BOT_TOKEN}/${version} (+${REPOSITORY_URL})`;
}
