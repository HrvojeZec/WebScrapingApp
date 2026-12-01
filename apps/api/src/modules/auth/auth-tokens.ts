import { createHash, randomBytes } from "node:crypto";
import type { Types } from "mongoose";
import { LIMITS } from "@storeseeker/shared";
import { AUTH_TOKEN_TYPES, AuthToken } from "../../db/models/auth-token";

export type AuthTokenType = (typeof AUTH_TOKEN_TYPES)[number];

const TOKEN_BYTES = 32;
const TTL_MS: Record<AuthTokenType, number> = {
  verify: LIMITS.verifyTokenTtlMs,
  reset: LIMITS.resetTokenTtlMs,
};

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Deletes older tokens of the type and returns the new raw token. */
export async function issueAuthToken(
  userId: Types.ObjectId,
  type: AuthTokenType,
  now: Date,
): Promise<string> {
  const token = randomBytes(TOKEN_BYTES).toString("hex");
  // Only the newest link works, so an old email in the inbox opens nothing
  await AuthToken.deleteMany({ userId, type });
  await AuthToken.create({
    userId,
    type,
    tokenHash: hashToken(token),
    createdAt: now,
    expiresAt: new Date(now.getTime() + TTL_MS[type]),
  });
  return token;
}

/** Atomic: findOneAndDelete({ tokenHash, type, expiresAt: { $gt: now } }); null when invalid. */
export async function consumeAuthToken(
  token: string,
  type: AuthTokenType,
  now: Date,
): Promise<Types.ObjectId | null> {
  const consumed = await AuthToken.findOneAndDelete({
    tokenHash: hashToken(token),
    type,
    expiresAt: { $gt: now },
  }).lean();
  return consumed?.userId ?? null;
}

export async function lastIssuedAt(
  userId: Types.ObjectId,
  type: AuthTokenType,
): Promise<Date | null> {
  const latest = await AuthToken.findOne({ userId, type }).sort({ createdAt: -1 }).lean();
  return latest?.createdAt ?? null;
}
