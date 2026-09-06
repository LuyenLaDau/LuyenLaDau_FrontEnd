/**
 * General utility functions
 */

/**
 * Conditionally join class names, filtering out falsy values
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Format date string to Vietnamese locale
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/**
 * Truncate string to a max length with ellipsis
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "…";
}

export { toUserProfile } from "./authMapper";
export { setRefreshTokenCookie, getRefreshTokenCookie, removeRefreshTokenCookie } from "./cookie";
