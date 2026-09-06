import { useState, useEffect, useCallback } from "react";
import { FiClock, FiCheck, FiX, FiEye, FiCopy, FiRefreshCw, FiAward } from "react-icons/fi";
import { problemService, codeExecutionService } from "../../../services";
import type { SubmissionResponse } from "../../../types";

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

  // Fetch submission history
  const fetchSubmissions = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await problemService.getSubmissions(problemId);
      setSubmissions(data);
    } catch (err) {
      console.error("Failed to fetch submissions:", err);
      setSubmissions([]);
    } finally {
      setIsLoading(false);
    }
  }, [problemId]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions, refreshKey]);

  // Fetch detail (with code) for a specific submission
  const handleToggleExpand = async (submissionId: string) => {
    if (expandedId === submissionId) {
      setExpandedId(null);
      setExpandedDetail(null);
      return;
    }

    setExpandedId(submissionId);
    setIsLoadingDetail(true);
    try {
      const detail = await codeExecutionService.getSubmission(submissionId);
      setExpandedDetail(detail);
    } catch (err) {
      console.error("Failed to fetch submission detail:", err);
      setExpandedDetail(null);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Find the best submission (ACCEPTED with fastest time)
  const bestSubmission = submissions.find((s) => s.verdict === "ACCEPTED");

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

  if (submissions.length === 0) {
    return (
      <div className="sh-panel">
        <div className="sh-panel__empty">
          <FiClock size={28} />
          <h4>Chưa có bài nộp</h4>
          <p>Viết code và nhấn Submit để bắt đầu!</p>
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
          <span className="sh-panel__stat-label">Accepted</span>
        </div>
        <div className="sh-panel__stat">
          <span className="sh-panel__stat-num sh-panel__stat-num--fail">
            {submissions.filter((s) => s.verdict && s.verdict !== "ACCEPTED").length}
          </span>
          <span className="sh-panel__stat-label">Failed</span>
        </div>
      </div>

      {/* Refresh button */}
      <div className="sh-panel__toolbar">
        <span className="sh-panel__toolbar-label">Lịch sử bài nộp</span>
        <button
          onClick={fetchSubmissions}
          className="sh-panel__refresh-btn"
          title="Refresh"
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
              <div
                className="sh-card__header"
                onClick={() => handleToggleExpand(sub.id)}
              >
                <div className="sh-card__left">
                  <span className="sh-card__index">#{submissions.length - idx}</span>
                  <span className={`sh-card__verdict ${getVerdictClass(sub.verdict)}`}>
                    {getVerdictIcon(sub.verdict)}
                    {formatVerdict(sub.verdict)}
                  </span>
                  {isBest && (
                    <span className="sh-card__best-badge" title="Best submission">
                      <FiAward size={11} /> Best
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
              </div>

              {/* Timestamp */}
              <div className="sh-card__timestamp" onClick={() => handleToggleExpand(sub.id)}>
                {formatDate(sub.createdAt)}
              </div>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="sh-card__detail">
                  {isLoadingDetail ? (
                    <div className="sh-card__detail-loading">
                      <div className="route-guard-loading__spinner" />
                      <span>Đang tải code...</span>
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
                              title={`Case ${tc.orderIndex ?? i + 1}: ${tc.passed ? "Passed" : "Failed"}`}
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
                              <FiEye size={12} /> Submitted Code
                            </span>
                            <div className="sh-card__code-actions">
                              <button
                                onClick={() => {
                                  if (expandedDetail.code) {
                                    navigator.clipboard.writeText(expandedDetail.code);
                                  }
                                }}
                                className="sh-card__action-btn"
                                title="Copy code"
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
                                title="Load code into editor"
                              >
                                Load Code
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
  if (!verdict) return "Pending";
  switch (verdict) {
    case "ACCEPTED": return "Accepted";
    case "WRONG_ANSWER": return "Wrong Answer";
    case "TIME_LIMIT_EXCEEDED": return "TLE";
    case "RUNTIME_ERROR": return "Runtime Error";
    case "COMPILE_ERROR": return "Compile Error";
    case "SYSTEM_ERROR": return "System Error";
    default: return verdict;
  }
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
