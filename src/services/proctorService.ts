import { apiClient } from "../api";
import { interviewService } from "./interviewService";
import type { ApiResponse } from "../types";
export interface ProctorTelemetry {
  status: "NORMAL" | "WARNING" | "PENALTY";
  timestamp: number;
  server_fps: number;
  faces_count: number;
  primary_face?: {
    bbox: [number, number, number, number];
    landmarks: [number, number][];
    score: number;
  } | null;
  pose: {
    yaw: number;
    pitch: number;
    roll: number;
  };
  quality: {
    is_blurred: boolean;
    blur_variance: number;
    is_underexposed: boolean;
    face_luminance: number;
    is_backlight: boolean;
    backlight_diff: number;
    is_overexposed?: boolean;
  };
  instant_violations?: Record<string, string>;
  active_alerts: Array<{
    rule: string;
    message: string;
    stage: "warning" | "penalty";
    duration: number;
  }>;
  penalty_occurred: boolean;
  penalty_deduction: number;
  penalty_events?: Array<{ timestamp: number; rule: string; message: string; deduction: number }>;
  current_integrity_score: number;
  total_penalties_count: number;
  frame_size: [number, number];
}

export interface ProctorAuditReport {
  session_duration_seconds: number;
  total_warnings: number;
  total_penalties: number;
  final_integrity_score: number;
  monitoring_available: boolean;
  monitoring_complete: boolean;
  monitoring_gap_seconds?: number;
  violations_breakdown: Record<string, number>;
  deductions_breakdown?: Record<string, number>;
  score_breakdown?: { content_score: number; camera_deduction: number; final_score: number };
  conduct_rating: "XUẤT SẮC" | "ĐẠT CHUẨN" | "CẦN CHÚ Ý";
  incidents?: Array<{
    timestamp: number;
    stage: string;
    rule: string;
    message: string;
    duration: number;
    deduction?: number;
    integrity_score_at_time: number;
  }>;
  recent_incidents: Array<{
    timestamp: number;
    stage: string;
    rule: string;
    message: string;
    duration: number;
    deduction?: number;
    integrity_score_at_time: number;
  }>;
}

export interface ProctorWebSocketHandler {
  sendFrameBlob: (blob: Blob) => void;
  sendFrameBase64: (base64Data: string) => void;
  resetSession: () => void;
  close: () => void;
}

/**
 * Service kết nối giám sát hình ảnh phỏng vấn qua WebSocket và REST API tới AI microservice.
 */
export const proctorService = {
  /**
   * Khởi tạo kết nối WebSocket trực tiếp đến endpoint /ws/proctor của FastAPI AI Microservice.
   * Hỗ trợ cách ly theo sessionId và mode (interview / calibration).
   */
  connectProctorWebSocket(callbacks: {
    sessionId?: string;
    mode?: "interview" | "calibration";
    onTelemetry: (data: ProctorTelemetry) => void;
    onError?: (err: unknown) => void;
    onClose?: () => void;
  }): ProctorWebSocketHandler {
    const rawAiUrl = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    let wsBaseUrl = rawAiUrl;
    if (wsBaseUrl.startsWith("http://")) {
      wsBaseUrl = wsBaseUrl.replace("http://", "ws://");
    } else if (wsBaseUrl.startsWith("https://")) {
      wsBaseUrl = wsBaseUrl.replace("https://", "wss://");
    }

    const queryParams = new URLSearchParams();
    if (callbacks.sessionId) queryParams.set("session_id", callbacks.sessionId);
    if (callbacks.mode) queryParams.set("mode", callbacks.mode);
    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : "";
    const wsUrl = `${wsBaseUrl}/ws/proctor${queryString}`;

    let isClosed = false;
    let socket: WebSocket | null = null;

    let lastTelemetry = Date.now();
    const watchdog = window.setInterval(() => {
      if (!isClosed && Date.now() - lastTelemetry > 7000) callbacks.onError?.(new Error("Camera monitoring interrupted"));
    }, 3000);
    void (async () => {
      try {
        const ticket = await interviewService.getAiAccess(callbacks.mode === "calibration" ? undefined : callbacks.sessionId);
        if (isClosed) return;
        socket = new WebSocket(wsUrl, ["ai-ticket", ticket]);
        socket.binaryType = "blob";
        socket.onmessage = event => {
          if (isClosed) return;
          try {
            const data = JSON.parse(event.data) as ProctorTelemetry & { type?: string; message?: string };
            if (data.type === "error" || !data.pose || !data.quality) throw new Error(data.message || "Invalid monitoring data");
            lastTelemetry = Date.now();
            callbacks.onTelemetry(data);
          } catch (error) { callbacks.onError?.(error); }
        };
        socket.onerror = event => { if (!isClosed) callbacks.onError?.(event); };
        socket.onclose = () => {
          clearInterval(watchdog);
          if (!isClosed) callbacks.onError?.(new Error("Camera monitoring disconnected"));
          isClosed = true;
          callbacks.onClose?.();
        };
      } catch (error) { clearInterval(watchdog); if (!isClosed) callbacks.onError?.(error); }
    })();

    return {
      sendFrameBlob: (blob: Blob) => {
        if (!isClosed && socket && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 128000) {
          socket.send(blob);
        }
      },
      sendFrameBase64: (base64Data: string) => {
        if (!isClosed && socket && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 128000) {
          socket.send(JSON.stringify({ image: base64Data }));
        }
      },
      resetSession: () => { callbacks.onError?.(new Error("An interview's monitoring evidence cannot be reset")); },
      close: () => {
        clearInterval(watchdog);
        isClosed = true;
        try {
          if (socket) {
            socket.close();
          }
        } catch { /* The socket may already have been closed by the browser. */ }
      },
    };
  },

  /**
   * Lấy báo cáo trung thực của phiên phỏng vấn từ AI Microservice qua REST API theo session_id.
   */
  async getAuditReport(sessionId?: string): Promise<ProctorAuditReport> {
    if (!sessionId) throw new Error("Interview session is required");
    return (await apiClient.get<ApiResponse<ProctorAuditReport>>(`/interviews/${sessionId}/audit-report`)).data.result;
  },

  /**
   * Đặt lại phiên giám sát mới trên AI Microservice theo session_id.
   */
  async resetProctorSession(): Promise<void> {
    throw new Error("Monitoring evidence is managed by the authenticated backend and cannot be reset from the browser");
  },
};
