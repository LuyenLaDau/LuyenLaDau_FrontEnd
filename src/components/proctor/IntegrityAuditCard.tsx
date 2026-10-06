import { FiShield, FiInfo } from "react-icons/fi";
import type { ProctorAuditReport } from "../../services/proctorService";

interface IntegrityAuditCardProps {
  auditReport?: ProctorAuditReport | null;
  finalIntegrityScore?: number;
  totalPenalties?: number;
}

export default function IntegrityAuditCard({
  auditReport,
  finalIntegrityScore = 100,
  totalPenalties = 0,
}: IntegrityAuditCardProps) {
  const score = auditReport ? auditReport.final_integrity_score : finalIntegrityScore;
  const penalties = auditReport ? auditReport.total_penalties : totalPenalties;
  const warnings = auditReport ? auditReport.total_warnings : 0;

  const conductRating =
    auditReport?.conduct_rating ||
    (score >= 90 ? "XUẤT SẮC" : score >= 70 ? "ĐẠT CHUẨN" : "CẦN CHÚ Ý");

  const conductBadgeClass =
    conductRating === "XUẤT SẮC"
      ? "proctor-audit-card__badge--excellent"
      : conductRating === "ĐẠT CHUẨN"
      ? "proctor-audit-card__badge--standard"
      : "proctor-audit-card__badge--attention";

  return (
    <div className="proctor-audit-card">
      {/* Header Tag */}
      <div className="proctor-audit-card__header">
        <div className="proctor-audit-card__tag-left">
          <FiShield className="proctor-audit-card__icon" size={18} />
          <span className="proctor-audit-card__ref-text">
            [ DOC.REF: AUDIT-INTEGRITY // BIÊN BẢN TÁC PHONG & LIÊM CHÍNH ]
          </span>
        </div>
        <span className={`proctor-audit-card__badge ${conductBadgeClass}`}>
          {conductRating}
        </span>
      </div>

      {/* Main Stats Row */}
      <div className="proctor-audit-card__grid">
        {/* Score Column */}
        <div className="proctor-audit-card__score-col">
          <span className="proctor-audit-card__score-label">
            ĐIỂM LIÊM CHÍNH CHUNG CUỘC
          </span>
          <div className="proctor-audit-card__score-num">
            {score}
            <span className="proctor-audit-card__score-unit">%</span>
          </div>
          <span className="proctor-audit-card__score-hint">
            {score >= 90
              ? "Tác phong chuyên nghiệp, tập trung"
              : score >= 70
              ? "Đáp ứng chuẩn mực phỏng vấn"
              : "Cần cải thiện độ tập trung trước camera"}
          </span>
        </div>

        {/* Breakdown Column */}
        <div className="proctor-audit-card__details-col">
          <div className="proctor-audit-card__metrics-grid">
            <div className="proctor-audit-card__metric-item">
              <span className="proctor-audit-card__metric-title">
                LẦN NHẮC NHỞ KHẮC PHỤC
              </span>
              <span className="proctor-audit-card__metric-value proctor-audit-card__metric-value--gold">
                {warnings}
              </span>
              <span className="proctor-audit-card__metric-sub">
                Đã điều chỉnh lại trong 10 giây
              </span>
            </div>

            <div className="proctor-audit-card__metric-item">
              <span className="proctor-audit-card__metric-title">
                LẦN VI PHẠM BỊ TRỪ ĐIỂM
              </span>
              <span
                className={`proctor-audit-card__metric-value ${
                  penalties > 0
                    ? "proctor-audit-card__metric-value--red"
                    : "proctor-audit-card__metric-value--green"
                }`}
              >
                {penalties}
              </span>
              <span className="proctor-audit-card__metric-sub">
                Vi phạm kéo dài quá 10 giây (-10%/lần)
              </span>
            </div>
          </div>

          {/* Conduct Observations / Feedback */}
          <div className="proctor-audit-card__observation-box">
            <FiInfo className="proctor-audit-card__observation-icon" size={15} />
            <div className="proctor-audit-card__observation-content">
              <strong>Nhận xét tác phong: </strong>
              {penalties === 0 ? (
                <span>
                  Ứng viên duy trì ánh nhìn thẳng, không che mặt và tuân thủ trọn vẹn quy chế phỏng vấn trong toàn bộ phiên.
                </span>
              ) : (
                <span>
                  Ứng viên có {penalties} lần vi phạm kéo dài (rời khỏi khung hình hoặc quay mặt quá lâu). Cần rèn luyện thói quen giữ giao tiếp bằng mắt (eye contact) thẳng vào camera để tạo thiện cảm tốt hơn với nhà tuyển dụng.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
