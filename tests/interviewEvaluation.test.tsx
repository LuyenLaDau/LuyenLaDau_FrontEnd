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
