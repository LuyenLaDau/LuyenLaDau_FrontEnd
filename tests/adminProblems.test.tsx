import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import AdminProblemFormModal from "../src/pages/admin/AdminProblemFormModal";
import AdminProblemManagementPage from "../src/pages/admin/AdminProblemManagementPage";
import type { AdminProblemResponse } from "../src/types/admin.types";

const { getProblems, getProblemById, getProblemLimits, createProblem, updateProblem, deleteProblem } = vi.hoisted(() => ({
  getProblems: vi.fn(), getProblemById: vi.fn(), getProblemLimits: vi.fn(),
  createProblem: vi.fn(), updateProblem: vi.fn(), deleteProblem: vi.fn(),
}));
vi.mock("../src/services/adminService", () => ({ default: {
  getProblems, getProblemById, getProblemLimits, createProblem, updateProblem, deleteProblem,
} }));

vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 10, role: "ADMIN", hasPassword: true } }) }));

const problem: AdminProblemResponse = {
  id: 1, code: "#001", title: "Two Sum", difficulty: "EASY", category: "Array", description: "Description",
  acceptedRate: "50%", timeLimitDisplay: "15 mins", timeLimitSeconds: 10,
  testCaseCount: 2, createdAt: "", updatedAt: "",
  languages: { python: { label: "Python", filename: "solution.py", monacoLanguage: "python", code: "pass" } },
  testCases: [{ input: "a", expectedOutput: "a", orderIndex: 1 }, { input: "b", expectedOutput: "b", orderIndex: 2 }],
};

beforeEach(() => {
  vi.resetAllMocks();
  getProblemLimits.mockResolvedValue({ maxTimeLimitSeconds: 60 });
  getProblems.mockResolvedValue({ content: [problem], totalElements: 1, totalPages: 1 });
  getProblemById.mockResolvedValue(problem);
});

function editForm(save = vi.fn().mockResolvedValue(undefined), value = problem) {
  render(<AdminProblemFormModal problem={value} onSave={save} onClose={() => {}} isSaving={false} />);
  return save;
}

it.each(["{invalid json", "{}", "[]", "null", '{"rust":{"code":"pass"}}', '{"python":{"code":""}}'])(
  "blocks invalid boilerplate without calling Save: %s", async (json) => {
    const save = editForm();
    fireEvent.click(screen.getByRole("button", { name: "Mã nguồn khởi đầu" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Mã nguồn khởi đầu JSON" }), { target: { value: json } });
    fireEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
  },
);

it("keeps generated code and acceptance statistics read-only and never submits them", async () => {
  const save = editForm();
  expect((screen.getByLabelText("Mã bài") as HTMLInputElement).readOnly).toBe(true);
  expect((screen.getByLabelText("Tỷ lệ đạt") as HTMLInputElement).readOnly).toBe(true);
  expect((screen.getByLabelText("Tỷ lệ đạt") as HTMLInputElement).value).toBe("50%");
  fireEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][0]).not.toHaveProperty("code");
  expect(save.mock.calls[0][0]).not.toHaveProperty("acceptedRate");
  expect(save.mock.calls[0][0]).not.toHaveProperty("timeLimitDisplay");
});

it("reindexes tests after removal/addition and preserves a test with empty input and output", async () => {
  const save = editForm();
  fireEvent.click(screen.getByRole("button", { name: "Bộ kiểm thử (2)" }));
  fireEvent.click(screen.getByRole("button", { name: "Xóa ca kiểm thử 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm ca kiểm thử" }));
  fireEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][0].testCases).toEqual([
    { input: "b", expectedOutput: "b", orderIndex: 1, isHidden: false },
    { input: "", expectedOutput: "", orderIndex: 2, isHidden: false },
  ]);
});

it("shows server Save errors inside the form", async () => {
  const save = vi.fn().mockRejectedValue(new Error("Mã bài đã tồn tại"));
  editForm(save);
  fireEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Mã bài đã tồn tại");
  expect(screen.getByRole("button", { name: "Cập nhật" })).toBeTruthy();
});

it("uses the server execution limit and blocks values above it", async () => {
  getProblemLimits.mockResolvedValue({ maxTimeLimitSeconds: 15 });
  render(<AdminProblemManagementPage />);
  const edit = await screen.findByTitle("Sửa bài");
  await waitFor(() => expect((edit as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(edit);
  const input = await screen.findByRole("spinbutton");
  expect(input.getAttribute("max")).toBe("15");
  fireEvent.change(input, { target: { value: "16" } });
  fireEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
  expect((await screen.findByRole("alert")).textContent).toContain("1 đến 15");
  expect(updateProblem).not.toHaveBeenCalled();
});

it("ignores stale search responses and aborts the previous request", async () => {
  let oldResponse!: (data: object) => void;
  let newResponse!: (data: object) => void;
  getProblems.mockResolvedValueOnce({ content: [problem], totalElements: 1, totalPages: 1 })
    .mockReturnValueOnce(new Promise((resolve) => { oldResponse = resolve; }))
    .mockReturnValueOnce(new Promise((resolve) => { newResponse = resolve; }));
  render(<AdminProblemManagementPage />);
  await screen.findByText("Two Sum");
  const search = screen.getByPlaceholderText("Tìm kiếm theo tiêu đề...");
  fireEvent.change(search, { target: { value: "old query" } });
  await waitFor(() => expect(getProblems).toHaveBeenCalledTimes(2));
  fireEvent.change(search, { target: { value: "new query" } });
  await waitFor(() => expect(getProblems).toHaveBeenCalledTimes(3));
  expect(getProblems.mock.calls[1][1].aborted).toBe(true);
  await act(async () => { newResponse({ content: [{ ...problem, title: "NEW result" }], totalElements: 1, totalPages: 1 }); });
  await act(async () => { oldResponse({ content: [{ ...problem, title: "OLD result" }], totalElements: 1, totalPages: 1 }); });
  expect(screen.getByText("NEW result")).toBeTruthy();
  expect(screen.queryByText("OLD result")).toBeNull();
});

it("returns to the previous valid page after deleting the last row on the last page", async () => {
  let deleted = false;
  getProblems.mockImplementation(async ({ page }: { page: number }) => ({
    content: deleted && page === 1 ? [] : [problem], totalElements: deleted ? 12 : 13, totalPages: deleted ? 1 : 2,
  }));
  deleteProblem.mockImplementation(async () => { deleted = true; });
  render(<AdminProblemManagementPage />);
  await screen.findByText("Two Sum");
  fireEvent.click(screen.getByRole("button", { name: "Trang 2", exact: true }));
  await waitFor(() => expect(getProblems).toHaveBeenCalledTimes(2));
  await screen.findByText("Two Sum");
  fireEvent.click(screen.getByTitle("Xóa bài tập"));
  fireEvent.click(within(screen.getByRole("dialog", { name: "Xác nhận xóa bài tập" })).getByRole("button", { name: "Xóa bài tập" }));
  await waitFor(() => expect(getProblems.mock.calls.at(-1)?.[0].page).toBe(0));
  await screen.findByText("Two Sum");
  expect(screen.queryByText("Không tìm thấy bài nào")).toBeNull();
});

it("hides stale results after a failed filter request and can retry the current filter", async () => {
  getProblems.mockResolvedValueOnce({ content: [problem], totalElements: 1, totalPages: 1 })
    .mockRejectedValueOnce(new Error("Filter API unavailable"))
    .mockResolvedValueOnce({ content: [{ ...problem, title: "Recovered result" }], totalElements: 1, totalPages: 1 });
  render(<AdminProblemManagementPage />);
  await screen.findByText("Two Sum");
  fireEvent.click(screen.getByRole("button", { name: "Khó", exact: true }));
  await screen.findByText("Filter API unavailable");
  expect(screen.queryByText("Two Sum")).toBeNull();
  fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText("Recovered result")).toBeTruthy();
  expect(getProblems.mock.calls.at(-1)?.[0].difficulty).toBe("HARD");
});

it("keeps pagination bounded when there are thousands of problem pages", async () => {
  getProblems.mockResolvedValue({ content: [problem], totalElements: 12000, totalPages: 1000 });
  render(<AdminProblemManagementPage />);
  await screen.findByText("Two Sum");
  const pagination = screen.getByRole("navigation", { name: "Phân trang" });
  expect(within(pagination).getAllByRole("button").length).toBeLessThanOrEqual(7);
  fireEvent.click(within(pagination).getByRole("button", { name: "Trang 1000", exact: true }));
  await waitFor(() => expect(getProblems.mock.calls.at(-1)?.[0].page).toBe(999));
});

it("can retry loading execution limits before enabling create", async () => {
  getProblemLimits.mockRejectedValueOnce(new Error("Không thể tải giới hạn"))
    .mockResolvedValueOnce({ maxTimeLimitSeconds: 60 });
  render(<AdminProblemManagementPage />);
  const alert = await screen.findByRole("alert");
  expect((screen.getByRole("button", { name: "Thêm bài tập" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(within(alert).getByRole("button", { name: "Thử lại" }));
  await waitFor(() => expect((screen.getByRole("button", { name: "Thêm bài tập" }) as HTMLButtonElement).disabled).toBe(false));
});

it("updates a problem and closes the form only after a successful save", async () => {
  updateProblem.mockResolvedValue(problem);
  render(<AdminProblemManagementPage />);
  const edit = await screen.findByTitle("Sửa bài");
  await waitFor(() => expect((edit as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(edit);
  fireEvent.click(await screen.findByRole("button", { name: "Cập nhật" }));
  await waitFor(() => expect(updateProblem).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Cập nhật" })).toBeNull());
  expect(getProblems).toHaveBeenCalledTimes(2);
});

it("creates a new problem through the form with explicit languages and an empty-output test", async () => {
  createProblem.mockResolvedValue(problem);
  render(<AdminProblemManagementPage />);
  const create = screen.getByRole("button", { name: "Thêm bài tập" });
  await waitFor(() => expect((create as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(create);
  fireEvent.change(screen.getByPlaceholderText("Ví dụ: Tổng hai số"), { target: { value: "No output" } });
  fireEvent.change(screen.getByPlaceholderText("Ví dụ: Mảng"), { target: { value: "Array" } });
  fireEvent.click(screen.getByRole("button", { name: "Nội dung" }));
  fireEvent.change(screen.getByPlaceholderText("Mô tả bài toán... (hỗ trợ Markdown)"), { target: { value: "Print nothing" } });
  fireEvent.click(screen.getByRole("button", { name: "Mã nguồn khởi đầu" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Mã nguồn khởi đầu JSON" }), { target: { value: JSON.stringify(problem.languages) } });
  fireEvent.click(screen.getByRole("button", { name: "Tạo mới" }));
  await waitFor(() => expect(createProblem).toHaveBeenCalledTimes(1));
  expect(createProblem.mock.calls[0][0].testCases).toEqual([
    { input: "", expectedOutput: "", isHidden: false, orderIndex: 1 },
  ]);
  await waitFor(() => expect(screen.queryByRole("button", { name: "Tạo mới" })).toBeNull());
});

it("keeps deletion errors in the confirmation dialog and allows retry", async () => {
  deleteProblem.mockRejectedValueOnce(new Error("Không thể xóa lúc này")).mockResolvedValueOnce(undefined);
  render(<AdminProblemManagementPage />);
  fireEvent.click(await screen.findByTitle("Xóa bài tập"));
  const dialog = screen.getByRole("dialog", { name: "Xác nhận xóa bài tập" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Xóa bài tập", exact: true }));
  expect((await within(dialog).findByRole("alert")).textContent).toContain("Không thể xóa lúc này");
  expect(getProblems).toHaveBeenCalledTimes(1);
  fireEvent.click(within(dialog).getByRole("button", { name: "Xóa bài tập", exact: true }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(deleteProblem).toHaveBeenCalledTimes(2);
  expect(await screen.findByText("Đã xóa bài tập và giữ nguyên lịch sử bài làm.")).toBeTruthy();
});

it("resets difficulty and keyword together and returns pagination to the first page", async () => {
  getProblems.mockResolvedValue({ content: [problem], totalElements: 25, totalPages: 3 });
  render(<AdminProblemManagementPage />);
  await screen.findByText("Two Sum");
  fireEvent.click(screen.getByRole("button", { name: "Khó", exact: true }));
  fireEvent.change(screen.getByLabelText("Tìm bài tập"), { target: { value: "graph" } });
  await screen.findByText("Two Sum");
  fireEvent.click(screen.getByRole("button", { name: "Trang 3", exact: true }));
  await waitFor(() => expect(getProblems.mock.calls.at(-1)?.[0].page).toBe(2));
  fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc", exact: true }));
  await waitFor(() => expect(getProblems.mock.calls.at(-1)?.[0]).toMatchObject({ keyword: "", difficulty: "", page: 0 }));
  expect((screen.getByLabelText("Tìm bài tập") as HTMLInputElement).value).toBe("");
  expect(screen.getByRole("button", { name: "Tất cả", exact: true }).getAttribute("aria-pressed")).toBe("true");
});

it("locks form fields, tabs and Escape while saving, then restores Escape dismissal", () => {
  const close = vi.fn();
  const props = { problem, onSave: vi.fn(), onClose: close };
  const { rerender } = render(<AdminProblemFormModal {...props} isSaving={true} />);
  const dialog = screen.getByRole("dialog", { name: "Sửa bài tập: #001" });
  expect((screen.getByLabelText("Tiêu đề *") as HTMLInputElement).matches(":disabled")).toBe(true);
  expect((screen.getByRole("button", { name: "Nội dung" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(close).not.toHaveBeenCalled();
  rerender(<AdminProblemFormModal {...props} isSaving={false} />);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(close).toHaveBeenCalledTimes(1);
});
