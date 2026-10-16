import { FiX, FiBookOpen, FiCalendar, FiTag, FiAward, FiLayers } from "react-icons/fi";
import type { AdminQuestionBankResponse } from "../../types/admin.types";

interface Props {
  question: AdminQuestionBankResponse;
  onClose: () => void;
  onEdit: () => void;
}

export default function AdminQuestionBankDetailModal({
  question,
  onClose,
  onEdit,
}: Props) {
  const getLevelClass = (level: string) => {
    const l = (level || "").toLowerCase();
    if (l.includes("junior") || l.includes("intern") || l.includes("fresher")) {
      return "admin-problems__diff--easy";
    }
    if (l.includes("mid")) {
      return "admin-problems__diff--medium";
    }
    if (l.includes("senior") || l.includes("lead") || l.includes("expert")) {
      return "admin-problems__diff--hard";
    }
    return "admin-problems__diff--easy";
  };

  return (
    <div className="admin-problem-modal__overlay" onClick={onClose}>
      <div
        className="admin-problem-modal"
        style={{ maxWidth: 800, maxHeight: "90vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="admin-problem-modal__header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FiBookOpen size={20} style={{ color: "#1C1C1C" }} />
            <h2 className="admin-problem-modal__title">Chi Tiết Câu Hỏi</h2>
          </div>
          <button className="admin-problem-modal__close" onClick={onClose} type="button">
            <FiX size={20} />
          </button>
        </div>

        {/* Content */}
        <div
          className="admin-problem-modal__body"
          style={{ overflowY: "auto", flex: 1, padding: "24px 28px" }}
        >
          {/* Metadata badges row */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 20 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "0.25rem 0.6rem",
                borderRadius: 0,
                fontSize: "0.6875rem",
                fontWeight: 700,
                fontFamily: "var(--font-label)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                backgroundColor: "#FFFFFF",
                border: "1px solid #1C1C1C",
                color: "#1C1C1C",
              }}
            >
              <FiLayers size={13} />
              {question.category}
            </span>

            {question.domain && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "0.25rem 0.6rem",
                  borderRadius: 0,
                  fontSize: "0.6875rem",
                  fontWeight: 700,
                  fontFamily: "var(--font-label)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  backgroundColor: "rgba(28, 28, 28, 0.05)",
                  border: "1px solid rgba(28, 28, 28, 0.3)",
                  color: "#1C1C1C",
                }}
              >
                {question.domain}
              </span>
            )}

            <span className={`admin-problems__diff ${getLevelClass(question.level)}`}>
              <FiAward size={13} style={{ marginRight: 4, verticalAlign: -1 }} />
              {question.level}
            </span>

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "0.25rem 0.6rem",
                borderRadius: 0,
                fontFamily: "var(--font-label)",
                fontSize: "0.6875rem",
                fontWeight: 700,
                color: "rgba(28, 28, 28, 0.6)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginLeft: "auto",
              }}
            >
              <FiCalendar size={13} />
              {question.createdAt ? new Date(question.createdAt).toLocaleDateString("vi-VN") : "N/A"}
            </span>
          </div>

          {/* Question Section */}
          <div style={{ marginBottom: 24 }}>
            <h3
              style={{
                fontFamily: "var(--font-label)",
                fontSize: "0.6875rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "rgba(28, 28, 28, 0.6)",
                marginBottom: 8,
              }}
            >
              CÂU HỎI
            </h3>
            <div
              style={{
                padding: 16,
                backgroundColor: "#FFFFFF",
                border: "1px solid #1C1C1C",
                borderRadius: 0,
                boxShadow: "2px 2px 0px #1C1C1C",
                fontSize: 15,
                fontWeight: 600,
                color: "#1C1C1C",
                lineHeight: 1.6,
              }}
            >
              {question.question}
            </div>
          </div>

          {/* Answer Section */}
          <div style={{ marginBottom: 24 }}>
            <h3
              style={{
                fontFamily: "var(--font-label)",
                fontSize: "0.6875rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "rgba(28, 28, 28, 0.6)",
                marginBottom: 8,
              }}
            >
              CÂU TRẢ LỜI MẪU / ĐÁP ÁN
            </h3>
            <div
              style={{
                padding: 16,
                backgroundColor: "rgba(138, 109, 31, 0.05)",
                border: "1px solid rgba(138, 109, 31, 0.3)",
                borderRadius: 0,
                boxShadow: "2px 2px 0px rgba(138, 109, 31, 0.3)",
                fontSize: 14,
                color: "#1C1C1C",
                lineHeight: 1.65,
                whiteSpace: "pre-line",
              }}
            >
              {question.answer}
            </div>
          </div>

          {/* Target Roles */}
          {question.targetRoles && question.targetRoles.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h3
                style={{
                  fontFamily: "var(--font-label)",
                  fontSize: "0.6875rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "rgba(28, 28, 28, 0.6)",
                  marginBottom: 8,
                }}
              >
                VỊ TRÍ PHÙ HỢP (TARGET ROLES)
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {question.targetRoles.map((role, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "0.2rem 0.5rem",
                      borderRadius: 0,
                      border: "1px solid rgba(28, 28, 28, 0.25)",
                      backgroundColor: "#FFFFFF",
                      color: "#1C1C1C",
                      fontFamily: "var(--font-label)",
                      fontSize: "0.625rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    <FiTag size={11} />
                    {role}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {question.skills && question.skills.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h3
                style={{
                  fontFamily: "var(--font-label)",
                  fontSize: "0.6875rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "rgba(28, 28, 28, 0.6)",
                  marginBottom: 8,
                }}
              >
                KỸ NĂNG LIÊN QUAN (SKILLS)
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {question.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "0.2rem 0.5rem",
                      borderRadius: 0,
                      border: "1px solid rgba(138, 109, 31, 0.35)",
                      backgroundColor: "rgba(138, 109, 31, 0.08)",
                      color: "#8A6D1F",
                      fontFamily: "var(--font-label)",
                      fontSize: "0.625rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    <FiTag size={11} />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="admin-problem-modal__footer">
          <button
            type="button"
            className="admin-problem-modal__btn admin-problem-modal__btn--cancel"
            onClick={onClose}
          >
            Đóng
          </button>
          <button
            type="button"
            className="admin-problem-modal__btn admin-problem-modal__btn--save"
            onClick={() => {
              onClose();
              onEdit();
            }}
          >
            Sửa Câu Hỏi
          </button>
        </div>
      </div>
    </div>
  );
}
