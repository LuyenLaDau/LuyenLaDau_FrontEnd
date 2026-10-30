import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { problemService, codeExecutionService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import type { ProblemResponse, SubmissionResponse } from "../../types";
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

  if (validProblemId && !error && (isLoading || (selectedSubmissionId && selectedSubmission?.id !== selectedSubmissionId))) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
        <p className="route-guard-loading__text">Đang tải kết quả...</p>
      </div>
    );
  }

  if (!validProblemId || error || !problem) {
    return (
      <div className="live-coding-session__error">
        <h2>⚠️ Lỗi</h2>
        <p>{!validProblemId ? "Invalid problem ID" : error || "Không tìm thấy bài tập."}</p>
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
          <button onClick={() => navigate("/live-coding")} className="live-coding-result__back-btn">
            <FiArrowLeft size={16} />
            <span>Back to Challenges</span>
          </button>
          <span className="live-coding-result__ref">
            [ SUBMISSION HISTORY — {problem.code} ]
          </span>
        </div>

        <div className="live-coding-result__title-row">
          <div>
            <h1 className="live-coding-result__title">
              {problem.code} — {problem.title}
            </h1>
            <p className="live-coding-result__subtitle">
              {problem.category} • {problem.difficulty}
              {sub && ` • Last submitted: ${formatDate(sub.createdAt)}`}
            </p>
          </div>
          <div className="live-coding-result__actions">
            <button
              onClick={() => navigate(`/live-coding/${problem.id}`)}
              className="live-coding-result__btn-secondary"
            >
              <FiRotateCcw size={14} />
              <span>RE-TRY SESSION</span>
            </button>
          </div>
        </div>
      </header>

      {/* No submissions state */}
      {!sub ? (
        <div className="live-coding-result__card" style={{ textAlign: "center", padding: "3rem" }}>
          <FiCode size={36} style={{ color: "#787776", marginBottom: "1rem" }} />
          <h2 className="live-coding-result__card-title" style={{ borderBottom: "none" }}>
            No Submissions Yet
          </h2>
          <p style={{ fontFamily: "var(--font-body)", color: "#434846" }}>
            You haven't submitted any code for this problem yet.
          </p>
          <button
            onClick={() => navigate(`/live-coding/${problem.id}`)}
            className="live-coding-card__btn-start"
            style={{ marginTop: "1rem" }}
          >
            Start Coding →
          </button>
        </div>
      ) : (
        <>
          {/* Verdict Banner */}
          <div className="live-coding-result__banner">
            <div className="live-coding-result__score-circle">
              <span className="live-coding-result__score-num">
                {sub.testsPassed ?? 0}
              </span>
              <span className="live-coding-result__score-unit">
                / {sub.totalTests ?? 0}
              </span>
            </div>

            <div className="live-coding-result__banner-details">
              <div
                className="live-coding-result__status-stamp"
                style={{
                  color: getVerdictColor(sub.verdict),
                  borderColor: getVerdictColor(sub.verdict),
                  background: getVerdictBg(sub.verdict),
                }}
              >
                {getVerdictIcon(sub.verdict)}
                <span>VERDICT: {formatVerdict(sub.verdict)}</span>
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
                  <span className="live-coding-result__stat-lbl">Total Execution Time</span>
                </div>
              </div>
              <div className="live-coding-result__quick-stat">
                <FiZap className="live-coding-result__stat-icon" />
                <div>
                  <span className="live-coding-result__stat-val">
                    {sub.testsPassed ?? 0} / {sub.totalTests ?? 0}
                  </span>
                  <span className="live-coding-result__stat-lbl">Test Cases Passed</span>
                </div>
              </div>
              <div className="live-coding-result__quick-stat">
                <FiCode className="live-coding-result__stat-icon" />
                <div>
                  <span className="live-coding-result__stat-val">{sub.language}</span>
                  <span className="live-coding-result__stat-lbl">Language</span>
                </div>
              </div>
            </div>
          </div>

          {/* Grid: Test Results + Code */}
          <div className="live-coding-result__grid">
            {/* Left: Per-test results */}
            <div className="live-coding-result__col">
              <div className="live-coding-result__card">
                <h2 className="live-coding-result__card-title">Test Case Results</h2>
                {sub.testCaseResults && sub.testCaseResults.length > 0 ? (
                  sub.testCaseResults.map((tc, idx) => (
                    <div key={tc.testCaseId ?? idx} className="live-coding-result__metric-row">
                      <span className="live-coding-result__metric-lbl">
                        {tc.passed ? "✅" : "❌"} Case {tc.orderIndex ?? idx + 1}
                      </span>
                      <span
                        className="live-coding-result__metric-val"
                        style={{
                          color: tc.passed ? "#2E7D32" : "#c62828",
                          borderColor: tc.passed ? "#2E7D32" : "#c62828",
                        }}
                      >
                        {tc.passed
                          ? `Passed${tc.executionTimeMs != null ? ` (${tc.executionTimeMs}ms)` : ""}`
                          : tc.errorMessage || "Wrong Answer"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p style={{ fontFamily: "var(--font-body)", color: "#787776", fontSize: "0.875rem" }}>
                    No detailed test case results available.
                  </p>
                )}
              </div>

              {/* Submission History */}
              {submissions.length > 1 && (
                <div className="live-coding-result__card">
                  <h2 className="live-coding-result__card-title">Submission History</h2>
                  {submissions.map((s, idx) => (
                    <div
                      key={s.id}
                      className="live-coding-result__metric-row"
                      style={{
                        cursor: "pointer",
                        background: s.id === sub.id ? "rgba(138, 109, 31, 0.06)" : undefined,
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
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Submitted Code */}
            <div className="live-coding-result__col">
              <div className="live-coding-result__card">
                <h2 className="live-coding-result__card-title">Submitted Code</h2>
                <div className="live-coding-result__code-snippet">
                  <pre>{sub.code || "(no code available)"}</pre>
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
  if (!verdict) return "—";
  switch (verdict) {
    case "ACCEPTED": return "Accepted";
    case "WRONG_ANSWER": return "Wrong Answer";
    case "TIME_LIMIT_EXCEEDED": return "Time Limit Exceeded";
    case "RUNTIME_ERROR": return "Runtime Error";
    case "COMPILE_ERROR": return "Compile Error";
    case "SYSTEM_ERROR": return "System Error";
    default: return verdict;
  }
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
      return `All ${t} test cases passed. Your solution is correct!`;
    case "WRONG_ANSWER":
      return `${p} out of ${t} test cases passed. Your solution produced incorrect output on some cases.`;
    case "TIME_LIMIT_EXCEEDED":
      return `Your solution exceeded the time limit. Consider optimizing your algorithm.`;
    case "RUNTIME_ERROR":
      return `Your code encountered a runtime error. Check for edge cases and potential exceptions.`;
    case "COMPILE_ERROR":
      return `Your code failed to compile. Check for syntax errors.`;
    default:
      return `${p} out of ${t} test cases passed.`;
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
