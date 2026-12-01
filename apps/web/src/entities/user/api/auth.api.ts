import type {
  LoginBody,
  RegisterBody,
  SessionDto,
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
