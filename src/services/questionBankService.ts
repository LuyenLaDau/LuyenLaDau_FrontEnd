import { apiClient } from "../api";
import type {
  ApiResponse,
  QuestionBankItem,
  QuestionBankFilters,
  QuestionBankPageResponse,
  CreateQuestionBankRequest,
  UpdateQuestionBankRequest,
} from "../types";

/**
 * Question Bank Service — connects to Spring Boot /question-bank endpoints.
 */
export const questionBankService = {
  /**
   * Fetch paginated questions with optional filters.
   */
  async getQuestions(params: {
    category?: string;
    level?: string;
    domain?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }, signal?: AbortSignal): Promise<QuestionBankPageResponse> {
    const res = await apiClient.get<ApiResponse<QuestionBankPageResponse>>(
      "/question-bank",
      { params, signal }
    );
    return res.data.result;
  },

  /**
   * Fetch a single question by ID.
   */
  async getQuestionById(id: string, signal?: AbortSignal): Promise<QuestionBankItem> {
    const res = await apiClient.get<ApiResponse<QuestionBankItem>>(
      `/question-bank/${id}`, { signal }
    );
    return res.data.result;
  },

  /**
   * Create a new question (ADMIN only).
   */
  async createQuestion(data: CreateQuestionBankRequest): Promise<QuestionBankItem> {
    const res = await apiClient.post<ApiResponse<QuestionBankItem>>(
      "/question-bank",
      data
    );
    return res.data.result;
  },

  /**
   * Update an existing question (ADMIN only).
   */
  async updateQuestion(id: string, data: UpdateQuestionBankRequest): Promise<QuestionBankItem> {
    const res = await apiClient.put<ApiResponse<QuestionBankItem>>(
      `/question-bank/${id}`,
      data
    );
    return res.data.result;
  },

  /**
   * Delete a question by ID (ADMIN only).
   */
  async deleteQuestion(id: string): Promise<void> {
    await apiClient.delete(`/question-bank/${id}`);
  },

  /**
   * Fetch distinct filter options (categories, levels, domains) for dropdowns.
   */
  async getFilters(signal?: AbortSignal): Promise<QuestionBankFilters> {
    const res = await apiClient.get<ApiResponse<QuestionBankFilters>>(
      "/question-bank/filters", { signal }
    );
    return res.data.result;
  },
};

export default questionBankService;
