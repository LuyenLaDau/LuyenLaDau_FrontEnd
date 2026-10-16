import apiClient from "../api/apiClient";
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
  }): Promise<QuestionBankPageResponse> {
    const res = await apiClient.get<ApiResponse<QuestionBankPageResponse>>(
      "/question-bank",
      { params }
    );
    return res.data.result;
  },

  /**
   * Fetch a single question by ID.
   */
  async getQuestionById(id: string): Promise<QuestionBankItem> {
    const res = await apiClient.get<ApiResponse<QuestionBankItem>>(
      `/question-bank/${id}`
    );
    return res.data.result;
  },

  /**
   * Create a new question.
   */
  async createQuestion(data: CreateQuestionBankRequest): Promise<QuestionBankItem> {
    const res = await apiClient.post<ApiResponse<QuestionBankItem>>(
      "/question-bank",
      data
    );
    return res.data.result;
  },

  /**
   * Update an existing question.
   */
  async updateQuestion(id: string, data: UpdateQuestionBankRequest): Promise<QuestionBankItem> {
    const res = await apiClient.put<ApiResponse<QuestionBankItem>>(
      `/question-bank/${id}`,
      data
    );
    return res.data.result;
  },

  /**
   * Delete a question by ID.
   */
  async deleteQuestion(id: string): Promise<void> {
    await apiClient.delete(`/question-bank/${id}`);
  },

  /**
   * Fetch distinct filter options (categories, levels, domains) for dropdowns.
   */
  async getFilters(): Promise<QuestionBankFilters> {
    const res = await apiClient.get<ApiResponse<QuestionBankFilters>>(
      "/question-bank/filters"
    );
    return res.data.result;
  },
};

export default questionBankService;
