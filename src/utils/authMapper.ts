import type { AuthResponse, UserProfile } from "../types";

/**
 * Extract UserProfile from backend AuthResponse (flat structure).
 * Backend returns the access token and profile; refresh token is an HttpOnly cookie.
 * This strips token fields and keeps only user-displayable data.
 */
export function toUserProfile(authResponse: AuthResponse): UserProfile {
  return {
    userId: authResponse.userId,
    email: authResponse.email,
    username: authResponse.username,
    avatarUrl: authResponse.avatarUrl,
    role: authResponse.role,
    createdAt: authResponse.createdAt,
    authProvider: authResponse.authProvider,
    hasPassword: authResponse.hasPassword,
    googleLinked: authResponse.googleLinked,
    emailVerified: authResponse.emailVerified,
  };
}
