import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  cvEvaluationService,
  type CvEvaluationDetailResponse,
  type CvAnnotation,
} from "../../services/cvEvaluationService";
import {
  RoughScoreCircle,
  RoughStrikeThrough,
  RoughCircle,
  RoughUnderline,
  RoughCheckMark,
} from "../../components/rubrics/RoughAnnotations";
import { FiArrowLeft, FiFileText, FiDownload, FiUpload, FiRefreshCw, FiAlertCircle } from "react-icons/fi";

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
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải chi tiết bản đánh giá CV. Vui lòng kiểm tra lại đường dẫn."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 4-Tier Annotation Matching Engine
  const normalizeStr = (str: string): string => {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const renderAnnotationWrapper = (text: string, ann: CvAnnotation) => {
    switch (ann.annotationType) {
      case "strikethrough":
        return (
          <span className="rough-strikethrough-container">
            <RoughStrikeThrough>{text}</RoughStrikeThrough>
            {ann.replacementText && (
              <span className="annotation annotation--strikethrough">
                {ann.replacementText}
              </span>
            )}
          </span>
        );
      case "circle":
        return (
          <span className="rough-circle-container">
            <RoughCircle>{text}</RoughCircle>
          </span>
        );
      case "wavy_underline":
        return (
          <span className="rough-underline-container">
            <RoughUnderline>{text}</RoughUnderline>
          </span>
        );
      case "checkmark":
        return (
          <span className="cvr-paper__highlight">
            {text}
            <RoughCheckMark />
          </span>
        );
      default:
        return <span>{text}</span>;
    }
  };

  const renderAnnotatedBullet = (bulletText: string, bulletId: string, annotations: CvAnnotation[] = []) => {
    const matched = annotations.filter((a) => a.targetBulletId === bulletId);
    if (!matched.length) {
      return <span>{bulletText}</span>;
    }

    const ann = matched[0];
    const phrase = (ann.targetPhrase || "").trim();
    if (!phrase) {
      return <span>{bulletText}</span>;
    }

    // Tier 1: Exact substring match
    let startIdx = bulletText.indexOf(phrase);
    let matchLen = phrase.length;

    // Tier 2: Normalized match (case & diacritics insensitive)
    if (startIdx === -1) {
      const normFull = normalizeStr(bulletText);
      const normPhrase = normalizeStr(phrase);
      const normIdx = normFull.indexOf(normPhrase);
      if (normIdx !== -1) {
        startIdx = Math.max(0, Math.min(bulletText.length - 1, normIdx));
        matchLen = Math.min(bulletText.length - startIdx, phrase.length);
      }
    }

    // Tier 3: Token matching
    if (startIdx === -1) {
      const tokens = phrase.split(/\s+/).filter(Boolean);
      if (tokens.length > 0) {
        const firstWord = tokens[0];
        const foundWordIdx = bulletText.toLowerCase().indexOf(firstWord.toLowerCase());
        if (foundWordIdx !== -1) {
          startIdx = foundWordIdx;
          matchLen = Math.min(bulletText.length - startIdx, phrase.length);
        }
      }
    }

    // Match found in text (Tier 1, 2, or 3)
    if (startIdx !== -1 && matchLen > 0) {
      const before = bulletText.slice(0, startIdx);
      const matchedText = bulletText.slice(startIdx, startIdx + matchLen);
      const after = bulletText.slice(startIdx + matchLen);

      return (
        <span>
          {before}
          {renderAnnotationWrapper(matchedText, ann)}
          {after}
          {ann.comment && (
            <span className="annotation--margin-note">
              — {ann.comment}
            </span>
          )}
        </span>
      );
    }

    // Tier 4: Bullet-Level Margin Fallback
    return (
      <span>
        {bulletText}
        {ann.annotationType === "checkmark" && <RoughCheckMark />}
        {(ann.comment || ann.replacementText) && (
          <span className="annotation--margin-note">
            — {ann.comment || `Gợi ý: ${ann.replacementText}`}
          </span>
        )}
      </span>
    );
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

  const candidate = data.cvStructured?.candidate || {
    name: data.candidateName || "Ứng viên",
    email: "",
    phone: "",
    location: "",
  };

  const experienceList = data.cvStructured?.experience || [];
  const projectsList = data.cvStructured?.projects || [];
  const education = data.cvStructured?.education || { degree: "", school: "", period: "" };
  const summaryText = data.cvStructured?.summary_text || "";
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
              <span className="cvr-header__meta-code">{data.id}</span>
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
        {/* Scrollable CV Document Canvas */}
        <div className="cvr-canvas">
          {/* Paper Document */}
          <div className="cvr-paper">
            {/* CV Header */}
            <div className="cvr-paper__header">
              <h2 className="cvr-paper__candidate-name">
                {candidate.name}
              </h2>
              <div className="cvr-paper__contact">
                {candidate.email && <span>{candidate.email}</span>}
                {candidate.phone && (
                  <>
                    <span>•</span>
                    <span>{candidate.phone}</span>
                  </>
                )}
                {candidate.location && (
                  <>
                    <span>•</span>
                    <span>{candidate.location}</span>
                  </>
                )}
              </div>
            </div>

            {/* Professional Summary Section */}
            {summaryText && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Tóm Tắt Nghề Nghiệp (Professional Summary)
                </h3>
                <p className="cvr-paper__summary-text">
                  {summaryText}
                </p>
                {data.verdictNote && (
                  <div className="annotation annotation--summary">
                    <svg
                      className="annotation--svg-arrow"
                      fill="none"
                      stroke="#B23A2E"
                      strokeWidth="2"
                      viewBox="0 0 50 30"
                    >
                      <path d="M45,15 Q25,25 5,5" markerEnd="url(#arrow)"></path>
                      <defs>
                        <marker
                          id="arrow"
                          markerHeight="6"
                          markerWidth="6"
                          orient="auto-start-reverse"
                          refX="5"
                          refY="5"
                          viewBox="0 0 10 10"
                        >
                          <path d="M 0 0 L 10 5 L 0 10 z" fill="#B23A2E"></path>
                        </marker>
                      </defs>
                    </svg>
                    {data.verdictNote}
                  </div>
                )}
              </div>
            )}

            {/* Experience Section */}
            {experienceList.length > 0 && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Kinh Nghiệm Làm Việc (Work Experience)
                </h3>
                {experienceList.map((exp, expIdx) => (
                  <div key={expIdx} style={{ marginBottom: "1rem" }}>
                    <div className="cvr-paper__exp-header">
                      <h4 className="cvr-paper__exp-role">{exp.title}</h4>
                      <span className="cvr-paper__exp-meta">
                        {exp.company} {exp.period ? `| ${exp.period}` : ""}
                      </span>
                    </div>
                    <ul className="cvr-paper__list">
                      {exp.bullets.map((b) => (
                        <li key={b.id} className="cvr-paper__list-item">
                          {renderAnnotatedBullet(b.text, b.id, annotations)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Key Projects */}
            {projectsList.length > 0 && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Dự Án Nổi Bật (Key Projects)
                </h3>
                {projectsList.map((proj, pIdx) => (
                  <div key={pIdx} style={{ marginBottom: "1rem" }}>
                    <div className="cvr-paper__exp-header">
                      <h4 className="cvr-paper__exp-role">{proj.title}</h4>
                      {proj.stack && (
                        <span className="cvr-paper__exp-meta">
                          Stack: {proj.stack}
                        </span>
                      )}
                    </div>
                    <p className="cvr-paper__summary-text">
                      {proj.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {(education.school || education.degree) && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Học Vấn & Bằng Cấp (Education)
                </h3>
                <div className="cvr-paper__exp-header">
                  <h4 className="cvr-paper__exp-role">
                    {education.degree || "Đại học"}
                  </h4>
                  <span className="cvr-paper__exp-meta">
                    {education.school} {education.period ? `| ${education.period}` : ""}
                  </span>
                </div>
              </div>
            )}
          </div>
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

          {rubrics.map((rubric, idx) => (
            <div key={idx} className="rubric-slip">
              <div className="rubric-slip__header">
                <h4 className="rubric-slip__name">
                  {rubric.name}
                </h4>
                <span className="rubric-slip__score">
                  {rubric.score}/{rubric.maxScore}
                </span>
              </div>
              <p className="rubric-slip__feedback">{rubric.feedback}</p>
            </div>
          ))}

          <div className="cvr-verdict-card">
            <span className="cvr-verdict-card__label">
              Kết Luận Chung
            </span>
            <span className="cvr-verdict-card__value">
              {data.verdict} ({Math.round(data.totalScore)}/100)
            </span>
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
