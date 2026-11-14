import { useState, useEffect, useRef } from "react";
import { FiAlertTriangle, FiAlertCircle, FiShield } from "react-icons/fi";
import { proctorService, type ProctorTelemetry, type ProctorWebSocketHandler } from "../../services/proctorService";

/**
 * ══════════════════════════════════════════════════════════════════════════════
 * CỜ ĐIỀU KHIỂN KHUNG XƯƠNG & ĐIỂM MỐC (DÀNH CHO LẬP TRÌNH VIÊN KIỂM THỬ)
 * ══════════════════════════════════════════════════════════════════════════════
 * Đổi thành true trực tiếp trong mã nguồn dưới đây khi bạn cần hiển thị
 * khung viền nhận diện (bounding box) và 5 điểm mốc (landmarks) trên khuôn mặt.
 * Mặc định: false (không hiển thị khung xương, không có nút bấm nào trên UI).
 */
const SHOW_SKELETON_DEBUG = false;

interface ProctorCameraBoxProps {
  sessionId?: string;
  onAvailabilityChange?: (available: boolean) => void;
  onIntegrityUpdate?: (score: number, totalPenalties: number, incidents: ProctorTelemetry["active_alerts"]) => void;
}

export default function ProctorCameraBox({ sessionId, onIntegrityUpdate, onAvailabilityChange }: ProctorCameraBoxProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsHandlerRef = useRef<ProctorWebSocketHandler | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  // Proctoring telemetry states
  const [status, setStatus] = useState<"NORMAL" | "WARNING" | "PENALTY">("NORMAL");
  const [integrityScore, setIntegrityScore] = useState<number | null>(null);
  const [activeAlert, setActiveAlert] = useState<{ message: string; stage: "warning" | "penalty" } | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function startCameraAndProctoring() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user",
          },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // Initialize WebSocket connection
        wsHandlerRef.current = proctorService.connectProctorWebSocket({
          sessionId,
          mode: "interview",
          onTelemetry: (data: ProctorTelemetry) => {
            if (!isMounted) return;

            setCameraError(null);
            onAvailabilityChange?.(true);
            setStatus(data.status);
            setIntegrityScore(data.current_integrity_score);

            // Handle active alerts
            if (data.active_alerts && data.active_alerts.length > 0) {
              const primary = data.active_alerts[0];
              setActiveAlert({
                message: primary.message,
                stage: primary.stage,
              });
            } else {
              setActiveAlert(null);
            }

            // Draw skeleton & landmarks if debug flag is active in code
            if (SHOW_SKELETON_DEBUG && canvasRef.current && videoRef.current) {
              drawDebugSkeleton(data, canvasRef.current);
            }

            // Notify parent
            onIntegrityUpdate?.(
              data.current_integrity_score,
              data.total_penalties_count,
              data.active_alerts
            );
          },
          onError: (err) => {
            console.warn("[Proctor Box WS Error]", err);
            if (!isMounted) return;
            onAvailabilityChange?.(false);
            setCameraError("Giám sát camera đang gián đoạn. Điểm trung thực chưa đủ dữ liệu.");
          },
        });

        // Send frames at 10 FPS with aspect-ratio cover crop (prevents distorted landmarks)
        const offCanvas = document.createElement("canvas");
        offCanvas.width = 320;
        offCanvas.height = 240;
        const ctx = offCanvas.getContext("2d");

        frameIntervalRef.current = window.setInterval(() => {
          if (!videoRef.current || !wsHandlerRef.current) return;
          if (videoRef.current.readyState < 2) return;

          const video = videoRef.current;
          const vw = video.videoWidth || 320;
          const vh = video.videoHeight || 240;
          const videoAspect = vw / vh;
          const targetAspect = 320 / 240; // 4:3

          let sx = 0, sy = 0, sw = vw, sh = vh;
          if (videoAspect > targetAspect) {
            sw = vh * targetAspect;
            sx = (vw - sw) / 2;
          } else {
            sh = vw / targetAspect;
            sy = (vh - sh) / 2;
          }

          ctx?.drawImage(video, sx, sy, sw, sh, 0, 0, 320, 240);
          offCanvas.toBlob(
            (blob) => {
              if (blob && wsHandlerRef.current) {
                wsHandlerRef.current.sendFrameBlob(blob);
              }
            },
            "image/jpeg",
            0.65
          );
        }, 100);
      } catch (err: unknown) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!isMounted) return;
        console.error("Camera access error in ProctorCameraBox:", err);
        onAvailabilityChange?.(false);
        setCameraError("Không thể kích hoạt camera. Chưa có dữ liệu giám sát.");
      }
    }

    startCameraAndProctoring();

    return () => {
      isMounted = false;
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
      if (wsHandlerRef.current) {
        wsHandlerRef.current.close();
        wsHandlerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [sessionId, onIntegrityUpdate, onAvailabilityChange]);

  /**
   * Vẽ khung nhận diện và 5 điểm mốc khuôn mặt khớp pixel-perfect với toạ độ AI trả về
   */

  const cardVariantClass =
    status === "PENALTY"
      ? "proctor-camera-pip__card--penalty"
      : status === "WARNING"
        ? "proctor-camera-pip__card--warning"
        : "proctor-camera-pip__card--normal";

  const dotVariantClass =
    status === "PENALTY"
      ? "proctor-camera-pip__dot--penalty"
      : status === "WARNING"
        ? "proctor-camera-pip__dot--warning"
        : "proctor-camera-pip__dot--normal";

  const badgeVariantClass =
    status === "PENALTY"
      ? "proctor-camera-pip__badge--penalty"
      : status === "WARNING"
        ? "proctor-camera-pip__badge--warning"
        : "proctor-camera-pip__badge--normal";

  const scoreVariantClass =
    integrityScore !== null && integrityScore >= 90
      ? "proctor-camera-pip__score--good"
      : integrityScore !== null && integrityScore >= 70
        ? "proctor-camera-pip__score--medium"
        : "proctor-camera-pip__score--low";

  return (
    <aside
      aria-label="Camera giám sát phỏng vấn"
      className="proctor-camera-pip"
    >
      {/* Dynamic Warning / Penalty Notification Toast (Appears above the camera card) */}
      {activeAlert && (
        <div
          role="status"
          aria-live="polite"
          className={`proctor-camera-pip__toast ${activeAlert.stage === "penalty"
            ? "proctor-camera-pip__toast--penalty"
            : "proctor-camera-pip__toast--warning"
            }`}
        >
          <FiAlertTriangle size={16} />
          <div>
            <span className="proctor-camera-pip__toast-tag">
              {activeAlert.stage === "penalty"
                ? "[ ĐÃ TRỪ 10% ĐIỂM TRUNG THỰC ]"
                : "[ CẢNH BÁO // TÁC PHONG ]"}
            </span>
            <p className="proctor-camera-pip__toast-msg">
              {activeAlert.message}
            </p>
          </div>
        </div>
      )}

      {/* Main Camera Card Container */}
      <div className={`proctor-camera-pip__card ${cardVariantClass}`}>
        {/* Card Header Bar */}
        <div className="proctor-camera-pip__header">
          <div className="proctor-camera-pip__title-group">
            <span className={`proctor-camera-pip__dot ${dotVariantClass}`} />
            <span className="proctor-camera-pip__title">
              CAM // GIÁM SÁT
            </span>
          </div>

          <span className={`proctor-camera-pip__badge ${badgeVariantClass}`}>
            {status === "PENALTY"
              ? "TRỪ ĐIỂM"
              : status === "WARNING"
                ? "CẢNH BÁO"
                : "CHUẨN"}
          </span>
        </div>

        {/* Video Area */}
        <div className="proctor-camera-pip__video-wrapper">
          {cameraError ? (
            <div className="proctor-camera-pip__error-box">
              <FiAlertCircle size={20} className="proctor-camera-pip__error-icon" />
              <p className="proctor-camera-pip__error-text">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="proctor-camera-pip__video"
              />

              {/* Debug Skeleton Canvas (Controlled only by SHOW_SKELETON_DEBUG constant) */}
              {SHOW_SKELETON_DEBUG && (
                <canvas
                  ref={canvasRef}
                  className="proctor-camera-pip__canvas"
                />
              )}
            </>
          )}
        </div>

        {/* Card Footer Bar: Integrity Conduct Score */}
        <div className="proctor-camera-pip__footer">
          <div className="proctor-camera-pip__label">
            <FiShield size={12} className="proctor-camera-pip__footer-icon" />
            <span>Tác phong:</span>
          </div>
          <span className={`proctor-camera-pip__score ${scoreVariantClass}`}>
            {cameraError || integrityScore === null ? "—" : `${integrityScore}%`}
          </span>
        </div>
      </div>
    </aside>
  );
}

const drawDebugSkeleton = (
    data: ProctorTelemetry,
    canvas: HTMLCanvasElement
  ) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [targetW, targetH] = data.frame_size && data.frame_size.length === 2 ? data.frame_size : [320, 240];
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (data.primary_face) {
      const [bx, by, bw, bh] = data.primary_face.bbox;

      // Draw bounding box
      ctx.strokeStyle = data.status === "PENALTY" ? "#D32F2F" : data.status === "WARNING" ? "#8A6D1F" : "#2E7D32";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      // Draw 5 facial landmark points
      if (data.primary_face.landmarks) {
        ctx.fillStyle = "#FFD700";
        data.primary_face.landmarks.forEach(([lx, ly]) => {
          ctx.beginPath();
          ctx.arc(lx, ly, 3, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
    }
  };
