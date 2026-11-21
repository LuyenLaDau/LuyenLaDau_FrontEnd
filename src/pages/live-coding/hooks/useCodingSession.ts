import { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { problemService } from "../../../services";
import { LANGUAGE_MAP } from "../constants/monacoTheme";
import { getApiErrorMessage } from "../../../utils/apiError";
import { getVerdictLabel } from "../../../utils/liveCodingLabels";
import type {
  ProblemResponse,
  SubmissionResponse,
} from "../../../types";

// ── Console output formatting ─────────────────────────────

function formatRunOutput(result: SubmissionResponse): string {
  switch (result.status) {
    case "SUCCESS":
      return [
        `[THÀNH CÔNG] Đã chạy xong chương trình.`,
        [
          result.executionTimeMs != null ? `Thời gian chạy: ${result.executionTimeMs}ms` : "",
          result.exitCode != null ? `Mã thoát: ${result.exitCode}` : "",
        ].filter(Boolean).join(" | "),
        result.stdout ? `\n── Đầu ra chuẩn ──\n${result.stdout}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "COMPILE_ERROR":
      return [
        `[LỖI BIÊN DỊCH] Không thể biên dịch chương trình.`,
        result.stderr ? `\n── Thông báo biên dịch ──\n${result.stderr}` : "",
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "TIMEOUT":
      return [
        `[QUÁ THỜI GIAN] Chương trình vượt quá thời gian cho phép.`,
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "ERROR":
      return [
        `[LỖI] Không thể chạy chương trình.`,
        result.stderr ? `\n── Thông báo lỗi ──\n${result.stderr}` : "",
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    default:
      return [
        `[${getVerdictLabel(result.status)}]`,
        result.stdout ? `\n${result.stdout}` : "",
        result.stderr ? `\n${result.stderr}` : "",
      ]
        .filter(Boolean)
        .join("\n");
  }
}

/**
 * Custom hook encapsulating all state & handlers for the LiveCodingSessionPage.
 * Now uses real backend API instead of mock data.
 */
export default function useCodingSession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const problemId = Number(id);
  const validProblemId = Number.isSafeInteger(problemId) && problemId > 0;
  const executionRequest = useRef<AbortController | null>(null);
  const editorVersion = useRef(0);

  // ── Problem data (fetched from API) ─────────────────────
  const [problem, setProblem] = useState<ProblemResponse | null>(null);
  const [isLoadingProblem, setIsLoadingProblem] = useState(true);
  const [problemError, setProblemError] = useState<string | null>(null);

  // ── Editor state ────────────────────────────────────────
  const [selectedLangKey, setSelectedLangKey] = useState("python");
  const [activeTab, setActiveTab] = useState<"solution" | "tests">("solution");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // ── Left panel tab state (Description / Submissions) ───
  const [leftPanelTab, setLeftPanelTab] = useState<"description" | "submissions">("description");
  const [submissionRefreshKey, setSubmissionRefreshKey] = useState(0);

  // ── Test cases state ────────────────────────────────────
  const [selectedTestIndex, setSelectedTestIndex] = useState(0);
  const [customInput, setCustomInput] = useState("");
  const [useCustomInput, setUseCustomInput] = useState(false);

  // ── Console / Run state ─────────────────────────────────
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<string | null>(null);
  const [showConsole, setShowConsole] = useState(false);

  // ── Submit result state ─────────────────────────────────
  const [submitResult, setSubmitResult] = useState<SubmissionResponse | null>(null);

  // ── Fetch problem from API ──────────────────────────────
  useEffect(() => {
    if (!validProblemId) return;
    const controller = new AbortController();

    const fetchProblem = async () => {
      try {
        const data = await problemService.getProblem(problemId, controller.signal);
        if (controller.signal.aborted) return;
        setProblem(data);
        setProblemError(null);
        // Set initial code from first available language
        const langKeys = data.languages ? Object.keys(data.languages) : [];
        const defaultLang = langKeys.includes("python") ? "python" : langKeys[0] || "python";
        setSelectedLangKey(defaultLang);
        setDrafts({});

        // Set custom input from first test case
        if (data.testCases && data.testCases.length > 0) {
          setCustomInput(data.testCases[0].input);
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted) {
          setProblemError(getApiErrorMessage(err, "Failed to load problem"));
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingProblem(false);
      }
    };

    fetchProblem();
    return () => controller.abort();
  }, [problemId, validProblemId]);

  useEffect(() => () => {
    executionRequest.current?.abort();
  }, []);

  // ── Derived values ──────────────────────────────────────
  const currentLang = problem?.languages?.[selectedLangKey];
  const code = drafts[selectedLangKey] ?? currentLang?.code ?? "";
  const testCases = problem?.testCases || [];
  const selectedTestCase = testCases[selectedTestIndex];

  // ── Handlers ────────────────────────────────────────────

  /** Switch programming language */
  const handleLanguageChange = useCallback(
    (langKey: string) => {
      if (problem?.languages?.[langKey]) {
        editorVersion.current++;
        setSelectedLangKey(langKey);
        setSubmitResult(null);
        setConsoleOutput(null);
      }
    },
    [problem]
  );

  /** Reset code to boilerplate */
  const handleReset = useCallback(() => {
    if (currentLang) {
      editorVersion.current++;
      setDrafts((previous) => ({ ...previous, [selectedLangKey]: currentLang.code }));
      setConsoleOutput(null);
      setSubmitResult(null);
    }
  }, [currentLang, selectedLangKey]);

  /**
   * RUN — sandbox execution with custom/test-case input.
   * Does NOT judge against expected output.
   */
  const handleRunCode = useCallback(async () => {
    if (!problem || problem.status === "ARCHIVED" || executionRequest.current) return;
    const version = editorVersion.current;
    const controller = new AbortController();
    executionRequest.current = controller;

    setIsRunning(true);
    setShowConsole(true);
    setActiveTab("tests");
    setConsoleOutput("Đang chạy chương trình...");
    setSubmitResult(null);

    try {
      const backendLang = LANGUAGE_MAP[selectedLangKey] || selectedLangKey;
      const stdin = useCustomInput
        ? customInput
        : selectedTestCase?.input || "";

      const result = await problemService.runCode(problem.id, {
        language: backendLang,
        code,
        stdin,
      }, controller.signal);

      if (!controller.signal.aborted && editorVersion.current === version) setConsoleOutput(formatRunOutput(result));
    } catch (err: unknown) {
      if (!controller.signal.aborted && editorVersion.current === version) {
        const fallback = "Không thể thực thi mã nguồn. Vui lòng kiểm tra lại.";
        const rawMsg = getApiErrorMessage(err, fallback);
        const isClean = rawMsg.trim().length > 0 && !rawMsg.includes("http") && !rawMsg.includes("Exception") && !rawMsg.includes("{");
        setConsoleOutput(`[THÔNG BÁO] ${isClean ? rawMsg : fallback}`);
      }
    } finally {
      executionRequest.current = null;
      if (!controller.signal.aborted) setIsRunning(false);
    }
  }, [problem, selectedLangKey, code, useCustomInput, customInput, selectedTestCase]);

  /**
   * SUBMIT — judge code against ALL test cases.
   * Returns per-test pass/fail results + overall verdict.
   */
  const handleSubmit = useCallback(async () => {
    if (!problem || problem.status === "ARCHIVED" || executionRequest.current) return;
    const version = editorVersion.current;
    const controller = new AbortController();
    executionRequest.current = controller;

    setIsSubmitting(true);
    setShowConsole(true);
    setActiveTab("tests");
    setConsoleOutput("Đang chấm bài...");
    setSubmitResult(null);

    try {
      const backendLang = LANGUAGE_MAP[selectedLangKey] || selectedLangKey;

      const result = await problemService.submitCode(problem.id, {
        language: backendLang,
        code,
      }, controller.signal);
      if (controller.signal.aborted) return;
      // The saved submission still belongs in history if the editor has changed.
      setSubmissionRefreshKey((k) => k + 1);
      if (editorVersion.current !== version) return;

      setSubmitResult(result);

      // Build console summary
      const lines = [
        `Kết quả: ${getVerdictLabel(result.verdict)}`,
        `Kiểm thử đạt: ${result.testsPassed}/${result.totalTests}`,
        `Tổng thời gian chạy: ${result.executionTimeMs}ms`,
      ];
      setConsoleOutput(lines.join("\n"));
    } catch (err: unknown) {
      if (!controller.signal.aborted && editorVersion.current === version) {
        const fallback = "Nộp bài thất bại. Vui lòng thử lại.";
        const rawMsg = getApiErrorMessage(err, fallback);
        const isClean = rawMsg.trim().length > 0 && !rawMsg.includes("http") && !rawMsg.includes("Exception") && !rawMsg.includes("{");
        setConsoleOutput(`[THÔNG BÁO] ${isClean ? rawMsg : fallback}`);
      }
    } finally {
      executionRequest.current = null;
      if (!controller.signal.aborted) setIsSubmitting(false);
    }
  }, [problem, selectedLangKey, code]);

  const handleBack = useCallback(() => {
    navigate("/live-coding");
  }, [navigate]);

  const closeConsole = useCallback(() => {
    setShowConsole(false);
  }, []);

  const handleEditorChange = useCallback(
    (val: string | undefined) => {
      editorVersion.current++;
      setDrafts((previous) => ({ ...previous, [selectedLangKey]: val ?? "" }));
      setSubmitResult(null);
      setConsoleOutput(null);
    },
    [selectedLangKey]
  );

  /**
   * Load code from a past submission into the editor.
   * Finds the matching language key and switches to it.
   */
  const handleLoadCode = useCallback(
    (submittedCode: string, language: string) => {
      // Find matching language key from problem languages
      const langKeys = problem?.languages ? Object.keys(problem.languages) : [];
      const matchKey = langKeys.find((k) => {
        const mapped = LANGUAGE_MAP[k] || k;
        return mapped === language || k === language;
      });

      if (matchKey) {
        editorVersion.current++;
        setSelectedLangKey(matchKey);
        setDrafts((previous) => ({ ...previous, [matchKey]: submittedCode }));
        setSubmitResult(null);
        setConsoleOutput(null);
      }
    },
    [problem]
  );

  return {
    // Problem data
    problem,
    isLoadingProblem: validProblemId && isLoadingProblem,
    problemError: validProblemId ? problemError : "Mã bài tập không hợp lệ.",
    problemId,
    // Editor
    selectedLangKey,
    activeTab,
    setActiveTab,
    code,
    editorValue: code,
    currentLang,
    // Left panel tabs (Description / Submissions)
    leftPanelTab,
    setLeftPanelTab,
    submissionRefreshKey,
    // Test cases
    testCases,
    selectedTestIndex,
    setSelectedTestIndex,
    selectedTestCase,
    customInput,
    setCustomInput,
    useCustomInput,
    setUseCustomInput,
    // Console / execution
    isRunning,
    isSubmitting,
    consoleOutput,
    showConsole,
    // Submit result
    submitResult,
    // Handlers
    handleLanguageChange,
    handleReset,
    handleRunCode,
    handleSubmit,
    handleBack,
    handleEditorChange,
    handleLoadCode,
    closeConsole,
  };
}
