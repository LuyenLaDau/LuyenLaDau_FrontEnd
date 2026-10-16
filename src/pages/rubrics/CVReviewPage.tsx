import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  cvEvaluationService,
  type CvEvaluationDetailResponse,
} from "../../services/cvEvaluationService";
import {
  RoughScoreCircle,
} from "../../components/rubrics/RoughAnnotations";
import { AuthenticCvDocumentViewer } from "../../components/rubrics/AuthenticCvDocumentViewer";
import {
  FiArrowLeft,
  FiFileText,
  FiDownload,
  FiUpload,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

export default function CVReviewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [data, setData] = useState<CvEvaluationDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError("Không tìm thấy ID bản đánh giá.");
      setIsLoading(false);
      return;
    }

    loadReviewDetail(id);
  }, [id]);

  const loadReviewDetail = async (reviewId: string) => {
    try {
      setIsLoading(true);
      setError("");
      const res = await cvEvaluationService.getDetail(reviewId);
      setData(res);
    } catch (err: any) {
      console.error("Failed to load CV evaluation detail:", err);
      const rawMsg = err?.response?.data?.message;
      const isCleanUserMsg =
        typeof rawMsg === "string" &&
        rawMsg.trim().length > 0 &&
        !rawMsg.includes("http") &&
        !rawMsg.includes("Exception") &&
        !rawMsg.includes("Error:") &&
        !rawMsg.includes("{");
      setError(
        isCleanUserMsg
          ? rawMsg
          : "Không thể tải chi tiết bản đánh giá CV. Vui lòng kiểm tra lại đường dẫn."
      );
    } finally {
      setIsLoading(false);
    }
  };


  const formatRubricFeedback = (feedback: any): string => {
    if (!feedback) return "";
    let clean = "";
    if (typeof feedback === "string") {
      const trimmed = feedback.trim();
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        try {
          const parsed = JSON.parse(
            trimmed.replace(/'/g, '"').replace(/\bNone\b/g, "null").replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false")
          );
          if (Array.isArray(parsed)) {
            const comments = parsed.map((item) => item?.comment).filter(Boolean);
            if (comments.length) clean = comments.join(" — ");
          } else if (parsed?.comment) {
            clean = String(parsed.comment);
          }
        } catch (e) {
          // fallback
        }
      }
      if (!clean) clean = trimmed;
    } else if (Array.isArray(feedback)) {
      const comments = feedback.map((item) => (typeof item === "string" ? item : item?.comment || "")).filter(Boolean);
      clean = comments.join(" — ");
    } else if (typeof feedback === "object" && feedback?.comment) {
      clean = String(feedback.comment);
    } else {
      clean = String(feedback);
    }
    // Clean all HTML tags like <font color='...'>, <span>, etc.
    return clean.replace(/<[^>]+>/g, "").trim();
  };

  if (isLoading) {
    return (
      <div className="cvr-loading-container">
        <FiRefreshCw className="animate-spin text-secondary" size={32} />
        <p className="cvr-loading-text">
          Đang tải dữ liệu đánh giá CV và chú thích giáo viên...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="cvr-error-container">
        <div className="cvr-error-card">
          <FiAlertCircle className="text-secondary" style={{ margin: "0 auto 0.75rem auto", display: "block" }} size={36} />
          <h2 className="cvr-error-card__title">Không thể hiển thị CV</h2>
          <p className="cvr-error-card__message">{error || "Bản ghi không tồn tại."}</p>
          <button
            onClick={() => navigate("/rubrics")}
            className="cvr-btn cvr-btn--primary"
            style={{ margin: "0 auto" }}
          >
            <FiArrowLeft style={{ marginRight: "0.5rem" }} /> Quay lại Lịch sử
          </button>
        </div>
      </div>
    );
  }

  const annotations = data.annotations || [];
  const rubrics = data.rubrics || [];

  return (
    <div className="cvr-page">
      {/* ══════════════════════════════════════
         TOP BAR / HEADER
         ══════════════════════════════════════ */}
      <header className="cvr-header">
        <div className="cvr-header__left">
          <button
            onClick={() => navigate("/rubrics")}
            className="cvr-header__back-btn"
            title="Quay lại Lịch sử"
          >
            <FiArrowLeft size={18} />
          </button>
          <div className="cvr-header__info">
            <h1 className="cvr-header__title">
              Đánh giá CV · {data.targetRole}
            </h1>
            <div className="cvr-header__meta">
              <span className="cvr-header__meta-file">
                <FiFileText size={14} style={{ marginRight: "0.25rem" }} /> {data.fileName}
              </span>
              <span className="cvr-header__meta-divider"></span>
              <span>{data.createdAt}</span>
              <span className="cvr-header__meta-divider"></span>
              <span className="cvr-header__meta-code">Mã: #{data.id ? data.id.substring(0, 8) : "---"}</span>
            </div>
          </div>
        </div>


        {/* Handwritten Score Badge with Rough.js */}
        <div className="cvr-header__score-box">
          <div className="cvr-header__score-number cvr-score-number-inner">
            {Math.round(data.totalScore)}
            <span className="cvr-header__score-max">/100</span>
          </div>
          {/* Rough.js authentic red-pen double circle */}
          <RoughScoreCircle />
          <span className="annotation annotation--badge">
            {data.verdict}
          </span>
        </div>
      </header>

      {/* ══════════════════════════════════════
         DOCUMENT VIEWER AREA
         ══════════════════════════════════════ */}
      <div className="cvr-body">
        {/* CV Document Canvas with Academic Paper Background */}
        <div className="cvr-canvas">
          <AuthenticCvDocumentViewer
            fileUrl={data.fileUrl}
            fileName={data.fileName}
            annotations={annotations}
          />
        </div>

        {/* ══════════════════════════════════════
           RIGHT SIDEBAR: GRADING RUBRIC
           ══════════════════════════════════════ */}
        <aside className="cvr-sidebar">
          <div className="cvr-sidebar__header">
            <h3 className="cvr-sidebar__title">
              <span className="material-symbols-outlined" style={{ fontSize: "16px", marginRight: "0.5rem" }}>analytics</span> Tiêu Chuẩn Đánh Giá (Rubric)
            </h3>
          </div>

          {rubrics.map((rubric, idx) => {
            const maxScore = rubric.maxScore ?? (rubric as any).max_score ?? 20;
            const displayScore = rubric.score % 1 === 0 ? rubric.score : Number(rubric.score.toFixed(1));
            const feedbackText = formatRubricFeedback(rubric.feedback);
            const isGood = displayScore >= 14;

            return (
              <div key={idx} className="rubric-slip">
                <div className="rubric-slip__header">
                  <h4 className="rubric-slip__name">
                    {rubric.name}
                  </h4>
                  <span className={`rubric-slip__score-badge ${isGood ? "rubric-slip__score-badge--good" : "rubric-slip__score-badge--warn"}`}>
                    {displayScore}/{maxScore}
                  </span>
                </div>
                <p className="rubric-slip__feedback">{feedbackText}</p>
              </div>
            );
          })}

          <div className="cvr-verdict-card">
            <span className="cvr-verdict-card__label">
              Kết Luận Chung
            </span>
            <span className="cvr-verdict-card__value">
              {data.verdict} ({Math.round(data.totalScore)}/100)
            </span>
            {data.verdictNote && (
              <p className="cvr-verdict-note-text">
                {data.verdictNote}
              </p>
            )}
            <p className="cvr-sub-score-info">
              Hard Skill: {Math.round(data.hardSkillScore)}% · Experience Depth: {Math.round(data.experienceScore)}%
            </p>
          </div>
        </aside>
      </div>

      {/* ══════════════════════════════════════
         BOTTOM ACTION BAR
         ══════════════════════════════════════ */}
      <div className="cvr-bottom-bar">
        <button
          onClick={() => navigate("/rubrics")}
          className="cvr-btn cvr-btn--ghost"
        >
          <FiArrowLeft style={{ marginRight: "0.5rem" }} size={16} />
          Quay lại Lịch sử Đánh giá
        </button>
        <div className="cvr-btn-group">
          <button
            onClick={() => navigate("/rubrics")}
            className="cvr-btn cvr-btn--ghost"
          >
            <FiUpload style={{ marginRight: "0.5rem" }} size={14} />
            Quét CV khác
          </button>
          <button
            onClick={() => window.print()}
            className="cvr-btn cvr-btn--primary"
          >
            <FiDownload style={{ marginRight: "0.5rem" }} size={16} />
            In / Xuất Bản Đánh Giá
          </button>
        </div>
      </div>
    </div>
  );
}
