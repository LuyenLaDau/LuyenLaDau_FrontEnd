/**
 * Admin domain types
 * Aligned with backend DTOs: AdminUserResponse,
 * AdminProblemResponse, CreateProblemRequest, UpdateProblemRequest
 */

// ── User Management ─────────────────────────────────────

export interface AdminUserResponse {
  aiEnabled?: boolean;
  enabled?: boolean;
  emailVerified?: boolean;
  registrationPending?: boolean;
  disabledReason?: string | null;
  disabledAt?: string | null;
  lastLoginAt?: string | null;
  id: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  authProvider: "LOCAL" | "GOOGLE" | "BOTH";
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserFilters {
  enabled?: boolean;
  keyword?: string;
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
  status?: ContentStatus;
  version?: number;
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
  status?: ContentStatus;
  version?: number;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  category: string;
  description: string;
  examples?: AdminProblemExampleItem[];
  constraints?: string[];
  timeLimitSeconds?: number;
  languages?: Record<string, AdminProblemLanguageItem>;
  testCases?: AdminProblemTestCaseItem[];
}

export interface UpdateProblemRequest {
  version?: number;
  title?: string;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  category?: string;
  description?: string;
  examples?: AdminProblemExampleItem[];
  constraints?: string[];
  timeLimitSeconds?: number;
  languages?: Record<string, AdminProblemLanguageItem>;
  testCases?: AdminProblemTestCaseItem[];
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
  status?: ContentStatus;
  version?: number;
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
  status?: ContentStatus;
  version?: number;
  category: string;
  domain?: string;
  level: string;
  question: string;
  answer: string;
  targetRoles?: string[];
  skills?: string[];
}

export interface UpdateAdminQuestionRequest {
  version?: number;
  category?: string;
  domain?: string;
  level?: string;
  question?: string;
  answer?: string;
  targetRoles?: string[];
  skills?: string[];
}

export type ContentStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export interface AdminConfirmation { currentPassword?: string; googleIdToken?: string }
export interface AdminUserStatistics { total: number; active: number; suspended: number; administrators: number; verified: number; awaitingVerification: number }
export interface AdminOverview { users: AdminUserStatistics; cvEvaluations: number; interviews: number; submissions: number; problems: number; questions: number; mailPending: number; mailFailed: number; mailConfigured: boolean }
export interface AdminActivityTotals { newUsers: number; cvEvaluations: number; interviews: number; submissions: number }
export interface AdminDailyActivity extends AdminActivityTotals { date: string }
export interface AdminContentStatistics { published: number; draft: number; archived: number }
export interface AdminAnalytics {
  days: number; timezone: string; startDate: string; endDate: string; generatedAt: string;
  activity: AdminDailyActivity[]; previousPeriod: AdminActivityTotals;
  problems: AdminContentStatistics; questions: AdminContentStatistics;
  interviews: { completed: number; inProgress: number; abandoned: number; chat: number; voice: number };
}
export interface AdminAuditEvent { id: string; actorId: number; action: string; targetType: string; targetId: string; beforeState: string; afterState: string; createdAt: string }
export interface AdminMailJob { id: number; email: string; purpose: string; attempts: number; failed: boolean; nextAttemptAt: string; lastFailure: string | null }
export interface AdminServices { ai: { reachable: boolean; provider: string | null; model: string | null; embeddingLoaded: boolean; inferenceTested: boolean }; judgeReachable: boolean }

export interface AdminAiStatus {
  reachable: boolean; provider: string | null; model: string | null; embeddingModel: string | null;
  embeddingLoaded: boolean | null; contextWindow: number | null; hybridMemoryEnabled: boolean | null; recentTurns: number | null;
}
export interface AdminAiTestResult { provider: string; model: string; response: string; durationMs: number }
export interface AiSystemAccess { enabled: boolean }
export interface AiAccessStatus { systemEnabled: boolean; userEnabled: boolean; allowed: boolean; message: string }
export interface KnowledgeDocument { id: number; content: string; metadata: Record<string, unknown>; version: string }
export interface KnowledgeDocumentInput { content: string; metadata: Record<string, unknown> }

