import { z } from "zod";
import { LIMITS } from "./limits.js";

const EMAIL_MAX_LENGTH = 254;
const utf8 = new TextEncoder();

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z.email("Upiši ispravnu e-mail adresu.").max(EMAIL_MAX_LENGTH, "E-mail adresa je predugačka."),
  );

// bcrypt ignores everything after 72 bytes, so a longer password would only look stronger
export const newPasswordSchema = z
  .string()
  .min(LIMITS.passwordMinLength, `Lozinka mora imati barem ${LIMITS.passwordMinLength} znakova.`)
  .refine((password) => utf8.encode(password).length <= LIMITS.passwordMaxBytes, {
    message: `Lozinka je predugačka: najviše ${LIMITS.passwordMaxBytes} znaka, a slova poput č broje se dvostruko.`,
  });

const passwordSchema = z.string().min(1, "Upiši lozinku.");

export const registerBodySchema = z.object({ email: emailSchema, password: newPasswordSchema });
// Any non-empty password, so a change of the rules never locks out an older account
export const loginBodySchema = z.object({ email: emailSchema, password: passwordSchema });
export const deleteAccountBodySchema = z.object({ password: passwordSchema });

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type DeleteAccountBody = z.infer<typeof deleteAccountBodySchema>;

export type UserDto = { id: string; email: string; emailVerified: boolean; createdAt: string };
/** `GET /api/auth/me`: `user` is null for a guest. */
export type SessionDto = { user: UserDto | null };
export type UserResponse = { user: UserDto };
