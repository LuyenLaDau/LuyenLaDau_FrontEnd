import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MockInterviewEvaluationPage from "../src/pages/interview/MockInterviewEvaluationPage";
const { getFeedback, getDetail } = vi.hoisted(() => ({ getFeedback: vi.fn(), getDetail: vi.fn() }));
vi.mock("../src/services", () => ({ interviewService: { getSessionFeedback: getFeedback, getSessionDetail: getDetail } }));
vi.mock("../src/components", async () => ({
  RadarChart: () => <div />,
  Badge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Skeleton: () => <span>Loading</span>,
  IntegrityAuditCard: (await import("../src/components/proctor/IntegrityAuditCard")).default,
}));
beforeEach(() => {
  getFeedback.mockReset().mockResolvedValue({ overallScore: 35, overallRating: "Needs improvement", integrityReportJson: '{"monitoring_available":false,"monitoring_complete":false}' });
  getDetail.mockReset().mockResolvedValue({ sessionId: "session-42", targetRole: "Backend", personaName: "Tech Lead", strictMode: true,
    startedAt: "2026-10-30T10:00:00Z", endedAt: "2026-10-30T10:04:00Z", messages: [{ id: 1, sender: "USER", content: "My saved transcript" }] });
});
it("restores a report and transcript from a deep link after reload", async () => {
  render(<MemoryRouter initialEntries={["/interviews/evaluation?id=session-42"]}><MockInterviewEvaluationPage /></MemoryRouter>);
  await screen.findByText("My saved transcript");
  expect(getFeedback).toHaveBeenCalledWith("session-42");
  expect(getDetail).toHaveBeenCalledWith("session-42");
  expect(screen.getByText("Không đủ dữ liệu giám sát liên tục để kết luận điểm tác phong.")).toBeTruthy();
  expect(screen.queryByText("100%")).toBeNull();
});
it("allows retrying a failed result fetch without regrading", async () => {
  getFeedback.mockRejectedValueOnce(new Error("Temporary failure"));
  render(<MemoryRouter initialEntries={["/interviews/evaluation?id=session-42"]}><MockInterviewEvaluationPage /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "Thử tải lại" }));
  await screen.findByText("My saved transcript");
  await waitFor(() => expect(getFeedback).toHaveBeenCalledTimes(2));
});
it("shows the persisted score calculation and each camera deduction", async () => {
  getFeedback.mockResolvedValueOnce({ overallScore: 72, overallRating: "KHÁ", integrityReportJson: JSON.stringify({
    monitoring_available: true, monitoring_complete: true, final_integrity_score: 90,
    total_warnings: 1, total_penalties: 1, deductions_breakdown: { occlusion: 10 },
    score_breakdown: { content_score: 82, camera_deduction: 10, final_score: 72 },
    incidents: [
      { timestamp: 5, stage: "warning", rule: "occlusion", message: "Một mắt bị che", duration: 5, deduction: 0 },
      { timestamp: 10, stage: "penalty", rule: "occlusion", message: "Một mắt bị che", duration: 10, deduction: 10 },
    ],
  }) });
  render(<MemoryRouter initialEntries={["/interviews/evaluation?id=session-42"]}><MockInterviewEvaluationPage /></MemoryRouter>);
  await screen.findByText("My saved transcript");
  expect(screen.getByText("82/100")).toBeTruthy();
  expect(screen.getByText("−10")).toBeTruthy();
  expect(screen.getByText(/Trừ 10 điểm/)).toBeTruthy();
  expect(screen.getAllByText(/Một mắt bị che/)).toHaveLength(2);
});
it("shows a zero camera deduction in standard mode", async () => {
  getDetail.mockResolvedValueOnce({ sessionId: "session-42", strictMode: false,
    targetRole: "Backend", personaName: "Tech Lead", startedAt: "2026-10-30T10:00:00Z",
    endedAt: "2026-10-30T10:04:00Z", messages: [] });
  render(<MemoryRouter initialEntries={["/interviews/evaluation?id=session-42"]}><MockInterviewEvaluationPage /></MemoryRouter>);
  await screen.findByText("Chế độ thường không áp dụng điểm trừ camera.");
  expect(screen.getByText("−0")).toBeTruthy();
});
