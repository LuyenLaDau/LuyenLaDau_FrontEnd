import { apiClient } from "../api";
import { getAccessToken } from "../utils/tokenStore";
import { getApiErrorMessage } from "../utils/apiError";
import type { InterviewAttemptPage, InterviewAttemptGroupPage, InterviewMemoryStatus } from "../types/interview.types";
import type { ApiResponse, StartInterviewSessionPayload, SubmitTurnPayload, InterviewSessionDetailResponse,
  SessionMessageResponse, InterviewFeedbackResponse, PersonaResponse } from "../types";

export interface CvParseResponse { status: "success" | "error"; markdown_text: string | null; message?: string }
export interface StreamEvent {
  hybrid_memory_status?: InterviewMemoryStatus;
  type?: string; content?: string; full_text?: string; message?: string; phase?: string;
  audio_base64?: string; text?: string; sentence_id?: number; duration?: number;
}

export async function readEventStream(response: Response, onEvent: (event: StreamEvent) => void): Promise<void> {
  if (!response.ok || !response.body) throw new Error("Không thể kết nối dịch vụ. Vui lòng thử lại.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  const consume = (frame: string) => {
    const data = frame.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n");
    if (!data) return;
    if (data === "[DONE]") { completed = true; return; }
    const event = JSON.parse(data) as StreamEvent;
    if (event.type === "error") throw new Error(event.message || "Dịch vụ AI chưa thể hoàn tất yêu cầu.");
    if (event.type === "done") completed = true;
    onEvent(event);
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer = (buffer + decoder.decode(chunk.value, { stream: !chunk.done })).replace(/\r\n/g, "\n");
      let end: number;
      while (!completed && (end = buffer.indexOf("\n\n")) >= 0) {
        consume(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
      }
      if (chunk.done || completed) break;
    }
    if (!completed && buffer.trim()) consume(buffer);
    if (!completed) throw new Error("Kết nối bị ngắt trước khi hoàn tất. Câu trả lời đã gửi được giữ lại.");
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

async function authenticatedStream(path: string, payload: unknown, signal: AbortSignal): Promise<Response> {
  const request = () => fetch(`${apiClient.defaults.baseURL}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken() || ""}` },
    body: JSON.stringify(payload), signal,
  });
  let response = await request();
  if (response.status === 401) {
    await apiClient.get("/auth/me"); // The shared interceptor refreshes once for concurrent requests.
    response = await request();
  }
  return response;
}

export const interviewService = {
  async transcribeAudio(id: string, audio: Blob, signal?: AbortSignal): Promise<string> {
    const form = new FormData();
    form.append("file", audio, "recording.audio");
    try {
      const response = await apiClient.post<ApiResponse<{ text: string }>>(`/interviews/${id}/transcriptions`, form,
        { headers: { "Content-Type": "multipart/form-data" }, timeout: 300000, signal });
      return response.data.result.text;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Chưa thể chuyển giọng nói thành chữ. Hãy thử lại hoặc nhập bằng bàn phím."), { cause: error });
    }
  },
  async getAttemptGroups(page: number, size: number, signal?: AbortSignal): Promise<InterviewAttemptGroupPage> {
    return (await apiClient.get<ApiResponse<InterviewAttemptGroupPage>>("/interviews/attempt-groups", { params: { page, size }, signal })).data.result;
  },
  async getAttempts(page: number, size: number, signal?: AbortSignal): Promise<InterviewAttemptPage> {
    return (await apiClient.get<ApiResponse<InterviewAttemptPage>>("/interviews/attempts", { params: { page, size }, signal })).data.result;
  },
  async retrySession(sourceId: string, startRequestId: string): Promise<InterviewSessionDetailResponse> {
    return (await apiClient.post<ApiResponse<InterviewSessionDetailResponse>>(`/interviews/${sourceId}/retry`, { startRequestId }, { timeout: 330000 })).data.result;
  },
  async startSession(payload: StartInterviewSessionPayload): Promise<InterviewSessionDetailResponse> {
    return (await apiClient.post<ApiResponse<InterviewSessionDetailResponse>>("/interviews/start", payload, { timeout: 330000 })).data.result;
  },
  async parseCv(file: File): Promise<CvParseResponse> {
    const form = new FormData(); form.append("file", file);
    return (await apiClient.post<ApiResponse<CvParseResponse>>("/interviews/parse-cv", form,
      { headers: { "Content-Type": "multipart/form-data" }, timeout: 330000 })).data.result;
  },
  async submitTurn(id: string, payload: SubmitTurnPayload): Promise<SessionMessageResponse> {
    return (await apiClient.post<ApiResponse<SessionMessageResponse>>(`/interviews/${id}/turns`, payload, { timeout: 330000 })).data.result;
  },
  async streamTurn(id: string, payload: SubmitTurnPayload, onEvent: (event: StreamEvent) => void, signal: AbortSignal): Promise<void> {
    await readEventStream(await authenticatedStream(`/interviews/${id}/turns/stream`, payload, signal), onEvent);
  },
  async cancelTurn(id: string, turnId: string): Promise<void> {
    await apiClient.post(`/interviews/${id}/turns/${turnId}/cancel`);
  },
  async finishSession(id: string): Promise<InterviewFeedbackResponse> {
    return (await apiClient.post<ApiResponse<InterviewFeedbackResponse>>(`/interviews/${id}/finish`, undefined, { timeout: 330000 })).data.result;
  },
  async abandonSession(id: string): Promise<void> {
    await apiClient.post(`/interviews/${id}/abandon`);
  },
  async getSessionDetail(id: string): Promise<InterviewSessionDetailResponse> {
    return (await apiClient.get<ApiResponse<InterviewSessionDetailResponse>>(`/interviews/${id}`)).data.result;
  },
  async getHistory(): Promise<InterviewSessionDetailResponse[]> {
    return (await apiClient.get<ApiResponse<InterviewSessionDetailResponse[]>>("/interviews/history")).data.result;
  },
  async getSessionFeedback(id: string): Promise<InterviewFeedbackResponse> {
    return (await apiClient.get<ApiResponse<InterviewFeedbackResponse>>(`/interviews/${id}/feedback`)).data.result;
  },
  async getPersonas(): Promise<PersonaResponse[]> {
    return (await apiClient.get<ApiResponse<PersonaResponse[]>>("/interviews/personas")).data.result;
  },
  async getAiAccess(id?: string): Promise<string> {
    const path = id ? `/interviews/${id}/ai-access` : "/interviews/ai-access";
    return (await apiClient.get<ApiResponse<{ token: string }>>(path)).data.result.token;
  },
  async getPersonaVoicePreviewUrl(persona: string): Promise<string> {
    const token = await this.getAiAccess();
    const base = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const response = await fetch(`${base}/mock-interview/voice-preview?persona=${encodeURIComponent(persona.toLowerCase())}`,
      { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Could not load voice preview");
    return URL.createObjectURL(await response.blob());
  },
  async streamTts(text: string, persona: string, onAudio: (chunk: { audio_base64: string; text: string; sentence_id: number; duration: number }) => void,
                  signal?: AbortSignal, onError?: (error: unknown) => void): Promise<() => void> {
    const controller = new AbortController();
    signal?.addEventListener("abort", () => controller.abort(), { once: true });
    const token = await this.getAiAccess();
    if (signal?.aborted) controller.abort();
    const base = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const response = await fetch(`${base}/mock-interview/tts-stream`, { method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text, persona }), signal: controller.signal });
    const reading = readEventStream(response, event => {
      if (event.audio_base64) onAudio({ audio_base64: event.audio_base64, text: event.text || "",
        sentence_id: event.sentence_id || 0, duration: event.duration || 0 });
    });
    // Return the cancellation handle as soon as headers arrive; callers can also abort before fetch resolves.
    void reading.catch(error => { if (!controller.signal.aborted) onError?.(error); });
    return () => controller.abort();
  },
  async readTts(text: string, persona: string, token: string, onAudio: (audio: string, text: string) => void, signal: AbortSignal): Promise<void> {
    const base = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const response = await fetch(`${base}/mock-interview/tts-stream`, { method: "POST", signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ text, persona }) });
    let received = false;
    await readEventStream(response, event => {
      if (event.audio_base64) { received = true; onAudio(event.audio_base64, event.text || text); }
    });
    if (!received) throw new Error("Chưa có âm thanh giọng đọc.");
  },
};
export default interviewService;
