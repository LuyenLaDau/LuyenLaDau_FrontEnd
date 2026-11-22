import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import AdminQuestionBankFormModal from "../src/pages/admin/AdminQuestionBankFormModal";
import AdminQuestionBankBatchModal from "../src/pages/admin/AdminQuestionBankBatchModal";
import AdminQuestionBankManagementPage from "../src/pages/admin/AdminQuestionBankManagementPage";
import type { AdminQuestionBankResponse } from "../src/types/admin.types";

const { getQuestionBank, getQuestionFilters, updateQuestion, deleteQuestion, batchCreateQuestions } = vi.hoisted(() => ({
  getQuestionBank: vi.fn(), getQuestionFilters: vi.fn(), updateQuestion: vi.fn(), deleteQuestion: vi.fn(), batchCreateQuestions: vi.fn(),
}));
vi.mock("../src/services/adminService", () => ({ default: {
  getQuestionBank, getQuestionFilters, updateQuestion, deleteQuestion, batchCreateQuestions,
} }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 10, role: "ADMIN", hasPassword: true } }) }));

const question: AdminQuestionBankResponse = {
  id: "id", question: "Original question", answer: "Original answer", category: "Technical", domain: "General Tech",
  level: "Mid", skills: ["React, TypeScript", "SQL"], targetRoles: ["Engineer, Backend"], createdAt: "", updatedAt: "",
};
const options = { categories: ["Technical"], levels: ["Mid", "Lead"], domains: ["General Tech"] };
const formProps = { question, ...options, onSave: vi.fn(), onClose: vi.fn(), isSaving: false };
const page = (content = [question], totalElements = 1, totalPages = 1) => ({ content, totalElements, totalPages });
const search = () => screen.getByPlaceholderText("Tìm theo nội dung câu hỏi hoặc đáp án...");
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(yes => { resolve = yes; });
  return { promise, resolve };
}

beforeEach(() => {
  vi.resetAllMocks();
  getQuestionFilters.mockResolvedValue(options);
  getQuestionBank.mockResolvedValue(page());
});

it("preserves unsaved edits while filter metadata arrives", () => {
  const { rerender } = render(<AdminQuestionBankFormModal {...formProps} />);
  const input = screen.getByPlaceholderText("Nhập nội dung câu hỏi phỏng vấn...");
  fireEvent.change(input, { target: { value: "MY UNSAVED EDIT" } });
  rerender(<AdminQuestionBankFormModal {...formProps} categories={["Technical", "New"]} domains={["New"]} />);
  expect((input as HTMLTextAreaElement).value).toBe("MY UNSAVED EDIT");
});

it("explicitly clears Domain and preserves commas in existing role/skill names", async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<AdminQuestionBankFormModal {...formProps} onSave={save} />);
  fireEvent.change(screen.getByPlaceholderText("VD: General Tech, Backend, Web Security..."), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Cập Nhật" }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][0]).toMatchObject({ domain: "", level: "Mid", targetRoles: question.targetRoles, skills: question.skills });
});

it.each(['null', '[null]', '[]', '[{"question":" ","answer":" "}]',
  '[{"question":123,"answer":"a"}]', '[{"question":"q","answer":"a","skills":"React"}]',
  '[{"question":"q","answer":"a","target_roles":[" "]}]',
  JSON.stringify([{ question: "q", answer: "a", category: "x".repeat(101) }]),
  JSON.stringify(Array.from({ length: 101 }, () => ({ question: "q", answer: "a" }))),
])("rejects invalid import data before sending: %s", async json => {
  const onImport = vi.fn();
  render(<AdminQuestionBankBatchModal onImport={onImport} onClose={() => {}} isImporting={false} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: json } });
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByText(/sẵn sàng import/)).toBeNull();
  fireEvent.submit(screen.getByRole("textbox").closest("form")!);
  expect(onImport).not.toHaveBeenCalled();
});

it("normalizes a valid snake_case import and displays server errors inside the modal", async () => {
  const onImport = vi.fn().mockRejectedValue(new Error("Import failed"));
  render(<AdminQuestionBankBatchModal onImport={onImport} onClose={() => {}} isImporting={false} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: JSON.stringify({ question: " q ", answer: " a ", target_roles: ["Engineer, Backend"] }) } });
  fireEvent.click(screen.getByRole("button", { name: "Import (1 câu)" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Import failed");
  expect(onImport.mock.calls[0][0]).toEqual([{ question: "q", answer: "a", category: "General Tech", level: "Junior", domain: undefined, targetRoles: ["Engineer, Backend"], skills: [] }]);
});

it("ignores late responses from an earlier search and aborts obsolete requests", async () => {
  const old = deferred<ReturnType<typeof page>>();
  const latest = deferred<ReturnType<typeof page>>();
  getQuestionBank.mockResolvedValueOnce(page()).mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise);
  render(<AdminQuestionBankManagementPage />);
  await screen.findByText("Original question");
  fireEvent.change(search(), { target: { value: "old" } });
  fireEvent.change(search(), { target: { value: "latest" } });
  await act(async () => latest.resolve(page([{ ...question, question: "Latest question" }])));
  await act(async () => old.resolve(page([{ ...question, question: "Old question" }])));
  expect(screen.getByText("Latest question")).toBeTruthy();
  expect(screen.queryByText("Old question")).toBeNull();
  expect(getQuestionBank.mock.calls[1][1].aborted).toBe(true);
});

it("recovers the previous page after deleting the last row on the final page", async () => {
  getQuestionBank.mockResolvedValueOnce(page([question], 13, 2))
    .mockResolvedValueOnce(page([question], 13, 2))
    .mockResolvedValueOnce(page([], 12, 1))
    .mockResolvedValueOnce(page([{ ...question, question: "Remaining question" }], 12, 1));
  deleteQuestion.mockResolvedValue(undefined);
  render(<AdminQuestionBankManagementPage />);
  await screen.findByText("Original question");
  fireEvent.click(screen.getByRole("button", { name: "Sau", exact: true }));
  await screen.findByText("Original question");
  fireEvent.click(screen.getByTitle("Lưu trữ câu hỏi"));
  fireEvent.click(screen.getByText("Lưu trữ câu hỏi"));
  await screen.findByText("Remaining question");
  expect(getQuestionBank.mock.calls.at(-1)?.[0].page).toBe(0);
  expect(getQuestionFilters).toHaveBeenCalledTimes(2);
});

it("keeps pagination bounded when there are thousands of question pages", async () => {
  getQuestionBank.mockResolvedValue(page([question], 12000, 1000));
  render(<AdminQuestionBankManagementPage />);
  await screen.findByText("Original question");
  const pagination = screen.getByRole("navigation", { name: "Phân trang" });
  expect(within(pagination).getAllByRole("button").length).toBeLessThanOrEqual(7);
  fireEvent.click(within(pagination).getByRole("button", { name: "Trang 1000", exact: true }));
  await waitFor(() => expect(getQuestionBank.mock.calls.at(-1)?.[0].page).toBe(999));
});

it("shows save errors inside the form and retains the draft", async () => {
  updateQuestion.mockRejectedValue(new Error("Save failed"));
  render(<AdminQuestionBankManagementPage />);
  fireEvent.click(await screen.findByTitle("Sửa câu hỏi"));
  fireEvent.click(screen.getByRole("button", { name: "Cập Nhật" }));
  const modal = document.querySelector(".admin-problem-modal") as HTMLElement;
  expect((await within(modal).findByRole("alert")).textContent).toContain("Save failed");
  expect((screen.getByPlaceholderText("Nhập nội dung câu hỏi phỏng vấn...") as HTMLTextAreaElement).value).toBe(question.question);
});

it("propagates batch failures to the import modal", async () => {
  batchCreateQuestions.mockRejectedValue(new Error("Batch failed"));
  render(<AdminQuestionBankManagementPage />);
  fireEvent.click(screen.getByText("Import JSON"));
  const modal = document.querySelector(".admin-problem-modal") as HTMLElement;
  fireEvent.change(within(modal).getByRole("textbox"), { target: { value: '{"question":"q","answer":"a"}' } });
  fireEvent.click(screen.getByRole("button", { name: "Import (1 câu)" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Batch failed");
});

it("uses actual level values returned by the backend", async () => {
  render(<AdminQuestionBankManagementPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Mid", exact: true }));
  await waitFor(() => expect(getQuestionBank.mock.calls.at(-1)?.[0].level).toBe("Mid"));
  expect(screen.getByRole("button", { name: "Lead", exact: true })).toBeTruthy();
});

it("shows and retries filter metadata failures", async () => {
  getQuestionFilters.mockRejectedValueOnce(new Error("Filters failed")).mockResolvedValue(options);
  render(<AdminQuestionBankManagementPage />);
  expect((await screen.findByRole("alert")).textContent).toContain("Filters failed");
  fireEvent.click(screen.getByText("Tải lại bộ lọc"));
  await screen.findByRole("button", { name: "Mid", exact: true });
  expect(screen.queryByRole("alert")).toBeNull();
});

it("combines category, domain and level filters and clears them back to page zero", async () => {
  getQuestionBank.mockResolvedValue(page([question], 13, 2));
  render(<AdminQuestionBankManagementPage />); await screen.findByText("Original question");
  fireEvent.click(screen.getByRole("button", { name: "Sau", exact: true }));
  await waitFor(() => expect(getQuestionBank.mock.calls.at(-1)?.[0].page).toBe(1));
  fireEvent.change(screen.getByLabelText("Danh mục", { exact: true }), { target: { value: "Technical" } });
  fireEvent.change(screen.getByLabelText("Lĩnh vực", { exact: true }), { target: { value: "General Tech" } });
  fireEvent.click(screen.getByRole("button", { name: "Mid", exact: true }));
  await waitFor(() => expect(getQuestionBank.mock.calls.at(-1)?.[0]).toMatchObject({ category: "Technical", domain: "General Tech", level: "Mid", page: 0 }));
  fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc", exact: true }));
  await waitFor(() => expect(getQuestionBank.mock.calls.at(-1)?.[0]).toMatchObject({ keyword: "", category: "", domain: "", level: "", page: 0 }));
});

it("labels page-only status counts separately from the total matching questions", async () => {
  getQuestionBank.mockResolvedValue(page([{ ...question, id: "published", status: "PUBLISHED" }, { ...question, id: "draft", status: "DRAFT" }, { ...question, id: "archived", status: "ARCHIVED" }], 120, 10));
  render(<AdminQuestionBankManagementPage />);
  const metrics = await screen.findByRole("region", { name: "Thống kê câu hỏi" });
  await waitFor(() => expect(within(metrics).getByText("120", { exact: true })).toBeTruthy());
  expect(within(metrics).getAllByText("1", { exact: true })).toHaveLength(3);
  expect(within(metrics).getAllByText("Trong trang hiện tại")).toHaveLength(3);
});

it("keeps archive errors inside the confirmation dialog and leaves the question intact", async () => {
  deleteQuestion.mockRejectedValue(new Error("Archive failed"));
  render(<AdminQuestionBankManagementPage />); await screen.findByText("Original question");
  fireEvent.click(screen.getByTitle("Lưu trữ câu hỏi"));
  const dialog = screen.getByRole("dialog", { name: "Xác nhận lưu trữ câu hỏi" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Lưu trữ câu hỏi", exact: true }));
  expect((await within(dialog).findByRole("alert")).textContent).toContain("Archive failed");
  expect(getQuestionBank).toHaveBeenCalledOnce();
});

it("opens full question details with keyboard focus and closes them using Escape", async () => {
  render(<AdminQuestionBankManagementPage />); await screen.findByText("Original question");
  const opener = screen.getByTitle("Xem chi tiết câu hỏi"); opener.focus(); fireEvent.click(opener);
  const dialog = screen.getByRole("dialog", { name: "Chi tiết câu hỏi" });
  expect(within(dialog).getByText("Original answer")).toBeTruthy();
  expect(within(dialog).getByText("Engineer, Backend")).toBeTruthy();
  fireEvent.keyDown(dialog, { key: "Tab" });
  expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Đóng chi tiết" }));
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull(); expect(document.activeElement).toBe(opener);
});
