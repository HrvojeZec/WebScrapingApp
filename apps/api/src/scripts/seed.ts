import "dotenv/config";
import mongoose from "mongoose";
import { env } from "../config";
import { DEMO_DB_NAME, seedDemo, seedDemoIfEmpty } from "../seed/seed-demo";

// --if-empty: the Docker demo runs the seed on every start and must keep what is already there
const ifEmpty = process.argv.includes("--if-empty");

async function main() {
  // Always the demo database, whatever the URI names, so the seed never wipes real data
  await mongoose.connect(env.MONGODB_URI, { dbName: DEMO_DB_NAME });
  try {
    const result = ifEmpty ? await seedDemoIfEmpty(new Date()) : await seedDemo(new Date());
    if (!result) {
      console.log(`"${DEMO_DB_NAME}" already holds the demo data; nothing written.`);
      return;
    }
    console.log(
      `Seeded "${DEMO_DB_NAME}": ${result.products} products, ${result.pricePoints} price points.`,
    );
    console.log(`Set MONGODB_DB_NAME=${DEMO_DB_NAME} to serve the demo data.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
