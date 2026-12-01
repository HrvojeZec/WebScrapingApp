import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    emailVerifiedAt: { type: Date, default: null },
    // On by default: the user put each product on the wishlist to hear about its price
    emailAlerts: { type: Boolean, required: true, default: true },
    // Raising it ends every session issued before, because each token carries the version
    sessionVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserFields>;
export const User = model("User", userSchema);
