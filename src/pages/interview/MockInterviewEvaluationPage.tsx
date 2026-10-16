import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RadarChart, Badge, Skeleton, IntegrityAuditCard } from "../../components";
import { interviewService } from "../../services";
import type { InterviewFeedbackResponse } from "../../types/interview.types";
import {
  FiArrowLeft,
  FiRefreshCw,
  FiDownload,
  FiCheckCircle,
  FiAlertCircle,
  FiLoader,
} from "react-icons/fi";

export default function MockInterviewEvaluationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionData = location.state || {
    targetRole: "Fresher Backend Engineer",
    personaName: "Senior Engineer",
    duration: "15:00",
  };
  const sessionId = location.state?.sessionId || null;

  const parseDurationSeconds = (durStr: string | undefined): number => {
    if (!durStr) return 0;
    const parts = durStr.split(":");
    if (parts.length === 2) {
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }
    return 0;
  };
  const durationSeconds = location.state?.secondsElapsed ?? parseDurationSeconds(sessionData.duration);
  const isActualShortDuration = durationSeconds > 0 && durationSeconds < 180;

  const isStrictMode = Boolean(location.state?.isStrictMode);
  const integrityScore = location.state?.integrityScore ?? 100;
  const totalPenalties = location.state?.totalPenalties ?? 0;
  const auditReport = location.state?.auditReport || null;

  const [feedback, setFeedback] = useState<InterviewFeedbackResponse | null>(
    location.state?.feedback || null
  );
  const [isLoading, setIsLoading] = useState(
    Boolean(location.state?.isEvaluating || (!location.state?.feedback && sessionId))
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Ref guard to prevent double-execution in React StrictMode (development mode)
  const requestDispatchedRef = useRef(false);

  // Fetch or Finalize feedback when sessionId is available and feedback is not yet populated
  useEffect(() => {
    if (!sessionId || feedback) return;
    if (requestDispatchedRef.current) return;
    requestDispatchedRef.current = true;

    const fetchOrFinalizeFeedback = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        let res: InterviewFeedbackResponse;
        if (location.state?.isEvaluating) {
          res = await interviewService.finishSession(sessionId);
        } else {
          res = await interviewService.getSessionFeedback(sessionId);
        }

        setFeedback(res);
      } catch (err: any) {
        requestDispatchedRef.current = false; // allow retry if failed
        console.error("Failed to fetch interview feedback:", err);
        const rawMsg = err.response?.data?.message;
        const isCleanUserMsg =
          typeof rawMsg === "string" &&
          rawMsg.trim().length > 0 &&
          !rawMsg.includes("http") &&
          !rawMsg.includes("Exception") &&
          !rawMsg.includes("Error:") &&
          !rawMsg.includes("{");
        setErrorMessage(
          isCleanUserMsg
            ? rawMsg
            : "Không thể hoàn tất hoặc tải dữ liệu đánh giá phỏng vấn. Vui lòng thử lại!"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrFinalizeFeedback();
  }, [sessionId, location.state?.isEvaluating]);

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
              [ BÁO CÁO PHỎNG VẤN #{sessionId ? sessionId.substring(0, 8) : "---"} // KẾT QUẢ ĐÁNH GIÁ ]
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
              {isStrictMode && (
                <span className="mie-header__meta-item">
                  <span className="mie-header__meta-label">Chế độ:</span>
                  <span className="font-label text-[10px] font-bold uppercase px-2 py-0.5 bg-secondary/15 text-secondary border border-secondary/40">
                    NGHIÊM NGẶT (CÓ CAMERA)
                  </span>
                </span>
              )}
            </div>
            {!isLoading && totalScore === null && (
              <div className="mie-header__warning-pill">
                <FiAlertCircle size={13} />
                <span>
                  {isActualShortDuration
                    ? "Thời lượng phỏng vấn ngắn (dưới 3 phút) — Chưa đủ dữ liệu để chấm điểm chi tiết."
                    : "Chưa có dữ liệu đánh giá chi tiết cho phiên phỏng vấn này."}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Score and Verdict */}
        <div className="mie-header__score-box">
          <span className="mie-header__score-title">ĐIỂM TỔNG KẾT</span>
          <div className="mie-header__score-wrapper">
            {isLoading ? (
              <div className="mie-header__score-number py-2">
                <Skeleton width={70} height={44} />
              </div>
            ) : totalScore !== null ? (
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
            {isLoading ? (
              <Skeleton width={80} height={20} />
            ) : (
              <Badge variant={getVerdictBadgeVariant(totalScore)}>
                {verdictText}
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* EVALUATION PROGRESS SKELETON BANNER */}
      {isLoading && (
        <div className="mie-skeleton-banner">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-secondary/15 flex items-center justify-center text-secondary border border-secondary/30 shrink-0">
              <FiLoader className="animate-spin text-secondary" size={18} />
            </div>
            <div>
              <div className="font-label text-xs font-bold text-primary flex items-center gap-2">
                <span>AI COACH ĐANG TỔNG HỢP VÀ CHẤM ĐIỂM BÀI PHỎNG VẤN</span>
                <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-ping" />
              </div>
              <p className="font-body text-xs text-primary/70 mt-0.5">
                Đang phân tích các câu trả lời kỹ thuật, tính điểm 6 chiều năng lực và soạn bản khuyến nghị...
              </p>
            </div>
          </div>
          <div className="w-56 hidden md:block">
            <div className="mie-skeleton-progress-track">
              <div className="mie-skeleton-progress-fill" />
            </div>
          </div>
        </div>
      )}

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
          {/* Integrity Audit Transcript (If Strict Mode) */}
          {isStrictMode && (
            <IntegrityAuditCard
              auditReport={auditReport}
              finalIntegrityScore={integrityScore}
              totalPenalties={totalPenalties}
            />
          )}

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
              <div className="mie-rubrics-body space-y-6 p-6">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="mie-rubric-item">
                    <div className="mie-rubric-header">
                      <Skeleton width="42%" height={16} />
                      <Skeleton width={52} height={18} />
                    </div>
                    <div className="my-2.5">
                      <Skeleton width="100%" height={8} />
                    </div>
                    <div className="space-y-1.5 mt-2">
                      <Skeleton width="94%" height={14} />
                      <Skeleton width="75%" height={14} />
                    </div>
                  </div>
                ))}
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
                {isLoading ? (
                  <div className="space-y-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--success">•</span>
                      <Skeleton width="88%" height={15} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--success">•</span>
                      <Skeleton width="80%" height={15} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--success">•</span>
                      <Skeleton width="85%" height={15} />
                    </div>
                  </div>
                ) : keyStrengths.length > 0 ? (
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
                {isLoading ? (
                  <div className="space-y-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--warning">•</span>
                      <Skeleton width="86%" height={15} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--warning">•</span>
                      <Skeleton width="92%" height={15} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mie-feedback-bullet mie-feedback-bullet--warning">•</span>
                      <Skeleton width="76%" height={15} />
                    </div>
                  </div>
                ) : keyImprovements.length > 0 ? (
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
            {isLoading ? (
              <div className="mie-skeleton-radar-box">
                <div className="mie-skeleton-radar-ring mie-skeleton-radar-ring--1" />
                <div className="mie-skeleton-radar-ring mie-skeleton-radar-ring--2" />
                <div className="mie-skeleton-radar-ring mie-skeleton-radar-ring--3" />
                <div className="mie-skeleton-radar-ring mie-skeleton-radar-ring--4" />
                <div className="mie-skeleton-radar-cross" />
                <div className="mie-skeleton-radar-cross" style={{ transform: "rotate(60deg)" }} />
                <div className="mie-skeleton-radar-cross" style={{ transform: "rotate(120deg)" }} />
                <div className="z-10 bg-[#FFFFFF] border border-[#1C1C1C] px-3.5 py-2 shadow-[2px_2px_0px_#1C1C1C] text-center">
                  <span className="font-label text-[10px] font-bold text-[#8A6D1F] uppercase tracking-wider block">
                    CHẤM ĐIỂM MA TRẬN
                  </span>
                  <Skeleton width={80} height={12} className="mx-auto mt-1" />
                </div>
              </div>
            ) : (
              <RadarChart data={radarData} height={280} size="100%" color="#8A6D1F" />
            )}
          </div>

          <div className="mie-sidebar__metrics-list">
            <span className="mie-sidebar__section-title">CHỈ SỐ CHI TIẾT</span>
            {isLoading ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="mie-sidebar__metric-row">
                  <Skeleton width="45%" height={14} />
                  <Skeleton width={40} height={14} />
                </div>
              ))
            ) : (
              radarData.map((item) => (
                <div key={item.subject} className="mie-sidebar__metric-row">
                  <span className="mie-sidebar__metric-label">{item.subject}</span>
                  <span className="mie-sidebar__metric-value">{item.value}/100</span>
                </div>
              ))
            )}
          </div>

          {/* Recommendations Box */}
          <div className="mie-sidebar__coach-box">
            <h4 className="mie-sidebar__coach-title">
              KHUYẾN NGHỊ TỪ AI COACH
            </h4>
            <div className="mie-sidebar__coach-text space-y-2">
              {isLoading ? (
                <div className="space-y-2 py-2">
                  <Skeleton width="96%" height={14} />
                  <Skeleton width="88%" height={14} />
                  <Skeleton width="75%" height={14} />
                  <div className="pt-2 space-y-1.5">
                    <Skeleton width="90%" height={13} />
                    <Skeleton width="82%" height={13} />
                  </div>
                </div>
              ) : (
                <>
                  {feedback && feedback.summaryComment ? (
                    <p>{feedback.summaryComment}</p>
                  ) : (
                    <p className="text-neutral-500 text-center py-4">
                      Chưa có nhận xét từ AI Coach
                    </p>
                  )}
                  {recommendationsList.map((rec, idx) => (
                    <p key={idx} className="mie-sidebar__coach-rec">
                      • {rec}
                    </p>
                  ))}
                </>
              )}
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
            onClick={() => alert("Đang chuẩn bị tệp Báo cáo Đánh giá PDF...")}
            disabled={isLoading}
            className="mie-btn mie-btn--gold disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <FiLoader className="animate-spin" size={16} />
                Đang Tổng Hợp Điểm...
              </>
            ) : (
              <>
                <FiDownload size={16} />
                Tải Báo Cáo PDF Đánh Giá
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}