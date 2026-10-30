import { apiClient } from "../api";
import type { ApiResponse, SubmissionRequest, SubmissionResponse } from "../types";

/**
 * Code Execution Service
 * Calls real backend endpoints: POST /api/submissions, GET /api/submissions/{id}
 *
 * Backend wraps responses in ApiResponse<T> = { code, message, result: T }
 */
const codeExecutionService = {
  /**
   * Submit code for execution → POST /api/submissions
   * The backend executes the code synchronously and returns the result.
   */
  async submitCode(request: SubmissionRequest): Promise<SubmissionResponse> {
    const { data } = await apiClient.post<ApiResponse<SubmissionResponse>>(
      "/api/submissions",
      request
    );
    return data.result;
  },

  /**
   * Get submission by ID → GET /api/submissions/{id}
   * Used to poll for results if needed.
   */
  async getSubmission(submissionId: string, signal?: AbortSignal): Promise<SubmissionResponse> {
    const { data } = await apiClient.get<ApiResponse<SubmissionResponse>>(
      `/api/submissions/${submissionId}`, { signal }
    );
    return data.result;
  },
};

export default codeExecutionService;
