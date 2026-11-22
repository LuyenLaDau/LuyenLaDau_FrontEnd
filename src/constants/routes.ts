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
  RUBRICS: "/rubrics",
  RUBRICS_REVIEW: "/rubrics/review/:id",
  LIVE_CODING: "/live-coding",
  LIVE_CODING_SESSION: "/live-coding/:id",
  LIVE_CODING_RESULT: "/live-coding/:id/result",
  CV_SCANNER: "/cv-scanner",
  EXAM: "/exam",
  EXAM_DETAIL: "/exam/:id",
  EXAM_SESSION: "/exam/:id/session",
  PROFILE: "/profile",
  RESULTS: "/results",
  RESULT_DETAIL: "/results/:id",

  // ── Admin ──
  ADMIN: "/admin",
  ADMIN_AI: "/admin/ai",
  ADMIN_AUDIT: "/admin/audit",
  ADMIN_MAIL_JOBS: "/admin/mail-jobs",
  ADMIN_EXAMS: "/admin/exams",
  ADMIN_USERS: "/admin/users",
  ADMIN_PROBLEMS: "/admin/problems",
  ADMIN_QUESTIONS: "/admin/questions",
} as const;
