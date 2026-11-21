import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminOperationsPage from "../src/pages/admin/AdminOperationsPage";
import type { AdminAnalytics } from "../src/types/admin.types";

const api = vi.hoisted(() => ({ getOverview: vi.fn(), getAnalytics: vi.fn(), getServices: vi.fn(), getAudit: vi.fn(), getMailJobs: vi.fn() }));
vi.mock("../src/services/adminService", () => ({ default: api }));
// Chart geometry is inspected separately in Chrome; these tests exercise page data and requests.
vi.mock("recharts", () => ({ ResponsiveContainer: () => <div data-testid="activity-chart" />, AreaChart: () => null, Area: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }));
const summary = { users: { total: 100, active: 95, suspended: 5, administrators: 1, verified: 80, awaitingVerification: 10 }, cvEvaluations: 240, interviews: 60, submissions: 1200, problems: 20, questions: 50, mailPending: 2, mailFailed: 1, mailConfigured: true };
function report(days = 30, empty = false): AdminAnalytics {
  const end = new Date("2026-11-20T00:00:00Z");
  const activity = Array.from({ length: days }, (_, index) => {
    const date = new Date(end); date.setUTCDate(date.getUTCDate() - days + 1 + index);
    return { date: date.toISOString().slice(0, 10), newUsers: empty ? 0 : 2, cvEvaluations: empty ? 0 : 3, interviews: empty ? 0 : 1, submissions: empty ? 0 : 5 };
  });
  return { days, timezone: "Asia/Ho_Chi_Minh", startDate: activity[0].date, endDate: "2026-11-20", generatedAt: "2026-11-20T05:00:00Z", activity,
    previousPeriod: { newUsers: 0, cvEvaluations: 30, interviews: 15, submissions: 75 },
    problems: { published: 15, draft: 4, archived: 1 }, questions: { published: 40, draft: 5, archived: 5 },
    interviews: { completed: empty ? 0 : 40, inProgress: empty ? 0 : 15, abandoned: empty ? 0 : 5, chat: empty ? 0 : 40, voice: empty ? 0 : 20 } };
}
const open = (path = "/admin") => render(<MemoryRouter initialEntries={[path]}><Routes>
  <Route path="/admin" element={<AdminOperationsPage />} />
  <Route path="/admin/audit" element={<AdminOperationsPage section="audit" />} />
  <Route path="/admin/mail-jobs" element={<AdminOperationsPage section="mail" />} />
</Routes></MemoryRouter>);
beforeEach(() => {
  vi.resetAllMocks(); api.getOverview.mockResolvedValue(summary);
  api.getAnalytics.mockImplementation(async (days: number) => report(days));
  api.getServices.mockResolvedValue({ ai: { reachable: true, provider: "local", model: "fixture-model", embeddingLoaded: true, inferenceTested: false }, judgeReachable: true });
  api.getAudit.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
  api.getMailJobs.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
});

it("shows global metrics alongside period totals, content breakdown and health without loading audit or mail rows", async () => {
  open();
  expect(await screen.findByRole("heading", { name: "Tổng quan quản trị" })).toBeTruthy();
  const metrics = await screen.findByRole("region", { name: "Chỉ số tổng quan" });
  expect(within(metrics).getByText("100", { exact: true })).toBeTruthy();
  expect(within(metrics).getByText("1.200", { exact: true })).toBeTruthy();
  expect(await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày; 90 lượt đánh giá CV/ })).toBeTruthy();
  expect(screen.getByText("Mới trong kỳ")).toBeTruthy();
  expect(screen.getByRole("img", { name: /Ngân hàng câu hỏi: 40 đã xuất bản, 5 bản nháp, 5 lưu trữ/ })).toBeTruthy();
  expect(api.getAudit).not.toHaveBeenCalled(); expect(api.getMailJobs).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Gửi lại" })).toBeNull();
});

it("switches ranges without refetching all-time metrics and ignores superseded responses", async () => {
  open(); await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ });
  let finishSeven!: (value: AdminAnalytics) => void;
  api.getAnalytics.mockImplementation((days: number) => days === 7 ? new Promise(resolve => { finishSeven = resolve; }) : Promise.resolve(report(days)));
  fireEvent.click(screen.getByRole("button", { name: "7 ngày" }));
  await waitFor(() => expect(api.getAnalytics.mock.calls.at(-1)?.[0]).toBe(7));
  expect(screen.queryByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "90 ngày" }));
  await screen.findByRole("img", { name: /Biểu đồ hoạt động 90 ngày/ });
  finishSeven(report(7));
  await waitFor(() => expect(screen.getByRole("button", { name: "90 ngày" }).getAttribute("aria-pressed")).toBe("true"));
  expect(screen.queryByRole("img", { name: /Biểu đồ hoạt động 7 ngày/ })).toBeNull();
  expect(api.getAnalytics.mock.calls[1][1].aborted).toBe(true);
  expect(api.getOverview).toHaveBeenCalledOnce();
});

it("offers daily values as a table with the same totals as the chart", async () => {
  open(); await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ });
  fireEvent.click(screen.getByRole("button", { name: "7 ngày" }));
  await screen.findByRole("img", { name: /Biểu đồ hoạt động 7 ngày/ });
  fireEvent.click(screen.getByRole("button", { name: "Dạng bảng" }));
  const table = screen.getByRole("table", { name: "Số lượt luyện tập theo ngày, UTC+7" });
  expect(within(table).getAllByRole("row")).toHaveLength(8);
  expect(within(table).getByText("20/11")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Biểu đồ" }));
  expect(screen.getByRole("img", { name: /Biểu đồ hoạt động 7 ngày/ })).toBeTruthy();
});

it("retains all-time counts on an analytics failure, avoids fake zero charts and retries", async () => {
  api.getAnalytics.mockRejectedValueOnce(new Error("Analytics temporarily unavailable"));
  open(); expect(await screen.findByText("Analytics temporarily unavailable")).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "Chỉ số tổng quan" })).getByText("240", { exact: true })).toBeTruthy();
  expect(screen.queryByText("Chưa có hoạt động trong khoảng này")).toBeNull();
  expect(screen.queryByTestId("activity-chart")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Thử lại/ }));
  expect(await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ })).toBeTruthy();
});

it("does not replace failed global statistics with zero or hide independent chart results", async () => {
  api.getOverview.mockRejectedValue(new Error("Overview temporarily unavailable"));
  open(); expect(await screen.findByText("Overview temporarily unavailable")).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Chỉ số tổng quan" })).toBeNull();
  expect(await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ })).toBeTruthy();
});

it("handles an empty system without invented growth, NaN or division by zero", async () => {
  api.getOverview.mockResolvedValue({ ...summary, users: { total: 0, active: 0, suspended: 0, verified: 0, awaitingVerification: 0 }, cvEvaluations: 0, interviews: 0, submissions: 0 });
  api.getAnalytics.mockResolvedValue({ ...report(30, true), previousPeriod: { newUsers: 0, cvEvaluations: 0, interviews: 0, submissions: 0 }, problems: { published: 0, draft: 0, archived: 0 }, questions: { published: 0, draft: 0, archived: 0 } });
  open(); expect(await screen.findByText("Chưa có hoạt động trong khoảng này")).toBeTruthy();
  expect(screen.getAllByText("Không đổi")).toHaveLength(4);
  expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  expect(screen.getAllByText("Chưa có nội dung trong nhóm này.")).toHaveLength(2);
});

it("keeps service failures separate from statistics and preserves the dedicated audit and mail pages", async () => {
  api.getServices.mockRejectedValue(new Error("Service probe unavailable"));
  const rendered = open(); expect(await screen.findByText("Service probe unavailable")).toBeTruthy();
  expect(await screen.findByRole("img", { name: /Biểu đồ hoạt động 30 ngày/ })).toBeTruthy();
  rendered.unmount(); vi.clearAllMocks();
  const audit = open("/admin?tab=audit");
  expect(await screen.findByRole("heading", { name: "Nhật ký hoạt động" })).toBeTruthy();
  expect(api.getOverview).not.toHaveBeenCalled(); expect(api.getServices).not.toHaveBeenCalled();
  audit.unmount(); open("/admin/mail-jobs");
  expect(await screen.findByText("Không có email đang chờ hoặc thất bại.")).toBeTruthy();
  expect(api.getAnalytics).not.toHaveBeenCalled();
});
