/**
 * Storage key constants for authentication.
 * Centralised here to avoid magic strings scattered across hooks/services.
 */
export const AUTH_STORAGE_KEYS = {
  /** Cached user profile JSON */
  USER: "lld_auth_user",
  /** Legacy key, used only to clear tokens from older releases. */
  ACCESS_TOKEN: "accessToken",
} as const;
