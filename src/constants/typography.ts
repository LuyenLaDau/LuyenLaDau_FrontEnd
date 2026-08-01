/**
 * Typography System
 * Headline: Naunces (fallback to serif)
 * Body: Be Vietnam Pro
 * Label / Code: JetBrains Mono
 */

export const FONT_FAMILIES = {
  headline: "'Be Vietnam Pro', serif",
  body: "'Be Vietnam Pro', sans-serif",
  label: "'JetBrains Mono', monospace",
} as const;

export const FONT_SIZES = {
  xs: "0.75rem",    // 12px
  sm: "0.875rem",   // 14px
  base: "1rem",     // 16px
  lg: "1.125rem",   // 18px
  xl: "1.25rem",    // 20px
  "2xl": "1.5rem",  // 24px
  "3xl": "1.875rem",// 30px
  "4xl": "2.25rem", // 36px
  "5xl": "3rem",    // 48px
} as const;

export const FONT_WEIGHTS = {
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

export const LINE_HEIGHTS = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
} as const;
