import { FiCheck, FiX, FiTerminal, FiChevronDown } from "react-icons/fi";
import type { TestCaseItem, SubmissionResponse } from "../../../types";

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
                Case {idx + 1}
              </button>
            );
          })}
          <button
            onClick={() => onToggleCustomInput(true)}
            className={`tc-panel__tab ${useCustomInput ? "tc-panel__tab--active" : ""}`}
          >
            Custom
          </button>
        </div>

        {showConsole && (
          <button onClick={onCloseConsole} className="tc-panel__console-toggle" title="Toggle console">
            <FiChevronDown size={14} />
          </button>
        )}
      </div>

      {/* ── Submit Result Banner ── */}
      {submitResult && submitResult.verdict && (
        <div className={`tc-panel__verdict tc-panel__verdict--${submitResult.verdict.toLowerCase()}`}>
          <span className="tc-panel__verdict-label">{formatVerdict(submitResult.verdict)}</span>
          <span className="tc-panel__verdict-stats">
            {submitResult.testsPassed}/{submitResult.totalTests} test cases passed
            {submitResult.executionTimeMs != null && ` · ${submitResult.executionTimeMs}ms`}
          </span>
        </div>
      )}

      {/* ── Test Case Detail / Custom Input ── */}
      <div className="tc-panel__content">
        {useCustomInput ? (
          <div className="tc-panel__custom-input">
            <label className="tc-panel__label">Custom Input (stdin):</label>
            <textarea
              className="tc-panel__textarea"
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              placeholder="Enter your custom input here..."
              rows={4}
            />
          </div>
        ) : selectedTC ? (
          <div className="tc-panel__test-detail">
            <div className="tc-panel__field">
              <label className="tc-panel__label">Input:</label>
              <pre className="tc-panel__pre">{selectedTC.input}</pre>
            </div>
            <div className="tc-panel__field">
              <label className="tc-panel__label">Expected Output:</label>
              <pre className="tc-panel__pre">{selectedTC.expectedOutput}</pre>
            </div>
            {/* Show actual output if we have a submit result for this test case */}
            {verdictResults.length > 0 && (() => {
              const result = verdictResults.find((r) => r.testCaseId === selectedTC.id);
              if (!result) return null;
              return (
                <div className="tc-panel__field">
                  <label className="tc-panel__label">
                    Actual Output:
                    <span className={`tc-panel__badge ${result.passed ? "tc-panel__badge--pass" : "tc-panel__badge--fail"}`}>
                      {result.passed ? "✅ Passed" : "❌ Wrong Answer"}
                    </span>
                  </label>
                  <pre className={`tc-panel__pre ${result.passed ? "tc-panel__pre--pass" : "tc-panel__pre--fail"}`}>
                    {result.actualOutput || "(empty)"}
                  </pre>
                  {result.errorMessage && (
                    <pre className="tc-panel__pre tc-panel__pre--fail">{result.errorMessage}</pre>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="tc-panel__empty">No test cases available.</div>
        )}
      </div>

      {/* ── Console Output ── */}
      {showConsole && consoleOutput && (
        <div className="tc-panel__console">
          <div className="tc-panel__console-header">
            <FiTerminal size={14} />
            <span>Console</span>
            {(isRunning || isSubmitting) && (
              <span className="tc-panel__console-loading">⏳</span>
            )}
          </div>
          <pre className="tc-panel__console-output">{consoleOutput}</pre>
        </div>
      )}
    </div>
  );
}

function formatVerdict(verdict: string): string {
  switch (verdict) {
    case "ACCEPTED": return "✅ Accepted";
    case "WRONG_ANSWER": return "❌ Wrong Answer";
    case "TIME_LIMIT_EXCEEDED": return "⏰ Time Limit Exceeded";
    case "RUNTIME_ERROR": return "💥 Runtime Error";
    case "COMPILE_ERROR": return "🔧 Compile Error";
    case "SYSTEM_ERROR": return "⚠️ System Error";
    default: return verdict;
  }
}
