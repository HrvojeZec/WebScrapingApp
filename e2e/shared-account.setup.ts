import { test as setup } from "@playwright/test";
import { createSharedAccount } from "./support/account";

setup("one account for the accessibility and keyboard specs", async ({ browser }) => {
  await createSharedAccount(browser);
});
