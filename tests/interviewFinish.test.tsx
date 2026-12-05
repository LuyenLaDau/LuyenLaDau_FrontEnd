import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import useInterviewRoom from "../src/pages/interview/useInterviewRoom";
const { detail, stream, finish, abandon, retrySession, startSession } = vi.hoisted(() => ({ detail: vi.fn(), stream: vi.fn(), finish: vi.fn(), abandon: vi.fn(), retrySession: vi.fn(), startSession: vi.fn() }));
vi.mock("../src/services", () => ({ interviewService: { getSessionDetail: detail, streamTurn: stream, finishSession: finish, abandonSession: abandon, retrySession, startSession } }));
afterEach(() => vi.useRealTimers());
beforeEach(() => {
  sessionStorage.clear();
  detail.mockReset().mockResolvedValue({ sessionId: "session-42", personaCode: "STRICT_TECH_LEAD", personaName: "Tech Lead", targetRole: "Backend",
    status: "IN_PROGRESS", startedAt: new Date().toISOString(), deadline: new Date(Date.now() + 900000).toISOString(), durationMinutes: 15,
    messages: [{ id: 1, sender: "PERSONA", content: "Explain your project.", createdAt: new Date().toISOString() }] });
  stream.mockReset().mockRejectedValue(new Error("Connection failed before saving"));
  finish.mockReset();
  abandon.mockReset().mockResolvedValue(undefined);
  retrySession.mockReset(); startSession.mockReset();
});
it.each([{ answers: [] }, { answers: [{ id: 2, sender: "USER", content: "  hi  ", createdAt: new Date().toISOString() }] }])("closes an expired voice interview without enough answers instead of requesting impossible feedback (%j)", async ({ answers }) => {
  const original = await detail();
  detail.mockResolvedValue({ ...original, interviewMode: "voice", deadline: new Date(Date.now() - 1000).toISOString(), messages: [...original.messages, ...answers] });
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(abandon).toHaveBeenCalledExactlyOnceWith("session-42");
  expect(finish).not.toHaveBeenCalled();
  expect(sessionStorage.getItem("active_interview_session_id")).toBeNull();
  expect(result.current.errorMessage).toBe("");
});
it("uses the latest saved answers when finishing an expired voice interview", async () => {
  const original = await detail();
  const expired = { ...original, interviewMode: "voice", deadline: new Date(Date.now() - 1000).toISOString() };
  detail.mockResolvedValueOnce(expired).mockResolvedValue({ ...expired, messages: [...original.messages,
    { id: 2, sender: "USER", content: "My saved voice answer", createdAt: new Date().toISOString() }] });
  finish.mockResolvedValue({ overallScore: 80 });
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(finish).toHaveBeenCalledExactlyOnceWith("session-42");
  expect(abandon).not.toHaveBeenCalled();
});
it("automatically closes a silent voice session after its deadline", async () => {
  vi.useFakeTimers();
  const original = await detail();
  detail.mockResolvedValue({ ...original, interviewMode: "voice", deadline: new Date(Date.now() + 1000).toISOString() });
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await act(async () => { await Promise.resolve(); });
  expect(result.current.isLoading).toBe(false);
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(abandon).toHaveBeenCalledExactlyOnceWith("session-42");
  expect(finish).not.toHaveBeenCalled();
});
it("keeps an expired session retryable if closing fails", async () => {
  const original = await detail();
  detail.mockResolvedValue({ ...original, interviewMode: "voice", deadline: new Date(Date.now() - 1000).toISOString() });
  abandon.mockRejectedValueOnce(new Error("Connection lost while closing"));
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(result.current.errorMessage).toBe("Connection lost while closing");
  expect(sessionStorage.getItem("active_interview_session_id")).toBe("session-42");
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(abandon).toHaveBeenCalledTimes(2);
  expect(sessionStorage.getItem("active_interview_session_id")).toBeNull();
});
it("initializes a retry once with a new canonical session instead of resuming or overwriting the source", async () => {
  sessionStorage.setItem("active_interview_session_id", "old");
  retrySession.mockResolvedValue({ sessionId: "new", retryOfSessionId: "old", personaCode: "STRICT_TECH_LEAD", personaName: "Tech Lead", targetRole: "Backend",
    status: "IN_PROGRESS", startedAt: new Date().toISOString(), deadline: new Date(Date.now() + 900000).toISOString(), durationMinutes: 15,
    messages: [{ id: 2, sender: "PERSONA", content: "A fresh opening question", createdAt: new Date().toISOString() }] });
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={[{ pathname: "/interviews/session", state: {
    isInitializing: true, retrySourceId: "old", retryRequestId: "stable-request",
  } }]}>{children}</MemoryRouter>;
  const { result, rerender } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false)); rerender();
  expect(retrySession).toHaveBeenCalledExactlyOnceWith("old", "stable-request");
  expect(startSession).not.toHaveBeenCalled(); expect(detail).not.toHaveBeenCalled();
  expect(result.current.sessionId).toBe("new"); expect(result.current.messages[0].text).toBe("A fresh opening question");
  expect(sessionStorage.getItem("active_interview_session_id")).toBe("new");
});
it("does not grade an older transcript when the final draft failed to reach the backend", async () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  act(() => result.current.setInputResponse("My last answer must be saved before grading."));
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(stream).toHaveBeenCalledTimes(1);
  expect(finish).not.toHaveBeenCalled();
  expect(result.current.errorMessage).toContain("Câu trả lời cuối chưa được lưu");
  expect(result.current.inputResponse).toBe("My last answer must be saved before grading.");
});
it("waits for live voice persistence before grading and refuses to grade when draining fails", async () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  const stop = vi.fn().mockRejectedValue(new Error("Voice transcript has not reached the server"));
  result.current.voiceController.current = { stop };
  await act(async () => { await result.current.handleFinishInterview(); });
  expect(stop).toHaveBeenCalledTimes(1); expect(finish).not.toHaveBeenCalled();
  expect(result.current.errorMessage).toContain("Voice transcript has not reached the server");
  let drained!: () => void;
  stop.mockReturnValue(new Promise<void>(resolve => { drained = resolve; }));
  finish.mockResolvedValue({ overallScore: 80 });
  let finishing!: Promise<void>;
  act(() => { finishing = result.current.handleFinishInterview(); });
  expect(finish).not.toHaveBeenCalled();
  await act(async () => { drained(); await finishing; }); expect(finish).toHaveBeenCalledWith("session-42");
});
it("submits recognized voice through the chat stream and reads tokens before canonical completion", async () => {
  const original = await detail(); detail.mockClear(); detail.mockResolvedValue({ ...original, interviewMode: "voice" });
  let complete!: () => void;
  stream.mockImplementation(async (_id, _payload, event) => {
    event({ type: "token", content: "Question from the same chat model. " });
    await new Promise<void>(resolve => { complete = resolve; });
    event({ type: "done", full_text: "Question from the same chat model. ", phase: "normal" });
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  const output = { stop: vi.fn(), begin: vi.fn(), push: vi.fn(), settled: vi.fn() };
  result.current.voiceController.current = output;
  let turn!: Promise<boolean>;
  act(() => { turn = result.current.handleVoiceAnswer("Actual recognized words"); });
  expect(stream).toHaveBeenCalledWith("session-42", expect.objectContaining({ candidateAnswer: "Actual recognized words", clientTurnId: expect.any(String) }), expect.any(Function), expect.any(AbortSignal));
  expect(output.push).toHaveBeenCalledWith("Question from the same chat model. ");
  expect(output.settled).not.toHaveBeenCalled();
  await act(async () => { complete(); await turn; }); expect(output.settled).toHaveBeenCalledWith(true);
});
it("preserves newly spoken interruption words if the preceding AI turn fails", async () => {
  const original = await detail(); detail.mockClear(); detail.mockResolvedValue({ ...original, interviewMode: "voice" });
  let reject!: (error: Error) => void;
  stream.mockReturnValue(new Promise((_resolve, fail) => { reject = fail; }));
  const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter initialEntries={["/interviews/session?id=session-42"]}>{children}</MemoryRouter>;
  const { result } = renderHook(useInterviewRoom, { wrapper }); await waitFor(() => expect(result.current.isLoading).toBe(false));
  let turn!: Promise<boolean>;
  act(() => { turn = result.current.handleVoiceAnswer("Previous saved answer"); });
  act(() => result.current.setInputResponse("Actual new words spoken during the AI reply"));
  await act(async () => { reject(new Error("Temporary model disconnect")); await turn; });
  expect(result.current.inputResponse).toBe("Actual new words spoken during the AI reply");
});
