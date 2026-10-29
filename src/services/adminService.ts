import { apiClient } from "../api";
import type { ApiResponse, PaginatedResponse } from "../types";
import type {
  AdminUserResponse, AdminUserFilters, UpdateRoleRequest,
  AdminProblemResponse, AdminProblemFilters, CreateProblemRequest, UpdateProblemRequest,
  AdminQuestionBankResponse, AdminQuestionBankFilters, CreateAdminQuestionRequest, UpdateAdminQuestionRequest,
} from "../types/admin.types";
import type { QuestionBankFilters } from "../types";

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
   * GET /admin/users?keyword=...&role=...&page=0&size=10
   * Paginated list of users with optional search and role filter.
   */
  async getUsers(filters: AdminUserFilters): Promise<PaginatedResponse<AdminUserResponse>> {
    const params: Record<string, string | number> = {
      page: filters.page,
      size: filters.size,
    };
    if (filters.keyword?.trim()) {
      params.keyword = filters.keyword.trim();
    }
    if (filters.role) {
      params.role = filters.role;
    }

    const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AdminUserResponse>>>(
      "/admin/users",
      { params }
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
   * PUT /admin/users/:id/role
   * Update a user's role (USER ↔ ADMIN).
   */
  async updateUserRole(id: number, request: UpdateRoleRequest): Promise<AdminUserResponse> {
    const { data } = await apiClient.put<ApiResponse<AdminUserResponse>>(
      `/admin/users/${id}/role`,
      request
    );
    return data.result;
  },

  /**
   * DELETE /admin/users/:id
   * Delete a user account.
   */
  async deleteUser(id: number): Promise<void> {
    await apiClient.delete(`/admin/users/${id}`);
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
   * Delete a problem and cascade delete submissions.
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
