import { useState, useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { RadarChart, Badge, Skeleton, IntegrityAuditCard } from "../../components";
import { useCountUp } from "../../hooks/useMotion";
import { interviewService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import type { ProctorAuditReport } from "../../services/proctorService";
import type { InterviewSessionDetailResponse } from "../../types";
import type { InterviewFeedbackResponse } from "../../types/interview.types";
import type { RubricCategoryScore } from "../../services/cvEvaluationService";
import "./MockInterviewEvaluationPage.css";
import InterviewComparison from "./InterviewComparison";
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
  const [params] = useSearchParams();
  const routeState = location.state as { sessionId?: string; isEvaluating?: boolean } | null;
  const sessionId = params.get("id") || routeState?.sessionId || null;
  const finalize = !!routeState?.isEvaluating;
  const [attempt, setAttempt] = useState(0);
  const key = `${sessionId}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; feedback?: InterviewFeedbackResponse; detail?: InterviewSessionDetailResponse; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  const feedback = current?.feedback;
  const isLoading = !!sessionId && !current;
  const errorMessage = !sessionId ? "Thiếu ID phiên phỏng vấn." : current?.error;
  const sessionData = { targetRole: current?.detail?.targetRole, personaName: current?.detail?.personaName,
    duration: current?.detail ? `${Math.max(0, Math.round((Date.parse(current.detail.endedAt || current.detail.startedAt) - Date.parse(current.detail.startedAt)) / 60000))} phút` : "" };
  const durationSeconds = current?.detail ? Math.max(0, (Date.parse(current.detail.endedAt || current.detail.startedAt) - Date.parse(current.detail.startedAt)) / 1000) : 0;
  const isActualShortDuration = durationSeconds > 0 && durationSeconds < 180;
  const isStrictMode = !!current?.detail?.strictMode;
  let auditReport: Partial<ProctorAuditReport> | null = null;
  try { if (feedback?.integrityReportJson) auditReport = JSON.parse(feedback.integrityReportJson); }
  catch { /* A missing or invalid legacy audit is shown as unavailable. */ }
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    void (async () => {
      const feedback = await (finalize ? interviewService.finishSession(sessionId) : interviewService.getSessionFeedback(sessionId));
      const detail = await interviewService.getSessionDetail(sessionId);
      if (active) setLoaded({ key, feedback, detail });
    })().catch(error => { if (active) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được kết quả. Vui lòng thử lại.") }); });
    return () => { active = false; };
  }, [sessionId, finalize, key]);

  // Extract data from feedback or use fallback values
  const totalScore = feedback?.overallScore !== undefined && feedback?.overallScore !== null
    ? Number(feedback.overallScore)
    : null;
  const scoreBreakdown = auditReport?.score_breakdown;
  const contentScore = scoreBreakdown?.content_score ?? totalScore;
  const cameraDeduction = isStrictMode ? scoreBreakdown?.camera_deduction : 0;
  const verdictText =
    feedback?.overallRating ||
    (totalScore === null ? "CHƯA CHẤM" : totalScore >= 80 ? "GIỎI" : totalScore >= 60 ? "KHÁ" : "YẾU");

  // Radar chart data - map from feedback scores
  const radarData = [
    { subject: "Kỹ Thuật", value: Math.round(Number(feedback?.technicalScore ?? (totalScore ?? 0))) },
    { subject: "Giao Tiếp", value: Math.round(Number(feedback?.communicationScore ?? (totalScore ?? 0))) },
    { subject: "System\nDesign", value: Math.round(Number(feedback?.systemDesignScore ?? (totalScore ?? 0))) },
    { subject: "Giải Quyết\nVấn Đề", value: Math.round(Number(feedback?.problemSolvingScore ?? (totalScore ?? 0))) },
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

  const animatedTotalScore = useCountUp(totalScore ?? 0, 640);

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
            onClick={() => navigate("/interviews/history", { viewTransition: true })}
            className="mie-header__back-btn"
            title="Quay lại danh sách"
          >
            <FiArrowLeft size={20} />
          </button>
          <div className="mie-header__content">
            <h1 className="mie-header__title">Báo Cáo Đánh Giá Mock Interview</h1>
            <div className="mie-header__meta">
              <span className="mie-header__meta-item">
                <span className="mie-header__meta-label">Vị trí:</span>
                <strong className="mie-header__meta-value">{sessionData.targetRole || "—"}</strong>
              </span>
              <span className="mie-header__meta-item">
                <span className="mie-header__meta-label">Coach:</span>
                <strong className="mie-header__meta-value">{sessionData.personaName || "—"}</strong>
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
                  <span className="mie-mode-badge">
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
              <div className="mie-header__score-number" aria-label={`Điểm tổng kết ${totalScore}/100`}>
                {animatedTotalScore}<span className="mie-header__score-max">/100</span>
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
              <Badge variant={getVerdictBadgeVariant(totalScore)} className="mie-header__verdict">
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
              <div className="font-label text-base font-bold text-primary flex items-center gap-2">
                <span>AI COACH ĐANG TỔNG HỢP VÀ CHẤM ĐIỂM BÀI PHỎNG VẤN</span>
                <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-ping" />
              </div>
              <p className="font-body text-base text-primary/70 mt-0.5">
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
        <div className="mie-report-error" role="alert">
          <FiAlertCircle size={16} className="shrink-0" />
          <span>⚠️ {errorMessage}</span>
          <button onClick={() => setAttempt(value => value + 1)}>Thử tải lại</button>
        </div>
      )}

      {feedback && current?.detail?.retryOfSessionId && <InterviewComparison previousId={current.detail.retryOfSessionId} feedback={feedback} />}

      {/* MAIN EVALUATION CANVAS */}
      <div className="mie-body">
        {/* Left Column */}
        <div className="mie-main">
          <section className="mie-score-breakdown" aria-label="Đối soát điểm phỏng vấn">
            <h3>ĐỐI SOÁT ĐIỂM</h3>
            <p><span>Điểm nội dung phỏng vấn</span><strong>{contentScore === null ? "—" : `${contentScore}/100`}</strong></p>
            <p><span>Điểm trừ camera</span><strong>{cameraDeduction === undefined ? "Chưa xác định" : `−${cameraDeduction}`}</strong></p>
            <p className="mie-score-breakdown__final"><span>Điểm kết quả</span><strong>{totalScore === null ? "—" : `${totalScore}/100`}</strong></p>
            <small>{!isStrictMode ? "Chế độ thường không áp dụng điểm trừ camera."
              : scoreBreakdown ? "Điểm trừ camera được ghi trong biên bản giám sát bên dưới. Nếu giám sát gián đoạn, chỉ trừ các vi phạm đã ghi nhận."
                : "Chưa có dữ liệu đối soát điểm camera cho phiên này; điểm kết quả là điểm nội dung."}</small>
          </section>
          {/* Integrity Audit Transcript (If Strict Mode) */}
          {isStrictMode && (
            <IntegrityAuditCard
              auditReport={auditReport}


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
              <div className="mie-rubrics-body motion-stagger">
                {feedback && feedback.rubricsJson ? (
                  // If we have rubricsJson, parse and display it
                  (() => {
                    try {
                      const parsed: RubricCategoryScore[] = JSON.parse(feedback.rubricsJson);
                      if (!Array.isArray(parsed)) throw new Error("Invalid rubrics");
                      return parsed.map((r, idx: number) => {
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
                                style={{ "--value": Math.min(Math.max(ratio, 0), 1) } as React.CSSProperties}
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
          <div className="mie-feedback-grid motion-stagger">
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
                  <span className="font-label text-base font-bold text-[#8A6D1F] uppercase tracking-wider block">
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

      {current?.detail && <section className="mie-transcript" aria-labelledby="mie-transcript-title">
        <h2 id="mie-transcript-title">Hội thoại đã lưu</h2>
        {current.detail.messages.filter(message => message.content.trim()).map(message => <article className={`mie-transcript__message ${message.sender.toUpperCase() === "USER" ? "mie-transcript__message--candidate" : ""}`} key={message.id}>
          <strong>{message.sender.toUpperCase() === "USER" ? "Ứng viên" : current.detail?.personaName}</strong>
          {message.deliveryStatus === "INTERRUPTED" && <small> · Bản ghi chưa hoàn tất / đã ngắt lời</small>}
          <p>{message.content}</p>
        </article>)}
      </section>}
      <div className="mie-bottom-bar">
        <button
          onClick={() => navigate("/dashboard")}
          className="mie-btn mie-btn--ghost"
        >
          <FiArrowLeft size={16} />
          Về Trang Chủ Dashboard
        </button>
        <div className="mie-bottom-bar__actions">
          <button onClick={() => navigate("/interviews/history")} className="mie-btn mie-btn--ghost">Lịch sử phỏng vấn</button>
          <button
            onClick={() => navigate(`/interviews/retry?id=${sessionId}`)}
            disabled={!current?.detail || isLoading}
            className="mie-btn mie-btn--ghost"
          >
            <FiRefreshCw size={14} />
            Luyện lại phiên này
          </button>
          <button
            onClick={() => window.print()}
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
