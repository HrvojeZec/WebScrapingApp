import type { UserDto } from "@storeseeker/shared";
import type { UserDocument } from "../../db/models/user";

export function toUserDto(user: UserDocument): UserDto {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerifiedAt != null,
    createdAt: user.createdAt.toISOString(),
  };
}
