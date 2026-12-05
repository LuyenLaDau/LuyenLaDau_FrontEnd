import { FiAlertTriangle, FiCheckCircle, FiShield, FiX, FiVideo } from "react-icons/fi";

interface StrictPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToCalibration: () => void;
}

export default function StrictPolicyModal({
  isOpen,
  onClose,
  onProceedToCalibration,
}: StrictPolicyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="proctor-modal__overlay">
      <div className="proctor-modal__content">
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="proctor-modal__close"
          aria-label="Đóng"
        >
          <FiX size={20} />
        </button>

        {/* Nhãn quy chế */}
        <span className="proctor-modal__tag">
          [ QUY CHẾ PHÒNG PHỎNG VẤN // CHẾ ĐỘ NGHIÊM NGẶT ]
        </span>

        {/* Tiêu đề */}
        <div className="proctor-modal__title-row">
          <div className="proctor-modal__icon-box">
            <FiShield size={22} />
          </div>
          <div>
            <h2 className="proctor-modal__title">
              Quy Chế Giám Sát Phỏng Vấn Qua Camera
            </h2>
            <p className="proctor-modal__subtitle">
              Chế độ nghiêm ngặt yêu cầu bạn duy trì camera trong suốt buổi phỏng vấn nhằm đảm bảo tính minh bạch và tác phong chuyên nghiệp.
            </p>
          </div>
        </div>

        {/* Khung quy định */}
        <div className="proctor-modal__rules-box">
          <div className="proctor-modal__rule-item">
            <FiCheckCircle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--gold" />
            <div><strong>Giữ tập trung tại tab phỏng vấn:</strong> Không chuyển tab, mở cửa sổ khác hoặc rời màn hình trong suốt phiên. Hệ thống sẽ nhắc nhở khi bạn rời tab; thời gian phỏng vấn vẫn tiếp tục chạy.</div>
          </div>
          <div className="proctor-modal__rule-item">
            <FiCheckCircle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--gold" />
            <div>
              <strong>Luôn giữ khuôn mặt trong khung hình:</strong> Ngồi ngay ngắn trước camera để hệ thống nhận diện rõ ràng.
            </div>
          </div>

          <div className="proctor-modal__rule-item">
            <FiCheckCircle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--gold" />
            <div>
              <strong>Hướng mắt nhìn vào màn hình:</strong> Tránh quay mặt hoặc nghiêng đầu quá 30° sang hai bên.
            </div>
          </div>

          <div className="proctor-modal__rule-item">
            <FiCheckCircle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--gold" />
            <div>
              <strong>Không che khuất khuôn mặt:</strong> Không dùng tay che mặt/miệng hoặc che khuất tầm nhìn camera.
            </div>
          </div>

          <div className="proctor-modal__rule-item">
            <FiCheckCircle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--gold" />
            <div>
              <strong>Đảm bảo ánh sáng:</strong> Bật đèn đầy đủ, tránh ngồi ngược sáng hoặc camera bị mờ, rung lắc.
            </div>
          </div>

          <div className="proctor-modal__rule-item proctor-modal__rule-item--penalty">
            <FiAlertTriangle size={16} className="proctor-modal__rule-icon proctor-modal__rule-icon--error" />
            <div>
              <strong>Cơ chế nhắc nhở & trừ điểm tác phong:</strong>
              <ul className="proctor-modal__rule-sublist">
                <li>Cho phép cử động tự nhiên dưới 5 giây.</li>
                <li>Vi phạm kéo dài quá <strong>5 giây</strong>: Hệ thống sẽ hiển thị cảnh báo nhắc nhở.</li>
                <li>Tiếp tục vi phạm quá <strong>10 giây</strong>: Trừ <strong>10%</strong> điểm trung thực.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="proctor-modal__footer">
          <button
            type="button"
            onClick={onClose}
            className="proctor-modal__btn-ghost"
          >
            Quay lại
          </button>
          <button
            type="button"
            onClick={onProceedToCalibration}
            className="proctor-modal__btn-primary"
          >
            <FiVideo size={15} />
            <span>Đã Hiểu & Kiểm Tra Camera</span>
          </button>
        </div>
      </div>
    </div>
  );
}
