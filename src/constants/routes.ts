/**
 * Application Route Paths
 * Centralized route constants to avoid hardcoded strings
 */

export const ROUTES = {
  // ── Public ──
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",

  // ── Protected ──
  DASHBOARD: "/dashboard",
  EXAM: "/exam",
  EXAM_DETAIL: "/exam/:id",
  EXAM_SESSION: "/exam/:id/session",
  PROFILE: "/profile",
  RESULTS: "/results",
  RESULT_DETAIL: "/results/:id",

  // ── Admin ──
  ADMIN: "/admin",
  ADMIN_EXAMS: "/admin/exams",
  ADMIN_USERS: "/admin/users",
  ADMIN_QUESTIONS: "/admin/questions",
} as const;
