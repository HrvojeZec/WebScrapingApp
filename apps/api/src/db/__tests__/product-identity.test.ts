import { describe, expect, test } from "vitest";
import { SIMILARITY_MIN, productIdentity, titleSimilarity, titleTokens } from "../product-identity";

const keyOf = (title: string) => productIdentity(title).matchKey;

function expectSameKey(titles: string[]) {
  const keys = new Set(titles.map(keyOf));
  expect([...keys], titles.join(" | ")).toHaveLength(1);
}

describe("titleTokens", () => {
  test("joins memory sizes and splits RAM/storage pairs", () => {
    expect(titleTokens("Nordvik 6/128 GB")).toEqual(["nordvik", "6gb", "128gb"]);
    expect(titleTokens("Nordvik 6GB/128GB")).toEqual(["nordvik", "6gb", "128gb"]);
    expect(titleTokens("Nordvik 8GB+256GB")).toEqual(["nordvik", "8gb", "256gb"]);
    expect(titleTokens("Nordvik 4GB + 128GB")).toEqual(["nordvik", "4gb", "128gb"]);
    expect(titleTokens("Nordvik 1 TB")).toEqual(["nordvik", "1tb"]);
  });

  test("brings colours to one English name", () => {
    expect(titleTokens("Nordvik crni")).toEqual(["nordvik", "black"]);
    expect(titleTokens("Nordvik Crna")).toEqual(["nordvik", "black"]);
    expect(titleTokens("Nordvik Midnight")).toEqual(["nordvik", "black"]);
    expect(titleTokens("Nordvik zlatni")).toEqual(["nordvik", "gold"]);
  });

  test("drops product kind words and punctuation", () => {
    expect(titleTokens("Mobitel pametni telefon Nordvik, Aero - 6")).toEqual([
      "nordvik",
      "aero",
      "6",
    ]);
    expect(titleTokens("Bežične slušalice Nordvik Echo")).toEqual(["nordvik", "echo"]);
  });

  test("drops spec noise: decimal screen size, cm, Hz, OS, ports and energy class", () => {
    expect(
      titleTokens(
        'QLED TV 43" XIAOMI A Pro 43, Smart TV, 4K UHD, DVB-T2/C/S2, USB, LAN, Wi-Fi, BT, sivi - energetski razred F',
      ),
    ).toEqual(["43", "xiaomi", "a", "pro", "grey"]);
    expect(
      titleTokens('Mobitel HONOR Magic 8 Lite, 6,79", 8GB, 256GB, Android 15, zeleni'),
    ).toEqual(["honor", "magic", "8", "lite", "8gb", "256gb", "green"]);
    expect(titleTokens('TCL 75C6K(75"/189cm) 4K UHD QD-Mini LED 144Hz Google TV smart TV')).toEqual(
      ["tcl", "75c6k", "75"],
    );
  });

  test('keeps "plus" models apart from the plain ones', () => {
    expect(titleTokens("Redmi Note 15 Pro+ 5G")).toContain("proplus");
    expect(titleTokens("Galaxy S23+")).toContain("s23plus");
  });

  test("adds the brand a model name implies", () => {
    expect(titleTokens("iPhone 16 128 GB")).toContain("apple");
    expect(titleTokens("Mobitel REDMI A5 4GB + 128GB")).toContain("xiaomi");
  });
});

describe("productIdentity", () => {
  // Review Focus 5. Harvey Norman writes "Mobitel APPLE IPHONE 16 512GB - Crni" (fixture
  // mobiteli-p1), the other two are the spellings the plan names
  test("the same iPhone written three ways has one key and brand apple", () => {
    const titles = [
      "Apple iPhone 16 128GB Black",
      "iPhone 16 128 GB, crni",
      "Mobitel APPLE iPhone 16 - 128GB - Crni",
    ];
    expectSameKey(titles);
    for (const title of titles) expect(productIdentity(title).brand).toBe("apple");
  });

  test("a Harvey Norman and a Links phone title give one key", () => {
    // Harvey Norman fixture mobiteli-p1; the Links title is its display unit from fixture
    // mobiteli-p1 without the "IZLOŽBENI - " prefix, in the Links format
    expectSameKey([
      "Mobitel XIAOMI REDMI NOTE 14 PRO - 8GB+256GB - Crni",
      'Mobitel XIAOMI Redmi Note 14 Pro, 6,67", 8GB, 256GB, Android 14, crni',
    ]);
    expectSameKey([
      "Mobitel Samsung Galaxy A25 - 6GB/128GB - Crni",
      "SAMSUNG Galaxy A25 6/128 GB crna",
      'Mobitel SAMSUNG Galaxy A25, 6,5", 6GB, 128GB, Android 14, crni',
    ]);
  });

  test("a TV of Emmezeta and of Links gives one key", () => {
    // Emmezeta fixture televizori-p1; the Links title is that model in the Links TV format
    expectSameKey([
      'Samsung QE65S90HAEXXH (65"/164cm) 4K UHD OLED 165Hz gaming Tizen Smart TV',
      'OLED TV 65" SAMSUNG QE65S90HAEXXH, Smart TV, UHD 4K, DVB-T2/C/S2, HDMI, Wi-Fi, USB, BT, energetski razred F',
    ]);
  });

  test("another model, memory, colour or TV size is another product", () => {
    expect(keyOf("iPhone 16 Pro 128 GB")).not.toBe(keyOf("iPhone 16 128 GB"));
    expect(keyOf("iPhone 16 128 GB")).not.toBe(keyOf("iPhone 16 256 GB"));
    expect(keyOf("iPhone 16 128 GB")).not.toBe(keyOf("iPhone 16 128 GB crni"));
    expect(keyOf("Redmi Note 15 Pro+ 256GB")).not.toBe(keyOf("Redmi Note 15 Pro 256GB"));
    expect(keyOf('Xiaomi TV A Pro 43"(108cm) 4K UHD QLED Google TV')).not.toBe(
      keyOf('Xiaomi TV A Pro 55"(139cm) 4K UHD QLED Google TV'),
    );
  });

  test("a laptop or tablet screen size tells models apart; a phone screen size does not", () => {
    expect(keyOf('Apple MacBook Air 13,6" M3 8GB 256GB')).not.toBe(
      keyOf('Apple MacBook Air 15,3" M3 8GB 256GB'),
    );
    expect(keyOf('Tablet Nordvik Pad 10,9" 128GB')).not.toBe(
      keyOf('Tablet Nordvik Pad 12,9" 128GB'),
    );
    expect(keyOf('Nordvik Aero 6, 6,7", 128GB')).toBe(keyOf("Nordvik Aero 6 128GB"));
  });

  test('a "plus" model followed by its memory keeps the plus and the memory', () => {
    expect(titleTokens("Galaxy S23+ 8GB 256GB")).toEqual([
      "galaxy",
      "s23plus",
      "8gb",
      "256gb",
      "samsung",
    ]);
    expect(keyOf("Galaxy S23+ 8GB 256GB")).toBe(keyOf("Galaxy S23+ 8/256GB"));
  });

  test("a used, display or open box unit is never the same as a new one", () => {
    const fresh = 'Mobitel XIAOMI 14T, 6,67", 12GB, 256GB, Android 14, crni';
    for (const prefix of ["RABLJENI - ", "IZLOŽBENI - ", "OPEN BOX - "]) {
      expect(keyOf(prefix + fresh), prefix).not.toBe(keyOf(fresh));
      expect(productIdentity(prefix + fresh).brand, prefix).toBe("xiaomi");
    }
  });

  test("brand is the first word left, or the brand the model implies", () => {
    expect(productIdentity("Mobitel SAMSUNG Galaxy A36").brand).toBe("samsung");
    expect(productIdentity('QLED TV 85" XIAOMI Max 85').brand).toBe("xiaomi");
    expect(productIdentity("Slušalice Apple AirPods 4").brand).toBe("apple");
    expect(productIdentity("Naglavne slušalice REDMI Neo - Crne").brand).toBe("xiaomi");
    expect(productIdentity("Mobitel").brand).toBeNull();
  });

  test("a title of only kind words keeps a key of its own text", () => {
    expect(keyOf("Mobitel")).toBe("mobitel");
  });
});

describe("titleSimilarity", () => {
  const tokens = (title: string) => keyOf(title).split(" ");

  test("is the share of words two titles have in common", () => {
    expect(
      titleSimilarity(tokens("Nordvik Aero 6 128 GB"), tokens("Nordvik Aero 6 Pro 256 GB")),
    ).toBe(SIMILARITY_MIN);
    expect(titleSimilarity(["a", "b"], ["b", "a"])).toBe(1);
    expect(titleSimilarity([], [])).toBe(0);
    expect(titleSimilarity(["a"], [])).toBe(0);
  });
});
