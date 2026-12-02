import CodingSplitPane from "./CodingSplitPane";
import { FiCheck, FiX, FiTerminal, FiChevronDown } from "react-icons/fi";
import type { TestCaseItem, SubmissionResponse } from "../../../types";
import { getVerdictLabel } from "../../../utils/liveCodingLabels";

interface TestCasesPanelProps {
  testCases: TestCaseItem[];
  selectedTestIndex: number;
  onSelectTest: (index: number) => void;
  customInput: string;
  onCustomInputChange: (val: string) => void;
  useCustomInput: boolean;
  onToggleCustomInput: (val: boolean) => void;
  submitResult: SubmissionResponse | null;
  consoleOutput: string | null;
  showConsole: boolean;
  onCloseConsole: () => void;
  isRunning: boolean;
  isSubmitting: boolean;
}

export default function TestCasesPanel({
  testCases,
  selectedTestIndex,
  onSelectTest,
  customInput,
  onCustomInputChange,
  useCustomInput,
  onToggleCustomInput,
  submitResult,
  consoleOutput,
  showConsole,
  onCloseConsole,
  isRunning,
  isSubmitting,
}: TestCasesPanelProps) {
  const selectedTC = testCases[selectedTestIndex];
  const verdictResults = submitResult?.testCaseResults || [];

  return (
    <div className="tc-panel">
      <CodingSplitPane direction="vertical" label="Kiểm thử và kết quả chạy" initialSize={60}
        disabled={!showConsole || !consoleOutput} first={<>
      {/* ── Tab bar: Test Case tabs + Console toggle ── */}
      <div className="tc-panel__tabs-bar">
        <div className="tc-panel__tabs">
          {testCases.map((tc, idx) => {
            // Find result for this test case from submit
            const result = verdictResults.find((r) => r.testCaseId === tc.id);
            const isPassed = result?.passed;
            const hasFailed = result && !result.passed;

            return (
              <button
                key={tc.id}
                onClick={() => { onSelectTest(idx); onToggleCustomInput(false); }}
                className={`tc-panel__tab ${
                  selectedTestIndex === idx && !useCustomInput ? "tc-panel__tab--active" : ""
                } ${isPassed ? "tc-panel__tab--passed" : ""} ${hasFailed ? "tc-panel__tab--failed" : ""}`}
              >
                {result && (
                  <span className="tc-panel__tab-icon">
                    {isPassed ? <FiCheck size={12} /> : <FiX size={12} />}
                  </span>
                )}
                Kiểm thử {idx + 1}
              </button>
            );
          })}
          <button
            onClick={() => onToggleCustomInput(true)}
            className={`tc-panel__tab ${useCustomInput ? "tc-panel__tab--active" : ""}`}
          >
            Tùy chỉnh
          </button>
        </div>

        {showConsole && (
          <button onClick={onCloseConsole} className="tc-panel__console-toggle" title="Ẩn kết quả chạy" aria-label="Ẩn kết quả chạy">
            <FiChevronDown size={14} />
          </button>
        )}
      </div>

      {/* ── Submit Result Banner ── */}
      {submitResult && submitResult.verdict && (
        <div className={`tc-panel__verdict tc-panel__verdict--${submitResult.verdict.toLowerCase()}`}>
          <span className="tc-panel__verdict-label">{formatVerdict(submitResult.verdict)}</span>
          <span className="tc-panel__verdict-stats">
            Đạt {submitResult.testsPassed}/{submitResult.totalTests} kiểm thử
            {submitResult.executionTimeMs != null && ` · ${submitResult.executionTimeMs}ms`}
          </span>
        </div>
      )}

      {/* ── Test Case Detail / Custom Input ── */}
      <div className="tc-panel__content">
        {useCustomInput ? (
          <div className="tc-panel__custom-input">
            <label className="tc-panel__label" htmlFor="coding-custom-input">Đầu vào tùy chỉnh (stdin):</label>
            <textarea
              id="coding-custom-input"
              className="tc-panel__textarea"
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              placeholder="Nhập dữ liệu đầu vào..."
              rows={4}
            />
          </div>
        ) : selectedTC ? (
          <div className="tc-panel__test-detail">
            <div className="tc-panel__field">
              <label className="tc-panel__label">Đầu vào:</label>
              <pre className="tc-panel__pre">{selectedTC.input}</pre>
            </div>
            <div className="tc-panel__field">
              <label className="tc-panel__label">Đầu ra mong đợi:</label>
              <pre className="tc-panel__pre">{selectedTC.expectedOutput}</pre>
            </div>
            {/* Show actual output if we have a submit result for this test case */}
            {verdictResults.length > 0 && (() => {
              const result = verdictResults.find((r) => r.testCaseId === selectedTC.id);
              if (!result) return null;
              return (
                <div className="tc-panel__field">
                  <label className="tc-panel__label">
                    Đầu ra thực tế:
                    <span className={`tc-panel__badge ${result.passed ? "tc-panel__badge--pass" : "tc-panel__badge--fail"}`}>
                      {result.passed ? "✅ Đạt" : `❌ ${result.verdict ? getVerdictLabel(result.verdict) : "Không đạt"}`}
                    </span>
                  </label>
                  <pre className={`tc-panel__pre ${result.passed ? "tc-panel__pre--pass" : "tc-panel__pre--fail"}`}>
                    {result.actualOutput || "(trống)"}
                  </pre>
                  {result.errorMessage && (
                    <pre className="tc-panel__pre tc-panel__pre--fail">{result.errorMessage}</pre>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="tc-panel__empty">Chưa có dữ liệu kiểm thử.</div>
        )}
      </div>

      </>} second={<>
      {/* ── Console Output ── */}
      {showConsole && consoleOutput && (
        <div className="tc-panel__console">
          <div className="tc-panel__console-header">
            <FiTerminal size={14} />
            <span>Kết quả chạy</span>
            {(isRunning || isSubmitting) && (
              <span className="tc-panel__console-loading">⏳</span>
            )}
          </div>
          <pre className="tc-panel__console-output">{consoleOutput}</pre>
        </div>
      )}
      </>} />
    </div>
  );
}

function formatVerdict(verdict: string): string {
  switch (verdict) {
    case "ACCEPTED": return "✅ Đạt";
    case "WRONG_ANSWER": return "❌ Sai kết quả";
    case "TIME_LIMIT_EXCEEDED": return "⏰ Quá thời gian";
    case "RUNTIME_ERROR": return "💥 Lỗi khi chạy";
    case "COMPILE_ERROR": return "🔧 Lỗi biên dịch";
    case "SYSTEM_ERROR": return "⚠️ Lỗi hệ thống";
    default: return verdict;
  }
}
