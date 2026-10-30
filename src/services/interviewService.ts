import apiClient from "../api/apiClient";
import type {
  ApiResponse,
  StartInterviewSessionPayload,
  SubmitTurnPayload,
  StreamTurnPayload,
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
 * Interview Service connecting React components to Spring Boot & FastAPI AI microservice.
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
   * Submit candidate response for a turn (standard REST call)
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
   * Stream candidate turn response token-by-token directly from FastAPI + Groq via WebSocket.
   * Returns a cancel function to allow user to abort generation at any time.
   */
  streamTurnWebSocket(
    payload: StreamTurnPayload,
    callbacks: {
      onToken: (token: string) => void;
      onAudio?: (audioChunk: {
        sentence_id: number;
        text?: string;
        audio_base64: string;
        sample_rate: number;
        duration?: number;
        voice?: string;
      }) => void;
      onDone: (fullText: string, hybridStatus?: any) => void;
      onError: (err: any) => void;
    }
  ): () => void {
    const rawWsUrl =
      import.meta.env.VITE_AI_WS_URL || "ws://localhost:8000/ws/interview/turn";
    let wsUrl = rawWsUrl;
    if (wsUrl.startsWith("http://")) {
      wsUrl = wsUrl.replace("http://", "ws://");
    } else if (wsUrl.startsWith("https://")) {
      wsUrl = wsUrl.replace("https://", "wss://");
    }

    let isClosed = false;
    let socket: WebSocket | null = null;

    try {
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        if (isClosed) return;
        const msg = {
          session_id: payload.sessionId,
          persona: payload.persona,
          target_role: payload.targetRole,
          seniority_level: payload.seniorityLevel,
          candidate_answer: payload.candidateAnswer,
          history: payload.history,
          job_description: payload.jobDescription,
          context_documents: payload.contextDocuments,
          phase: payload.phase || "normal",
          remaining_seconds: payload.remainingSeconds,
        };
        socket?.send(JSON.stringify(msg));
      };

      socket.onmessage = (event) => {
        if (isClosed) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === "token") {
            callbacks.onToken(data.content);
          } else if (data.type === "audio") {
            callbacks.onAudio?.(data);
          } else if (data.type === "done") {
            if (data.hybrid_memory_status) {
              console.log("[Hybrid Memory Status WS]", data.hybrid_memory_status);
            }
            callbacks.onDone(data.full_text || "", data.hybrid_memory_status);
            isClosed = true;
            socket?.close();
          } else if (data.type === "error") {
            callbacks.onError(new Error(data.message || "Lỗi AI streaming"));
            isClosed = true;
            socket?.close();
          }
        } catch (parseErr) {
          console.warn("[WS Parse Warning]", parseErr);
        }
      };

      socket.onerror = (err) => {
        if (isClosed) return;
        callbacks.onError(err);
      };

      socket.onclose = () => {
        isClosed = true;
      };
    } catch (e) {
      callbacks.onError(e);
    }

    return () => {
      isClosed = true;
      try {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ action: "stop" }));
          socket.close();
        } else if (socket) {
          socket.close();
        }
      } catch {}
    };
  },

  /**
   * Stream turn via SSE (Server-Sent Events) over HTTP POST as a reliable fallback
   */
  async streamTurnSse(
    payload: StreamTurnPayload,
    callbacks: {
      onToken: (token: string) => void;
      onDone: (fullText: string, hybridStatus?: any) => void;
      onError: (err: any) => void;
    },
    signal?: AbortSignal
  ): Promise<void> {
    const aiBase = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    try {
      const response = await fetch(`${aiBase}/mock-interview/turn-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: payload.sessionId,
          persona: payload.persona,
          target_role: payload.targetRole,
          seniority_level: payload.seniorityLevel,
          candidate_answer: payload.candidateAnswer,
          history: payload.history,
          job_description: payload.jobDescription,
          context_documents: payload.contextDocuments,
          phase: payload.phase || "normal",
          remaining_seconds: payload.remainingSeconds,
        }),
        signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE stream failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("data: ")) {
            const jsonStr = trimmed.slice(6).trim();
            try {
              const data = JSON.parse(jsonStr);
              if (data.type === "token") {
                callbacks.onToken(data.content);
              } else if (data.type === "done") {
                if (data.hybrid_memory_status) {
                  console.log("[Hybrid Memory Status SSE]", data.hybrid_memory_status);
                }
                callbacks.onDone(data.full_text || "", data.hybrid_memory_status);
              } else if (data.type === "error") {
                callbacks.onError(new Error(data.message));
              }
            } catch {}
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        callbacks.onError(err);
      }
    }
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

  /**
   * Get direct URL to preview the persona's Vietnamese TTS voice
   */
  getPersonaVoicePreviewUrl(personaCode: string): string {
    const aiBase = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    return `${aiBase}/mock-interview/persona-voice-preview?persona=${encodeURIComponent(personaCode.toLowerCase())}`;
  },

  /**
   * Stream TTS audio chunks for arbitrary text (e.g. opening question, replay) via SSE
   */
  async streamTts(
    text: string,
    persona: string,
    onAudio: (chunk: { audio_base64: string; text: string; sentence_id: number; duration: number }) => void
  ): Promise<() => void> {
    const aiBase = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const controller = new AbortController();

    try {
      const response = await fetch(`${aiBase}/mock-interview/tts-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, persona }),
        signal: controller.signal,
      });

      if (!response.body) return () => controller.abort();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      (async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith("data: ")) {
                const dataStr = trimmed.slice(6).trim();
                if (dataStr === "[DONE]") break;
                try {
                  const chunk = JSON.parse(dataStr);
                  onAudio(chunk);
                } catch (e) {
                  console.warn("[TTS Stream Parse Error]", e);
                }
              }
            }
          }
        } catch (readErr: any) {
          if (readErr.name !== "AbortError") {
            console.warn("[TTS Stream Read Error]", readErr);
          }
        }
      })();
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.warn("[TTS Stream Fetch Error]", err);
      }
    }

    return () => controller.abort();
  },
};

export default interviewService;
