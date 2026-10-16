import { useState } from "react";
import { FiX, FiUploadCloud, FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import type { CreateAdminQuestionRequest } from "../../types/admin.types";

interface Props {
  onImport: (items: CreateAdminQuestionRequest[]) => Promise<void>;
  onClose: () => void;
  isImporting: boolean;
}

const SAMPLE_JSON = `[
  {
    "category": "DevOps, Cloud & Security",
    "domain": "General Tech",
    "target_roles": [
      "Database Administrator",
      "Backend Engineer",
      "Data Engineer",
      "Software Engineer",
      "Security Engineer"
    ],
    "level": "Junior",
    "skills": [
      "SQL & Relational Databases",
      "Cybersecurity"
    ],
    "question": "What are some common security vulnerabilities in web applications, and how can you prevent them?",
    "answer": "Common security vulnerabilities in web applications include SQL injection, cross-site scripting (XSS), cross-site request forgery (CSRF), file inclusion vulnerabilities, and insecure direct object references, which can be prevented through secure coding practices, input validation, sanitization, and the use of framework security controls."
  }
]`;

export default function AdminQuestionBankBatchModal({
  onImport,
  onClose,
  isImporting,
}: Props) {
  const [jsonText, setJsonText] = useState("");
  const [parsedCount, setParsedCount] = useState<number | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const handleJsonChange = (val: string) => {
    setJsonText(val);
    setParseError(null);
    if (!val.trim()) {
      setParsedCount(null);
      return;
    }
    try {
      const parsed = JSON.parse(val);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      setParsedCount(items.length);
    } catch {
      setParsedCount(null);
    }
  };

  const handleUseSample = () => {
    handleJsonChange(SAMPLE_JSON);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setParseError(null);

    if (!jsonText.trim()) {
      setParseError("Vui lòng dán nội dung JSON vào khung");
      return;
    }

    try {
      const parsed = JSON.parse(jsonText);
      const rawList = Array.isArray(parsed) ? parsed : [parsed];

      if (rawList.length === 0) {
        setParseError("Danh sách câu hỏi rỗng");
        return;
      }

      // Normalize snake_case and camelCase
      const formattedItems: CreateAdminQuestionRequest[] = rawList.map((item: any, idx: number) => {
        if (!item.question || !item.answer) {
          throw new Error(`Mục thứ ${idx + 1} thiếu trường "question" hoặc "answer"`);
        }
        return {
          category: item.category || "General Tech",
          domain: item.domain || undefined,
          level: item.level || "Junior",
          question: item.question,
          answer: item.answer,
          targetRoles: item.targetRoles || item.target_roles || [],
          skills: item.skills || [],
        };
      });

      await onImport(formattedItems);
    } catch (err: any) {
      setParseError(err.message || "Định dạng JSON không hợp lệ");
    }
  };

  return (
    <div className="admin-problem-modal__overlay" onClick={() => !isImporting && onClose()}>
      <div
        className="admin-problem-modal"
        style={{ maxWidth: 760, maxHeight: "90vh", display: "flex", flexDirection: "column" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="admin-problem-modal__header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FiUploadCloud size={20} style={{ color: "#1C1C1C" }} />
            <h2 className="admin-problem-modal__title">Import Hàng Loạt Câu Hỏi (JSON)</h2>
          </div>
          <button
            className="admin-problem-modal__close"
            onClick={onClose}
            disabled={isImporting}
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: 13, fontFamily: "var(--font-label)", fontWeight: 700, color: "rgba(28, 28, 28, 0.7)", textTransform: "uppercase" }}>
              Dán mảng JSON chứa các câu hỏi (hỗ trợ cả <code>target_roles</code> và <code>targetRoles</code>):
            </span>
            <button
              type="button"
              onClick={handleUseSample}
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #1C1C1C",
                padding: "4px 10px",
                borderRadius: 0,
                fontFamily: "var(--font-label)",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                color: "#1C1C1C",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Xem JSON mẫu
            </button>
          </div>

          {parseError && (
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
                fontFamily: "var(--font-label)",
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              <FiAlertCircle size={18} />
              <span>{parseError}</span>
            </div>
          )}

          {parsedCount !== null && !parseError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                marginBottom: 16,
                backgroundColor: "rgba(46, 125, 50, 0.08)",
                border: "1px solid #2E7D32",
                borderRadius: 0,
                color: "#2E7D32",
                fontFamily: "var(--font-label)",
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              <FiCheckCircle size={18} />
              <span>Đã nhận diện hợp lệ {parsedCount} câu hỏi sẵn sàng import!</span>
            </div>
          )}

          <div className="admin-problem-modal__field" style={{ marginBottom: 16 }}>
            <textarea
              rows={14}
              style={{
                fontFamily: "monospace",
                fontSize: 13,
                lineHeight: 1.5,
                whiteSpace: "pre",
                border: "1px solid #1C1C1C",
                borderRadius: 0,
              }}
              placeholder={`[\n  {\n    "category": "...",\n    "question": "...",\n    "answer": "..."\n  }\n]`}
              value={jsonText}
              onChange={(e) => handleJsonChange(e.target.value)}
            />
          </div>

          {/* Footer */}
          <div className="admin-problem-modal__footer" style={{ marginTop: 20 }}>
            <button
              type="button"
              className="admin-problem-modal__btn admin-problem-modal__btn--cancel"
              onClick={onClose}
              disabled={isImporting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="admin-problem-modal__btn admin-problem-modal__btn--save"
              disabled={isImporting || !jsonText.trim() || parsedCount === 0}
            >
              <FiUploadCloud size={15} />
              {isImporting ? "Đang import..." : `Import ${parsedCount ? `(${parsedCount} câu)` : ""}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
