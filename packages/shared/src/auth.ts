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

/** `PATCH /api/auth/preferences`. */
export const preferencesBodySchema = z.strictObject({ emailAlerts: z.boolean() });
export type PreferencesBody = z.infer<typeof preferencesBodySchema>;

/** `emailAlerts`: whether price drops on the wishlist also arrive as an email digest. */
export type UserDto = {
  id: string;
  email: string;
  emailVerified: boolean;
  emailAlerts: boolean;
  createdAt: string;
};
/** `GET /api/auth/me`: `user` is null for a guest. */
export type SessionDto = { user: UserDto | null };
export type UserResponse = { user: UserDto };

// A one-time link's token: 32 random bytes as hex
export const authTokenSchema = z
  .string()
  .regex(/^[a-f0-9]{64}$/, "Poveznica nije ispravna ili je istekla.");

export const tokenBodySchema = z.object({ token: authTokenSchema });
export const forgotPasswordBodySchema = z.object({ email: emailSchema });
export const resetPasswordBodySchema = z.object({
  token: authTokenSchema,
  password: newPasswordSchema,
});

export type TokenBody = z.infer<typeof tokenBodySchema>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;

/**
 * Web pages the emails link to. The token pages send the token to the API with a POST; a product
 * is `product/<id>`, and the account page turns the price-drop digest off.
 */
export const EMAIL_LINK_PATHS = {
  verifyEmail: "/potvrda-emaila",
  resetPassword: "/nova-lozinka",
  product: "/proizvod",
  account: "/racun",
} as const;

/**
 * Double-submit CSRF token: the API sets the cookie with the session, and the web sends its value
 * back in the header on every POST, PUT, PATCH and DELETE. Another site can neither read the
 * cookie nor set the header.
 */
export const CSRF_COOKIE = "storeseeker_csrf";
export const CSRF_HEADER = "X-CSRF-Token";
