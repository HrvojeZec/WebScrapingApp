import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { CATEGORY_SLUGS } from "@storeseeker/shared";

// One document per extra category someone has added; a core category is always tracked and has none.
// trackedBy is personal data, so deleting the account sets it to null and keeps the category tracked.
const categoryStateSchema = new Schema({
  _id: { type: String, enum: CATEGORY_SLUGS, required: true },
  trackedSince: { type: Date, default: null },
  trackedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
});

export type CategoryStateFields = InferSchemaType<typeof categoryStateSchema>;
export type CategoryStateDocument = HydratedDocument<CategoryStateFields>;
export const CategoryState = model("CategoryState", categoryStateSchema);
