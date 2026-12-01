import bcrypt from "bcryptjs";

export const BCRYPT_ROUNDS = 12;

let dummyHash: Promise<string> | undefined;
// Made on first use, so a missing account costs one real comparison like an existing one
const getDummyHash = () =>
  (dummyHash ??= bcrypt.hash("no account has this password", BCRYPT_ROUNDS));

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Compares with a fixed dummy hash when `hash` is null, so a missing account takes as long. */
export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  if (hash === null) {
    await bcrypt.compare(password, await getDummyHash());
    return false;
  }
  return bcrypt.compare(password, hash);
}
