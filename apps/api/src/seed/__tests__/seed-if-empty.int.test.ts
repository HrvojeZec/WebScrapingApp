import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Meta } from "../../db/models/meta";
import { Product } from "../../db/models/product";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { isSeeded, seedDemo, seedDemoIfEmpty } from "../seed-demo";

const FIRST = new Date(2026, 10, 25, 14, 30);
const SECOND = new Date(2026, 10, 28, 9, 0);

describe("seeding only an empty demo database", () => {
  beforeAll(connectMemoryMongoDB);
  afterAll(disconnectMemoryMongoDB);
  beforeEach(clearDatabase);

  test("isSeeded is false over an empty database", async () => {
    expect(await isSeeded()).toBe(false);
  });

  test("isSeeded is true after seedDemo", async () => {
    await seedDemo(FIRST);
    expect(await isSeeded()).toBe(true);
  });

  test("the first run over an empty database seeds it", async () => {
    const result = await seedDemoIfEmpty(FIRST);
    expect(result).toMatchObject({ products: expect.any(Number) as number });
    expect(await isSeeded()).toBe(true);
  });

  test("a second run writes nothing and keeps seededAt", async () => {
    await seedDemo(FIRST);
    const before = await Product.countDocuments();

    expect(await seedDemoIfEmpty(SECOND)).toBeNull();

    const meta = await Meta.findById("dataset").lean();
    expect(meta?.seededAt).toEqual(FIRST);
    expect(await Product.countDocuments()).toBe(before);
  });
});
