import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import RubricsPage from "../src/pages/rubrics/RubricsPage";
import { cvEvaluationService, type RatingHistoryItem } from "../src/services/cvEvaluationService";

vi.mock("../src/hooks/aiAccessContext", () => ({ useAiAccess: () => ({ allowed: true }) }));
vi.mock("../src/services/cvEvaluationService", () => ({
  cvEvaluationService: { getHistory: vi.fn(), rateCv: vi.fn() },
}));

function history(count: number): RatingHistoryItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `cv-${index + 1}`, candidateName: "Ứng viên", fileName: `cv-${index + 1}.pdf`,
    fileSize: "1 MB", date: "28/11/2026", totalScore: 80, maxScore: 100,
    atsScore: 85, verdict: "Khá tốt", targetRole: `Vị trí ${index + 1}`,
  }));
}

beforeEach(() => vi.clearAllMocks());

it("paginates CV history five at a time locally and opens the correct evaluation", async () => {
  vi.mocked(cvEvaluationService.getHistory).mockResolvedValue(history(12));
  render(<MemoryRouter initialEntries={["/rubrics"]}><Routes>
    <Route path="/rubrics" element={<RubricsPage />} />
    <Route path="/rubrics/review/cv-6" element={<p>Chi tiết CV 6</p>} />
  </Routes></MemoryRouter>);
  await screen.findByText("cv-1.pdf");
  const section = within(screen.getByRole("region", { name: "Lịch Sử Đánh Giá CV" }));
  const rows = () => section.getAllByRole("row").slice(1);

  expect(rows()).toHaveLength(5);
  expect(section.getByText("cv-5.pdf")).toBeTruthy();
  expect(section.queryByText("cv-6.pdf")).toBeNull();
  expect(section.getByText("Tổng cộng: 12 bản ghi")).toBeTruthy();
  expect(section.getByText("Hiển thị 1–5 / 12 kết quả")).toBeTruthy();
  expect(section.queryByRole("combobox")).toBeNull();
  expect((section.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);

  fireEvent.click(section.getByRole("button", { name: "Sau" }));
  expect(rows()).toHaveLength(5);
  expect(section.getByText("cv-6.pdf")).toBeTruthy();
  expect(section.getByText("cv-10.pdf")).toBeTruthy();
  expect(section.queryByText("cv-5.pdf")).toBeNull();

  fireEvent.click(section.getByRole("button", { name: "Sau" }));
  expect(rows()).toHaveLength(2);
  expect(section.getByText("Hiển thị 11–12 / 12 kết quả")).toBeTruthy();
  expect((section.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);

  fireEvent.click(section.getByRole("button", { name: "Trang 1" }));
  expect(section.getByText("cv-1.pdf")).toBeTruthy();
  fireEvent.click(section.getByRole("button", { name: "Sau" }));
  expect(cvEvaluationService.getHistory).toHaveBeenCalledOnce();
  fireEvent.click(within(rows()[0]).getByRole("button", { name: "Xem Review" }));
  expect(await screen.findByText("Chi tiết CV 6")).toBeTruthy();
});

it.each([0, 3])("handles %i CV evaluations without extra pages", async count => {
  vi.mocked(cvEvaluationService.getHistory).mockResolvedValue(history(count));
  render(<MemoryRouter><RubricsPage /></MemoryRouter>);
  await screen.findByText(count ? "cv-1.pdf" : "Chưa có bản ghi đánh giá nào. Hãy tải lên CV ở trên để bắt đầu!");
  const section = within(screen.getByRole("region", { name: "Lịch Sử Đánh Giá CV" }));
  expect(section.queryByRole("combobox")).toBeNull();
  if (count === 0) {
    expect(section.queryByRole("table")).toBeNull();
    expect(section.queryByRole("navigation", { name: "Phân trang" })).toBeNull();
  } else {
    expect(section.getAllByRole("row")).toHaveLength(count + 1);
    expect(section.getByText("Hiển thị 1–3 / 3 kết quả")).toBeTruthy();
    expect((section.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);
    expect((section.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);
  }
});
