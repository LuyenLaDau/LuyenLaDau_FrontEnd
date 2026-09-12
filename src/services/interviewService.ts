import apiClient from "../api/apiClient";
import type {
  ApiResponse,
  StartInterviewSessionPayload,
  SubmitTurnPayload,
  InterviewSessionDetailResponse,
  SessionMessageResponse,
  InterviewFeedbackResponse,
  PersonaResponse,
} from "../types";

export interface CvParseResponse {
  status: "success" | "error";
  markdown_text: string | null;
  message?: string;
}

/**
 * Interview Service connecting React components to Spring Boot /interviews endpoints.
 */
export const interviewService = {
  /**
   * Start a new mock interview session
   */
  async startSession(
    payload: StartInterviewSessionPayload
  ): Promise<InterviewSessionDetailResponse> {
    const res = await apiClient.post<ApiResponse<InterviewSessionDetailResponse>>(
      "/interviews/start",
      payload
    );
    return res.data.result;
  },

  /**
   * Upload a CV file (PDF/DOCX) to Python AI service and get back Markdown text.
   * Call this before startSession when the user has uploaded a CV.
   */
  async parseCv(file: File): Promise<CvParseResponse> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<ApiResponse<CvParseResponse>>(
      "/interviews/parse-cv",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data.result;
  },

  /**
   * Submit candidate response for a turn
   */
  async submitTurn(
    sessionId: string,
    payload: SubmitTurnPayload
  ): Promise<SessionMessageResponse> {
    const res = await apiClient.post<ApiResponse<SessionMessageResponse>>(
      `/interviews/${sessionId}/turns`,
      payload
    );
    return res.data.result;
  },

  /**
   * Finish mock interview session and compute final evaluation
   */
  async finishSession(
    sessionId: string
  ): Promise<InterviewFeedbackResponse> {
    const res = await apiClient.post<ApiResponse<InterviewFeedbackResponse>>(
      `/interviews/${sessionId}/finish`
    );
    return res.data.result;
  },

  /**
   * Fetch full session history and details
   */
  async getSessionDetail(
    sessionId: string
  ): Promise<InterviewSessionDetailResponse> {
    const res = await apiClient.get<ApiResponse<InterviewSessionDetailResponse>>(
      `/interviews/${sessionId}`
    );
    return res.data.result;
  },

  /**
   * Fetch final evaluation report for a session
   */
  async getSessionFeedback(
    sessionId: string
  ): Promise<InterviewFeedbackResponse> {
    const res = await apiClient.get<ApiResponse<InterviewFeedbackResponse>>(
      `/interviews/${sessionId}/feedback`
    );
    return res.data.result;
  },

  /**
   * Fetch all active personas from backend.
   * Returns the full DB-driven PersonaResponse — no static merging needed on FE.
   */
  async getPersonas(): Promise<PersonaResponse[]> {
    const res = await apiClient.get<ApiResponse<PersonaResponse[]>>("/interviews/personas");
    return res.data.result;
  },
};

export default interviewService;
