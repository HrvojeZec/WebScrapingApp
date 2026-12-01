import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveConfig } from "vite";
import { describe, expect, it } from "vitest";

const webDir = fileURLToPath(new URL("../../", import.meta.url));
// VS Code terminals on Windows start in c:\, while Vite resolves its root to C:\. Paths on Linux
// have no drive letter, so only a Windows run can catch the alias losing the on-disk case
const lowercaseDriveWebDir = webDir.replace(/^[A-Z]:/, (drive) => drive.toLowerCase());

describe("vite config", () => {
  it("resolves the @ alias inside the root even when started from a lowercase drive", async () => {
    const config = await resolveConfig(
      {
        root: lowercaseDriveWebDir,
        configFile: join(lowercaseDriveWebDir, "vite.config.ts"),
        logLevel: "silent",
      },
      "build",
    );
    const alias = config.resolve.alias.find(({ find }) => find === "@");

    // A path that differs only in the drive letter is a second module id: Mantine is then bundled
    // twice and components outside the app layer fail with "MantineProvider was not found"
    expect(alias?.replacement.replaceAll("\\", "/")).toBe(`${config.root}/src`);
  });
});
