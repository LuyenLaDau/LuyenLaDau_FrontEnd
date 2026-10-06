import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  cvEvaluationService,
  type CvEvaluationDetailResponse,
  type CvAnnotation,
} from "../../services/cvEvaluationService";
import {
  RoughScoreCircle,
} from "../../components/rubrics/RoughAnnotations";
import { RoughKeywordAnnotation } from "../../components/rubrics/RoughKeywordAnnotation";
import { AuthenticCvDocumentViewer } from "../../components/rubrics/AuthenticCvDocumentViewer";
import {
  FiArrowLeft,
  FiFileText,
  FiDownload,
  FiUpload,
  FiRefreshCw,
  FiAlertCircle,
  FiLayers,
} from "react-icons/fi";

export default function CVReviewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [data, setData] = useState<CvEvaluationDetailResponse | null>(null);
  const [viewMode, setViewMode] = useState<"authentic" | "structured">("authentic");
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

  const renderAnnotatedBullet = (bulletText: string, bulletId: string, annotations: CvAnnotation[] = []) => {
    const matched = annotations.filter((a) => {
      const bId = a.targetBulletId || a.target_bullet_id;
      if (bId === bulletId) return true;
      if (bulletId === "summary-0" && (bId === "summary" || bId === "summary-0")) return true;
      // Fallback: match by phrase if present in bullet
      const phrase = (a.targetPhrase || a.target_phrase || "").trim();
      if (phrase && phrase.length >= 4 && bulletText.includes(phrase)) {
        return true;
      }
      return false;
    });

    if (!matched.length) {
      return <span>{bulletText}</span>;
    }

    const ann = matched[0];
    const phrase = (ann.targetPhrase || ann.target_phrase || "").trim();
    const annType = ann.annotationType || ann.annotation_type || "random";
    const sentiment = ann.sentiment || (annType === "checkmark" ? "good" : "bad");
    const replacementText = ann.replacementText || ann.replacement_text;
    const comment = ann.comment;

    if (!phrase) {
      return (
        <span>
          {bulletText}
          {comment && (
            <span className={`rough-kw-comment-bubble rough-kw-comment--${sentiment}`}>
              — {comment}
            </span>
          )}
        </span>
      );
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
          <RoughKeywordAnnotation
            type={annType as any}
            sentiment={sentiment}
            replacementText={replacementText}
            comment={comment}
            seed={bulletId}
          >
            {matchedText}
          </RoughKeywordAnnotation>
          {after}
        </span>
      );
    }

    // Tier 4: Bullet-Level Fallback
    return (
      <span>
        {bulletText}
        <RoughKeywordAnnotation
          type={annType as any}
          sentiment={sentiment}
          replacementText={replacementText}
          comment={comment}
          seed={bulletId}
        >
          {" "}
        </RoughKeywordAnnotation>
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
  const educationList = data.cvStructured?.education_list && data.cvStructured.education_list.length > 0
    ? data.cvStructured.education_list
    : (education.school || education.degree ? [education] : []);
  const skillsCategories = data.cvStructured?.skills_categories;
  const skillsList = data.cvStructured?.skills || data.cvStructured?.extracted_skills || [];
  const certificationsList = data.cvStructured?.certifications || [];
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

        {/* Toggle Mode: Authentic PDF + Rough.js vs Structured Text */}
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginRight: "1rem" }}>
          <button
            onClick={() => setViewMode("authentic")}
            style={{
              padding: "0.45rem 0.85rem",
              borderRadius: "8px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              transition: "all 0.15s ease",
              border: viewMode === "authentic" ? "1.5px solid #4f46e5" : "1px solid #d1d5db",
              background: viewMode === "authentic" ? "#4f46e5" : "#ffffff",
              color: viewMode === "authentic" ? "#ffffff" : "#4b5563",
              boxShadow: viewMode === "authentic" ? "0 2px 8px rgba(79, 70, 229, 0.3)" : "none",
            }}
            title="Xem CV nguyên bản với lớp vẽ AI"
          >
            <FiFileText size={15} /> CV Gốc + Lớp vẽ
          </button>
          <button
            onClick={() => setViewMode("structured")}
            style={{
              padding: "0.45rem 0.85rem",
              borderRadius: "8px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              transition: "all 0.15s ease",
              border: viewMode === "structured" ? "1.5px solid #4f46e5" : "1px solid #d1d5db",
              background: viewMode === "structured" ? "#4f46e5" : "#ffffff",
              color: viewMode === "structured" ? "#ffffff" : "#4b5563",
              boxShadow: viewMode === "structured" ? "0 2px 8px rgba(79, 70, 229, 0.3)" : "none",
            }}
            title="Xem cấu trúc tóm tắt văn bản"
          >
            <FiLayers size={15} /> Tóm tắt văn bản
          </button>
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
          {viewMode === "authentic" ? (
            <AuthenticCvDocumentViewer
              fileUrl={data.fileUrl}
              fileName={data.fileName}
              annotations={annotations}
              onSwitchToStructured={() => setViewMode("structured")}
            />
          ) : (
            /* Paper Document */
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
                  {renderAnnotatedBullet(summaryText, "summary-0", annotations)}
                </p>
              </div>
            )}

            {/* Technical Skills Section */}
            {(skillsCategories && Object.keys(skillsCategories).length > 0) ? (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Kỹ Năng Kỹ Thuật (Technical Skills)
                </h3>
                <div className="cvr-paper__skills-structured">
                  {Object.entries(skillsCategories).map(([category, items]) => (
                    <div key={category} className="cvr-paper__skill-row">
                      <span className="cvr-paper__skill-category">{category}:</span>{" "}
                      <span className="cvr-paper__skill-items">{items.join(", ")}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : skillsList.length > 0 ? (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Kỹ Năng Kỹ Thuật (Technical Skills)
                </h3>
                <div className="cvr-paper__skills-structured">
                  <div className="cvr-paper__skill-row">
                    <span className="cvr-paper__skill-items">{skillsList.join(", ")}</span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Experience Section */}
            {experienceList.length > 0 && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Kinh Nghiệm Làm Việc (Work Experience)
                </h3>
                {experienceList.map((exp, expIdx) => (
                  <div key={expIdx} style={{ marginBottom: "1.25rem" }}>
                    <div className="cvr-paper__exp-header">
                      <h4 className="cvr-paper__exp-role">{exp.title}</h4>
                      <span className="cvr-paper__exp-meta">
                        {exp.company} {exp.period ? `| ${exp.period}` : ""}
                      </span>
                    </div>
                    {exp.bullets && exp.bullets.length > 0 && (
                      <ul className="cvr-paper__list">
                        {exp.bullets.map((b) => (
                          <li key={b.id} className="cvr-paper__list-item">
                            {renderAnnotatedBullet(b.text, b.id, annotations)}
                          </li>
                        ))}
                      </ul>
                    )}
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
                  <div key={pIdx} style={{ marginBottom: "1.25rem" }}>
                    <div className="cvr-paper__exp-header">
                      <h4 className="cvr-paper__exp-role">{proj.title}</h4>
                      {proj.stack && (
                        <span className="cvr-paper__exp-meta cvr-paper__stack-tag">
                          Stack: {proj.stack}
                        </span>
                      )}
                    </div>
                    {proj.description && (
                      <p className="cvr-paper__summary-text" style={{ marginBottom: "0.5rem" }}>
                        {proj.description}
                      </p>
                    )}
                    {proj.bullets && proj.bullets.length > 0 && (
                      <ul className="cvr-paper__list">
                        {proj.bullets.map((b) => (
                          <li key={b.id} className="cvr-paper__list-item">
                            {renderAnnotatedBullet(b.text, b.id, annotations)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {educationList.length > 0 && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Học Vấn & Bằng Cấp (Education)
                </h3>
                {educationList.map((edu, edIdx) => (
                  <div key={edIdx} style={{ marginBottom: "0.75rem" }}>
                    <div className="cvr-paper__exp-header">
                      <h4 className="cvr-paper__exp-role">
                        {edu.degree || "Đại học"}
                      </h4>
                      <span className="cvr-paper__exp-meta">
                        {edu.school} {edu.period ? `| ${edu.period}` : ""}
                      </span>
                    </div>
                    {edu.details && (
                      <p className="cvr-paper__summary-text" style={{ fontSize: "0.875rem", color: "var(--color-neutral-600)" }}>
                        {edu.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Certifications */}
            {certificationsList.length > 0 && (
              <div className="cvr-paper__section">
                <h3 className="cvr-paper__section-title">
                  Chứng Chỉ & Giải Thưởng (Certifications & Awards)
                </h3>
                <ul className="cvr-paper__list">
                  {certificationsList.map((cert, cIdx) => (
                    <li key={cIdx} className="cvr-paper__list-item">
                      {cert.name} {cert.issuer ? `— ${cert.issuer}` : ""} {cert.period ? `(${cert.period})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          )}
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
