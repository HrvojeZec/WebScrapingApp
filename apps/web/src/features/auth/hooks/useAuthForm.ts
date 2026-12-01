import { useState, type ChangeEvent, type FormEvent } from "react";
import { fieldErrors, type FormSchema } from "../lib/field-errors";

type Options<T> = {
  /** Gets the values as the schema parsed them (a trimmed, lower-case email). */
  onSubmit: (values: T) => void;
  /** Runs on every edit, so an answer of the API about older values can go away. */
  onEdit?: () => void;
};

/**
 * A controlled form checked by a shared zod schema. A field shows its error once it lost focus;
 * a submit shows all of them and moves focus to the first invalid field.
 */
export function useAuthForm<T extends Record<string, string>>(
  schema: FormSchema<T>,
  initial: T,
  { onSubmit, onEdit }: Options<T>,
) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const errors = fieldErrors(schema, values);
  const names = Object.keys(initial) as (keyof T & string)[];

  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: touched[name] ? errors[name] : undefined,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.currentTarget;
      setValues((current) => ({ ...current, [name]: value }));
      onEdit?.();
    },
    onBlur: () => setTouched((current) => ({ ...current, [name]: true })),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(Object.fromEntries(names.map((name) => [name, true])) as Record<keyof T, boolean>);
    const result = schema.safeParse(values);
    if (result.success) {
      onSubmit(result.data);
      return;
    }
    const first = names.find((name) => errors[name] !== undefined);
    const input = first ? event.currentTarget.elements.namedItem(first) : null;
    if (input instanceof HTMLElement) input.focus();
  };

  return { field, handleSubmit };
}
