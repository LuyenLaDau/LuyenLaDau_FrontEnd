import { FiArrowLeft, FiRefreshCw, FiPlay, FiSend } from "react-icons/fi";
import { getDifficultyLabel } from "../../../utils/liveCodingLabels";

interface SessionHeaderProps {
  title: string;
  difficulty: string;
  isRunning: boolean;
  archived?: boolean;
  onBack: () => void;
  onReset: () => void;
  onRunCode: () => void;
  onSubmit: () => void;
}

export default function SessionHeader({
  title,
  difficulty,
  isRunning,
  archived = false,
  onBack,
  onReset,
  onRunCode,
  onSubmit,
}: SessionHeaderProps) {
  const diffClass =
    difficulty === "EASY"
      ? "live-coding__stamp--easy"
      : difficulty === "MEDIUM"
      ? "live-coding__stamp--medium"
      : "live-coding__stamp--hard";

  return (
    <header className="live-coding-session__header">
      <div className="live-coding-session__header-left">
        <button onClick={onBack} className="live-coding-session__btn-back" title="Quay lại danh sách" aria-label="Quay lại danh sách">
          <FiArrowLeft size={18} />
        </button>
        <span className={`live-coding-card__stamp ${diffClass}`}>{getDifficultyLabel(difficulty)}</span>
        <h1 className="live-coding-session__title">{title}</h1>
      </div>

      <div className="live-coding-session__header-right">
        <button
          onClick={onReset}
          className="live-coding-session__btn-secondary"
          disabled={isRunning || archived}
          title="Khôi phục mã ban đầu"
        >
          <FiRefreshCw size={14} />
          <span>Đặt lại mã</span>
        </button>
        <button
          onClick={onRunCode}
          className="live-coding-session__btn-run"
          disabled={isRunning || archived}
        >
          <FiPlay size={14} />
          <span>{isRunning ? "Đang chạy..." : "Chạy thử"}</span>
        </button>
        <button
          onClick={onSubmit}
          className="live-coding-session__btn-submit"
          disabled={isRunning || archived}
        >
          <FiSend size={14} />
          <span>Nộp bài</span>
        </button>
      </div>
    </header>
  );
}
