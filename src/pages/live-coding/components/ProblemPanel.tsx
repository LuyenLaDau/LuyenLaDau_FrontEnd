import type { ProblemResponse } from "../../../types";

interface ProblemPanelProps {
  problem: ProblemResponse;
}

export default function ProblemPanel({ problem }: ProblemPanelProps) {
  return (
    <div className="live-coding-session__problem-panel">
      <div className="live-coding-session__problem-scroll">
        {/* Description */}
        <div className="live-coding-session__problem-section">
          <h3 className="live-coding-session__problem-heading">Description</h3>
          <div className="live-coding-session__problem-text">
            {problem.description?.split("\n").map((line, i) => (
              <p key={i}>{line || "\u00A0"}</p>
            ))}
          </div>
        </div>

        {/* Examples */}
        {problem.examples && problem.examples.length > 0 && (
          <div className="live-coding-session__problem-section">
            <h3 className="live-coding-session__problem-heading">Examples</h3>
            {problem.examples.map((ex, i) => (
              <div key={i} className="live-coding-session__example">
                <div className="live-coding-session__example-label">Example {i + 1}:</div>
                <div className="live-coding-session__example-block">
                  <div>
                    <strong>Input:</strong> <code>{ex.input}</code>
                  </div>
                  <div>
                    <strong>Output:</strong> <code>{ex.output}</code>
                  </div>
                  {ex.explanation && (
                    <div className="live-coding-session__example-explain">
                      <strong>Explanation:</strong> {ex.explanation}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Constraints */}
        {problem.constraints && problem.constraints.length > 0 && (
          <div className="live-coding-session__problem-section">
            <h3 className="live-coding-session__problem-heading">Constraints</h3>
            <ul className="live-coding-session__constraints-list">
              {problem.constraints.map((c, i) => (
                <li key={i}><code>{c}</code></li>
              ))}
            </ul>
          </div>
        )}

        {/* Meta */}
        <div className="live-coding-session__problem-meta">
          {problem.acceptedRate && <span>Acceptance: {problem.acceptedRate}</span>}
          {problem.timeLimitDisplay && <span>Time: {problem.timeLimitDisplay}</span>}
        </div>
      </div>
    </div>
  );
}
