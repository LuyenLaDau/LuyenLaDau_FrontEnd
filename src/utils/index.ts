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

export const PERSONA_AVATAR_MAP: Record<string, string> = {
  BEHAVIORAL_HR: "/avatars/behavioral-hr.png",
  PRODUCT_MANAGER: "/avatars/product-manager.png",
  STRICT_TECH_LEAD: "/avatars/strict-tech-lead.png",
  SYSTEM_DESIGN_ENGINEER: "/avatars/system-design-engineer.png",
};

/**
 * Returns the persona avatar image URL, falling back to predefined persona mapping if avatarUrl is empty.
 */
export function getPersonaAvatar(avatarUrl?: string | null, code?: string): string | null {
  if (avatarUrl && avatarUrl.trim().length > 0) {
    return avatarUrl;
  }
  if (code && PERSONA_AVATAR_MAP[code]) {
    return PERSONA_AVATAR_MAP[code];
  }
  return null;
}

export { toUserProfile } from "./authMapper";
export { setRefreshTokenCookie, getRefreshTokenCookie, removeRefreshTokenCookie } from "./cookie";
