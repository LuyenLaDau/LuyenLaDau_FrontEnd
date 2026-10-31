import { apiClient } from "../api";
import type {
  ApiResponse,
  ProblemResponse,
  RunCodeRequest,
  SubmitCodeRequest,
  SubmissionResponse,
} from "../types";

/**
 * Problem Service — calls backend /api/problems endpoints.
 *
 * Endpoints:
 *   GET  /api/problems              — list problems (paginated, filterable)
 *   GET  /api/problems/{id}         — problem detail with visible test cases
 *   POST /api/problems/{id}/run     — run code in sandbox (custom input)
 *   POST /api/problems/{id}/submit  — submit code for judging (all test cases)
 *   GET  /api/problems/{id}/submissions — user's submission history
 */
const problemService = {
  /**
   * List all problems (paginated).
   */
  async listProblems(params?: {
    difficulty?: string;
    category?: string;
    search?: string;
    page?: number;
    size?: number;
  }, signal?: AbortSignal): Promise<{ content: ProblemResponse[]; totalElements: number; totalPages: number }> {
    const { data } = await apiClient.get<ApiResponse<{
      content: ProblemResponse[];
      totalElements: number;
      totalPages: number;
    }>>("/api/problems", { params, signal });
    const result = data.result;
    return {
      content: result.content || [],
      totalElements: result.totalElements || 0,
      totalPages: result.totalPages || 0,
    };
  },

  /**
   * Get problem detail with visible test cases + boilerplate code.
   */
  async getProblem(problemId: number, signal?: AbortSignal): Promise<ProblemResponse> {
    const { data } = await apiClient.get<ApiResponse<ProblemResponse>>(
      `/api/problems/${problemId}`, { signal }
    );
    return data.result;
  },

  /**
   * Run code in sandbox mode — custom stdin, no test case judging.
   */
  async runCode(problemId: number, request: Omit<RunCodeRequest, "problemId">, signal?: AbortSignal): Promise<SubmissionResponse> {
    const { data } = await apiClient.post<ApiResponse<SubmissionResponse>>(
      `/api/problems/${problemId}/run`,
      request,
      { timeout: 0, signal }
    );
    return data.result;
  },

  /**
   * Submit code for judging — runs against ALL test cases.
   * Returns verdict + per-test results.
   */
  async submitCode(problemId: number, request: Omit<SubmitCodeRequest, "problemId">, signal?: AbortSignal): Promise<SubmissionResponse> {
    const { data } = await apiClient.post<ApiResponse<SubmissionResponse>>(
      `/api/problems/${problemId}/submit`,
      request,
      // Judging runs all tests sequentially. Each execution is bounded by the backend;
      // a fixed browser timeout can expire while the submission is still being judged.
      { timeout: 0, signal }
    );
    return data.result;
  },

  /**
   * Get user's submission history for a problem.
   */
  async getSubmissions(problemId: number, signal?: AbortSignal): Promise<SubmissionResponse[]> {
    const { data } = await apiClient.get<ApiResponse<SubmissionResponse[]>>(
      `/api/problems/${problemId}/submissions`, { signal }
    );
    return data.result;
  },
};

export default problemService;
