/**
 * Design System Color Palette
 * Based on the "Luyện Là Đậu" design token sheet
 */

export const COLORS = {
  // ── Core Brand ──
  primary: "#1E2422",
  secondary: "#C98A2E",
  tertiary: "#46884F",
  neutral: "#787776",

  // ── Primary shades ──
  primary50: "#F2F3F2",
  primary100: "#D5D8D6",
  primary200: "#A8ADA9",
  primary300: "#6B736D",
  primary400: "#3A413C",
  primary500: "#1E2422",
  primary600: "#181D1B",
  primary700: "#121614",
  primary800: "#0C0F0D",
  primary900: "#060807",

  // ── Secondary shades ──
  secondary50: "#FBF5EA",
  secondary100: "#F2DFBB",
  secondary200: "#E5C07A",
  secondary300: "#D6A04B",
  secondary400: "#C98A2E",
  secondary500: "#B07725",
  secondary600: "#8E611E",
  secondary700: "#6C4A17",
  secondary800: "#4A3310",
  secondary900: "#281C09",

  // ── Tertiary shades ──
  tertiary50: "#EDF5EE",
  tertiary100: "#C8DFC9",
  tertiary200: "#93BF96",
  tertiary300: "#5F9F63",
  tertiary400: "#46884F",
  tertiary500: "#3A7242",
  tertiary600: "#2E5B35",
  tertiary700: "#234428",
  tertiary800: "#172D1A",
  tertiary900: "#0C170D",

  // ── Neutral shades ──
  neutral50: "#F5F5F5",
  neutral100: "#E0DFDF",
  neutral200: "#BFBEBE",
  neutral300: "#9E9D9D",
  neutral400: "#787776",
  neutral500: "#636261",
  neutral600: "#4E4D4D",
  neutral700: "#393938",
  neutral800: "#252424",
  neutral900: "#101010",

  // ── Semantic ──
  success: "#46884F",
  warning: "#C98A2E",
  error: "#C0392B",
  info: "#2980B9",

  // ── Background ──
  bgDark: "#1A1A1A",
  bgCard: "#FFFFFF",
  bgPage: "#F5F5F5",
  bgOverlay: "rgba(30, 36, 34, 0.6)",

  // ── Text ──
  textPrimary: "#1E2422",
  textSecondary: "#787776",
  textInverted: "#FFFFFF",
  textMuted: "#9E9D9D",

  // ── Border ──
  borderLight: "#E0DFDF",
  borderMedium: "#BFBEBE",
  borderDark: "#393938",
} as const;

export type ColorKey = keyof typeof COLORS;
