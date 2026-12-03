import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TrialInterviewRoomPage, TrialInterviewResultPage } from "../src/pages/home/TrialInterviewPages";

const mocks = vi.hoisted(() => ({ session: {} as Record<string, unknown>, feedback: {} as Record<string, unknown>, submit: vi.fn() }));
vi.mock("../src/services/trialService", () => ({ trialService: {
  bootstrap: vi.fn().mockResolvedValue(undefined), status: vi.fn().mockResolvedValue({ testMode: true }),
  getInterview: vi.fn().mockImplementation(async () => mocks.session),
  getInterviewFeedback: vi.fn().mockImplementation(async () => mocks.feedback),
  submitInterviewTurn: mocks.submit,
} }));
vi.mock("recharts", () => ({ ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  RadarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="radar">{children}</div>,
  Radar: () => null, PolarGrid: () => null, PolarAngleAxis: () => null, PolarRadiusAxis: () => null, Tooltip: () => null }));
beforeEach(() => {
  HTMLElement.prototype.scrollTo = vi.fn(); sessionStorage.clear(); mocks.submit.mockReset();
  mocks.session = { sessionId: "test", status: "IN_PROGRESS", targetRole: "Backend Developer", personaName: "Engineer",
    deadline: new Date(Date.now() + 600000).toISOString(), messages: [{ id: 1, sender: "USER", content: "My saved answer", createdAt: new Date().toISOString() }] };
});
afterEach(() => vi.useRealTimers());
function open(result = false) {
  return render(<MemoryRouter initialEntries={[`/try-interview/${result ? "result" : "session"}/test`]}><Routes>
    <Route path="/try-interview/session/:id" element={<TrialInterviewRoomPage />} />
    <Route path="/try-interview/result/:id" element={<TrialInterviewResultPage />} />
  </Routes></MemoryRouter>);
}
it("counts down, preserves the draft and stops submissions at the deadline", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  mocks.session.deadline = new Date(Date.now() + 2000).toISOString();
  open(); await screen.findByRole("heading", { name: "Backend Developer" });
  expect(screen.getByRole("timer").textContent).toContain("00:02");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Draft still being written" } });
  await act(async () => { vi.advanceTimersByTime(3000); });
  expect(screen.getByRole("timer").textContent).toContain("00:00");
  expect(screen.getAllByText(/Đã hết thời gian phỏng vấn/).length).toBeGreaterThan(0);
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Draft still being written");
  expect((screen.getByRole("button", { name: /Gửi câu trả lời/ }) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole("button", { name: "Xem đánh giá" }) as HTMLButtonElement).disabled).toBe(false);
  expect(mocks.submit).not.toHaveBeenCalled();
});
it("shows expiry immediately when reopening an expired session", async () => {
  mocks.session.deadline = new Date(Date.now() - 60000).toISOString(); open();
  await screen.findByRole("heading", { name: "Backend Developer" });
  expect(screen.getByRole("timer").textContent).toContain("00:00");
  expect((screen.getByRole("button", { name: /Gửi câu trả lời/ }) as HTMLButtonElement).disabled).toBe(true);
});
it("restores the answer and explains a server-side closed-session rejection", async () => {
  mocks.submit.mockRejectedValue({ isAxiosError: true, response: { status: 409, data: { code: 3003 } } });
  open(); await screen.findByRole("heading", { name: "Backend Developer" });
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "An answer not accepted by the server" } });
  fireEvent.click(screen.getByRole("button", { name: /Gửi câu trả lời/ }));
  await screen.findByText("Phiên phỏng vấn đã kết thúc hoặc hết giờ. Bạn có thể xem đánh giá các câu đã trả lời.");
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("An answer not accepted by the server");
  expect((screen.getByRole("button", { name: /Gửi câu trả lời/ }) as HTMLButtonElement).disabled).toBe(true);
});
it("renders the actual feedback, skills and radar without filling missing scores", async () => {
  mocks.feedback = { overallScore: 72, overallRating: "KHÁ", summaryComment: "Tư duy rõ ràng.",
    strengths: "Giải thích transaction tốt.\nTrình bày mạch lạc.", weaknesses: "Cần làm rõ retry.", recommendations: "Luyện xử lý lỗi.",
    technicalScore: 80, communicationScore: 75, problemSolvingScore: 65, systemDesignScore: 60, confidenceScore: 70 };
  sessionStorage.setItem("trial-interview-upgrade-shown:test", "1"); open(true);
  await screen.findByText("Giải thích transaction tốt.");
  expect(screen.getByText("Cần làm rõ retry.")).toBeTruthy(); expect(screen.getByText("Luyện xử lý lỗi.")).toBeTruthy();
  expect(screen.getByTestId("radar")).toBeTruthy(); expect(screen.getByText("Chưa có điểm")).toBeTruthy();
  await waitFor(() => expect(screen.getByText("Tư duy rõ ràng.")).toBeTruthy());
});
