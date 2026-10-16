import { useState, useEffect } from "react";
import { FiX, FiSave, FiAlertCircle } from "react-icons/fi";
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

  // Form state
  const [questionText, setQuestionText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("Junior");
  const [domain, setDomain] = useState("");
  const [targetRolesInput, setTargetRolesInput] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Pre-fill on edit
  useEffect(() => {
    if (question) {
      setQuestionText(question.question || "");
      setAnswerText(question.answer || "");
      setCategory(question.category || "");
      setLevel(question.level || "Junior");
      setDomain(question.domain || "");
      setTargetRolesInput(question.targetRoles ? question.targetRoles.join(", ") : "");
      setSkillsInput(question.skills ? question.skills.join(", ") : "");
    } else {
      setQuestionText("");
      setAnswerText("");
      setCategory(categories[0] || "General Tech");
      setLevel("Junior");
      setDomain(domains[0] || "");
      setTargetRolesInput("");
      setSkillsInput("");
    }
  }, [question, categories, domains]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const skills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: CreateAdminQuestionRequest = {
      question: questionText.trim(),
      answer: answerText.trim(),
      category: category.trim(),
      level: level.trim(),
      domain: domain.trim() || undefined,
      targetRoles,
      skills,
    };

    await onSave(payload);
  };

  const levelOptions = Array.from(new Set([...DEFAULT_LEVELS, ...levels])).filter(Boolean);

  return (
    <div className="admin-problem-modal__overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="admin-problem-modal"
        style={{ maxWidth: 760, maxHeight: "90vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="admin-problem-modal__header">
          <h2 className="admin-problem-modal__title">
            {isEdit ? "Chỉnh Sửa Câu Hỏi" : "Tạo Câu Hỏi Mới"}
          </h2>
          <button
            className="admin-problem-modal__close"
            onClick={onClose}
            disabled={isSaving}
            type="button"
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
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                marginBottom: 16,
                backgroundColor: "#FFF5F5",
                border: "1px solid #D32F2F",
                borderRadius: 0,
                color: "#D32F2F",
                fontSize: 13,
                fontFamily: "var(--font-label)",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              <FiAlertCircle size={18} />
              <span>{validationError}</span>
            </div>
          )}

          <div className="admin-problem-modal__section">
            {/* Question Text */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label>
                Câu Hỏi (Question) <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <textarea
                rows={3}
                placeholder="Nhập nội dung câu hỏi phỏng vấn..."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
            </div>

            {/* Answer Text */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label>
                Câu Trả Lời Mẫu / Tiêu Chuẩn (Answer) <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <textarea
                rows={5}
                placeholder="Nhập gợi ý câu trả lời chuẩn, kiến thức trọng tâm cần đạt..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                required
              />
            </div>

            {/* Category & Level Row */}
            <div className="admin-problem-modal__row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div className="admin-problem-modal__field">
                <label>
                  Danh Mục (Category) <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <input
                  type="text"
                  list="category-suggestions"
                  placeholder="VD: DevOps, Cloud & Security"
                  value={category}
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
                <label>
                  Cấp Độ (Level) <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <select value={level} onChange={(e) => setLevel(e.target.value)}>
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
              <label>Lĩnh Vực (Domain)</label>
              <input
                type="text"
                list="domain-suggestions"
                placeholder="VD: General Tech, Backend, Web Security..."
                value={domain}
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
              <label>Vị Trí Phù Hợp (Target Roles)</label>
              <input
                type="text"
                placeholder="VD: Backend Engineer, DevOps Engineer, Security Analyst (ngăn cách bởi dấu phẩy)"
                value={targetRolesInput}
                onChange={(e) => setTargetRolesInput(e.target.value)}
              />
              <span className="admin-problem-modal__hint">
                Nhập danh sách các role phù hợp, cách nhau bằng dấu phẩy (,).
              </span>
            </div>

            {/* Skills */}
            <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
              <label>Kỹ Năng Liên Quan (Skills)</label>
              <input
                type="text"
                placeholder="VD: SQL, Docker, Kubernetes, AWS, Network Security (ngăn cách bởi dấu phẩy)"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
              />
              <span className="admin-problem-modal__hint">
                Nhập danh sách skills liên quan, cách nhau bằng dấu phẩy (,).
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
