import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { problemService, codeExecutionService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import { getCategoryLabel, getDifficultyLabel, getVerdictLabel } from "../../utils/liveCodingLabels";
import type { ProblemResponse, SubmissionResponse } from "../../types";
import Skeleton from "../../components/ui/Skeleton";
import { useCountUp } from "../../hooks/useMotion";
import {
  FiCheckCircle,
  FiClock,
  FiZap,
  FiArrowLeft,
  FiRotateCcw,
  FiCode,
  FiXCircle,
  FiAlertTriangle,
} from "react-icons/fi";

/**
 * LiveCodingResultPage — Shows submission history for a problem.
 * Displays the latest submission's verdict, per-test results, and submitted code.
 */
export default function LiveCodingResultPage() {
  const { id } = useParams();
  return <CodingResult key={id} />;
}

function CodingResult() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const problemId = Number(id);
  const validProblemId = Number.isSafeInteger(problemId) && problemId > 0;

  const [problem, setProblem] = useState<ProblemResponse | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionResponse[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionResponse | null>(null);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!validProblemId) return;
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const [problemData, submissionData] = await Promise.all([
          problemService.getProblem(problemId, controller.signal),
          problemService.getSubmissions(problemId, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setProblem(problemData);
        setSubmissions(submissionData);
        if (submissionData.length > 0) {
          setSelectedSubmissionId(submissionData[0].id);
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Failed to load data"));
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [problemId, validProblemId]);

  useEffect(() => {
    if (!selectedSubmissionId) return;
    const controller = new AbortController();
    codeExecutionService.getSubmission(selectedSubmissionId, controller.signal)
      .then((detail) => {
        if (!controller.signal.aborted) setSelectedSubmission(detail);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Failed to load submission"));
      });
    return () => controller.abort();
  }, [selectedSubmissionId]);

  const animatedPassed = useCountUp(selectedSubmission?.testsPassed ?? 0, 640);

  if (validProblemId && !error && (isLoading || (selectedSubmissionId && selectedSubmission?.id !== selectedSubmissionId))) {
    return (
      <div className="live-coding-result motion-fade" role="status" aria-label="Đang tải kết quả bài nộp">
        <span className="lld-sr-only">Đang tải kết quả...</span>
        <header className="live-coding-result__header" aria-hidden="true">
          <div className="live-coding-result__header-top">
            <Skeleton width={150} height={32} />
            <Skeleton width={180} height={18} />
          </div>
          <div className="live-coding-result__title-row" style={{ marginTop: "0.75rem" }}>
            <div style={{ flex: 1 }}>
              <Skeleton width="55%" height={30} />
              <div style={{ marginTop: "0.5rem" }}>
                <Skeleton width="38%" height={16} />
              </div>
            </div>
            <Skeleton width={132} height={38} />
          </div>
        </header>
        <div className="live-coding-result__banner motion-skeleton-group" aria-hidden="true">
          <Skeleton variant="circular" width={92} height={92} />
          <div className="live-coding-result__banner-details">
            <Skeleton width={210} height={30} />
            <div style={{ marginTop: "0.75rem" }}>
              <Skeleton width="82%" height={16} />
            </div>
          </div>
          <div className="live-coding-result__quick-stats">
            <Skeleton width={140} height={24} />
            <Skeleton width={140} height={24} />
            <Skeleton width={120} height={24} />
          </div>
        </div>
        <div className="live-coding-result__grid motion-skeleton-group" aria-hidden="true">
          <div className="live-coding-result__col">
            <div className="live-coding-result__card">
              <Skeleton width={160} height={22} />
              <div style={{ display: "grid", gap: "0.8rem", marginTop: "1rem" }}>
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} width="100%" height={34} />
                ))}
              </div>
            </div>
          </div>
          <div className="live-coding-result__col">
            <div className="live-coding-result__card">
              <Skeleton width={130} height={22} />
              <div style={{ display: "grid", gap: "0.65rem", marginTop: "1rem" }}>
                <Skeleton width="68%" height={15} />
                <Skeleton width="90%" height={15} />
                <Skeleton width="82%" height={15} />
                <Skeleton width="76%" height={15} />
                <Skeleton width="54%" height={15} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!validProblemId || error || !problem) {
    return (
      <div className="live-coding-session__error">
        <h2>⚠️ Lỗi</h2>
        <p>{!validProblemId ? "Mã bài tập không hợp lệ." : error || "Không tìm thấy bài tập."}</p>
        <button onClick={() => navigate("/live-coding")} className="live-coding-card__btn-start">
          ← Quay lại danh sách
        </button>
      </div>
    );
  }

  const sub = selectedSubmission;

  return (
    <div className="live-coding-result">
      {/* Header */}
      <header className="live-coding-result__header">
        <div className="live-coding-result__header-top">
          <button onClick={() => navigate("/live-coding", { viewTransition: true })} className="live-coding-result__back-btn">
            <FiArrowLeft size={16} />
            <span>Quay lại danh sách</span>
          </button>
          <span className="live-coding-result__ref">
            Lịch sử bài nộp — {problem.code}
          </span>
        </div>

        <div className="live-coding-result__title-row">
          <div>
            <h1 className="live-coding-result__title">
              {problem.code} — {problem.title}
            </h1>
            <p className="live-coding-result__subtitle">
              {getCategoryLabel(problem.category)} • {getDifficultyLabel(problem.difficulty)}
              {sub && ` • Nộp gần nhất: ${formatDate(sub.createdAt)}`}
            </p>
          </div>
          <div className="live-coding-result__actions">
            <button
              onClick={() => navigate(`/live-coding/${problem.id}`, { viewTransition: true })}
              className="live-coding-result__btn-secondary"
            >
              <FiRotateCcw size={14} />
              <span>Làm lại bài</span>
            </button>
          </div>
        </div>
      </header>

      {/* No submissions state */}
      {!sub ? (
        <div className="live-coding-result__card" style={{ textAlign: "center", padding: "3rem" }}>
          <FiCode size={36} style={{ color: "#787776", marginBottom: "1rem" }} />
          <h2 className="live-coding-result__card-title" style={{ borderBottom: "none" }}>
            Chưa có bài nộp
          </h2>
          <p style={{ fontFamily: "var(--font-body)", color: "#434846" }}>
            Bạn chưa nộp lời giải cho bài tập này.
          </p>
          <button
            onClick={() => navigate(`/live-coding/${problem.id}`)}
            className="live-coding-card__btn-start"
            style={{ marginTop: "1rem" }}
          >
            Bắt đầu làm bài →
          </button>
        </div>
      ) : (
        <>
          {/* Verdict Banner */}
          <div className="live-coding-result__banner motion-enter">
            <div className="live-coding-result__score-circle" aria-label={`Đạt ${sub.testsPassed ?? 0} trên ${sub.totalTests ?? 0} kiểm thử`}>
              <span className="live-coding-result__score-num">
                {animatedPassed}
              </span>
              <span className="live-coding-result__score-unit">
                / {sub.totalTests ?? 0}
              </span>
            </div>

            <div className="live-coding-result__banner-details">
              <div
                className="live-coding-result__status-stamp motion-verdict"
                style={{
                  color: getVerdictColor(sub.verdict),
                  borderColor: getVerdictColor(sub.verdict),
                  background: getVerdictBg(sub.verdict),
                }}
              >
                {getVerdictIcon(sub.verdict)}
                <span>Kết quả: {formatVerdict(sub.verdict)}</span>
              </div>
              <p className="live-coding-result__summary">
                {getVerdictMessage(sub.verdict, sub.testsPassed, sub.totalTests)}
              </p>
            </div>

            <div className="live-coding-result__quick-stats">
              <div className="live-coding-result__quick-stat">
                <FiClock className="live-coding-result__stat-icon" />
                <div>
                  <span className="live-coding-result__stat-val">
                    {sub.executionTimeMs != null ? `${sub.executionTimeMs}ms` : "—"}
                  </span>
                  <span className="live-coding-result__stat-lbl">Tổng thời gian chạy</span>
                </div>
              </div>
              <div className="live-coding-result__quick-stat">
                <FiZap className="live-coding-result__stat-icon" />
                <div>
                  <span className="live-coding-result__stat-val">
                    {sub.testsPassed ?? 0} / {sub.totalTests ?? 0}
                  </span>
                  <span className="live-coding-result__stat-lbl">Kiểm thử đạt</span>
                </div>
              </div>
              <div className="live-coding-result__quick-stat">
                <FiCode className="live-coding-result__stat-icon" />
                <div>
                  <span className="live-coding-result__stat-val">{sub.language}</span>
                  <span className="live-coding-result__stat-lbl">Ngôn ngữ</span>
                </div>
              </div>
            </div>
          </div>

          {/* Grid: Test Results + Code */}
          <div className="live-coding-result__grid">
            {/* Left: Per-test results */}
            <div className="live-coding-result__col">
              <div className="live-coding-result__card">
                <h2 className="live-coding-result__card-title">Kết quả kiểm thử</h2>
                {sub.testCaseResults && sub.testCaseResults.length > 0 ? (
                  <div className="motion-stagger">
                    {sub.testCaseResults.map((tc, idx) => (
                      <div key={tc.testCaseId ?? idx} className="live-coding-result__metric-row">
                        <span className="live-coding-result__metric-lbl">
                          {tc.passed ? "✅" : "❌"} Kiểm thử {tc.orderIndex ?? idx + 1}
                        </span>
                        <span
                          className="live-coding-result__metric-val"
                          style={{
                            color: tc.passed ? "#2E7D32" : "#c62828",
                            borderColor: tc.passed ? "#2E7D32" : "#c62828",
                          }}
                        >
                          {tc.passed
                            ? `Đạt${tc.executionTimeMs != null ? ` (${tc.executionTimeMs}ms)` : ""}`
                            : tc.verdict ? getVerdictLabel(tc.verdict) : tc.errorMessage || "Không đạt"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontFamily: "var(--font-body)", color: "#787776", fontSize: "1rem" }}>
                    Chưa có kết quả kiểm thử chi tiết.
                  </p>
                )}
              </div>

              {/* Submission History */}
              {submissions.length > 1 && (
                <div className="live-coding-result__card">
                  <h2 className="live-coding-result__card-title">Lịch sử bài nộp</h2>
                  {submissions.map((s, idx) => (
                    <button
                      type="button"
                      key={s.id}
                      className="live-coding-result__metric-row"
                      aria-pressed={s.id === selectedSubmissionId}
                      style={{
                        cursor: "pointer",
                        width: "100%", textAlign: "left", borderTop: 0, borderLeft: 0, borderRight: 0,
                        background: s.id === sub.id ? "rgba(138, 109, 31, 0.06)" : "transparent",
                      }}
                      onClick={() => setSelectedSubmissionId(s.id)}
                    >
                      <span className="live-coding-result__metric-lbl">
                        #{idx + 1} — {s.language} — {formatDate(s.createdAt)}
                      </span>
                      <span
                        className="live-coding-result__metric-val"
                        style={{
                          color: getVerdictColor(s.verdict),
                          borderColor: getVerdictColor(s.verdict),
                        }}
                      >
                        {formatVerdict(s.verdict) || s.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Submitted Code */}
            <div className="live-coding-result__col">
              <div className="live-coding-result__card">
                <h2 className="live-coding-result__card-title">Mã đã nộp</h2>
                <div className="live-coding-result__code-snippet">
                  <pre>{sub.code || "(chưa có mã nguồn)"}</pre>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────

function formatVerdict(verdict?: string | null): string {
  return getVerdictLabel(verdict);
}

function getVerdictColor(verdict?: string | null): string {
  switch (verdict) {
    case "ACCEPTED": return "#2E7D32";
    case "WRONG_ANSWER": return "#c62828";
    case "TIME_LIMIT_EXCEEDED": return "#e67e22";
    case "RUNTIME_ERROR": return "#8e44ad";
    case "COMPILE_ERROR": return "#d35400";
    default: return "#787776";
  }
}

function getVerdictBg(verdict?: string | null): string {
  const color = getVerdictColor(verdict);
  return `${color}0D`; // ~5% alpha
}

function getVerdictIcon(verdict?: string | null) {
  switch (verdict) {
    case "ACCEPTED": return <FiCheckCircle size={20} />;
    case "WRONG_ANSWER": return <FiXCircle size={20} />;
    case "TIME_LIMIT_EXCEEDED": return <FiClock size={20} />;
    case "RUNTIME_ERROR": return <FiAlertTriangle size={20} />;
    case "COMPILE_ERROR": return <FiAlertTriangle size={20} />;
    default: return <FiAlertTriangle size={20} />;
  }
}

function getVerdictMessage(verdict?: string | null, passed?: number | null, total?: number | null): string {
  const p = passed ?? 0;
  const t = total ?? 0;
  switch (verdict) {
    case "ACCEPTED":
      return `Đạt toàn bộ ${t} kiểm thử. Lời giải của bạn chính xác!`;
    case "WRONG_ANSWER":
      return `Đạt ${p}/${t} kiểm thử. Lời giải còn sai kết quả ở một số trường hợp.`;
    case "TIME_LIMIT_EXCEEDED":
      return `Lời giải vượt quá thời gian cho phép. Hãy thử tối ưu thuật toán.`;
    case "RUNTIME_ERROR":
      return `Chương trình gặp lỗi khi chạy. Hãy kiểm tra các trường hợp biên và ngoại lệ.`;
    case "COMPILE_ERROR":
      return `Không thể biên dịch chương trình. Hãy kiểm tra cú pháp.`;
    default:
      return `Đạt ${p}/${t} kiểm thử.`;
  }
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("vi-VN", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}
