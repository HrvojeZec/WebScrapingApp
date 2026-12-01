import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";

const DAY_SECONDS = 24 * 60 * 60;

// The capture transport's outbox, read by tests: messages hold addresses, so they go after a day
const capturedEmailSchema = new Schema({
  to: { type: String, required: true },
  subject: { type: String, required: true },
  text: { type: String, required: true },
  html: { type: String, required: true },
  sentAt: { type: Date, required: true },
});
capturedEmailSchema.index({ sentAt: 1 }, { expireAfterSeconds: DAY_SECONDS });

export type CapturedEmailFields = InferSchemaType<typeof capturedEmailSchema>;
export type CapturedEmailDocument = HydratedDocument<CapturedEmailFields>;
export const CapturedEmail = model("CapturedEmail", capturedEmailSchema);
