import { apiClient } from "../api";
import type { ApiResponse, PaginatedResponse } from "../types";
import type {
  AdminUserResponse, AdminUserFilters,
  AdminProblemResponse, AdminProblemFilters, CreateProblemRequest, UpdateProblemRequest,
  AdminQuestionBankResponse, AdminQuestionBankFilters, CreateAdminQuestionRequest, UpdateAdminQuestionRequest,
} from "../types/admin.types";
import type { QuestionBankFilters } from "../types";
import type { AdminConfirmation, AdminUserStatistics, AdminOverview, AdminAuditEvent, AdminMailJob, ContentStatus, AdminServices } from "../types/admin.types";
import type { AdminAiStatus, AdminAiTestResult, KnowledgeDocument, KnowledgeDocumentInput } from "../types/admin.types";
import type { AdminAnalytics } from "../types/admin.types";

/**
 * Admin Service
 * Calls real backend endpoints: /admin/users/**, /admin/problems/**, /admin/question-bank/**
 * All endpoints require ADMIN role JWT.
 */
const adminService = {
  // ══════════════════════════════════════════════════════
  // USER MANAGEMENT
  // ══════════════════════════════════════════════════════

  /**
   * GET /admin/users?keyword=...&page=0&size=10
   * Paginated list of users with optional search and status filter.
   */
  async getUsers(filters: AdminUserFilters, signal?: AbortSignal): Promise<PaginatedResponse<AdminUserResponse>> {
    const params: Record<string, string | number> = {
      page: filters.page,
      size: filters.size,
    };
    if (filters.keyword?.trim()) {
      params.keyword = filters.keyword.trim();
    }
    if (filters.enabled !== undefined) params.enabled = String(filters.enabled);

    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AdminUserResponse>>>(
      "/admin/users",
      { params, signal }
    );
    return data.result;
  },

  /**
   * GET /admin/users/:id
   * Get a single user's details.
   */
  async getUserById(id: number): Promise<AdminUserResponse> {
    const { data } = await apiClient.get<ApiResponse<AdminUserResponse>>(`/admin/users/${id}`);
    return data.result;
  },

  /**
   * DELETE /admin/users/:id
   * Retired: suspend the account with setUserStatus to preserve its history.
   */
  async deleteUser(id: number): Promise<void> {
    void id;
    throw new Error("Tài khoản được khóa để giữ lịch sử. Hãy dùng thao tác Khóa tài khoản.");
  },
  async setUserStatus(id: number, enabled: boolean, reason: string, confirmation: AdminConfirmation): Promise<AdminUserResponse> {
    return (await apiClient.put<ApiResponse<AdminUserResponse>>(`/admin/users/${id}/status`, { enabled, reason, ...confirmation })).data.result;
  },
  async getUserStatistics(signal?: AbortSignal): Promise<AdminUserStatistics> {
    return (await apiClient.get<ApiResponse<AdminUserStatistics>>("/admin/users/statistics", { signal })).data.result;
  },
  async getOverview(signal?: AbortSignal): Promise<AdminOverview> {
    return (await apiClient.get<ApiResponse<AdminOverview>>("/admin/overview", { signal })).data.result;
  },
  async getAnalytics(days: number, signal?: AbortSignal): Promise<AdminAnalytics> {
    return (await apiClient.get<ApiResponse<AdminAnalytics>>("/admin/analytics", { params: { days }, signal })).data.result;
  },
  async getServices(signal?: AbortSignal): Promise<AdminServices> {
    return (await apiClient.get<ApiResponse<AdminServices>>("/admin/services", { signal })).data.result;
  },
  async getAiStatus(signal?: AbortSignal): Promise<AdminAiStatus> {
    return (await apiClient.get<ApiResponse<AdminAiStatus>>("/admin/ai", { signal })).data.result;
  },
  async getAiSystemAccess(signal?: AbortSignal): Promise<{ enabled: boolean }> {
    return (await apiClient.get<ApiResponse<{ enabled: boolean }>>("/admin/ai/access", { signal })).data.result;
  },
  async setAiSystemAccess(enabled: boolean, confirmation: AdminConfirmation): Promise<{ enabled: boolean }> {
    return (await apiClient.put<ApiResponse<{ enabled: boolean }>>("/admin/ai/access", { enabled, ...confirmation })).data.result;
  },
  async setUserAiAccess(id: number, enabled: boolean, confirmation: AdminConfirmation): Promise<void> {
    await apiClient.put(`/admin/users/${id}/ai-access`, { enabled, ...confirmation });
  },
  async testAi(prompt: string, signal?: AbortSignal): Promise<AdminAiTestResult> {
    return (await apiClient.post<ApiResponse<AdminAiTestResult>>("/admin/ai/test", { prompt }, { signal, timeout: 150000 })).data.result;
  },
  async getKnowledge(page: number, size: number, keyword: string, signal?: AbortSignal): Promise<PaginatedResponse<KnowledgeDocument>> {
    return (await apiClient.get<ApiResponse<PaginatedResponse<KnowledgeDocument>>>("/admin/ai/knowledge", { params: { page, size, keyword }, signal })).data.result;
  },
  async createKnowledge(input: KnowledgeDocumentInput, signal?: AbortSignal): Promise<KnowledgeDocument> {
    return (await apiClient.post<ApiResponse<KnowledgeDocument>>("/admin/ai/knowledge", input, { signal, timeout: 150000 })).data.result;
  },
  async updateKnowledge(document: KnowledgeDocument, input: KnowledgeDocumentInput, signal?: AbortSignal): Promise<KnowledgeDocument> {
    return (await apiClient.put<ApiResponse<KnowledgeDocument>>(`/admin/ai/knowledge/${document.id}`, { ...input, version: document.version }, { signal, timeout: 150000 })).data.result;
  },
  async deleteKnowledge(document: KnowledgeDocument): Promise<void> {
    await apiClient.delete(`/admin/ai/knowledge/${document.id}`, { params: { version: document.version } });
  },
  async getAudit(page: number, size: number, filters: { actorId?: number; action?: string; targetType?: string }, signal?: AbortSignal): Promise<PaginatedResponse<AdminAuditEvent>> {
    return (await apiClient.get<ApiResponse<PaginatedResponse<AdminAuditEvent>>>("/admin/audit", { params: { page, size, ...filters }, signal })).data.result;
  },
  async getMailJobs(page: number, size: number, signal?: AbortSignal): Promise<PaginatedResponse<AdminMailJob>> {
    return (await apiClient.get<ApiResponse<PaginatedResponse<AdminMailJob>>>("/admin/mail-jobs", { params: { page, size }, signal })).data.result;
  },
  async retryMail(id: number, confirmation: AdminConfirmation): Promise<void> {
    await apiClient.post(`/admin/mail-jobs/${id}/retry`, confirmation);
  },
  async setContentStatus(kind: "problems" | "question-bank", id: number | string, status: ContentStatus, version: number): Promise<void> {
    await apiClient.put(`/admin/${kind}/${id}/status`, { status, version });
  },

  // ══════════════════════════════════════════════════════
  // PROBLEM MANAGEMENT
  // ══════════════════════════════════════════════════════

  /**
   * GET /admin/problems?keyword=...&difficulty=...&category=...&page=0&size=10
   * Paginated list of problems with optional filters.
   */
  async getProblems(filters: AdminProblemFilters, signal?: AbortSignal): Promise<PaginatedResponse<AdminProblemResponse>> {
    const params: Record<string, string | number> = {
      page: filters.page,
      size: filters.size,
    };
    if (filters.keyword?.trim()) {
      params.keyword = filters.keyword.trim();
    }
    if (filters.difficulty) {
      params.difficulty = filters.difficulty;
    }
    if (filters.category?.trim()) {
      params.category = filters.category.trim();
    }

    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AdminProblemResponse>>>(
      "/admin/problems",
      { params, signal }
    );
    return data.result;
  },

  /**
   * GET /admin/problems/:id
   * Get full problem detail (including hidden test cases).
   */
  async getProblemById(id: number, signal?: AbortSignal): Promise<AdminProblemResponse> {
    const { data } = await apiClient.get<ApiResponse<AdminProblemResponse>>(`/admin/problems/${id}`, { signal });
    return data.result;
  },

  async getProblemLimits(signal?: AbortSignal): Promise<{ maxTimeLimitSeconds: number }> {
    const { data } = await apiClient.get<ApiResponse<{ maxTimeLimitSeconds: number }>>("/admin/problems/limits", { signal });
    return data.result;
  },

  /**
   * POST /admin/problems
   * Create a new problem with test cases.
   */
  async createProblem(request: CreateProblemRequest): Promise<AdminProblemResponse> {
    const { data } = await apiClient.post<ApiResponse<AdminProblemResponse>>(
      "/admin/problems",
      request
    );
    return data.result;
  },

  /**
   * PUT /admin/problems/:id
   * Update an existing problem.
   */
  async updateProblem(id: number, request: UpdateProblemRequest): Promise<AdminProblemResponse> {
    const { data } = await apiClient.put<ApiResponse<AdminProblemResponse>>(
      `/admin/problems/${id}`,
      request
    );
    return data.result;
  },

  /**
   * DELETE /admin/problems/:id
   * Archive a problem while preserving existing submissions.
   */
  async deleteProblem(id: number): Promise<void> {
    await apiClient.delete(`/admin/problems/${id}`);
  },

  // ══════════════════════════════════════════════════════
  // QUESTION BANK MANAGEMENT
  // ══════════════════════════════════════════════════════

  /**
   * GET /admin/question-bank?keyword=...&category=...&level=...&domain=...&page=0&size=10
   * Paginated list of questions with optional filters.
   */
  async getQuestionBank(filters: AdminQuestionBankFilters, signal?: AbortSignal): Promise<PaginatedResponse<AdminQuestionBankResponse>> {
    const params: Record<string, string | number> = {
      page: filters.page,
      size: filters.size,
    };
    if (filters.keyword?.trim()) {
      params.keyword = filters.keyword.trim();
    }
    if (filters.category?.trim()) {
      params.category = filters.category.trim();
    }
    if (filters.level?.trim()) {
      params.level = filters.level.trim();
    }
    if (filters.domain?.trim()) {
      params.domain = filters.domain.trim();
    }

    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AdminQuestionBankResponse>>>(
      "/admin/question-bank",
      { params, signal }
    );
    return data.result;
  },

  /**
   * GET /admin/question-bank/:id
   * Get single question detail.
   */
  async getQuestionById(id: string): Promise<AdminQuestionBankResponse> {
    const { data } = await apiClient.get<ApiResponse<AdminQuestionBankResponse>>(
      `/admin/question-bank/${id}`
    );
    return data.result;
  },

  /**
   * POST /admin/question-bank
   * Create a new question.
   */
  async createQuestion(request: CreateAdminQuestionRequest): Promise<AdminQuestionBankResponse> {
    const { data } = await apiClient.post<ApiResponse<AdminQuestionBankResponse>>(
      "/admin/question-bank",
      request
    );
    return data.result;
  },

  /**
   * POST /admin/question-bank/batch
   * Batch create multiple questions.
   */
  async batchCreateQuestions(requests: CreateAdminQuestionRequest[]): Promise<AdminQuestionBankResponse[]> {
    const { data } = await apiClient.post<ApiResponse<AdminQuestionBankResponse[]>>(
      "/admin/question-bank/batch",
      requests
    );
    return data.result;
  },

  /**
   * PUT /admin/question-bank/:id
   * Update an existing question.
   */
  async updateQuestion(id: string, request: UpdateAdminQuestionRequest): Promise<AdminQuestionBankResponse> {
    const { data } = await apiClient.put<ApiResponse<AdminQuestionBankResponse>>(
      `/admin/question-bank/${id}`,
      request
    );
    return data.result;
  },

  /**
   * DELETE /admin/question-bank/:id
   * Delete a question.
   */
  async deleteQuestion(id: string): Promise<void> {
    await apiClient.delete(`/admin/question-bank/${id}`);
  },

  /**
   * GET /admin/question-bank/filters
   * Get available categories, levels, domains for dropdowns.
   */
  async getQuestionFilters(signal?: AbortSignal): Promise<QuestionBankFilters> {
    const { data } = await apiClient.get<ApiResponse<QuestionBankFilters>>(
      "/admin/question-bank/filters", { signal }
    );
    return data.result;
  },
};

export default adminService;
