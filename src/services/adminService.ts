import { apiClient } from "../api";
import type { ApiResponse, PaginatedResponse } from "../types";
import type {
  AdminUserResponse, AdminUserFilters, UpdateRoleRequest,
  AdminProblemResponse, AdminProblemFilters, CreateProblemRequest, UpdateProblemRequest,
} from "../types/admin.types";

/**
 * Admin Service
 * Calls real backend endpoints: /admin/users/** and /admin/problems/**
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
  async getProblems(filters: AdminProblemFilters): Promise<PaginatedResponse<AdminProblemResponse>> {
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
      { params }
    );
    return data.result;
  },

  /**
   * GET /admin/problems/:id
   * Get full problem detail (including hidden test cases).
   */
  async getProblemById(id: number): Promise<AdminProblemResponse> {
    const { data } = await apiClient.get<ApiResponse<AdminProblemResponse>>(`/admin/problems/${id}`);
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
};

export default adminService;
