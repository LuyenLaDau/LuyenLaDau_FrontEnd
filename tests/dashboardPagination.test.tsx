import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "../src/pages/dashboard/DashboardPage";
import { getDashboardOverview, type DashboardOverview } from "../src/services/dashboardService";

vi.mock("../src/hooks/useAuth", () => ({
  useAuth: () => ({ user: { username: "owner", role: "USER", emailVerified: true } }),
}));
vi.mock("../src/services/dashboardService", () => ({ getDashboardOverview: vi.fn() }));

function overview(count: number): DashboardOverview {
  return {
    interviewSessions: count, completedInterviews: count, cvEvaluations: 0,
    codeSubmissions: 0, acceptedSubmissions: 0, interviewMinutes: 30 * count,
    averageInterviewScore: 80, averageCvScore: null, activeSessionId: null,
    weeklyProgress: [], skills: [],
    recentSessions: Array.from({ length: count }, (_, index) => ({
      sessionId: `session-${index + 1}`, targetRole: `Vị trí ${index + 1}`,
      personaName: "Tech Lead", status: "COMPLETED",
      startedAt: "2026-11-28T01:00:00Z", score: 80, durationSeconds: 1800,
    })),
  };
}

beforeEach(() => vi.clearAllMocks());

it("paginates recent interviews five at a time without fetching another overview", async () => {
  vi.mocked(getDashboardOverview).mockResolvedValue(overview(12));
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  await screen.findByText("Vị trí 1");
  const recent = within(screen.getByRole("region", { name: "Phỏng vấn gần đây" }));
  const roles = () => recent.getAllByRole("listitem").map(item => item.querySelector("strong")?.textContent);

  expect(roles()).toEqual(["Vị trí 1", "Vị trí 2", "Vị trí 3", "Vị trí 4", "Vị trí 5"]);
  expect(recent.getByText("Hiển thị 1–5 / 12 kết quả")).toBeTruthy();
  expect((recent.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);
  expect(recent.queryByRole("combobox")).toBeNull();

  fireEvent.click(recent.getByRole("button", { name: "Sau" }));
  expect(roles()).toEqual(["Vị trí 6", "Vị trí 7", "Vị trí 8", "Vị trí 9", "Vị trí 10"]);
  expect(recent.getAllByRole("link", { name: "Xem báo cáo và hội thoại" })[0].getAttribute("href"))
    .toBe("/interviews/evaluation?id=session-6");

  fireEvent.click(recent.getByRole("button", { name: "Sau" }));
  expect(roles()).toEqual(["Vị trí 11", "Vị trí 12"]);
  expect(recent.getByText("Hiển thị 11–12 / 12 kết quả")).toBeTruthy();
  expect((recent.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);

  fireEvent.click(recent.getByRole("button", { name: "Trước" }));
  expect(roles()[0]).toBe("Vị trí 6");
  fireEvent.click(recent.getByRole("button", { name: "Trang 1" }));
  expect(roles()[0]).toBe("Vị trí 1");
  expect(getDashboardOverview).toHaveBeenCalledOnce();
});

it.each([0, 3])("handles %i recent interviews with a fixed page size", async count => {
  vi.mocked(getDashboardOverview).mockResolvedValue(overview(count));
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  await screen.findByText(count ? "Vị trí 1" : "Bạn chưa có phiên phỏng vấn");
  const recent = within(screen.getByRole("region", { name: "Phỏng vấn gần đây" }));
  expect(recent.queryAllByRole("listitem")).toHaveLength(count);
  expect(recent.queryByRole("combobox")).toBeNull();
  if (count === 0) expect(recent.queryByRole("navigation", { name: "Phân trang" })).toBeNull();
  else {
    expect(recent.getByText("Hiển thị 1–3 / 3 kết quả")).toBeTruthy();
    expect((recent.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);
    expect((recent.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);
  }
});
