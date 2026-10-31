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
          <h3 className="live-coding-session__problem-heading">Đề bài</h3>
          <div className="live-coding-session__problem-text">
            {problem.description?.split("\n").map((line, i) => (
              <p key={i}>{line || "\u00A0"}</p>
            ))}
          </div>
        </div>

        {/* Examples */}
        {problem.examples && problem.examples.length > 0 && (
          <div className="live-coding-session__problem-section">
            <h3 className="live-coding-session__problem-heading">Ví dụ</h3>
            {problem.examples.map((ex, i) => (
              <div key={i} className="live-coding-session__example">
                <div className="live-coding-session__example-label">Ví dụ {i + 1}:</div>
                <div className="live-coding-session__example-block">
                  <div>
                    <strong>Đầu vào:</strong> <code>{ex.input}</code>
                  </div>
                  <div>
                    <strong>Đầu ra:</strong> <code>{ex.output}</code>
                  </div>
                  {ex.explanation && (
                    <div className="live-coding-session__example-explain">
                      <strong>Giải thích:</strong> {ex.explanation}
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
            <h3 className="live-coding-session__problem-heading">Ràng buộc</h3>
            <ul className="live-coding-session__constraints-list">
              {problem.constraints.map((c, i) => (
                <li key={i}><code>{c}</code></li>
              ))}
            </ul>
          </div>
        )}

        {/* Meta */}
        <div className="live-coding-session__problem-meta">
          {problem.acceptedRate && <span>Tỷ lệ đạt: {problem.acceptedRate}</span>}
          {problem.timeLimitDisplay && <span>Thời gian: {problem.timeLimitDisplay}</span>}
        </div>
      </div>
    </div>
  );
}
