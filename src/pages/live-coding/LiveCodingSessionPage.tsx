import CodingSplitPane from "./components/CodingSplitPane";
import useCodingSession from "./hooks/useCodingSession";
import SessionHeader from "./components/SessionHeader";
import ProblemPanel from "./components/ProblemPanel";
import CodeEditor from "./components/CodeEditor";
import TestCasesPanel from "./components/TestCasesPanel";
import SubmissionHistoryPanel from "./components/SubmissionHistoryPanel";
import { FiFileText, FiClock } from "react-icons/fi";
import { useParams } from "react-router-dom";
import "./LiveCodingSessionPage.css";

export default function LiveCodingSessionPage() {
  const { id } = useParams();
  return <CodingSession key={id} />;
}

function CodingSession() {
  const {
    problem,
    isLoadingProblem,
    problemError,
    problemId,
    selectedLangKey,
    activeTab,
    setActiveTab,
    editorValue,
    currentLang,
    isRunning,
    isSubmitting,
    consoleOutput,
    showConsole,
    submitResult,
    testCases,
    selectedTestIndex,
    setSelectedTestIndex,
    customInput,
    setCustomInput,
    useCustomInput,
    setUseCustomInput,
    leftPanelTab,
    setLeftPanelTab,
    submissionRefreshKey,
    handleLanguageChange,
    handleReset,
    handleRunCode,
    handleSubmit,
    handleBack,
    handleEditorChange,
    handleLoadCode,
    closeConsole,
  } = useCodingSession();

  // ── Loading / Error states ──────────────────────────────
  if (isLoadingProblem) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
        <p className="route-guard-loading__text">Đang tải bài tập...</p>
      </div>
    );
  }

  if (problemError || !problem) {
    return (
      <div className="live-coding-session__error">
        <h2>⚠️ Lỗi</h2>
        <p>{problemError || "Không tìm thấy bài tập."}</p>
        <button onClick={handleBack} className="live-coding-card__btn-start">
          ← Quay lại danh sách
        </button>
      </div>
    );
  }

  return (
    <div className="live-coding-session">
      <SessionHeader
        title={`${problem.code} ${problem.title}`}
        difficulty={problem.difficulty}
        isRunning={isRunning || isSubmitting}
        archived={problem.status === "ARCHIVED"}
        onBack={handleBack}
        onReset={handleReset}
        onRunCode={handleRunCode}
        onSubmit={handleSubmit}
      />
      {problem.status === "ARCHIVED" && <p role="status" style={{ padding: "12px 24px", color: "#755b17", background: "#f4edcf" }}>Bài không còn được phát hành. Bạn vẫn xem được nội dung và lịch sử bài làm, nhưng không thể chạy hoặc nộp lượt mới.</p>}
      <main className="live-coding-session__workspace">
        <CodingSplitPane direction="horizontal" label="Đề bài và trình soạn thảo" initialSize={38} first={
        <>
        <div className="live-coding-session__left-col">
          {/* Left panel tab bar */}
          <div className="lp-tabs">
            <button
              onClick={() => setLeftPanelTab("description")}
              className={`lp-tabs__btn ${leftPanelTab === "description" ? "lp-tabs__btn--active" : ""}`}
            >
              <FiFileText size={13} />
              <span>Đề bài</span>
            </button>
            <button
              onClick={() => setLeftPanelTab("submissions")}
              className={`lp-tabs__btn ${leftPanelTab === "submissions" ? "lp-tabs__btn--active" : ""}`}
            >
              <FiClock size={13} />
              <span>Lịch sử bài nộp</span>
            </button>
          </div>

          {/* Tab content */}
          {leftPanelTab === "description" ? (
            <ProblemPanel problem={problem} />
          ) : (
            <SubmissionHistoryPanel
              problemId={problemId}
              refreshKey={submissionRefreshKey}
              onLoadCode={handleLoadCode}
            />
          )}
        </div>

        </>} second={
        <div className="live-coding-session__center-col">
          <CodingSplitPane direction="vertical" label="Trình soạn thảo và kiểm thử" initialSize={62} first={
          <>
          <CodeEditor
            languages={problem.languages || {}}
            selectedLangKey={selectedLangKey}
            activeTab={activeTab}
            editorValue={editorValue}
            currentLangFilename={currentLang?.filename || "solution.py"}
            monacoLanguage={currentLang?.monacoLanguage || "python"}
            onTabChange={setActiveTab}
            onLanguageChange={handleLanguageChange}
            onEditorChange={handleEditorChange}
          />

          </>} second={
          <TestCasesPanel
            testCases={testCases}
            selectedTestIndex={selectedTestIndex}
            onSelectTest={setSelectedTestIndex}
            customInput={customInput}
            onCustomInputChange={setCustomInput}
            useCustomInput={useCustomInput}
            onToggleCustomInput={setUseCustomInput}
            submitResult={submitResult}
            consoleOutput={consoleOutput}
            showConsole={showConsole}
            onCloseConsole={closeConsole}
            isRunning={isRunning}
            isSubmitting={isSubmitting}
          />
          } />
        </div>
        } />
      </main>
    </div>
  );
}
