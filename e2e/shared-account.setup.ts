import { test as setup } from "@playwright/test";
import { createSharedAccount } from "./support/account";

// A retry would sign up again: the run's fifth email is this one, so a sixth gets 429 and every
// spec that depends on this project is skipped with the real failure hidden behind it
setup.describe.configure({ retries: 0 });

setup("one account for the accessibility and keyboard specs", async ({ browser }) => {
  await createSharedAccount(browser);
});
