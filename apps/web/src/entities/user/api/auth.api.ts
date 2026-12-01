import type {
  DeleteAccountBody,
  ForgotPasswordBody,
  LoginBody,
  PreferencesBody,
  RegisterBody,
  ResetPasswordBody,
  SessionDto,
  TokenBody,
  UserDto,
  UserResponse,
} from "@storeseeker/shared";
import { API_ROUTES } from "@/shared/api/api-routes";
import { baseApi } from "@/shared/api/base-api";

/** The signed-in account, or null for a guest (the API answers 200 either way). */
export const fetchSession = async (): Promise<UserDto | null> =>
  (await baseApi.get<SessionDto>(API_ROUTES.auth.me)).user;

export const login = async (body: LoginBody): Promise<UserDto> =>
  (await baseApi.post<UserResponse>(API_ROUTES.auth.login, body)).user;

export const register = async (body: RegisterBody): Promise<UserDto> =>
  (await baseApi.post<UserResponse>(API_ROUTES.auth.register, body)).user;

export const logout = (): Promise<void> => baseApi.post<void>(API_ROUTES.auth.logout);

/** Confirms the address of the token's account; needs no session, the link may open anywhere. */
export const verifyEmail = (body: TokenBody): Promise<void> =>
  baseApi.post<void>(API_ROUTES.auth.verify, body);

/** Sends the signed-in account a new verification link. */
export const resendVerification = (): Promise<void> =>
  baseApi.post<void>(API_ROUTES.auth.verifyResend);

/** Succeeds whether or not an account has the address. */
export const forgotPassword = (body: ForgotPasswordBody): Promise<void> =>
  baseApi.post<void>(API_ROUTES.auth.forgot, body);

/** Sets the new password and signs the account in; its other sessions end. */
export const resetPassword = async (body: ResetPasswordBody): Promise<UserDto> =>
  (await baseApi.post<UserResponse>(API_ROUTES.auth.reset, body)).user;

/** Deletes the signed-in account and all its data at once. */
export const deleteAccount = (body: DeleteAccountBody): Promise<void> =>
  baseApi.post<void>(API_ROUTES.auth.delete, body);

/** Saves the account's settings; the answer is the account as stored. */
export const updatePreferences = async (body: PreferencesBody): Promise<UserDto> =>
  (await baseApi.patch<UserResponse>(API_ROUTES.auth.preferences, body)).user;
