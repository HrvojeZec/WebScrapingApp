import type { UserDto } from "@storeseeker/shared";
import type { UserDocument } from "../../db/models/user";

export function toUserDto(user: UserDocument): UserDto {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerifiedAt != null,
    // Mongoose fills the default in for accounts made before the field existed
    emailAlerts: user.emailAlerts,
    createdAt: user.createdAt.toISOString(),
  };
}
