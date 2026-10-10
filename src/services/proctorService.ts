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
  };
  active_alerts: Array<{
    rule: string;
    message: string;
    stage: "warning" | "penalty";
    duration: number;
  }>;
  penalty_occurred: boolean;
  penalty_deduction: number;
  current_integrity_score: number;
  total_penalties_count: number;
  frame_size: [number, number];
}

export interface ProctorAuditReport {
  session_duration_seconds: number;
  total_warnings: number;
  total_penalties: number;
  final_integrity_score: number;
  violations_breakdown: Record<string, number>;
  conduct_rating: "XUẤT SẮC" | "ĐẠT CHUẨN" | "CẦN CHÚ Ý";
  recent_incidents: Array<{
    timestamp: number;
    stage: string;
    rule: string;
    message: string;
    duration: number;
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
    onError?: (err: any) => void;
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

    try {
      socket = new WebSocket(wsUrl);
      socket.binaryType = "blob";

      socket.onmessage = (event) => {
        if (isClosed) return;
        try {
          const telemetry: ProctorTelemetry = JSON.parse(event.data);
          callbacks.onTelemetry(telemetry);
        } catch (parseErr) {
          console.warn("[Proctor WS Parse Warning]", parseErr);
        }
      };

      socket.onerror = (err) => {
        if (isClosed) return;
        console.warn("[Proctor WS Error]", err);
        callbacks.onError?.(err);
      };

      socket.onclose = () => {
        isClosed = true;
        callbacks.onClose?.();
      };
    } catch (err) {
      console.error("[Proctor WS Init Failed]", err);
      callbacks.onError?.(err);
    }

    return {
      sendFrameBlob: (blob: Blob) => {
        if (!isClosed && socket && socket.readyState === WebSocket.OPEN) {
          socket.send(blob);
        }
      },
      sendFrameBase64: (base64Data: string) => {
        if (!isClosed && socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ image: base64Data }));
        }
      },
      resetSession: () => {
        if (!isClosed && socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ action: "reset" }));
        }
      },
      close: () => {
        isClosed = true;
        try {
          if (socket) {
            socket.close();
          }
        } catch { }
      },
    };
  },

  /**
   * Lấy báo cáo trung thực của phiên phỏng vấn từ AI Microservice qua REST API theo session_id.
   */
  async getAuditReport(sessionId?: string): Promise<ProctorAuditReport> {
    const rawAiUrl = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const url = sessionId
      ? `${rawAiUrl}/proctor/audit-report?session_id=${encodeURIComponent(sessionId)}`
      : `${rawAiUrl}/proctor/audit-report`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Lỗi tải biên bản trung thực (${res.status})`);
    }
    return res.json();
  },

  /**
   * Đặt lại phiên giám sát mới trên AI Microservice theo session_id.
   */
  async resetProctorSession(sessionId?: string): Promise<void> {
    const rawAiUrl = import.meta.env.VITE_AI_URL || "http://localhost:8000";
    const url = sessionId
      ? `${rawAiUrl}/proctor/reset?session_id=${encodeURIComponent(sessionId)}`
      : `${rawAiUrl}/proctor/reset`;
    try {
      await fetch(url, { method: "POST" });
    } catch (e) {
      console.warn("[Proctor Reset Warning]", e);
    }
  },
};
