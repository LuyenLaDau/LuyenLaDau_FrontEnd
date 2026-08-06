import { useNavigate, useParams } from "react-router-dom";
import { sampleCVReviewData, ratingHistoryList, type CVReviewData } from "../../mockdata/rubrics";
import { FiArrowLeft, FiFileText, FiDownload, FiUpload } from "react-icons/fi";

export default function CVReviewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  // Find review data by ID or fallback to sample
  const historyItem = ratingHistoryList.find((item) => item.id === id);
  const data: CVReviewData = sampleCVReviewData;

  const candidateName = historyItem?.candidateName || data.candidate.name;
  const fileName = historyItem?.fileName || data.fileName;
  const scanDate = historyItem?.date || data.scanDate;
  const score = historyItem?.totalScore || data.totalScore;
  const verdictText = historyItem?.verdict || data.verdict;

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
              Chấm Điểm CV
            </h1>
            <div className="cvr-header__meta">
              <span className="cvr-header__meta-file">
                <FiFileText size={14} className="mr-1" /> {fileName}
              </span>
              <span className="cvr-header__meta-divider"></span>
              <span>{scanDate}</span>
              <span className="cvr-header__meta-divider"></span>
              <span className="cvr-header__meta-code">{data.refCode}</span>
            </div>
          </div>
        </div>

        {/* Handwritten Score Badge */}
        <div className="cvr-header__score-box">
          <div className="cvr-header__score-number">
            {score}<span className="cvr-header__score-max">/100</span>
          </div>
          <div className="red-pen-circle"></div>
          <span className="annotation annotation--badge">
            {verdictText}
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
                {data.candidate.name}
              </h2>
              <div className="cvr-paper__contact">
                <span>{data.candidate.email}</span>
                <span>•</span>
                <span>{data.candidate.phone}</span>
                <span>•</span>
                <span>{data.candidate.location}</span>
              </div>
            </div>

            {/* Professional Summary Section */}
            <div className="cvr-paper__section">
              <h3 className="cvr-paper__section-title">
                Professional Summary
              </h3>
              <p className="cvr-paper__summary-text">
                Highly motivated software engineer with 3+ years of experience.{" "}
                <span className="wavy-underline relative">Passionate about tech</span> and building
                scalable web applications. Proven ability to work in agile teams and deliver
                quality code on time.
              </p>
              {/* Handwritten Note + Arrow */}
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
                {data.summary.annotationText}
              </div>
            </div>

            {/* Experience Section */}
            <div className="cvr-paper__section">
              <h3 className="cvr-paper__section-title">
                Experience
              </h3>
              {data.experience.map((exp, idx) => (
                <div key={idx} className="cvr-paper__section">
                  <div className="cvr-paper__exp-header">
                    <h4 className="cvr-paper__exp-role">{exp.title}</h4>
                    <span className="cvr-paper__exp-meta">
                      {exp.company} | {exp.period}
                    </span>
                  </div>
                  <ul className="cvr-paper__list">
                    <li className="cvr-paper__list-item">
                      <span className="pen-strikethrough">Worked on various tasks</span>{" "}
                      <span className="annotation annotation--strikethrough">
                        Led feature development
                      </span>{" "}
                      for the main product dashboard.
                    </li>
                    <li className="cvr-paper__list-item">
                      Optimized database queries,{" "}
                      <span className="cvr-paper__highlight">
                        increased speed by 40%
                        <span className="cvr-paper__check annotation--check-icon">
                          ✓
                        </span>
                      </span>{" "}
                      across critical endpoints.
                    </li>
                    <li className="cvr-paper__list-item">
                      <span className="pen-circle">Managed team</span> of junior developers for Q3 deliverables.
                      <div className="annotation annotation--circle">
                        <svg
                          className="annotation--circle-svg-arrow"
                          fill="none"
                          stroke="#B23A2E"
                          strokeWidth="2"
                          viewBox="0 0 50 30"
                        >
                          <path d="M5,15 Q25,5 45,15" markerEnd="url(#arrow)"></path>
                        </svg>
                        How many people? Be specific.
                      </div>
                    </li>
                  </ul>
                </div>
              ))}
            </div>

            {/* Key Projects */}
            <div className="cvr-paper__section">
              <h3 className="cvr-paper__section-title">
                Key Projects
              </h3>
              {data.projects.map((proj, idx) => (
                <div key={idx} className="mb-4">
                  <div className="cvr-paper__exp-header">
                    <h4 className="cvr-paper__exp-role">{proj.title}</h4>
                  </div>
                  <p className="cvr-paper__summary-text">
                    {proj.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Education */}
            <div className="cvr-paper__section">
              <h3 className="cvr-paper__section-title">
                Education
              </h3>
              <div className="cvr-paper__exp-header">
                <h4 className="cvr-paper__exp-role">
                  {data.education.degree}
                </h4>
                <span className="cvr-paper__exp-meta">
                  {data.education.school} | {data.education.period}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════
           RIGHT SIDEBAR: GRADING RUBRIC
           ══════════════════════════════════════ */}
        <aside className="cvr-sidebar">
          <div className="cvr-sidebar__header">
            <h3 className="cvr-sidebar__title">
              <span className="material-symbols-outlined text-[16px] mr-2">analytics</span> Grading Rubric
            </h3>
          </div>

          {data.rubrics.map((rubric, idx) => (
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
              Final Verdict
            </span>
            <span className="cvr-verdict-card__value">
              {data.finalVerdictText}
            </span>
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
          <FiArrowLeft className="mr-2" size={16} />
          Quay lại Lịch sử Đánh giá
        </button>
        <div className="cvr-btn-group">
          <button
            onClick={() => navigate("/rubrics")}
            className="cvr-btn cvr-btn--ghost"
          >
            <FiUpload className="mr-2" size={14} />
            Tải lên CV mới
          </button>
          <button
            onClick={() => alert("Tính năng xuất PDF có chú thích đang được chuẩn bị.")}
            className="cvr-btn cvr-btn--primary"
          >
            <FiDownload className="mr-2" size={16} />
            Tải PDF có chỉnh sửa
          </button>
        </div>
      </div>
    </div>
  );
}
