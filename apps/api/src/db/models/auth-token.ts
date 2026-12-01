import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";

export const AUTH_TOKEN_TYPES = ["verify", "reset"] as const;

// Only the SHA-256 of the token is stored, so a leaked database opens no account
const authTokenSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: AUTH_TOKEN_TYPES, required: true },
  tokenHash: { type: String, required: true, unique: true },
  // Set from the request clock (not timestamps), because the email cooldown compares it with now()
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});
authTokenSchema.index({ userId: 1, type: 1 });
// The TTL monitor runs every 60 s, so consumeAuthToken checks expiresAt itself
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthTokenFields = InferSchemaType<typeof authTokenSchema>;
export type AuthTokenDocument = HydratedDocument<AuthTokenFields>;
export const AuthToken = model("AuthToken", authTokenSchema);
