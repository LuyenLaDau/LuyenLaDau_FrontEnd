/**
 * Admin domain types
 * Aligned with backend DTOs: AdminUserResponse, UpdateRoleRequest,
 * AdminProblemResponse, CreateProblemRequest, UpdateProblemRequest
 */

// ── User Management ─────────────────────────────────────

export interface AdminUserResponse {
  id: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  authProvider: "LOCAL" | "GOOGLE" | "BOTH";
  createdAt: string;
  updatedAt: string;
}

export interface UpdateRoleRequest {
  role: "USER" | "ADMIN";
}

export interface AdminUserFilters {
  keyword?: string;
  role?: "USER" | "ADMIN" | "";
  page: number;
  size: number;
}

// ── Problem Management ──────────────────────────────────

export interface AdminProblemExampleItem {
  input: string;
  output: string;
  explanation?: string;
}

export interface AdminProblemLanguageItem {
  label: string;
  filename: string;
  monacoLanguage: string;
  code: string;
  solutionCode?: string;
  ioCode?: string;
}

export interface AdminProblemTestCaseItem {
  id?: number;
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  orderIndex?: number;
}

export interface AdminProblemResponse {
  id: number;
  code: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  category: string;
  description?: string;
  acceptedRate?: string;
  timeLimitDisplay?: string;
  timeLimitSeconds?: number;
  examples?: AdminProblemExampleItem[];
  constraints?: string[];
  languages?: Record<string, AdminProblemLanguageItem>;
  testCases?: AdminProblemTestCaseItem[];
  testCaseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProblemRequest {
  code: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  category: string;
  description: string;
  examples?: AdminProblemExampleItem[];
  constraints?: string[];
  timeLimitSeconds?: number;
  languages?: Record<string, AdminProblemLanguageItem>;
  testCases?: AdminProblemTestCaseItem[];
  acceptedRate?: string;
  timeLimitDisplay?: string;
}

export interface UpdateProblemRequest {
  code?: string;
  title?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  category?: string;
  description?: string;
  examples?: AdminProblemExampleItem[];
  constraints?: string[];
  timeLimitSeconds?: number;
  languages?: Record<string, AdminProblemLanguageItem>;
  testCases?: AdminProblemTestCaseItem[];
  acceptedRate?: string;
  timeLimitDisplay?: string;
}

export interface AdminProblemFilters {
  keyword?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | "";
  category?: string;
  page: number;
  size: number;
}

// ── Question Bank Management ─────────────────────────────

export interface AdminQuestionBankResponse {
  id: string;
  category: string;
  domain?: string;
  targetRoles: string[];
  level: string;
  skills: string[];
  question: string;
  answer: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQuestionBankFilters {
  keyword?: string;
  category?: string;
  level?: string;
  domain?: string;
  page: number;
  size: number;
}

export interface CreateAdminQuestionRequest {
  category: string;
  domain?: string;
  level: string;
  question: string;
  answer: string;
  targetRoles?: string[];
  skills?: string[];
}

export interface UpdateAdminQuestionRequest {
  category?: string;
  domain?: string;
  level?: string;
  question?: string;
  answer?: string;
  targetRoles?: string[];
  skills?: string[];
}

