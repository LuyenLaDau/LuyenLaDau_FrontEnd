import { useState, useEffect, useRef, useCallback } from "react";
import "./ProctorCameraBox.css";
import type { PointerEvent as ReactPointerEvent } from "react";
import { FiAlertTriangle, FiAlertCircle, FiShield, FiChevronDown, FiChevronUp } from "react-icons/fi";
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
  const callbacksRef = useRef({ onIntegrityUpdate, onAvailabilityChange });
  useEffect(() => { callbacksRef.current = { onIntegrityUpdate, onAvailabilityChange }; }, [onIntegrityUpdate, onAvailabilityChange]);
  const containerRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ pointer: number; x: number; y: number; left: number; top: number } | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [position, setPosition] = useState({ left: 20, top: 20 });
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsHandlerRef = useRef<ProctorWebSocketHandler | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  // Proctoring telemetry states
  const [status, setStatus] = useState<"NORMAL" | "WARNING" | "PENALTY">("NORMAL");
  const [integrityScore, setIntegrityScore] = useState<number | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<ProctorTelemetry["active_alerts"]>([]);
  const [instantViolations, setInstantViolations] = useState<Record<string, string>>({});
  const [recentDeductions, setRecentDeductions] = useState<Array<{ timestamp: number; message: string; deduction: number }>>([]);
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
            callbacksRef.current.onAvailabilityChange?.(true);
            setStatus(data.status);
            setIntegrityScore(data.current_integrity_score);

            // Handle active alerts
            setActiveAlerts(data.active_alerts || []);
            setInstantViolations(data.instant_violations || {});
            if (data.penalty_events?.length) {
              setRecentDeductions(previous => [...data.penalty_events!.map(event => ({
                timestamp: event.timestamp, message: event.message, deduction: event.deduction,
              })), ...previous].filter((event, index, all) => all.findIndex(item => item.timestamp === event.timestamp && item.message === event.message && item.deduction === event.deduction) === index).slice(0, 5));
            }

            // Draw skeleton & landmarks if debug flag is active in code
            if (SHOW_SKELETON_DEBUG && canvasRef.current && videoRef.current) {
              drawDebugSkeleton(data, canvasRef.current);
            }

            // Notify parent
            callbacksRef.current.onIntegrityUpdate?.(
              data.current_integrity_score,
              data.total_penalties_count,
              data.active_alerts
            );
          },
          onError: (err) => {
            console.warn("[Proctor Box WS Error]", err);
            if (!isMounted) return;
            callbacksRef.current.onAvailabilityChange?.(false);
            setCameraError("Giám sát camera đang gián đoạn. Điểm trung thực chưa đủ dữ liệu.");
          },
        });

        // Send the full camera image so a second person near an edge remains visible.
        const offCanvas = document.createElement("canvas");
        const ctx = offCanvas.getContext("2d");

        frameIntervalRef.current = window.setInterval(() => {
          if (!videoRef.current || !wsHandlerRef.current) return;
          if (videoRef.current.readyState < 2) return;

          const video = videoRef.current;
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          if (!vw || !vh || !ctx) return;
          const scale = Math.min(1, 640 / Math.max(vw, vh));
          const width = Math.round(vw * scale);
          const height = Math.round(vh * scale);
          if (offCanvas.width !== width) offCanvas.width = width;
          if (offCanvas.height !== height) offCanvas.height = height;
          ctx.drawImage(video, 0, 0, vw, vh, 0, 0, width, height);
          offCanvas.toBlob(
            (blob) => {
              if (blob && wsHandlerRef.current) {
                wsHandlerRef.current.sendFrameBlob(blob);
              }
            },
            "image/jpeg",
            0.75
          );
        }, 100);
      } catch (err: unknown) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!isMounted) return;
        console.error("Camera access error in ProctorCameraBox:", err);
        callbacksRef.current.onAvailabilityChange?.(false);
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
  }, [sessionId]);

  useEffect(() => {
    const keepVisible = () => setPosition(current => {
      const box = containerRef.current?.getBoundingClientRect();
      return {
        left: Math.max(0, Math.min(current.left, window.innerWidth - (box?.width || 250))),
        top: Math.max(0, Math.min(current.top, window.innerHeight - (box?.height || 220))),
      };
    });
    const frame = requestAnimationFrame(() => {
      const box = containerRef.current?.getBoundingClientRect();
      setPosition({ left: 20, top: Math.max(0, window.innerHeight - (box?.height || 220) - 20) });
    });
    window.addEventListener("resize", keepVisible);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", keepVisible); };
  }, []);

  const clampPosition = useCallback((left: number, top: number) => {
    const box = containerRef.current?.getBoundingClientRect();
    return {
      left: Math.max(0, Math.min(left, window.innerWidth - (box?.width || 250))),
      top: Math.max(0, Math.min(top, window.innerHeight - (box?.height || 220))),
    };
  }, []);
  useEffect(() => {
    if (!containerRef.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setPosition(current => {
      const next = clampPosition(current.left, current.top);
      return next.left === current.left && next.top === current.top ? current : next;
    }));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [clampPosition]);
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragRef.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, ...position };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = dragRef.current;
    if (!origin || origin.pointer !== event.pointerId) return;
    setPosition(clampPosition(origin.left + event.clientX - origin.x, origin.top + event.clientY - origin.y));
  };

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
      ref={containerRef}
      aria-label="Camera giám sát phỏng vấn"
      className={`proctor-camera-pip ${expanded ? "proctor-camera-pip--expanded" : "proctor-camera-pip--collapsed"}`}
      style={{ left: position.left, top: position.top }}
    >
      {/* Main Camera Card Container */}
      <div className={`proctor-camera-pip__card ${cardVariantClass}`}>
        {/* Card Header Bar */}
        <div className="proctor-camera-pip__toolbar">
        <div className="proctor-camera-pip__header" role="button" tabIndex={0} aria-label="Kéo để di chuyển camera"
          onPointerDown={startDrag} onPointerMove={moveDrag}
          onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}
          onKeyDown={event => {
            const offset = event.shiftKey ? 40 : 10;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-offset, 0], ArrowRight: [offset, 0], ArrowUp: [0, -offset], ArrowDown: [0, offset] };
            const delta = moves[event.key];
            if (delta) { event.preventDefault(); setPosition(current => clampPosition(current.left + delta[0], current.top + delta[1])); }
          }}>
          <div className="proctor-camera-pip__title-group">
            <span className={`proctor-camera-pip__dot ${cameraError || integrityScore === null ? "proctor-camera-pip__dot--unavailable" : dotVariantClass}`} />
            <span className="proctor-camera-pip__title">
              Camera giám sát
            </span>
          </div>

          <span className="proctor-camera-pip__drag-hint">Kéo để di chuyển</span>
        </div>
        <button type="button" className="proctor-camera-pip__toggle" aria-expanded={expanded}
          aria-label={expanded ? "Thu gọn camera" : "Mở hình camera"} onClick={() => setExpanded(value => !value)}>
          {expanded ? <FiChevronDown size={18} /> : <FiChevronUp size={18} />}
        </button>
        </div>
        <div className="proctor-camera-pip__connection" role="status">
          <span className={`proctor-camera-pip__badge ${cameraError || integrityScore === null ? "proctor-camera-pip__badge--unavailable" : badgeVariantClass}`}>
            {cameraError ? "Gián đoạn" : integrityScore === null ? "Đang kết nối" : status === "PENALTY"
              ? "Trừ điểm"
              : status === "WARNING"
                ? "Cảnh báo"
                : "Đang giám sát"}
          </span>
        </div>

        {(cameraError || activeAlerts.length > 0 || Object.keys(instantViolations).length > 0) && <p className="proctor-camera-pip__summary" hidden={!expanded} role="status">
          <FiAlertTriangle size={14} aria-hidden="true" />
          <span>{cameraError || activeAlerts.find(alert => alert.stage === "penalty")?.message || activeAlerts[0]?.message || Object.values(instantViolations)[0]}</span>
        </p>}
        <button type="button" className="proctor-camera-pip__details-toggle" aria-expanded={showDetails}
          onClick={() => setShowDetails(value => !value)}>{showDetails ? "Ẩn chi tiết" : "Chi tiết giám sát"}</button>
        {showDetails && <div className="proctor-camera-pip__details" aria-label="Chi tiết giám sát camera">
          {cameraError && <p>{cameraError}</p>}
          {Object.entries(instantViolations).filter(([rule]) => !activeAlerts.some(alert => alert.rule === rule)).map(([rule, message]) =>
            <p key={rule}>Đang kiểm tra: {message}</p>)}
          {activeAlerts.map(alert => <p key={alert.rule}>{alert.stage === "penalty" ? "Vi phạm kéo dài" : "Cảnh báo"}: {alert.message}</p>)}
          {recentDeductions.length > 0 && <div className="proctor-camera-pip__deductions">
            <strong>Lần trừ điểm gần đây</strong>
            {recentDeductions.map((event, index) => <p key={`${event.timestamp}-${index}`}>
              {Math.floor(event.timestamp / 60)}:{String(Math.floor(event.timestamp % 60)).padStart(2, "0")} · −{event.deduction} điểm: {event.message}
            </p>)}
          </div>}
          {!cameraError && activeAlerts.length === 0 && Object.keys(instantViolations).length === 0 && recentDeductions.length === 0 && <p>Chưa có cảnh báo.</p>}
        </div>}

        {/* Video Area */}
        <div className="proctor-camera-pip__video-wrapper" hidden={!expanded}>
          {cameraError && (
            <div className="proctor-camera-pip__error-box proctor-camera-pip__error-overlay">
              <FiAlertCircle size={20} className="proctor-camera-pip__error-icon" />
              <p className="proctor-camera-pip__error-text">{cameraError}</p>
            </div>
          )}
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
