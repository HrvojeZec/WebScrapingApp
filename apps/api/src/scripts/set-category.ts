import "dotenv/config";
import mongoose from "mongoose";
import { CATEGORY_CATALOG, CATEGORY_SLUGS, categorySlugSchema } from "@storeseeker/shared";
import { env } from "../config";
import { Meta } from "../db/models/meta";
import { setCategoryTracked } from "../modules/categories/categories.service";

const EXTRAS = CATEGORY_SLUGS.filter((slug) => !CATEGORY_CATALOG[slug].core);
const USAGE = `Usage: npm run category:set -w @storeseeker/api -- <${EXTRAS.join("|")}> <on|off>`;

async function main() {
  const [slugArg, stateArg] = process.argv.slice(2);
  const slug = categorySlugSchema.safeParse(slugArg);
  if (!slug.success || (stateArg !== "on" && stateArg !== "off")) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  if (CATEGORY_CATALOG[slug.data].core) {
    console.error(`"${slug.data}" is a core category and is always tracked.`);
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });
  try {
    if (await Meta.exists({ _id: "dataset", demo: true })) {
      console.error("category:set does not write to the demo database.");
      process.exitCode = 1;
      return;
    }
    const state = await setCategoryTracked(slug.data, stateArg === "on", new Date());
    console.log(
      state.trackedSince
        ? `Category "${state.slug}" is tracked since ${state.trackedSince.toISOString()}.`
        : `Category "${state.slug}" is not tracked; its products keep their history.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
