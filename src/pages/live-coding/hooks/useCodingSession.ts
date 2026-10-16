import { useState, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { problemService } from "../../../services";
import { LANGUAGE_MAP } from "../constants/monacoTheme";
import type {
  ProblemResponse,
  SubmissionResponse,
} from "../../../types";

// ── Console output formatting ─────────────────────────────

function formatRunOutput(result: SubmissionResponse): string {
  switch (result.status) {
    case "SUCCESS":
      return [
        `[SUCCESS] Execution completed.`,
        `Execution Time: ${result.executionTimeMs}ms | Exit Code: ${result.exitCode}`,
        result.stdout ? `\n── Standard Output ──\n${result.stdout}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "COMPILE_ERROR":
      return [
        `[COMPILE ERROR] Compilation failed.`,
        result.stderr ? `\n── Compiler Output ──\n${result.stderr}` : "",
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "TIMEOUT":
      return [
        `[TIMEOUT] Execution exceeded time limit.`,
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    case "ERROR":
      return [
        `[ERROR] Execution failed.`,
        result.stderr ? `\n── Standard Error ──\n${result.stderr}` : "",
        result.errorMessage ? `\n${result.errorMessage}` : "",
      ]
        .filter(Boolean)
        .join("\n");

    default:
      return [
        `[${result.status}]`,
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

  // ── Problem data (fetched from API) ─────────────────────
  const [problem, setProblem] = useState<ProblemResponse | null>(null);
  const [isLoadingProblem, setIsLoadingProblem] = useState(true);
  const [problemError, setProblemError] = useState<string | null>(null);

  // ── Editor state ────────────────────────────────────────
  const [selectedLangKey, setSelectedLangKey] = useState("python");
  const [activeTab, setActiveTab] = useState<"solution" | "tests">("solution");
  const [code, setCode] = useState("");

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
    if (!problemId || isNaN(problemId)) {
      setProblemError("Invalid problem ID");
      setIsLoadingProblem(false);
      return;
    }

    const fetchProblem = async () => {
      setIsLoadingProblem(true);
      try {
        const data = await problemService.getProblem(problemId);
        setProblem(data);
        // Set initial code from first available language
        const langKeys = data.languages ? Object.keys(data.languages) : [];
        const defaultLang = langKeys.includes("python") ? "python" : langKeys[0] || "python";
        setSelectedLangKey(defaultLang);
        setCode(data.languages?.[defaultLang]?.code || "");

        // Set custom input from first test case
        if (data.testCases && data.testCases.length > 0) {
          setCustomInput(data.testCases[0].input);
        }
      } catch (err: any) {
        setProblemError(err.response?.data?.message || "Failed to load problem");
      } finally {
        setIsLoadingProblem(false);
      }
    };

    fetchProblem();
  }, [problemId]);

  // ── Derived values ──────────────────────────────────────
  const currentLang = problem?.languages?.[selectedLangKey];
  const testCases = problem?.testCases || [];
  const selectedTestCase = testCases[selectedTestIndex];

  // ── Handlers ────────────────────────────────────────────

  /** Switch programming language */
  const handleLanguageChange = useCallback(
    (langKey: string) => {
      setSelectedLangKey(langKey);
      const targetLang = problem?.languages?.[langKey];
      if (targetLang) {
        setCode(targetLang.code);
      }
    },
    [problem]
  );

  /** Reset code to boilerplate */
  const handleReset = useCallback(() => {
    if (currentLang) {
      setCode(currentLang.code);
      setConsoleOutput(null);
      setSubmitResult(null);
    }
  }, [currentLang]);

  /**
   * RUN — sandbox execution with custom/test-case input.
   * Does NOT judge against expected output.
   */
  const handleRunCode = useCallback(async () => {
    if (!problem) return;

    setIsRunning(true);
    setShowConsole(true);
    setActiveTab("tests");
    setConsoleOutput("Đang chạy code...");

    try {
      const backendLang = LANGUAGE_MAP[selectedLangKey] || selectedLangKey;
      const stdin = useCustomInput
        ? customInput
        : selectedTestCase?.input || "";

      const result = await problemService.runCode(problem.id, {
        language: backendLang,
        code,
        stdin,
      });

      setConsoleOutput(formatRunOutput(result));
    } catch (err: any) {
      const rawMsg = err.response?.data?.message || err.message;
      const isClean = typeof rawMsg === "string" && !rawMsg.includes("http") && !rawMsg.includes("Exception") && !rawMsg.includes("{");
      const msg = isClean ? rawMsg : "Không thể thực thi mã nguồn. Vui lòng kiểm tra lại.";
      setConsoleOutput(`[THÔNG BÁO] ${msg}`);
    } finally {
      setIsRunning(false);
    }
  }, [problem, selectedLangKey, code, useCustomInput, customInput, selectedTestCase]);

  /**
   * SUBMIT — judge code against ALL test cases.
   * Returns per-test pass/fail results + overall verdict.
   */
  const handleSubmit = useCallback(async () => {
    if (!problem) return;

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
      });

      setSubmitResult(result);

      // Build console summary
      const lines = [
        `Verdict: ${result.verdict}`,
        `Tests Passed: ${result.testsPassed}/${result.totalTests}`,
        `Total Execution Time: ${result.executionTimeMs}ms`,
      ];
      setConsoleOutput(lines.join("\n"));

      // Trigger submission history refresh
      setSubmissionRefreshKey((k) => k + 1);
    } catch (err: any) {
      const rawMsg = err.response?.data?.message || err.message;
      const isClean = typeof rawMsg === "string" && !rawMsg.includes("http") && !rawMsg.includes("Exception") && !rawMsg.includes("{");
      const msg = isClean ? rawMsg : "Nộp bài thất bại. Vui lòng thử lại.";
      setConsoleOutput(`[THÔNG BÁO] ${msg}`);
    } finally {
      setIsSubmitting(false);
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
      setCode(val || "");
    },
    []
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
        setSelectedLangKey(matchKey);
      }
      setCode(submittedCode);
    },
    [problem]
  );

  return {
    // Problem data
    problem,
    isLoadingProblem,
    problemError,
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
