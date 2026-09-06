/**
 * Storage key constants for authentication.
 * Centralised here to avoid magic strings scattered across hooks/services.
 */
export const AUTH_STORAGE_KEYS = {
  /** Cached user profile JSON */
  USER: "lld_auth_user",
  /** JWT access token (short-lived, stored in localStorage) */
  ACCESS_TOKEN: "accessToken",
  /**
   * Refresh token is stored in a cookie (not localStorage) for better security.
   * See: src/utils/cookie.ts
   */
} as const;
