import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import LiveCodingListPage from "../src/pages/live-coding/LiveCodingListPage";

const { list } = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("../src/services", () => ({ problemService: { listProblems: list } }));
const response = (page: number, size = 12, total = 143, prefix = "Challenge") => ({
  content: [{ id: page * size + 1, code: `#${page * size + 1}`, title: `${prefix} ${page * size + 1}`, difficulty: "EASY", category: "Array" }],
  totalElements: total, totalPages: Math.ceil(total / size),
});
function open() { return render(<MemoryRouter><LiveCodingListPage /></MemoryRouter>); }
beforeEach(() => { list.mockReset().mockImplementation(async ({ page, size }) => response(page, size)); });

it("loads the next and last pages from the API, including challenges beyond the first 50", async () => {
  open(); await screen.findByText("Challenge 1");
  expect(list.mock.calls[0][0]).toMatchObject({ page: 0, size: 12 });
  expect((screen.getByRole("button", { name: "Trước" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  await screen.findByText("Challenge 13");
  expect(list.mock.calls.at(-1)?.[0].page).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "Trang 12", exact: true }));
  await screen.findByText("Challenge 133");
  expect(list.mock.calls.at(-1)?.[0].page).toBe(11);
  expect(screen.getByText("Hiển thị 133–143 / 143 kết quả")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Sau" }) as HTMLButtonElement).disabled).toBe(true);
});
it("resets pagination when changing page size or filters and keeps the selected size", async () => {
  open(); await screen.findByText("Challenge 1");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("Challenge 13");
  fireEvent.change(screen.getByLabelText("Số mục mỗi trang"), { target: { value: "24" } });
  await waitFor(() => expect(list.mock.calls.at(-1)?.[0]).toMatchObject({ size: 24, page: 0 }));
  await screen.findByText("Challenge 1");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("Challenge 25");
  fireEvent.click(screen.getByRole("button", { name: "Chuỗi", exact: true }));
  await waitFor(() => expect(list.mock.calls.at(-1)?.[0]).toMatchObject({ size: 24, page: 0, category: "String" }));
});
it("ignores a late response from an obsolete page request", async () => {
  let finishOld!: (data: object) => void;
  list.mockResolvedValueOnce(response(0)).mockReturnValueOnce(new Promise(resolve => { finishOld = resolve; })).mockResolvedValueOnce(response(0, 12, 5, "Latest"));
  open(); await screen.findByText("Challenge 1");
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  fireEvent.click(screen.getByRole("button", { name: "Chuỗi", exact: true }));
  await screen.findByText("Latest 1");
  expect(list.mock.calls[1][1].aborted).toBe(true);
  await act(async () => finishOld(response(1)));
  expect(screen.queryByText("Challenge 13")).toBeNull(); expect(screen.getByText("Latest 1")).toBeTruthy();
});
it("retries a failed page without presenting the failure as an empty result", async () => {
  list.mockResolvedValueOnce(response(0)).mockRejectedValueOnce(new Error("Network unavailable")).mockResolvedValueOnce(response(1));
  open(); await screen.findByText("Challenge 1");
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Network unavailable");
  expect(screen.queryByText("Không có bài tập phù hợp với bộ lọc.")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  await screen.findByText("Challenge 13"); expect(list.mock.calls.at(-1)?.[0].page).toBe(1);
});
it("moves back to the last available page when records have been removed", async () => {
  list.mockResolvedValueOnce(response(0)).mockResolvedValueOnce(response(11, 12, 13)).mockResolvedValueOnce(response(1, 12, 13));
  open(); await screen.findByText("Challenge 1");
  fireEvent.click(screen.getByRole("button", { name: "Trang 12", exact: true }));
  await screen.findByText("Challenge 13");
  expect(list.mock.calls.map(call => call[0].page)).toEqual([0, 11, 1]);
  expect(screen.getByText("Trang 2 / 2")).toBeTruthy();
});
