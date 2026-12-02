import type { Model, Types } from "mongoose";
import { AuthToken } from "../../db/models/auth-token";
import { CategoryState } from "../../db/models/category-state";
import { Notification } from "../../db/models/notification";
import { ScrapeJob } from "../../db/models/scrape-job";
import { User, type UserDocument } from "../../db/models/user";
import { WishlistItem } from "../../db/models/wishlist-item";
import { AppError } from "../../http/errors";
import { consumeAuthToken } from "./auth-tokens";
import { hashPassword, verifyPassword } from "./passwords";

const DUPLICATE_KEY = 11000;

const emailTaken = () =>
  new AppError(
    409,
    "email_taken",
    "Račun s tom adresom već postoji. Prijavi se ili zatraži novu lozinku.",
  );

const invalidToken = () =>
  new AppError(400, "invalid_token", "Poveznica nije ispravna ili je istekla. Zatraži novu.");

/** Every model holding a user's data (a userId path); deleteAccount empties each of them. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the models have different shapes
export const USER_DATA_MODELS: Model<any>[] = [AuthToken, WishlistItem, Notification, ScrapeJob];

export async function registerUser(email: string, password: string): Promise<UserDocument> {
  if (await User.exists({ email })) throw emailTaken();
  const passwordHash = await hashPassword(password);
  try {
    return await User.create({ email, passwordHash });
  } catch (error) {
    // Two registrations of one address at once: the unique index lets only one through
    if ((error as { code?: unknown }).code === DUPLICATE_KEY) throw emailTaken();
    throw error;
  }
}

export async function authenticate(email: string, password: string): Promise<UserDocument | null> {
  const user = await User.findOne({ email });
  const matches = await verifyPassword(password, user?.passwordHash ?? null);
  return matches ? user : null;
}

export async function verifyEmail(token: string, now: Date): Promise<void> {
  const userId = await consumeAuthToken(token, "verify", now);
  if (!userId) throw invalidToken();
  // The first confirmation stays: a later link must not move the date
  await User.updateOne({ _id: userId, emailVerifiedAt: null }, { $set: { emailVerifiedAt: now } });
}

/** Sets the password, ends every session and verifies the address the link arrived at. */
export async function resetPassword(
  token: string,
  password: string,
  now: Date,
): Promise<UserDocument> {
  const userId = await consumeAuthToken(token, "reset", now);
  if (!userId) throw invalidToken();
  const passwordHash = await hashPassword(password);
  await User.updateOne({ _id: userId, emailVerifiedAt: null }, { $set: { emailVerifiedAt: now } });
  const user = await User.findOneAndUpdate(
    { _id: userId },
    { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
    { new: true },
  );
  // The account was deleted after the link was sent
  if (!user) throw invalidToken();
  await AuthToken.deleteMany({ userId, type: "reset" });
  return user;
}

export async function deleteAccount(userId: Types.ObjectId): Promise<void> {
  // The account first, so its sessions end before the data goes: a wishlist write from a session
  // still valid between the two steps would otherwise leave an item without an owner
  await User.deleteOne({ _id: userId });
  await Promise.all([
    ...USER_DATA_MODELS.map((model) => model.deleteMany({ userId })),
    // The category stays tracked for everyone; only who added it is personal
    CategoryState.updateMany({ trackedBy: userId }, { $set: { trackedBy: null } }),
  ]);
}
