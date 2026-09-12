import { FiArrowLeft, FiRefreshCw, FiPlay, FiSend } from "react-icons/fi";

interface SessionHeaderProps {
  title: string;
  difficulty: string;
  isRunning: boolean;
  onBack: () => void;
  onReset: () => void;
  onRunCode: () => void;
  onSubmit: () => void;
}

export default function SessionHeader({
  title,
  difficulty,
  isRunning,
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
        <button onClick={onBack} className="live-coding-session__btn-back" title="Back">
          <FiArrowLeft size={18} />
        </button>
        <span className={`live-coding-card__stamp ${diffClass}`}>{difficulty}</span>
        <h1 className="live-coding-session__title">{title}</h1>
      </div>

      <div className="live-coding-session__header-right">
        <button
          onClick={onReset}
          className="live-coding-session__btn-secondary"
          disabled={isRunning}
          title="Reset code"
        >
          <FiRefreshCw size={14} />
          <span>Reset</span>
        </button>
        <button
          onClick={onRunCode}
          className="live-coding-session__btn-run"
          disabled={isRunning}
        >
          <FiPlay size={14} />
          <span>{isRunning ? "Đang chạy..." : "Run"}</span>
        </button>
        <button
          onClick={onSubmit}
          className="live-coding-session__btn-submit"
          disabled={isRunning}
        >
          <FiSend size={14} />
          <span>Submit</span>
        </button>
      </div>
    </header>
  );
}
