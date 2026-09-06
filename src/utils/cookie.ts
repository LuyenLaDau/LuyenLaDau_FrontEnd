/**
 * Cookie utility functions for secure token storage.
 *
 * Refresh tokens are stored in cookies (instead of localStorage) for better security:
 *  - Cookies support `SameSite` to prevent CSRF
 *  - Cookies support `Secure` flag (HTTPS only in production)
 *  - Cookies support automatic expiry via `Max-Age`
 *
 * Note: We cannot use `HttpOnly` because the cookie is set from client-side JS.
 * For maximum security, consider having the backend set the cookie via Set-Cookie header.
 */

const REFRESH_TOKEN_COOKIE_NAME = "lld_refresh_token";

/** Refresh token TTL — 7 days in seconds (matches backend jwt.refresh-token-expiration-ms) */
const REFRESH_TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 604800

/**
 * Set the refresh token as a cookie.
 */
export function setRefreshTokenCookie(token: string): void {
  const isSecure = window.location.protocol === "https:";
  const parts = [
    `${REFRESH_TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    `Path=/`,
    `Max-Age=${REFRESH_TOKEN_MAX_AGE_SECONDS}`,
    `SameSite=Strict`,
  ];
  if (isSecure) {
    parts.push("Secure");
  }
  document.cookie = parts.join("; ");
}

/**
 * Get the refresh token from cookies.
 * Returns null if not found.
 */
export function getRefreshTokenCookie(): string | null {
  const cookies = document.cookie.split("; ");
  for (const cookie of cookies) {
    const [name, ...valueParts] = cookie.split("=");
    if (name === REFRESH_TOKEN_COOKIE_NAME) {
      return decodeURIComponent(valueParts.join("="));
    }
  }
  return null;
}

/**
 * Remove the refresh token cookie by setting Max-Age=0.
 */
export function removeRefreshTokenCookie(): void {
  document.cookie = `${REFRESH_TOKEN_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Strict`;
}
