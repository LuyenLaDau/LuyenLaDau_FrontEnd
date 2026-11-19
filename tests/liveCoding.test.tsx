import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProblemResponse, SubmissionResponse } from "../src/types";
import useCodingSession from "../src/pages/live-coding/hooks/useCodingSession";
import LiveCodingResultPage from "../src/pages/live-coding/LiveCodingResultPage";
import SubmissionHistoryPanel from "../src/pages/live-coding/components/SubmissionHistoryPanel";

const { getProblem, getSubmissions, getSubmission, runCode, submitCode } = vi.hoisted(() => ({
  getProblem: vi.fn(), getSubmissions: vi.fn(), getSubmission: vi.fn(),
  runCode: vi.fn(), submitCode: vi.fn(),
}));

vi.mock("../src/services", () => ({
  problemService: { getProblem, getSubmissions, runCode, submitCode },
  codeExecutionService: { getSubmission },
}));

const problem: ProblemResponse = {
  id: 1, code: "#001", title: "Two Sum", difficulty: "EASY", category: "Array",
  languages: {
    python: { code: "python starter", filename: "solution.py", label: "Python", monacoLanguage: "python" },
    java: { code: "java starter", filename: "Main.java", label: "Java", monacoLanguage: "java" },
  },
  testCases: [{ id: 1, input: "2 7\n9", expectedOutput: "0 1", orderIndex: 1 }],
};

function wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter initialEntries={["/live-coding/1"]}>
    <Routes><Route path="/live-coding/:id" element={children} /></Routes>
  </MemoryRouter>;
}

beforeEach(() => {
  vi.resetAllMocks();
  getProblem.mockResolvedValue(problem);
});

describe("coding session", () => {
  it("does not attach an old submission result to another language draft", async () => {
    let finish!: (submission: SubmissionResponse) => void;
    submitCode.mockReturnValue(new Promise<SubmissionResponse>((resolve) => { finish = resolve; }));
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    act(() => { void result.current.handleSubmit(); });
    act(() => { result.current.handleLanguageChange("java"); });
    await act(async () => { finish({ id: "python-submit", language: "python", status: "SUCCESS", verdict: "ACCEPTED" }); });
    expect(result.current.selectedLangKey).toBe("java");
    expect(result.current.submitResult).toBeNull();
    expect(result.current.consoleOutput).toBeNull();
    expect(result.current.submissionRefreshKey).toBe(1);
    expect(result.current.isSubmitting).toBe(false);
  });

  it("discards a delayed Run response after the source is edited", async () => {
    let finish!: (submission: SubmissionResponse) => void;
    runCode.mockReturnValue(new Promise<SubmissionResponse>((resolve) => { finish = resolve; }));
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    act(() => { void result.current.handleRunCode(); });
    act(() => { result.current.handleEditorChange("new source"); });
    await act(async () => { finish({ id: "old-run", language: "python", status: "SUCCESS", stdout: "old output" }); });
    expect(result.current.code).toBe("new source");
    expect(result.current.consoleOutput).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("keeps a separate draft per language, including an intentionally empty draft", async () => {
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    act(() => result.current.handleEditorChange("my python solution"));
    act(() => result.current.handleLanguageChange("java"));
    expect(result.current.code).toBe("java starter");
    act(() => result.current.handleEditorChange(""));
    act(() => result.current.handleLanguageChange("python"));
    expect(result.current.code).toBe("my python solution");
    act(() => result.current.handleLanguageChange("java"));
    expect(result.current.code).toBe("");
    act(() => result.current.handleReset());
    expect(result.current.code).toBe("java starter");
    act(() => result.current.handleLanguageChange("python"));
    expect(result.current.code).toBe("my python solution");
  });

  it("loads a past submission without overwriting other language drafts", async () => {
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    act(() => result.current.handleEditorChange("python draft"));
    act(() => result.current.handleLoadCode("saved java", "java"));
    expect(result.current.code).toBe("saved java");
    act(() => result.current.handleLanguageChange("python"));
    expect(result.current.code).toBe("python draft");
  });

  it("prevents overlapping executions and cancels the request on unmount", async () => {
    submitCode.mockReturnValue(new Promise(() => {}));
    const { result, unmount } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    act(() => {
      void result.current.handleSubmit();
      void result.current.handleSubmit();
      void result.current.handleRunCode();
    });
    expect(submitCode).toHaveBeenCalledTimes(1);
    expect(runCode).not.toHaveBeenCalled();
    const signal: AbortSignal = submitCode.mock.calls[0][2];
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });

  it("passes selected test input and custom input to Run", async () => {
    runCode.mockResolvedValue({ id: "run", status: "SUCCESS", language: "python", stdout: "0 1" });
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    await act(async () => { await result.current.handleRunCode(); });
    expect(runCode.mock.calls[0][1].stdin).toBe("2 7\n9");
    act(() => {
      result.current.setUseCustomInput(true);
      result.current.setCustomInput("custom\n");
    });
    await act(async () => { await result.current.handleRunCode(); });
    expect(runCode.mock.calls[1][1].stdin).toBe("custom\n");
  });

  it.each([0, null, undefined])("formats a completed run with exit code %s without exposing missing values", async exitCode => {
    runCode.mockResolvedValue({ id: "run", status: "SUCCESS", language: "python", stdout: "Hello", executionTimeMs: 52, exitCode });
    const { result } = renderHook(useCodingSession, { wrapper });
    await waitFor(() => expect(result.current.isLoadingProblem).toBe(false));
    await act(async () => { await result.current.handleRunCode(); });
    expect(result.current.consoleOutput).toContain("Hello");
    expect(result.current.consoleOutput).toContain("52ms");
    expect(result.current.consoleOutput).not.toMatch(/undefined|null/);
    if (exitCode === 0) expect(result.current.consoleOutput).toContain("Mã thoát: 0");
    else expect(result.current.consoleOutput).not.toContain("Mã thoát:");
  });
});

describe("submission result", () => {
  const summaries: SubmissionResponse[] = [
    { id: "latest", language: "python", status: "SUCCESS", verdict: "ACCEPTED", testsPassed: 1, totalTests: 1 },
    { id: "older", language: "java", status: "SUCCESS", verdict: "WRONG_ANSWER", testsPassed: 0, totalTests: 1 },
  ];

  it("fetches full details for the latest submission and each selected history item", async () => {
    getSubmissions.mockResolvedValue(summaries);
    getSubmission.mockImplementation(async (id: string) => ({
      ...summaries.find((s) => s.id === id),
      code: id === "latest" ? "print('latest code')" : "class OlderSolution {}",
      testCaseResults: [{ testCaseId: 1, orderIndex: 1, passed: id === "latest", executionTimeMs: 8 }],
    }));
    render(<MemoryRouter initialEntries={["/live-coding/1/result"]}>
      <Routes><Route path="/live-coding/:id/result" element={<LiveCodingResultPage />} /></Routes>
    </MemoryRouter>);
    expect(await screen.findByText("print('latest code')")).toBeTruthy();
    expect(screen.getByText("Đạt (8ms)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /#2 — java/ }));
    expect(await screen.findByText("class OlderSolution {}")).toBeTruthy();
    expect(getSubmission.mock.calls.map(([id]) => id)).toEqual(["latest", "older"]);
  });

  it("labels a failed test with its actual timeout verdict", async () => {
    getSubmissions.mockResolvedValue([summaries[0]]);
    getSubmission.mockResolvedValue({ ...summaries[0], verdict: "TIME_LIMIT_EXCEEDED", testsPassed: 0,
      testCaseResults: [{ testCaseId: 1, orderIndex: 1, passed: false, verdict: "TIME_LIMIT_EXCEEDED" }] });
    render(<MemoryRouter initialEntries={["/live-coding/1/result"]}>
      <Routes><Route path="/live-coding/:id/result" element={<LiveCodingResultPage />} /></Routes>
    </MemoryRouter>);
    expect(await screen.findByText("Quá thời gian", { selector: ".live-coding-result__metric-val" })).toBeTruthy();
    expect(screen.queryByText("Sai kết quả")).toBeNull();
  });

  it("ignores stale detail responses when another history item is expanded", async () => {
    getSubmissions.mockResolvedValue(summaries);
    let resolveFirst!: (detail: SubmissionResponse) => void;
    let resolveSecond!: (detail: SubmissionResponse) => void;
    getSubmission.mockReturnValueOnce(new Promise<SubmissionResponse>((resolve) => { resolveFirst = resolve; }))
      .mockReturnValueOnce(new Promise<SubmissionResponse>((resolve) => { resolveSecond = resolve; }));
    const onLoadCode = vi.fn();
    render(<SubmissionHistoryPanel problemId={1} refreshKey={0} onLoadCode={onLoadCode} />);
    fireEvent.click(await screen.findByText("#2"));
    await waitFor(() => expect(getSubmission).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText("#1"));
    await waitFor(() => expect(getSubmission).toHaveBeenCalledTimes(2));
    expect(getSubmission.mock.calls[0][1].aborted).toBe(true);
    await act(async () => { resolveSecond({ ...summaries[1], code: "correct older code" }); });
    await act(async () => { resolveFirst({ ...summaries[0], code: "stale latest code" }); });
    expect(screen.queryByText("stale latest code")).toBeNull();
    fireEvent.click(screen.getByText("Mở mã"));
    expect(onLoadCode).toHaveBeenCalledWith("correct older code", "java");
  });
});
