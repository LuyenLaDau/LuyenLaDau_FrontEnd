import { useState } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import { FiX, FiSave, FiAlertCircle } from "react-icons/fi";
import { useAdminDialog } from "./useAdminDialog";
import type {
  AdminQuestionBankResponse,
  CreateAdminQuestionRequest,
  UpdateAdminQuestionRequest,
} from "../../types/admin.types";

interface Props {
  question: AdminQuestionBankResponse | null; // null = create mode
  categories: string[];
  levels: string[];
  domains: string[];
  onSave: (data: CreateAdminQuestionRequest | UpdateAdminQuestionRequest) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
}

const DEFAULT_LEVELS = ["Intern", "Fresher", "Junior", "Mid-Level", "Senior", "Lead", "Expert"];

export default function AdminQuestionBankFormModal({
  question,
  categories,
  levels,
  domains,
  onSave,
  onClose,
  isSaving,
}: Props) {
  const isEdit = !!question;
  const { titleId, ...dialog } = useAdminDialog(onClose, isSaving);

  // Form state
  const [questionText, setQuestionText] = useState(() => question?.question || "");
  const [answerText, setAnswerText] = useState(() => question?.answer || "");
  const [category, setCategory] = useState(() => question?.category || categories[0] || "General Tech");
  const [level, setLevel] = useState(() => question?.level || "Junior");
  const [domain, setDomain] = useState(() => question ? question.domain || "" : domains[0] || "");
  const [targetRolesInput, setTargetRolesInput] = useState(() => question?.targetRoles?.join("\n") || "");
  const [skillsInput, setSkillsInput] = useState(() => question?.skills?.join("\n") || "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setValidationError(null);

    if (!questionText.trim()) {
      setValidationError("Nội dung câu hỏi không được để trống");
      return;
    }
    if (!answerText.trim()) {
      setValidationError("Câu trả lời mẫu không được để trống");
      return;
    }
    if (!category.trim()) {
      setValidationError("Vui lòng nhập hoặc chọn danh mục (Category)");
      return;
    }
    if (!level.trim()) {
      setValidationError("Vui lòng chọn cấp độ (Level)");
      return;
    }

    const targetRoles = targetRolesInput
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const skills = skillsInput
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: CreateAdminQuestionRequest = {
      ...(question ? { version: question.version ?? 0 } : { status: "DRAFT" as const }),
      question: questionText.trim(),
      answer: answerText.trim(),
      category: category.trim(),
      level: level.trim(),
      domain: domain.trim(),
      targetRoles,
      skills,
    };

    try {
      await onSave(payload);
    } catch (error) {
      setValidationError(getApiErrorMessage(error, "Lỗi khi lưu câu hỏi"));
    }
  };

  const levelOptions = Array.from(new Set([...DEFAULT_LEVELS, ...levels, level])).filter(Boolean);

  return (
    <div className="admin-problem-modal__overlay" onClick={() => !isSaving && onClose()}>
      <div
        {...dialog}
        className="admin-problem-modal"
        style={{ maxWidth: 760, maxHeight: "90vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="admin-problem-modal__header">
          <h2 id={titleId} className="admin-problem-modal__title">
            {isEdit ? "Chỉnh Sửa Câu Hỏi" : "Tạo Câu Hỏi Mới"}
          </h2>
          <button
            className="admin-problem-modal__close"
            onClick={onClose}
            disabled={isSaving}
            type="button"
            aria-label="Đóng form câu hỏi"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="admin-problem-modal__body"
          style={{ overflowY: "auto", flex: 1, padding: "20px 24px" }}
        >
          {validationError && (
            <div role="alert" className="admin-question-console__form-error">
              <FiAlertCircle size={18} />
              <span>{validationError}</span>
            </div>
          )}

          <div className="admin-problem-modal__section">
            {/* Question Text */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label htmlFor={titleId + "-question"}>
                Câu Hỏi (Question) <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <textarea
                id={titleId + "-question"}
                disabled={isSaving}
                rows={3}
                placeholder="Nhập nội dung câu hỏi phỏng vấn..."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
            </div>

            {/* Answer Text */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label htmlFor={titleId + "-answer"}>
                Câu Trả Lời Mẫu / Tiêu Chuẩn (Answer) <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <textarea
                id={titleId + "-answer"}
                disabled={isSaving}
                rows={5}
                placeholder="Nhập gợi ý câu trả lời chuẩn, kiến thức trọng tâm cần đạt..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                required
              />
            </div>

            {/* Category & Level Row */}
            <div className="admin-problem-modal__row">
              <div className="admin-problem-modal__field">
                <label htmlFor={titleId + "-category"}>
                  Danh Mục (Category) <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <input
                  id={titleId + "-category"}
                  disabled={isSaving}
                  type="text"
                  list="category-suggestions"
                  placeholder="VD: DevOps, Cloud & Security"
                  value={category}
                  maxLength={100}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                />
                <datalist id="category-suggestions">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="admin-problem-modal__field">
                <label htmlFor={titleId + "-level"}>
                  Cấp Độ (Level) <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <select id={titleId + "-level"} disabled={isSaving} value={level} onChange={(e) => setLevel(e.target.value)}>
                  {levelOptions.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Domain */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label htmlFor={titleId + "-domain"}>Lĩnh Vực (Domain)</label>
              <input
                id={titleId + "-domain"}
                disabled={isSaving}
                type="text"
                list="domain-suggestions"
                placeholder="VD: General Tech, Backend, Web Security..."
                value={domain}
                maxLength={100}
                onChange={(e) => setDomain(e.target.value)}
              />
              <datalist id="domain-suggestions">
                {domains.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>

            {/* Target Roles */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label htmlFor={titleId + "-roles"}>Vị Trí Phù Hợp (Target Roles)</label>
              <textarea
                id={titleId + "-roles"}
                disabled={isSaving}
                rows={3}
                placeholder={"Backend Engineer\nDevOps Engineer\nSecurity Analyst"}
                value={targetRolesInput}
                onChange={(e) => setTargetRolesInput(e.target.value)}
              />
              <span className="admin-problem-modal__hint">
                Mỗi vị trí một dòng; có thể dùng dấu phẩy trong tên vị trí.
              </span>
            </div>

            {/* Skills */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label htmlFor={titleId + "-skills"}>Kỹ Năng Liên Quan (Skills)</label>
              <textarea
                id={titleId + "-skills"}
                disabled={isSaving}
                rows={3}
                placeholder={"SQL\nDocker\nKubernetes"}
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
              />
              <span className="admin-problem-modal__hint">
                Mỗi kỹ năng một dòng; có thể dùng dấu phẩy trong tên kỹ năng.
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="admin-problem-modal__footer" style={{ marginTop: 24 }}>
            <button
              type="button"
              className="admin-problem-modal__btn admin-problem-modal__btn--cancel"
              onClick={onClose}
              disabled={isSaving}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="admin-problem-modal__btn admin-problem-modal__btn--save"
              disabled={isSaving}
            >
              <FiSave size={16} />
              {isSaving ? "Đang lưu..." : isEdit ? "Cập Nhật" : "Tạo Mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
