import { useState, useEffect, useRef } from "react";
import {
  FiCheckCircle,
  FiAlertCircle,
  FiVideo,
  FiX,
} from "react-icons/fi";
import { proctorService, type ProctorTelemetry, type ProctorWebSocketHandler } from "../../services/proctorService";
import { CAMERA_GUIDE, faceFitsCameraGuide } from "./cameraGuide";

interface CameraCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartInterview: () => void;
}

export default function CameraCalibrationModal({
  isOpen,
  onClose,
  onStartInterview,
}: CameraCalibrationModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsHandlerRef = useRef<ProctorWebSocketHandler | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Live checks state
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceAligned, setFaceAligned] = useState(false);
  const [lightingOk, setLightingOk] = useState(false);
  const [poseOk, setPoseOk] = useState(false);
  const [currentTip, setCurrentTip] = useState("Đang mở camera và kiểm tra khung hình...");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    async function initCameraAndProctor() {
      setErrorMessage("");
      setFaceDetected(false);
      setFaceAligned(false);
      setHasCameraPermission(null);
      setLightingOk(false);
      setPoseOk(false);
      setCurrentTip("Đang mở camera...");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setHasCameraPermission(true);
        setCurrentTip("Camera đã bật. Đang kết nối dịch vụ kiểm tra...");

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // Connect WebSocket for calibration feedback (isolated calibration mode)
        wsHandlerRef.current = proctorService.connectProctorWebSocket({
          sessionId: "calibration-preview",
          mode: "calibration",
          onTelemetry: (telemetry: ProctorTelemetry) => {
            if (!isMounted) return;

            setErrorMessage("");
            const isOccluded = telemetry.active_alerts?.some((a) => a.rule === "occlusion") || false;
            const hasFace = telemetry.faces_count === 1 && !isOccluded;
            const aligned = hasFace && faceFitsCameraGuide(telemetry);
            const lightGood = !telemetry.quality.is_underexposed && !telemetry.quality.is_backlight;
            const headStraight = Math.abs(telemetry.pose.yaw) < 20 && Math.abs(telemetry.pose.pitch) < 20;

            setFaceDetected(hasFace);
            setFaceAligned(aligned);
            setLightingOk(lightGood);
            setPoseOk(headStraight);

            if (isOccluded) {
              setCurrentTip("Phát hiện bàn tay hoặc vật thể che khuất khuôn mặt. Vui lòng để lộ rõ toàn bộ khuôn mặt.");
            } else if (!hasFace) {
              if (telemetry.faces_count === 0) {
                setCurrentTip("Vui lòng ngồi ngay ngắn trước camera để hệ thống nhận diện khuôn mặt.");
              } else {
                setCurrentTip("Phát hiện nhiều người trong khung hình. Chỉ một mình bạn được xuất hiện.");
              }
            } else if (!aligned) {
              setCurrentTip("Đưa toàn bộ khuôn mặt vào giữa vòng hướng dẫn. Ngồi gần hoặc xa hơn để khuôn mặt vừa trong vòng.");
            } else if (!lightGood) {
              if (telemetry.quality.is_underexposed) {
                setCurrentTip("Ánh sáng hơi tối. Vui lòng bật thêm đèn hoặc ngồi gần nguồn sáng.");
              } else {
                setCurrentTip("Khuôn mặt bị ngược sáng. Vui lòng tránh ngồi quay lưng vào cửa sổ hoặc đèn mạnh.");
              }
            } else if (!headStraight) {
              setCurrentTip("Hãy nhìn thẳng vào camera và giữ đầu ngay ngắn.");
            } else {
              setCurrentTip("Tư thế và ánh sáng rất tốt! Bạn đã sẵn sàng bắt đầu phỏng vấn.");
            }
          },
          onError: (err) => {
            void err;
            if (!isMounted) return;
            setFaceDetected(false); setLightingOk(false); setPoseOk(false);
            setFaceAligned(false);
            setErrorMessage("Không thể xác minh camera với dịch vụ giám sát. Vui lòng kiểm tra kết nối và thử lại.");
            setCurrentTip("Camera vẫn đang bật. Đóng cửa sổ và mở lại để thử kết nối.");
          },
        });

        // Loop sending frames at ~6 FPS for calibration preview with cover crop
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
        }, 160);
      } catch (err: unknown) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!isMounted) return;
        setHasCameraPermission(false);
        setErrorMessage(
          (err instanceof Error ? err.name : "") === "NotAllowedError" || (err instanceof Error ? err.name : "") === "PermissionDeniedError"
            ? "Trình duyệt chưa được cấp quyền truy cập camera. Vui lòng bật quyền camera trong thanh địa chỉ trình duyệt."
            : "Không tìm thấy thiết bị camera hoặc camera đang được ứng dụng khác sử dụng."
        );
      }
    }

    initCameraAndProctor();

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
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  const isReady = hasCameraPermission === true && !errorMessage && faceDetected && faceAligned && lightingOk && poseOk;
  const handleStart = () => {
    if (!isReady) return;
    // Clean up calibration camera stream before moving into session
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (wsHandlerRef.current) {
      wsHandlerRef.current.close();
      wsHandlerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    onStartInterview();
  };

  if (!isOpen) return null;


  return (
    <div className="proctor-modal__overlay">
      <div className="proctor-modal__content proctor-modal__content--wide camera-calibration">
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="proctor-modal__close"
          aria-label="Đóng"
        >
          <FiX size={20} />
        </button>

        {/* Nhãn tag */}
        <span className="proctor-modal__tag">
          Kiểm tra thiết bị
        </span>

        <h2 className="proctor-modal__title">
          Cân chỉnh camera trước phỏng vấn
        </h2>
        <p className="proctor-modal__subtitle">
          Vui lòng điều chỉnh góc máy và ánh sáng sao cho khuôn mặt của bạn nằm ngay ngắn ở khu vực trung tâm.
        </p>

        {/* Khung camera và danh sách kiểm tra */}
        <div className="proctor-calib__grid">
          {/* Ô hiển thị camera */}
          <div className="proctor-calib__video-container">
            {hasCameraPermission === false ? (
              <div className="proctor-calib__error-box">
                <FiAlertCircle size={32} className="proctor-calib__error-icon" />
                <p className="proctor-calib__error-text">{errorMessage}</p>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="proctor-calib__video"
                />

                {/* Vòng oval hướng dẫn căn chỉnh */}
                <div style={{ width: `${CAMERA_GUIDE.width * 100}%`, height: `${CAMERA_GUIDE.height * 100}%` }} className={`proctor-calib__guide-oval ${faceAligned ? "proctor-calib__guide-oval--ready" : ""}`} />

                {/* Thẻ trạng thái */}
                <span className={`proctor-calib__status-tag ${isReady ? "proctor-calib__status-tag--ready" : ""}`}>
                  {errorMessage ? "Mất kết nối" : isReady ? "Sẵn sàng" : "Đang cân chỉnh"}
                </span>
              </>
            )}
          </div>

          {/* Bảng checklist kiểm tra */}
          <div className="proctor-calib__checklist">
            <span className="proctor-calib__check-title">
              Tiêu chuẩn cần đạt:
            </span>

            {/* Check 1 */}
            <div className={`proctor-calib__check-item ${faceDetected && faceAligned ? "proctor-calib__check-item--active" : ""}`}>
              <FiCheckCircle size={16} />
              <span className="proctor-calib__check-text">Khuôn mặt nằm trong vòng hướng dẫn</span>
            </div>

            {/* Check 2 */}
            <div className={`proctor-calib__check-item ${lightingOk ? "proctor-calib__check-item--active" : ""}`}>
              <FiCheckCircle size={16} />
              <span className="proctor-calib__check-text">Ánh sáng đầy đủ, rõ nét</span>
            </div>

            {/* Check 3 */}
            <div className={`proctor-calib__check-item ${poseOk ? "proctor-calib__check-item--active" : ""}`}>
              <FiCheckCircle size={16} />
              <span className="proctor-calib__check-text">Tư thế ngồi thẳng chính diện</span>
            </div>

            {/* Lời khuyên thời gian thực */}
            <div className="proctor-calib__tip-box">
              <span className="proctor-calib__tip-label">
                Gợi ý cân chỉnh:
              </span>
              <p className="proctor-calib__tip-text">{currentTip}</p>
              {errorMessage && hasCameraPermission !== false && <p role="alert" className="proctor-calib__error-text">{errorMessage}</p>}
            </div>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="proctor-calib__footer">
          <span className="proctor-calib__footer-text">
            {isReady ? "Mọi điều kiện đã sẵn sàng để phỏng vấn." : "Căn khuôn mặt trong vòng và đạt đủ các điều kiện để vào phòng."}
          </span>

          <div className="proctor-calib__footer-actions">
            <button
              type="button"
              onClick={onClose}
              className="proctor-modal__btn-ghost"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleStart}
              disabled={!isReady}
              className={`proctor-calib__btn-start ${
                isReady ? "proctor-calib__btn-start--ready" : "proctor-calib__btn-start--pending"
              }`}
            >
              <FiVideo size={15} />
              <span>Vào phòng phỏng vấn</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
