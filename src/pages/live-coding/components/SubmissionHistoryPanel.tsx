import { useState, useEffect } from "react";
import { FiClock, FiCheck, FiX, FiEye, FiCopy, FiRefreshCw, FiAward } from "react-icons/fi";
import { problemService, codeExecutionService } from "../../../services";
import type { SubmissionResponse } from "../../../types";
import { getApiErrorMessage } from "../../../utils/apiError";
import { getVerdictLabel } from "../../../utils/liveCodingLabels";

interface SubmissionHistoryPanelProps {
  problemId: number;
  /** Signal to refresh — increment after each new submit */
  refreshKey: number;
  /** Callback when user clicks "Load Code" on a submission */
  onLoadCode: (code: string, language: string) => void;
}

/**
 * SubmissionHistoryPanel — shows past submissions for the current problem.
 * Displayed as a tab in the left column alongside the problem description.
 */
export default function SubmissionHistoryPanel({
  problemId,
  refreshKey,
  onLoadCode,
}: SubmissionHistoryPanelProps) {
  const [submissions, setSubmissions] = useState<SubmissionResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedDetail, setExpandedDetail] = useState<SubmissionResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [refreshSequence, setRefreshSequence] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Fetch submission history
  const fetchSubmissions = () => {
    setIsLoading(true);
    setRefreshSequence((previous) => previous + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    problemService.getSubmissions(problemId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setSubmissions(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Không thể tải lịch sử bài nộp."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [problemId, refreshKey, refreshSequence]);

  // Fetch detail (with code) for a specific submission
  const handleToggleExpand = (submissionId: string) => {
    setExpandedDetail(null);
    if (expandedId === submissionId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(submissionId);
    setIsLoadingDetail(true);
  };

  useEffect(() => {
    if (!expandedId) return;
    const controller = new AbortController();
    codeExecutionService.getSubmission(expandedId, controller.signal)
      .then((detail) => {
        if (!controller.signal.aborted) setExpandedDetail(detail);
      })
      .catch(() => {
        if (!controller.signal.aborted) setExpandedDetail(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingDetail(false);
      });
    return () => controller.abort();
  }, [expandedId]);

  // Find the best submission (ACCEPTED with fastest time)
  const bestSubmission = submissions.filter((s) => s.verdict === "ACCEPTED")
    .reduce<SubmissionResponse | undefined>((best, current) =>
      !best || (current.executionTimeMs ?? Infinity) < (best.executionTimeMs ?? Infinity) ? current : best,
    undefined);

  if (isLoading) {
    return (
      <div className="sh-panel">
        <div className="sh-panel__loading">
          <div className="route-guard-loading__spinner" />
          <span>Đang tải lịch sử...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="sh-panel__empty" role="alert">
      <p>{error}</p>
      <button onClick={fetchSubmissions}>Thử lại</button>
    </div>;
  }

  if (submissions.length === 0) {
    return (
      <div className="sh-panel">
        <div className="sh-panel__empty">
          <FiClock size={28} />
          <h4>Chưa có bài nộp</h4>
          <p>Viết mã và nhấn Nộp bài để bắt đầu!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sh-panel">
      {/* Summary stats */}
      <div className="sh-panel__stats">
        <div className="sh-panel__stat">
          <span className="sh-panel__stat-num">{submissions.length}</span>
          <span className="sh-panel__stat-label">Tổng bài nộp</span>
        </div>
        <div className="sh-panel__stat">
          <span className="sh-panel__stat-num sh-panel__stat-num--pass">
            {submissions.filter((s) => s.verdict === "ACCEPTED").length}
          </span>
          <span className="sh-panel__stat-label">Đạt</span>
        </div>
        <div className="sh-panel__stat">
          <span className="sh-panel__stat-num sh-panel__stat-num--fail">
            {submissions.filter((s) => s.verdict && s.verdict !== "ACCEPTED").length}
          </span>
          <span className="sh-panel__stat-label">Chưa đạt</span>
        </div>
      </div>

      {/* Refresh button */}
      <div className="sh-panel__toolbar">
        <span className="sh-panel__toolbar-label">Lịch sử bài nộp</span>
        <button
          onClick={fetchSubmissions}
          className="sh-panel__refresh-btn"
          title="Làm mới"
          aria-label="Làm mới lịch sử"
        >
          <FiRefreshCw size={12} />
        </button>
      </div>

      {/* Submission list */}
      <div className="sh-panel__list">
        {submissions.map((sub, idx) => {
          const isBest = bestSubmission?.id === sub.id;
          const isExpanded = expandedId === sub.id;

          return (
            <div
              key={sub.id}
              className={`sh-card ${isExpanded ? "sh-card--expanded" : ""} ${
                isBest ? "sh-card--best" : ""
              }`}
            >
              {/* Card header — always visible */}
              <button
                type="button"
                className="sh-card__header"
                aria-expanded={isExpanded}
                aria-label={`Xem bài nộp ${submissions.length - idx}`}
                onClick={() => handleToggleExpand(sub.id)}
              >
                <div className="sh-card__left">
                  <span className="sh-card__index">#{submissions.length - idx}</span>
                  <span className={`sh-card__verdict ${getVerdictClass(sub.verdict)}`}>
                    {getVerdictIcon(sub.verdict)}
                    {formatVerdict(sub.verdict)}
                  </span>
                  {isBest && (
                    <span className="sh-card__best-badge" title="Bài nộp tốt nhất">
                      <FiAward size={11} /> Tốt nhất
                    </span>
                  )}
                </div>
                <div className="sh-card__right">
                  <span className="sh-card__lang">{sub.language}</span>
                  <span className="sh-card__meta">
                    {sub.testsPassed != null && sub.totalTests != null && (
                      <span>{sub.testsPassed}/{sub.totalTests}</span>
                    )}
                    {sub.executionTimeMs != null && (
                      <span>{sub.executionTimeMs}ms</span>
                    )}
                  </span>
                </div>
              </button>

              {/* Timestamp */}
              <button type="button" className="sh-card__timestamp" aria-expanded={isExpanded} aria-label={`Xem thời gian và chi tiết bài nộp ${submissions.length - idx}`} onClick={() => handleToggleExpand(sub.id)}>
                {formatDate(sub.createdAt)}
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="sh-card__detail">
                  {isLoadingDetail ? (
                    <div className="sh-card__detail-loading">
                      <div className="route-guard-loading__spinner" />
                      <span>Đang tải mã...</span>
                    </div>
                  ) : expandedDetail ? (
                    <>
                      {/* Test case results */}
                      {expandedDetail.testCaseResults && expandedDetail.testCaseResults.length > 0 && (
                        <div className="sh-card__test-results">
                          {expandedDetail.testCaseResults.map((tc, i) => (
                            <span
                              key={tc.testCaseId ?? i}
                              className={`sh-card__test-dot ${tc.passed ? "sh-card__test-dot--pass" : "sh-card__test-dot--fail"}`}
                              title={`Kiểm thử ${tc.orderIndex ?? i + 1}: ${tc.passed ? "Đạt" : "Không đạt"}`}
                            >
                              {tc.passed ? <FiCheck size={10} /> : <FiX size={10} />}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Code preview */}
                      {expandedDetail.code && (
                        <div className="sh-card__code-section">
                          <div className="sh-card__code-toolbar">
                            <span className="sh-card__code-label">
                              <FiEye size={12} /> Mã đã nộp
                            </span>
                            <div className="sh-card__code-actions">
                              <button
                                onClick={() => {
                                  if (expandedDetail.code) {
                                    navigator.clipboard.writeText(expandedDetail.code);
                                  }
                                }}
                                className="sh-card__action-btn"
                                title="Sao chép mã"
                                aria-label="Sao chép mã"
                              >
                                <FiCopy size={12} />
                              </button>
                              <button
                                onClick={() => {
                                  if (expandedDetail.code) {
                                    onLoadCode(expandedDetail.code, expandedDetail.language);
                                  }
                                }}
                                className="sh-card__action-btn sh-card__action-btn--primary"
                                title="Mở mã trong trình soạn thảo"
                              >
                                Mở mã
                              </button>
                            </div>
                          </div>
                          <pre className="sh-card__code-pre">
                            {expandedDetail.code}
                          </pre>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="sh-card__detail-error">
                      Không thể tải chi tiết bài nộp.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Helper functions ──────────────────────────────────────

function formatVerdict(verdict?: string | null): string {
  return getVerdictLabel(verdict);
}

function getVerdictClass(verdict?: string | null): string {
  if (!verdict) return "";
  switch (verdict) {
    case "ACCEPTED": return "sh-card__verdict--accepted";
    case "WRONG_ANSWER": return "sh-card__verdict--wrong";
    case "TIME_LIMIT_EXCEEDED": return "sh-card__verdict--tle";
    case "RUNTIME_ERROR": return "sh-card__verdict--re";
    case "COMPILE_ERROR": return "sh-card__verdict--ce";
    default: return "";
  }
}

function getVerdictIcon(verdict?: string | null) {
  switch (verdict) {
    case "ACCEPTED": return <FiCheck size={13} />;
    default: return <FiX size={13} />;
  }
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}
