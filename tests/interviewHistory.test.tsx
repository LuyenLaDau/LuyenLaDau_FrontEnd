import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import InterviewHistoryPage from "../src/pages/interview/InterviewHistoryPage";
import InterviewAttemptPage from "../src/pages/interview/InterviewAttemptPage";
import InterviewComparison from "../src/pages/interview/InterviewComparison";
import type { InterviewFeedbackResponse } from "../src/types/interview.types";
const { attempts, detail, feedback } = vi.hoisted(() => ({ attempts: vi.fn(), detail: vi.fn(), feedback: vi.fn() }));
vi.mock("../src/services", () => ({ interviewService: { getAttemptGroups: attempts, getSessionDetail: detail, getSessionFeedback: feedback } }));
vi.mock("../src/components", () => ({
  StrictPolicyModal: ({ isOpen, onProceedToCalibration }: { isOpen: boolean; onProceedToCalibration: () => void }) => isOpen ? <button onClick={onProceedToCalibration}>Đồng ý kiểm tra camera</button> : null,
  CameraCalibrationModal: ({ isOpen, onStartInterview }: { isOpen: boolean; onStartInterview: () => void }) => isOpen ? <button onClick={onStartInterview}>Camera sẵn sàng</button> : null,
}));
const source = { sessionId: "old", targetRole: "Backend", personaName: "Tech Lead", status: "COMPLETED", seniorityLevel: "SENIOR",
  durationMinutes: 30, language: "en", strictMode: false, startedAt: "2026-10-30T10:00:00Z", retryOfSessionId: null,
  messages: [{ id: 1, sender: "USER", content: "My previous saved answer" }] };
function Location() { const location = useLocation(); return <output data-testid="location">{location.pathname}:{JSON.stringify(location.state)}</output>; }
beforeEach(() => {
  attempts.mockReset().mockImplementation(async page => ({ content: [{ original: { ...source, sessionId: `attempt-${page}`, targetRole: `Backend ${page}`, overallScore: 0 }, retries: [], lastPracticedAt: source.startedAt }], totalElements: 13, totalPages: 2 }));
  detail.mockReset().mockResolvedValue(source); feedback.mockReset();
});
it("paginates persistent attempts and preserves zero score and individual result/retry links", async () => {
  render(<MemoryRouter><InterviewHistoryPage /></MemoryRouter>);
  await screen.findByText("Backend 0");
  expect(screen.getByText("0")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Luyện lại" }).getAttribute("href")).toBe("/interviews/retry?id=attempt-0");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("Backend 1");
  expect(attempts.mock.calls.at(-1)?.slice(0, 2)).toEqual([1, 12]);
  fireEvent.change(screen.getByLabelText("Số mục mỗi trang"), { target: { value: "24" } });
  await waitFor(() => expect(attempts.mock.calls.at(-1)?.slice(0, 2)).toEqual([0, 24]));
});
it("distinguishes failed history from empty and supports retry", async () => {
  attempts.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
  render(<MemoryRouter><InterviewHistoryPage /></MemoryRouter>);
  await screen.findByRole("alert"); expect(screen.queryByText("Chưa có phiên phỏng vấn")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Thử tải lại" })); await screen.findByText("Chưa có phiên phỏng vấn");
});
it("collapses all retries below the original and keeps each attempt's result, transcript and continuation separate", async () => {
  attempts.mockResolvedValue({ content: [
    { original: { ...source, overallScore: 0 }, retries: [
      { ...source, sessionId: "retry-1", retryOfSessionId: "old", overallScore: 70 },
      { ...source, sessionId: "retry-2", retryOfSessionId: "retry-1", overallScore: null, status: "ABANDONED" },
      { ...source, sessionId: "retry-3", retryOfSessionId: "retry-2", overallScore: null, status: "IN_PROGRESS" },
    ], lastPracticedAt: source.startedAt },
    { original: { ...source, sessionId: "independent", overallScore: 65 }, retries: [], lastPracticedAt: source.startedAt },
  ], totalElements: 2, totalPages: 1 });
  render(<MemoryRouter><InterviewHistoryPage /></MemoryRouter>);
  const toggle = await screen.findByRole("button", { name: /Xem 3 lần luyện lại/ });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(toggle.textContent).toContain("1 lần chưa hoàn thành");
  expect(screen.getAllByText("Phiên đầu tiên")).toHaveLength(2);
  expect(screen.queryByText("Luyện lại lần 1")).toBeNull();
  expect(screen.getAllByRole("link", { name: "Xem kết quả" })).toHaveLength(2);
  fireEvent.click(toggle);
  const retries = screen.getByRole("region", { name: "Các lần luyện lại của Backend" });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(within(retries).getByText("Luyện lại lần 1")).toBeTruthy();
  expect(within(retries).getByText("Luyện lại lần 3")).toBeTruthy();
  expect(within(retries).getByRole("link", { name: "Kết quả & so sánh" }).getAttribute("href")).toBe("/interviews/evaluation?id=retry-1");
  expect(within(retries).getAllByRole("link", { name: "Xem hội thoại" }).map(link => link.getAttribute("href"))).toEqual(["/interviews/review?id=retry-1", "/interviews/review?id=retry-2"]);
  expect(within(retries).getByRole("link", { name: "Tiếp tục / kết thúc" }).getAttribute("href")).toBe("/interviews/session?id=retry-3");
  expect(within(retries).getAllByRole("link", { name: "Xem phiên đã chọn để luyện lại" })[1].getAttribute("href")).toBe("/interviews/review?id=retry-1");
  expect(screen.getByText("0")).toBeTruthy();
  fireEvent.click(toggle); expect(screen.queryByText("Luyện lại lần 1")).toBeNull();
});
it("opens a fresh retry with only source and request IDs, without posting or mutating the source on preview", async () => {
  render(<MemoryRouter initialEntries={["/interviews/retry?id=old"]}><InterviewAttemptPage mode="retry" /><Location /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "Bắt đầu luyện lại" }));
  const location = screen.getByTestId("location").textContent;
  expect(location).toContain("/interviews/session"); expect(location).toContain('"retrySourceId":"old"'); expect(location).toContain('"retryRequestId":');
  expect(location).not.toContain("My previous saved answer"); expect(location).not.toContain("startPayload");
  expect(detail).toHaveBeenCalledWith("old");
});
it("requires camera calibration again for a strict retry", async () => {
  detail.mockResolvedValue({ ...source, strictMode: true });
  render(<MemoryRouter initialEntries={["/interviews/retry?id=old"]}><InterviewAttemptPage mode="retry" /><Location /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "Bắt đầu luyện lại" }));
  expect(screen.getByTestId("location").textContent).toContain("/interviews/retry");
  fireEvent.click(screen.getByText("Đồng ý kiểm tra camera"));
  expect(screen.getByTestId("location").textContent).toContain("/interviews/retry");
  fireEvent.click(screen.getByText("Camera sẵn sàng")); expect(screen.getByTestId("location").textContent).toContain("/interviews/session");
});
it("does not retry an ongoing source and can review abandoned transcripts", async () => {
  detail.mockResolvedValue({ ...source, status: "IN_PROGRESS" });
  const view = render(<MemoryRouter initialEntries={["/interviews/retry?id=old"]}><InterviewAttemptPage mode="retry" /></MemoryRouter>);
  await screen.findByRole("link", { name: "Quay lại phiên hiện tại" }); expect(screen.queryByRole("button", { name: "Bắt đầu luyện lại" })).toBeNull();
  view.unmount(); detail.mockResolvedValue({ ...source, status: "ABANDONED" });
  render(<MemoryRouter initialEntries={["/interviews/review?id=old"]}><InterviewAttemptPage mode="review" /></MemoryRouter>);
  await screen.findByText("My previous saved answer"); expect(screen.queryByRole("link", { name: "Xem kết quả" })).toBeNull();
});
it("compares actual scores including zero, decreases and missing dimensions without invented values", async () => {
  feedback.mockResolvedValue({ overallScore: 60, technicalScore: 0, communicationScore: 80 });
  render(<MemoryRouter><InterviewComparison previousId="old" feedback={{ overallScore: 75, technicalScore: 20, communicationScore: 70 } as InterviewFeedbackResponse} /></MemoryRouter>);
  const table = await screen.findByRole("table");
  expect(within(table).getByText("+15 điểm")).toBeTruthy(); expect(within(table).getByText("+20 điểm")).toBeTruthy(); expect(within(table).getByText("-10 điểm")).toBeTruthy();
  expect(within(table).getAllByText("—").length).toBeGreaterThan(0); expect(feedback).toHaveBeenCalledWith("old");
});
