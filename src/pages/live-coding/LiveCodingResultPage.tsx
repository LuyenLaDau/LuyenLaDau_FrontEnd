import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { LIVE_CODING_CHALLENGES } from "../../mockdata/liveCodingData";
import RadarChart from "../../components/ui/RadarChart";
import {
  FiCheckCircle,
  FiAward,
  FiClock,
  FiZap,
  FiCpu,
  FiArrowLeft,
  FiRotateCcw,
  FiDownload,
  FiFileText,
  FiThumbsUp,
} from "react-icons/fi";

export default function LiveCodingResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const challenge = LIVE_CODING_CHALLENGES.find((c) => c.id === id) || LIVE_CODING_CHALLENGES[0];
  const evalData = challenge.evaluationSample;

  const radarData = challenge.skillMetrics.map((m) => ({
    subject: m.subject,
    value: m.A,
    fullMark: m.fullMark,
  }));

  return (
    <div className="live-coding-result">
      {/* Header */}
      <header className="live-coding-result__header">
        <div className="live-coding-result__header-top">
          <button onClick={() => navigate("/live-coding")} className="live-coding-result__back-btn">
            <FiArrowLeft size={16} />
            <span>Back to Challenges</span>
          </button>
          <span className="live-coding-result__ref">[ EVALUATION REPORT #{challenge.id} ]</span>
        </div>

        <div className="live-coding-result__title-row">
          <div>
            <h1 className="live-coding-result__title">Candidate Evaluation: {evalData.candidateName}</h1>
            <p className="live-coding-result__subtitle">
              Challenge: <strong>{challenge.title} ({challenge.code})</strong> • Role: {evalData.role}
            </p>
          </div>
          <div className="live-coding-result__actions">
            <button
              onClick={() => navigate(`/live-coding/${challenge.id}`)}
              className="live-coding-result__btn-secondary"
            >
              <FiRotateCcw size={14} />
              <span>RE-TRY SESSION</span>
            </button>
            <button
              onClick={() => alert("Candidate evaluation report exported successfully!")}
              className="live-coding-result__btn-primary"
            >
              <FiDownload size={14} />
              <span>EXPORT PDF REPORT</span>
            </button>
          </div>
        </div>
      </header>

      {/* Overview Score Banner */}
      <div className="live-coding-result__banner">
        <div className="live-coding-result__score-circle">
          <span className="live-coding-result__score-num">{evalData.overallScore}</span>
          <span className="live-coding-result__score-unit">/ 100</span>
        </div>

        <div className="live-coding-result__banner-details">
          <div className="live-coding-result__status-stamp">
            <FiCheckCircle size={20} />
            <span>VERDICT: {evalData.status}</span>
          </div>
          <p className="live-coding-result__summary">{evalData.feedbackSummary}</p>
        </div>

        <div className="live-coding-result__quick-stats">
          <div className="live-coding-result__quick-stat">
            <FiClock className="live-coding-result__stat-icon" />
            <div>
              <span className="live-coding-result__stat-val">{evalData.timeTaken}</span>
              <span className="live-coding-result__stat-lbl">Time Elapsed (Cap: {evalData.totalTime})</span>
            </div>
          </div>
          <div className="live-coding-result__quick-stat">
            <FiZap className="live-coding-result__stat-icon" />
            <div>
              <span className="live-coding-result__stat-val">
                {evalData.testCasesPassed} / {evalData.totalTestCases}
              </span>
              <span className="live-coding-result__stat-lbl">Test Cases Passed</span>
            </div>
          </div>
          <div className="live-coding-result__quick-stat">
            <FiCpu className="live-coding-result__stat-icon" />
            <div>
              <span className="live-coding-result__stat-val">{evalData.efficiencyRating}</span>
              <span className="live-coding-result__stat-lbl">Algorithmic Efficiency</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Breakdown Grid */}
      <div className="live-coding-result__grid">
        {/* Left Column: Skill Matrix & Analysis */}
        <div className="live-coding-result__col">
          {/* Skill Radar */}
          <div className="live-coding-result__card">
            <h2 className="live-coding-result__card-title">Technical Skill Competency Matrix</h2>
            <div className="live-coding-result__chart-container">
              <RadarChart data={radarData} height={280} size="100%" color="#8A6D1F" />
            </div>
          </div>

          {/* Strengths & Improvements */}
          <div className="live-coding-result__card">
            <h2 className="live-coding-result__card-title">Evaluator Notes & Feedback</h2>

            <div className="live-coding-result__feedback-block">
              <span className="live-coding-result__feedback-title text-success">
                <FiThumbsUp size={14} /> Key Strengths
              </span>
              <ul className="live-coding-result__list">
                {evalData.strengths.map((str, i) => (
                  <li key={i}>{str}</li>
                ))}
              </ul>
            </div>

            <div className="live-coding-result__feedback-block" style={{ marginTop: "1rem" }}>
              <span className="live-coding-result__feedback-title text-gold">
                <FiFileText size={14} /> Recommended Growth Areas
              </span>
              <ul className="live-coding-result__list">
                {evalData.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Column: Code Quality & Submission Detail */}
        <div className="live-coding-result__col">
          <div className="live-coding-result__card">
            <h2 className="live-coding-result__card-title">Code Quality & Metrics</h2>

            <div className="live-coding-result__metric-row">
              <span className="live-coding-result__metric-lbl">Overall Code Quality</span>
              <span className="live-coding-result__metric-val">{evalData.codeQualityRating}</span>
            </div>
            <div className="live-coding-result__metric-row">
              <span className="live-coding-result__metric-lbl">Readability & PEP8 / BEM</span>
              <span className="live-coding-result__metric-val">{evalData.cleanlinessRating}</span>
            </div>
            <div className="live-coding-result__metric-row">
              <span className="live-coding-result__metric-lbl">Time Complexity Bound</span>
              <span className="live-coding-result__metric-val">{challenge.complexity.time}</span>
            </div>
            <div className="live-coding-result__metric-row">
              <span className="live-coding-result__metric-lbl">Space Complexity Bound</span>
              <span className="live-coding-result__metric-val">{challenge.complexity.space}</span>
            </div>
          </div>

          <div className="live-coding-result__card">
            <h2 className="live-coding-result__card-title">Candidate Submitted Code</h2>
            <div className="live-coding-result__code-snippet">
              <pre>{challenge.languages.python?.code}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
