import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RadarChart, Badge } from "../../components";
import { interviewService } from "../../services";
import type { InterviewFeedbackResponse } from "../../types/interview.types";
import {
  FiArrowLeft,
  FiRefreshCw,
  FiDownload,
  FiCheckCircle,
  FiAlertCircle,
  FiAward,
  FiClock,
  FiTarget,
  FiLoader,
  FiFileText,
} from "react-icons/fi";

export default function MockInterviewEvaluationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionData = location.state || {
    targetRole: "Fresher Backend Engineer",
    personaName: "Senior Engineer",
    duration: "00:02",
  };
  const sessionId = location.state?.sessionId || null;

  const [feedback, setFeedback] = useState<InterviewFeedbackResponse | null>(
    location.state?.feedback || null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch feedback when sessionId is available and feedback is not yet populated
  useEffect(() => {
    if (!sessionId) return;

    const fetchFeedback = async () => {
      // If we already have feedback from location.state, don't show full loading spinner
      if (!feedback) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const res = await interviewService.getSessionFeedback(sessionId);
        setFeedback(res);
      } catch (err: any) {
        console.error("Failed to fetch interview feedback:", err);
        // Only set error message if we don't already have feedback
        if (!feedback) {
          setErrorMessage(
            err.response?.data?.message ||
            err.message ||
            "Không thể tải dữ liệu đánh giá phỏng vấn"
          );
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeedback();
  }, [sessionId]);

  // Extract data from feedback or use fallback values
  const totalScore = feedback?.overallScore !== undefined && feedback?.overallScore !== null
    ? Math.round(Number(feedback.overallScore))
    : null;
  const verdictText =
    feedback?.overallRating ||
    (totalScore === null ? "CHƯA CHẤM" : totalScore >= 80 ? "GIỎI" : totalScore >= 60 ? "KHÁ" : "YẾU");

  // Radar chart data - map from feedback scores
  const radarData = [
    { subject: "Kỹ Thuật", value: Math.round(Number(feedback?.technicalScore ?? (totalScore ?? 0))) },
    { subject: "Giao Tiếp", value: Math.round(Number(feedback?.communicationScore ?? (totalScore ?? 0))) },
    { subject: "System Design", value: Math.round(Number(feedback?.systemDesignScore ?? (totalScore ?? 0))) },
    { subject: "Giải Quyết Vấn Đề", value: Math.round(Number(feedback?.problemSolvingScore ?? (totalScore ?? 0))) },
    { subject: "Tự Tin", value: Math.round(Number(feedback?.confidenceScore ?? (totalScore ?? 0))) },
    { subject: "Văn Hóa", value: Math.round(Number(feedback?.cultureFitScore ?? (totalScore ?? 0))) },
  ];

  // Parse string fields into arrays cleanly removing leading bullets
  const parseList = (text: string | undefined, defaultVal: string[] = []): string[] => {
    if (!text) return defaultVal;
    return text
      .split("\n")
      .map((line) => line.trim().replace(/^[-•*]\s*/, ""))
      .filter((line) => line.length > 0);
  };

  const keyStrengths = parseList(feedback?.strengths);
  const keyImprovements = parseList(feedback?.weaknesses);
  const recommendationsList = parseList(feedback?.recommendations);

  const getVerdictBadgeVariant = (score: number | null) => {
    if (score === null) return "secondary";
    if (score >= 80) return "tertiary";
    if (score >= 60) return "secondary";
    return "error";
  };

  return (
    <div className="mie-evaluation">
      {/* TOP HEADER */}
      <header className="mie-header">
        <div className="mie-header__left">
          <button
            onClick={() => navigate("/interviews")}
            className="mie-header__back-btn"
            title="Quay lại danh sách"
          >
            <FiArrowLeft size={20} />
          </button>
          <div className="mie-header__content">
            <span className="mie-header__ref">
              [ DOC.REF: {sessionId ? sessionId.substring(0, 8) : "992"} // ACADEMIC_TRANSCRIPT ]
            </span>
            <h1 className="mie-header__title">Báo Cáo Đánh Giá Mock Interview</h1>
            <div className="mie-header__meta">
              <span className="mie-header__meta-item">
                <span className="mie-header__meta-label">Vị trí:</span>
                <strong className="mie-header__meta-value">{sessionData.targetRole || "Fresher Backend Engineer"}</strong>
              </span>
              <span className="mie-header__meta-item">
                <span className="mie-header__meta-label">Coach:</span>
                <strong className="mie-header__meta-value">{sessionData.personaName || "Senior Engineer"}</strong>
              </span>
              {sessionData.duration && (
                <>
                  <span className="mie-header__meta-item">
                    <span className="mie-header__meta-label">Thời gian làm bài:</span>
                    <strong className="mie-header__meta-value">{sessionData.duration}</strong>
                  </span>
                </>
              )}
            </div>
            {totalScore === null && (
              <div className="mie-header__warning-pill">
                <FiAlertCircle size={13} />
                <span>Thời lượng quá ngắn (dưới 3 phút) — Chưa đủ dữ liệu để chấm điểm chi tiết.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Score and Verdict */}
        <div className="mie-header__score-box">
          <span className="mie-header__score-title">ĐIỂM TỔNG KẾT</span>
          <div className="mie-header__score-wrapper">
            {totalScore !== null ? (
              <div className="mie-header__score-number">
                {totalScore}<span className="mie-header__score-max">/100</span>
                <div className="mie-header__red-pen-circle" />
              </div>
            ) : (
              <div className="mie-header__score-number mie-header__score-number--null">
                --<span className="mie-header__score-max">/100</span>
              </div>
            )}
          </div>
          <div style={{ marginTop: '2px' }}>
            <Badge variant={getVerdictBadgeVariant(totalScore)}>
              {verdictText}
            </Badge>
          </div>
        </div>
      </header>

      {errorMessage && (
        <div className="mb-6 p-4 border border-[#D32F2F] bg-[#FFF5F5] text-[#C92A2A] text-xs font-mono flex items-center gap-2 shadow-[2px_2px_0px_#D32F2F]">
          <FiAlertCircle size={16} className="shrink-0" />
          <span>⚠️ {errorMessage}</span>
        </div>
      )}

      {/* MAIN EVALUATION CANVAS */}
      <div className="mie-body">
        {/* Left Column */}
        <div className="mie-main">
          {/* Rubrics Breakdown Card */}
          <div className="mie-rubrics-card">
            <div className="mie-card-header">
              <h3 className="mie-card-title">
                PHÂN TÍCH TIÊU CHÍ PHỎNG VẤN
              </h3>
              <span className="mie-card-sub">
                Chi tiết thang điểm & nhận xét đánh giá từ AI Coach
              </span>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center p-8 text-neutral-400 font-mono text-xs gap-2">
                <FiLoader className="animate-spin" size={18} /> Đang tổng hợp báo cáo đánh giá...
              </div>
            ) : (
              <div className="mie-rubrics-body">
                {feedback && feedback.rubricsJson ? (
                  // If we have rubricsJson, parse and display it
                  (() => {
                    try {
                      const parsed = JSON.parse(feedback.rubricsJson);
                      return parsed.map((r: any, idx: number) => {
                        const score = Number(r.score ?? 0);
                        const maxScore = Number(r.maxScore ?? r.max_score ?? 20);
                        const ratio = maxScore > 0 ? score / maxScore : 0;
                        const status = r.status || (ratio >= 0.8 ? "good" : ratio >= 0.6 ? "warning" : "error");
                        return (
                          <div key={idx} className="mie-rubric-item">
                            <div className="mie-rubric-header">
                              <h4 className="mie-rubric-name">{r.name}</h4>
                              <span className={`mie-rubric-score mie-rubric-score--${status}`}>
                                {score}/{maxScore}
                              </span>
                            </div>
                            <div className="mie-rubric-progress">
                              <div
                                className={`mie-rubric-progress-bar mie-rubric-progress-bar--${status}`}
                                style={{ "--width": `${Math.min(ratio * 100, 100)}%` } as React.CSSProperties}
                              />
                            </div>
                            <p className="mie-rubric-feedback">{r.feedback}</p>
                          </div>
                        );
                      });
                    } catch (e) {
                      console.error("Failed to parse rubricsJson:", e);
                      return <div className="text-center py-8 text-neutral-500">Lỗi khi tải dữ liệu rubrics</div>;
                    }
                  })()
                ) : (
                  <div className="text-center py-8 text-neutral-500">
                    Chưa có dữ liệu rubrics chi tiết
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Strengths & Red-Pen Notes Grid */}
          <div className="mie-feedback-grid">
            {/* Key Strengths */}
            <div className="mie-feedback-card mie-feedback-card--success">
              <h4 className="mie-feedback-title mie-feedback-title--success">
                <FiCheckCircle size={18} /> ĐIỂM MẠNH NỔI BẬT
              </h4>
              <div className="mie-feedback-list">
                {keyStrengths.length > 0 ? (
                  keyStrengths.map((item, idx) => (
                    <div key={idx} className="mie-feedback-item">
                      <span className="mie-feedback-bullet mie-feedback-bullet--success">•</span>
                      <span>{item}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-neutral-400">
                    Chưa có điểm mạnh
                  </div>
                )}
              </div>
            </div>

            {/* Red-Pen Improvements */}
            <div className="mie-feedback-card mie-feedback-card--warning">
              <h4 className="mie-feedback-title mie-feedback-title--warning">
                <FiAlertCircle size={18} /> ĐIỂM CẦN CẢI THIỆN
              </h4>
              <div className="mie-feedback-list">
                {keyImprovements.length > 0 ? (
                  keyImprovements.map((item, idx) => (
                    <div key={idx} className="mie-feedback-item">
                      <span className="mie-feedback-bullet mie-feedback-bullet--warning">•</span>
                      <span>{item}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-neutral-400">
                    Chưa có điểm cần cải thiện
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Radar Chart */}
        <aside className="mie-sidebar">
          <div className="mie-card-header mie-card-header--center">
            <h3 className="mie-card-title">MA TRẬN NĂNG LỰC</h3>
            <span className="mie-card-sub">Biểu đồ spider đánh giá 6 chiều kỹ năng</span>
          </div>

          <div className="mie-sidebar__chart-box">
            <RadarChart data={radarData} height={280} size="100%" color="#8A6D1F" />
          </div>

          <div className="mie-sidebar__metrics-list">
            <span className="mie-sidebar__section-title">CHỈ SỐ CHI TIẾT</span>
            {radarData.map((item) => (
              <div key={item.subject} className="mie-sidebar__metric-row">
                <span className="mie-sidebar__metric-label">{item.subject}</span>
                <span className="mie-sidebar__metric-value">{item.value}/100</span>
              </div>
            ))}
          </div>

          {/* Recommendations Box */}
          <div className="mie-sidebar__coach-box">
            <h4 className="mie-sidebar__coach-title">
              <FiAward size={16} /> KHUYẾN NGHỊ TỪ AI COACH
            </h4>
            <div className="mie-sidebar__coach-text space-y-2">
              {feedback && feedback.summaryComment ? (
                <p>{feedback.summaryComment}</p>
              ) : (
                <p className="text-neutral-500 text-center py-4">
                  Chưa có nhận xét từ AI Coach
                </p>
              )}
              {recommendationsList.map((rec, idx) => (
                <p key={idx} className="text-xs italic text-secondary">
                  💡 {rec}
                </p>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM ACTION BAR */}
      <div className="mie-bottom-bar">
        <button
          onClick={() => navigate("/dashboard")}
          className="mie-btn mie-btn--ghost"
        >
          <FiArrowLeft size={16} />
          Về Trang Chủ Dashboard
        </button>
        <div className="mie-bottom-bar__actions">
          <button
            onClick={() => navigate("/interviews")}
            className="mie-btn mie-btn--ghost"
          >
            <FiRefreshCw size={14} />
            Thử Phiên Phỏng Vấn Mới
          </button>
          <button
            onClick={() => alert("Đang tải tệp Báo cáo Đánh giá PDF có chú thích Red-pen...")}
            className="mie-btn mie-btn--gold"
          >
            <FiDownload size={16} />
            Tải Báo Cáo PDF Đánh Giá
          </button>
        </div>
      </div>
    </div>
  );
}