type Issue = { readonly path: readonly PropertyKey[]; readonly message: string };

/** The part of a zod schema this needs; the web takes its schemas from @storeseeker/shared. */
export type FormSchema<T> = {
  safeParse(
    values: unknown,
  ): { success: true; data: T } | { success: false; error: { readonly issues: readonly Issue[] } };
};

/** The first message per field, from the shared zod schema. */
export function fieldErrors<T extends object>(
  schema: FormSchema<T>,
  values: unknown,
): Partial<Record<keyof T, string>> {
  const result = schema.safeParse(values);
  if (result.success) return {};

  const errors: Partial<Record<keyof T, string>> = {};
  for (const { path, message } of result.error.issues) {
    const field = path[0] as keyof T | undefined;
    if (field !== undefined && errors[field] === undefined) errors[field] = message;
  }
  return errors;
}
