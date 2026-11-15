import { beforeEach, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import useInterviewRoom from "../src/pages/interview/useInterviewRoom";
import type { createSpeechInput } from "../src/utils/speechInput";

const harness = vi.hoisted(() => ({
  args: null as Parameters<typeof createSpeechInput> | null,
  drain: vi.fn(), stream: vi.fn(),
}));
vi.mock("../src/utils/speechInput", () => ({ createSpeechInput: (...args: Parameters<typeof createSpeechInput>) => {
  harness.args = args;
  return { start: vi.fn(), stop: vi.fn(), abort: vi.fn(), stopAndWait: harness.drain };
} }));
vi.mock("../src/services", () => ({ interviewService: {
  getSessionDetail: vi.fn(async () => ({ sessionId: "stt-session", status: "IN_PROGRESS", language: "vi",
    deadline: new Date(Date.now() + 900000).toISOString(), startedAt: new Date().toISOString(), durationMinutes: 15,
    messages: [{ id: 1, sender: "PERSONA", content: "Question", createdAt: new Date().toISOString() }] })),
  streamTurn: harness.stream,
} }));
const wrapper = ({ children }: { children: React.ReactNode }) =>
  <MemoryRouter initialEntries={["/interviews/session?id=stt-session"]}>{children}</MemoryRouter>;
beforeEach(() => {
  sessionStorage.clear(); harness.args = null; harness.drain.mockReset().mockResolvedValue(undefined);
  harness.stream.mockReset().mockResolvedValue(undefined);
});
it("waits for final transcription before submitting the canonical text turn", async () => {
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  act(() => result.current.handleToggleMic());
  let complete!: () => void;
  harness.drain.mockReturnValue(new Promise<void>(resolve => { complete = resolve; }));
  let submit!: Promise<void>;
  act(() => { submit = result.current.handleSubmitResponse(); });
  expect(harness.stream).not.toHaveBeenCalled();
  await act(async () => { harness.args![1]("PhoWhisper final words"); complete(); await submit; });
  expect(harness.stream).toHaveBeenCalledWith("stt-session", expect.objectContaining({ candidateAnswer: "PhoWhisper final words" }),
    expect.any(Function), expect.any(AbortSignal));
});
it("allows keyboard submission after STT reports failure", async () => {
  const { result } = renderHook(useInterviewRoom, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  act(() => result.current.handleToggleMic());
  harness.drain.mockRejectedValue(new Error("Failed recorder must be discarded"));
  act(() => { harness.args![3]("PhoWhisper unavailable"); result.current.setInputResponse("My typed answer"); });
  await act(async () => { await result.current.handleSubmitResponse(); });
  expect(harness.drain).not.toHaveBeenCalled();
  expect(harness.stream).toHaveBeenCalledWith("stt-session", expect.objectContaining({ candidateAnswer: "My typed answer" }),
    expect.any(Function), expect.any(AbortSignal));
});
