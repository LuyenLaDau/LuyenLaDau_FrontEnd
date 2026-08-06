import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Editor, { type OnMount } from "@monaco-editor/react";
import { LIVE_CODING_CHALLENGES } from "../../mockdata/liveCodingData";
import RadarChart from "../../components/ui/RadarChart";
import {
  FiPlay,
  FiRotateCcw,
  FiSend,
  FiGlobe,
  FiZap,
  FiInfo,
  FiCheckCircle,
  FiTerminal,
  FiArrowLeft,
} from "react-icons/fi";

export default function LiveCodingSessionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Find target challenge or default to first
  const challenge = LIVE_CODING_CHALLENGES.find((c) => c.id === id) || LIVE_CODING_CHALLENGES[0];

  const [selectedLangKey, setSelectedLangKey] = useState<string>("python");
  const [activeTab, setActiveTab] = useState<"solution" | "tests">("solution");
  const [code, setCode] = useState<string>(
    challenge.languages[selectedLangKey]?.code || challenge.languages["python"]?.code || ""
  );
  const [testCode, setTestCode] = useState<string>(
    challenge.languages[selectedLangKey]?.tests || challenge.languages["python"]?.tests || ""
  );
  const [isRunning, setIsRunning] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<string | null>(null);
  const [showConsole, setShowConsole] = useState(false);

  const currentLang = challenge.languages[selectedLangKey] || challenge.languages["python"];

  // Language change handler
  const handleLanguageChange = (langKey: string) => {
    setSelectedLangKey(langKey);
    const targetLang = challenge.languages[langKey];
    if (targetLang) {
      setCode(targetLang.code);
      setTestCode(targetLang.tests);
    }
  };

  // Reset editor
  const handleReset = () => {
    if (currentLang) {
      setCode(currentLang.code);
      setTestCode(currentLang.tests);
      setConsoleOutput(null);
    }
  };

  // Run code simulation
  const handleRunCode = () => {
    setIsRunning(true);
    setShowConsole(true);
    setConsoleOutput("Executing test runner...");

    setTimeout(() => {
      setIsRunning(false);
      setConsoleOutput(
        `[SUCCESS] 15/15 test cases passed successfully.\nExecution Time: 38ms | Memory Usage: 14.2 MB\n\n- Test case 1: twoSum([2, 7, 11, 15], 9) => [0, 1] [PASSED]\n- Test case 2: twoSum([3, 2, 4], 6) => [1, 2] [PASSED]\n- Test case 3: twoSum([3, 3], 6) => [0, 1] [PASSED]`
      );
    }, 1200);
  };

  // Submit solution handler -> directs to Evaluation/Rating Page
  const handleSubmit = () => {
    navigate(`/live-coding/${challenge.id}/result`);
  };

  // Configure Monaco custom academic theme
  const handleEditorWillMount = (monaco: any) => {
    monaco.editor.defineTheme("academic-cream", {
      base: "vs",
      inherit: true,
      rules: [
        { token: "comment", foreground: "747876", fontStyle: "italic" },
        { token: "keyword", foreground: "805600", fontStyle: "bold" },
        { token: "string", foreground: "2E7D32" },
        { token: "number", foreground: "C98A2E" },
        { token: "type", foreground: "0a2812", fontStyle: "bold" },
        { token: "identifier", foreground: "1C1C1C" },
      ],
      colors: {
        "editor.background": "#fcf9f7",
        "editor.foreground": "#1c1b1b",
        "editorLineNumber.foreground": "#747876",
        "editorLineNumber.activeForeground": "#1c1b1b",
        "editor.lineHighlightBackground": "#f0edec",
        "editorCursor.foreground": "#1c1b1b",
        "editor.selectionBackground": "#ffddb0",
        "editorWidget.background": "#f0edec",
        "editorWidget.border": "#747876",
      },
    });
  };

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    monaco.editor.setTheme("academic-cream");
  };

  // Radar data format for UI RadarChart
  const radarData = challenge.skillMetrics.map((m) => ({
    subject: m.subject,
    value: m.A,
    fullMark: m.fullMark,
  }));

  return (
    <div className="live-coding-session">
      {/* Top Header Workspace Bar */}
      <header className="live-coding-session__header">
        <div className="live-coding-session__brand">
          <button
            onClick={() => navigate("/live-coding")}
            className="live-coding-session__back-btn"
            title="Back to Challenge Catalog"
          >
            <FiArrowLeft size={18} />
          </button>
          <span className="live-coding-session__logo">Luyện Là Đậu</span>
          <span className="live-coding-session__tagline">Live Coding Sandbox</span>
        </div>

        <div className="live-coding-session__header-actions">
          <button onClick={handleReset} className="live-coding-session__btn-reset">
            <FiRotateCcw size={14} />
            <span>RESET</span>
          </button>
          <button
            onClick={handleRunCode}
            disabled={isRunning}
            className="live-coding-session__btn-run"
          >
            <FiPlay size={14} />
            <span>{isRunning ? "RUNNING..." : "RUN CODE"}</span>
          </button>
          <button onClick={handleSubmit} className="live-coding-session__btn-submit">
            <FiSend size={14} />
            <span>SUBMIT SOLUTION</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout (Left Code/Problem + Right Annotations) */}
      <main className="live-coding-session__workspace">
        {/* Left Column */}
        <div className="live-coding-session__left-col">
          {/* Problem Statement Header */}
          <div className="live-coding-session__problem-header">
            <div>
              <div className="live-coding-session__title-row">
                <span className="live-coding-session__code">{challenge.code}</span>
                <h1 className="live-coding-session__title">{challenge.title}</h1>
                <span
                  className={`live-coding-session__stamp ${
                    challenge.difficulty === "EASY"
                      ? "live-coding__stamp--easy"
                      : challenge.difficulty === "MEDIUM"
                      ? "live-coding__stamp--medium"
                      : "live-coding__stamp--hard"
                  }`}
                >
                  {challenge.difficulty}
                </span>
              </div>
              <p className="live-coding-session__desc">{challenge.description}</p>
            </div>
          </div>

          {/* Editor Toolbar */}
          <div className="live-coding-session__editor-toolbar">
            <div className="live-coding-session__tabs">
              <button
                onClick={() => setActiveTab("solution")}
                className={`live-coding-session__tab ${
                  activeTab === "solution" ? "live-coding-session__tab--active" : ""
                }`}
              >
                {currentLang.filename}
              </button>
              <button
                onClick={() => setActiveTab("tests")}
                className={`live-coding-session__tab ${
                  activeTab === "tests" ? "live-coding-session__tab--active" : ""
                }`}
              >
                tests.py
              </button>
            </div>

            <div className="live-coding-session__lang-selector">
              <FiGlobe size={14} />
              <select
                value={selectedLangKey}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="live-coding-session__lang-select"
              >
                {Object.entries(challenge.languages).map(([key, lang]) => (
                  <option key={key} value={key}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Monaco Editor Container */}
          <div className="live-coding-session__editor-container">
            <Editor
              height="100%"
              language={currentLang.monacoLanguage}
              theme="academic-cream"
              value={activeTab === "solution" ? code : testCode}
              onChange={(val) => {
                if (activeTab === "solution") {
                  setCode(val || "");
                } else {
                  setTestCode(val || "");
                }
              }}
              beforeMount={handleEditorWillMount}
              onMount={handleEditorDidMount}
              options={{
                fontSize: 14,
                fontFamily: "JetBrains Mono, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: "on",
                renderLineHighlight: "all",
                padding: { top: 12, bottom: 12 },
                tabSize: 4,
                smoothScrolling: true,
              }}
            />
          </div>

          {/* Terminal / Output Console Drawer */}
          {showConsole && (
            <div className="live-coding-session__console">
              <div className="live-coding-session__console-header">
                <div className="live-coding-session__console-title">
                  <FiTerminal size={14} />
                  <span>Execution Output Console</span>
                </div>
                <button
                  onClick={() => setShowConsole(false)}
                  className="live-coding-session__console-close"
                >
                  ✕
                </button>
              </div>
              <pre className="live-coding-session__console-body">{consoleOutput}</pre>
            </div>
          )}
        </div>

        {/* Right Column: Marginalia / Real-time Evaluation */}
        <aside className="live-coding-session__right-col">
          {/* Analysis Header */}
          <div className="live-coding-session__aside-header">
            <h2>Analysis & Annotations</h2>
            <span>REAL-TIME CANDIDATE EVALUATION</span>
          </div>

          {/* Complexity Slip */}
          <div className="live-coding-session__complexity-slip">
            <div className="live-coding-session__slip-row">
              <span className="live-coding-session__slip-label">Time Complexity</span>
              <span className="live-coding-session__slip-badge">
                {challenge.complexity.time}
              </span>
            </div>
            <div className="live-coding-session__divider" />
            <p className="live-coding-session__slip-desc">{challenge.complexity.timeDesc}</p>

            <div className="live-coding-session__slip-row" style={{ marginTop: "1.25rem" }}>
              <span className="live-coding-session__slip-label">Space Complexity</span>
              <span className="live-coding-session__slip-badge">
                {challenge.complexity.space}
              </span>
            </div>
            <div className="live-coding-session__divider" />
            <p className="live-coding-session__slip-desc">{challenge.complexity.spaceDesc}</p>
          </div>

          {/* Skill Radar Chart */}
          <div className="live-coding-session__chart-section">
            <span className="live-coding-session__section-label">Skill Distribution</span>
            <div className="live-coding-session__radar-wrapper">
              <RadarChart data={radarData} height={240} size="100%" color="#8A6D1F" />
            </div>
          </div>

          {/* Floating AI Annotations */}
          <div className="live-coding-session__annotations">
            <span className="live-coding-session__section-label">AI Annotations & Insights</span>

            {challenge.aiAnnotations.map((anno, idx) => (
              <div key={idx} className="live-coding-annotation-card">
                <div className="live-coding-annotation-card__pointer" />
                <div className="live-coding-annotation-card__header">
                  {anno.type === "success" ? (
                    <FiZap className="live-coding-annotation-card__icon live-coding-annotation-card__icon--gold" />
                  ) : (
                    <FiInfo className="live-coding-annotation-card__icon" />
                  )}
                  <div>
                    <span className="live-coding-annotation-card__title">{anno.title}</span>
                    <p className="live-coding-annotation-card__text">{anno.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}
