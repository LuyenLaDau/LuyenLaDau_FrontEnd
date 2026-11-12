/**
 * Code Execution related types
 * Aligned with backend DTOs: SubmissionRequest/Response, ProblemResponse, TestCaseResult
 */

// ── Enums ────────────────────────────────────────────────

export type SubmissionStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "ERROR"
  | "TIMEOUT"
  | "COMPILE_ERROR";

export type Verdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT_EXCEEDED"
  | "RUNTIME_ERROR"
  | "COMPILE_ERROR"
  | "SYSTEM_ERROR";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

// ── Problem ──────────────────────────────────────────────

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface LanguageBoilerplate {
  label: string;
  filename: string;
  monacoLanguage: string;
  code: string;
  /** Function signature only — displayed in editor for user to fill in */
  solutionCode?: string;
  /** I/O wrapper code with {{SOLUTION}} placeholder */
  ioCode?: string;
}

export interface TestCaseItem {
  id: number;
  input: string;
  expectedOutput: string;
  orderIndex: number;
}

export interface ProblemResponse {
  status?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  id: number;
  code: string;
  title: string;
  difficulty: Difficulty;
  category: string;
  description?: string;
  acceptedRate?: string;
  timeLimitDisplay?: string;
  timeLimitSeconds?: number;
  examples?: ProblemExample[];
  constraints?: string[];
  languages?: Record<string, LanguageBoilerplate>;
  testCases?: TestCaseItem[];
}

// ── Submission ───────────────────────────────────────────

export interface SubmissionRequest {
  language: string;
  code: string;
  stdin?: string;
  timeLimitSeconds?: number;
}

export interface RunCodeRequest {
  problemId: number;
  language: string;
  code: string;
  stdin?: string;
}

export interface SubmitCodeRequest {
  problemId: number;
  language: string;
  code: string;
}

export interface TestCaseResult {
  testCaseId: number;
  orderIndex: number;
  passed: boolean;
  verdict?: Verdict;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  executionTimeMs: number | null;
  errorMessage: string | null;
}

export interface SubmissionResponse {
  id: string;
  problemId?: number;
  language: string;
  status: SubmissionStatus;
  code?: string;
  stdin?: string | null;
  timeLimitSeconds?: number;
  stdout?: string | null;
  stderr?: string | null;
  exitCode?: number | null;
  executionTimeMs?: number | null;
  errorMessage?: string | null;
  // Judge fields
  verdict?: Verdict | null;
  testsPassed?: number | null;
  totalTests?: number | null;
  testCaseResults?: TestCaseResult[] | null;
  // Timestamps
  createdAt?: string;
  updatedAt?: string;
}
