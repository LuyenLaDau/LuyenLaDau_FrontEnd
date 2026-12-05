import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import useInterviewRoom from "../src/pages/interview/useInterviewRoom";
import LiveVoiceSession from "../src/pages/interview/LiveVoiceSession";
import type { VoiceConversationOptions } from "../src/utils/voiceConversation";

const harness = vi.hoisted(() => ({ options: null as VoiceConversationOptions | null }));
vi.mock("../src/services", () => ({ interviewService: {
  getSessionDetail: vi.fn().mockImplementation(async () => ({ sessionId: "voice-feedback", personaCode: "STRICT_TECH_LEAD", personaName: "Tech Lead", targetRole: "Backend",
    status: "IN_PROGRESS", interviewMode: "voice", language: "vi", strictMode: false,
    startedAt: new Date().toISOString(), deadline: new Date(Date.now() + 900000).toISOString(), durationMinutes: 15,
    messages: [{ id: 1, sender: "PERSONA", content: "Bạn hãy giới thiệu dự án.", createdAt: new Date().toISOString() }] })),
} }));
vi.mock("../src/utils/voiceConversation", () => ({ VoiceConversation: class {
  constructor(options: VoiceConversationOptions) { harness.options = options; }
  start() { harness.options!.onActive(true); harness.options!.onListening(true); }
  async stop() { harness.options!.onActive(false); harness.options!.onListening(false); }
  async setMuted(value: boolean) { harness.options!.onListening(!value); }
  dispose() {}
} }));
vi.mock("../src/utils/personaSpeech", () => ({ PersonaSpeech: class {} }));

function Room() { return <LiveVoiceSession room={useInterviewRoom()} />; }
beforeEach(() => { sessionStorage.clear(); harness.options = null; });

it("shows live speech, confirmed phrases and actual microphone feedback without opening a hidden panel", async () => {
  render(<MemoryRouter initialEntries={["/interviews/session?id=voice-feedback"]}><Room /></MemoryRouter>);
  const start = screen.getByRole("button", { name: "Bắt đầu / tiếp tục trò chuyện" });
  await waitFor(() => expect(start.hasAttribute("disabled")).toBe(false)); fireEvent.click(start);
  expect(within(screen.getByRole("region", { name: "Câu hỏi hiện tại" })).getByText("Bạn hãy giới thiệu dự án.")).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  const transcript = screen.getByRole("region", { name: "Lời nói chuyển thành văn bản" });
  act(() => { harness.options!.onInputLevel?.(0.6); harness.options!.onInputActivity?.(true); });
  expect(screen.getByText("Bạn đang nói")).toBeTruthy();
  expect(screen.getByRole("meter", { name: "Âm lượng micro" }).getAttribute("aria-valuenow")).toBe("60");
  expect(screen.getByText("Đã nhận âm thanh, đang chuyển thành chữ…")).toBeTruthy();
  act(() => { harness.options!.onInterim("Tôi đã xây dựng"); });
  expect(within(transcript).getByText("Tôi đã xây dựng")).toBeTruthy();
  act(() => { harness.options!.setDraft("Tôi đã xây dựng hệ thống kho."); harness.options!.onInterim(""); });
  expect(within(transcript).getByText("Tôi đã xây dựng hệ thống kho.")).toBeTruthy();
  act(() => { harness.options!.onInterim("Và tôi phụ trách API"); });
  expect(transcript.textContent).toContain("Tôi đã xây dựng hệ thống kho. Và tôi phụ trách API");
  fireEvent.click(screen.getByRole("button", { name: "Tắt micro" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Bật micro" })).toBeTruthy());
  expect(screen.queryByText("Bạn đang nói")).toBeNull();
  expect(screen.getByRole("meter", { name: "Âm lượng micro" }).getAttribute("aria-valuenow")).toBe("0");
  expect(within(transcript).getByText("Tôi đã xây dựng hệ thống kho.")).toBeTruthy();
});
