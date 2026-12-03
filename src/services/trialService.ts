import apiClient from "../api/apiClient";
import type { ApiResponse } from "../types";

export interface TrialFeatureStatus { status: string; resultId: string | null }
export interface TrialStatus { cvReview: TrialFeatureStatus; mockInterview: TrialFeatureStatus; testMode?: boolean }
export type TrialCvResult = import("./cvEvaluationService").CvEvaluationDetailResponse;

export const trialService = {
  async bootstrap(newAttempt = false): Promise<void> {
    await apiClient.post("/trials/guest", {}, { withCredentials: true, params: { newAttempt } });
  },
  async status(): Promise<TrialStatus> {
    return (await apiClient.get<ApiResponse<TrialStatus>>("/trials/status", { withCredentials: true })).data.result;
  },
  async rateCv(file: File, role: string, jobDescription: string, requestId: string): Promise<TrialCvResult> {
    const body = new FormData(); body.append("file", file); body.append("target_role", role);
    body.append("job_description", jobDescription); body.append("request_id", requestId);
    return (await apiClient.post<ApiResponse<TrialCvResult>>("/trials/cv/rate", body, {
      withCredentials: true, headers: { "Content-Type": "multipart/form-data" }, timeout: 300000,
    })).data.result;
  },
  async cvResult(id: string, signal?: AbortSignal): Promise<TrialCvResult> {
    return (await apiClient.get<ApiResponse<TrialCvResult>>(`/trials/cv/${encodeURIComponent(id)}`, { withCredentials: true, signal })).data.result;
  },
  async storeCv(id: string): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<{ stored: boolean }>>(`/trials/cv/${encodeURIComponent(id)}/storage`, {}, { withCredentials: true, timeout: 30000 });
    return response.data.result.stored;
  },
  async parseInterviewCv(file: File): Promise<{ status: string; markdown_text?: string; message?: string }> {
    const body = new FormData(); body.append("file", file);
    return (await apiClient.post<ApiResponse<{ status: string; markdown_text?: string; message?: string }>>("/trials/interviews/parse-cv", body,
      { withCredentials: true, headers: { "Content-Type": "multipart/form-data" }, timeout: 330000 })).data.result;
  },
  async startInterview(payload: Record<string, unknown>) {
    return (await apiClient.post<ApiResponse<import("../types").InterviewSessionDetailResponse>>("/trials/interviews/start", payload,
      { withCredentials: true, timeout: 330000 })).data.result;
  },
  async getInterview(id: string) {
    return (await apiClient.get<ApiResponse<import("../types").InterviewSessionDetailResponse>>(`/trials/interviews/${encodeURIComponent(id)}`,
      { withCredentials: true })).data.result;
  },
  async submitInterviewTurn(id: string, payload: { candidateAnswer: string; clientTurnId: string }) {
    return (await apiClient.post<ApiResponse<import("../types").SessionMessageResponse>>(`/trials/interviews/${encodeURIComponent(id)}/turns`, payload,
      { withCredentials: true, timeout: 330000 })).data.result;
  },
  async finishInterview(id: string) {
    return (await apiClient.post<ApiResponse<import("../types").InterviewFeedbackResponse>>(`/trials/interviews/${encodeURIComponent(id)}/finish`, {},
      { withCredentials: true, timeout: 330000 })).data.result;
  },
  async getInterviewFeedback(id: string) {
    return (await apiClient.get<ApiResponse<import("../types").InterviewFeedbackResponse>>(`/trials/interviews/${encodeURIComponent(id)}/feedback`,
      { withCredentials: true })).data.result;
  },
};
