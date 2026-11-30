import type { Model, Types } from "mongoose";
import { User, type UserDocument } from "../../db/models/user";
import { AppError } from "../../http/errors";
import { hashPassword, verifyPassword } from "./passwords";

const DUPLICATE_KEY = 11000;

const emailTaken = () =>
  new AppError(
    409,
    "email_taken",
    "Račun s tom adresom već postoji. Prijavi se ili zatraži novu lozinku.",
  );

/** Every model holding a user's data (a userId path); deleteAccount empties each of them. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the models have different shapes
export const USER_DATA_MODELS: Model<any>[] = [];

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

export async function deleteAccount(userId: Types.ObjectId): Promise<void> {
  // The data first: if that fails, the account is still there and can be deleted again
  await Promise.all(USER_DATA_MODELS.map((model) => model.deleteMany({ userId })));
  await User.deleteOne({ _id: userId });
}
