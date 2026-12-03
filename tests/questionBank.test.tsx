import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import QuestionBankPage from "../src/pages/library/QuestionBankPage";
import type { QuestionBankItem } from "../src/types/questionBank.types";
import type { QuestionStudyStatus, SavedQuestion } from "../src/types/questionBank.types";

const { getQuestions, getFilters, getSavedIds, getSavedSummary, getSavedQuestions, getSavedQuestion, saveQuestion, unsaveQuestion } = vi.hoisted(() => ({
  getQuestions: vi.fn(), getFilters: vi.fn(), getSavedIds: vi.fn(), getSavedSummary: vi.fn(), getSavedQuestions: vi.fn(), getSavedQuestion: vi.fn(), saveQuestion: vi.fn(), unsaveQuestion: vi.fn(),
}));
vi.mock("../src/services", () => ({ questionBankService: { getQuestions, getFilters, getSavedIds, getSavedSummary, getSavedQuestions, getSavedQuestion, saveQuestion, unsaveQuestion } }));
vi.mock("../src/components", async () => ({ Badge: (await import("../src/components/ui/Badge")).default }));
const item: QuestionBankItem = {
  id: "question-1", category: "Technical", domain: "General Tech", level: "Junior",
  skills: ["React"], targetRoles: ["Frontend Engineer"], question: "Initial question", answer: "Initial answer",
  createdAt: "", updatedAt: "",
};
const page = (question: string) => ({ content: [{ ...item, question }], totalElements: 1, totalPages: 1 });
let collection: SavedQuestion[] = [];

beforeEach(() => {
  vi.resetAllMocks();
  getFilters.mockResolvedValue({ categories: ["Technical", "Behavioral"], levels: ["Junior", "Senior"], domains: ["General Tech"] });
  getQuestions.mockResolvedValue(page("Initial question"));
  collection = [];
  getSavedIds.mockImplementation(async (ids: string[]) => collection.map(record => record.question.id).filter(id => ids.includes(id)));
  getSavedSummary.mockImplementation(async () => ({ total: collection.length, toReview: collection.filter(record => record.studyStatus === "TO_REVIEW").length,
    reviewing: collection.filter(record => record.studyStatus === "REVIEWING").length, mastered: collection.filter(record => record.studyStatus === "MASTERED").length }));
  getSavedQuestions.mockImplementation(async ({ studyStatus }: { studyStatus?: QuestionStudyStatus }) => {
    const content = collection.filter(record => !studyStatus || record.studyStatus === studyStatus);
    return { content, totalElements: content.length, totalPages: content.length ? 1 : 0 };
  });
  getSavedQuestion.mockImplementation(async (id: string) => collection.find(record => record.question.id === id));
  saveQuestion.mockImplementation(async (id: string, body = {}) => {
    const existing = collection.find(record => record.question.id === id);
    const record = { id: "saved-1", question: item, notes: "", studyStatus: "TO_REVIEW", version: 0, savedAt: "", updatedAt: "", ...existing, ...body } as SavedQuestion;
    collection = [...collection.filter(record => record.question.id !== id), record]; return record;
  });
  unsaveQuestion.mockImplementation(async (id: string) => { collection = collection.filter(record => record.question.id !== id); });
});
afterEach(() => vi.useRealTimers());

it("saves a question, reads the collection, edits private notes and status, and removes it", async () => {
  render(<QuestionBankPage />);
  const bookmark = await screen.findByRole("button", { name: "Lưu câu hỏi: Initial question" });
  await waitFor(() => expect((bookmark as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(bookmark);
  await screen.findByRole("button", { name: "Bỏ lưu: Initial question" }, { timeout: 5000 });
  fireEvent.click(screen.getByRole("button", { name: /Câu hỏi đã lưu/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Ôn tập & ghi chú" }, { timeout: 5000 }));
  const notes = await screen.findByLabelText("Ghi chú riêng", {}, { timeout: 5000 });
  fireEvent.change(notes, { target: { value: "Ví dụ của riêng tôi" } });
  fireEvent.click(screen.getByRole("radio", { name: "Đã nắm vững" }));
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(collection[0].notes).toBe("Ví dụ của riêng tôi"), { timeout: 5000 });
  expect(collection[0].studyStatus).toBe("MASTERED");
  await screen.findByRole("button", { name: "Bỏ lưu: Initial question" }, { timeout: 5000 });
  fireEvent.click(screen.getByRole("button", { name: "Bỏ lưu: Initial question" }));
  expect(await screen.findByText("Để dành những câu hỏi bạn muốn quay lại", {}, { timeout: 5000 })).toBeTruthy();
  expect(unsaveQuestion).toHaveBeenCalledWith("question-1");
}, 30000);

it("keeps the bookmark unsaved and reports an error when the server rejects saving", async () => {
  saveQuestion.mockRejectedValueOnce(new Error("Chưa lưu được"));
  render(<QuestionBankPage />);
  const bookmark = await screen.findByRole("button", { name: "Lưu câu hỏi: Initial question" });
  await waitFor(() => expect((bookmark as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(bookmark);
  expect((await screen.findByRole("alert")).textContent).toContain("Chưa lưu được");
  expect(screen.queryByRole("button", { name: "Bỏ lưu: Initial question" })).toBeNull();
  expect(collection).toHaveLength(0);
  expect(screen.queryByRole("radio")).toBeNull();
});

it.each([
  ["TO_REVIEW", "Muốn ôn tập"], ["REVIEWING", "Đang ôn tập"], ["MASTERED", "Đã nắm vững"],
] as const)("opens study choices after saving and persists %s through reopening and filtering", async (status, label) => {
  const view = render(<QuestionBankPage />);
  const bookmark = await screen.findByRole("button", { name: "Lưu câu hỏi: Initial question" });
  await waitFor(() => expect((bookmark as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(bookmark);
  const choice = await screen.findByRole("radio", { name: label });
  fireEvent.click(choice);
  expect((choice as HTMLInputElement).checked).toBe(true);
  expect(screen.getAllByRole("radio").filter(radio => (radio as HTMLInputElement).checked)).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(saveQuestion).toHaveBeenCalledTimes(2));
  expect(saveQuestion).toHaveBeenLastCalledWith(item.id, { notes: "", studyStatus: status, version: 0 });
  await waitFor(() => expect(collection[0].studyStatus).toBe(status));
  const progressFilter = await screen.findByRole("button", { name: new RegExp(label + "\\s*1") });
  fireEvent.click(progressFilter);
  await waitFor(() => expect(getSavedQuestions).toHaveBeenLastCalledWith(expect.objectContaining({ studyStatus: status, page: 0 }), expect.any(AbortSignal)));
  expect(await screen.findByText("Initial question")).toBeTruthy();
  view.unmount();
  render(<QuestionBankPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ôn tập & ghi chú" }, { timeout: 5000 }));
  expect((await screen.findByRole("radio", { name: label }) as HTMLInputElement).checked).toBe(true);
}, 15000);

it("preserves selected status and draft notes on a failed update and retries with the record version", async () => {
  collection = [{ id: "saved-1", question: item, notes: "Saved note", studyStatus: "REVIEWING", version: 7, savedAt: "", updatedAt: "" }];
  render(<QuestionBankPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ôn tập & ghi chú" }, { timeout: 5000 }));
  const notes = await screen.findByLabelText("Ghi chú riêng");
  expect((screen.getByRole("radio", { name: "Đang ôn tập" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.change(notes, { target: { value: "My revised note" } });
  fireEvent.click(screen.getByRole("radio", { name: "Đã nắm vững" }));
  saveQuestion.mockRejectedValueOnce(new Error("Update failed"));
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Update failed");
  expect(collection[0]).toMatchObject({ studyStatus: "REVIEWING", notes: "Saved note" });
  expect((notes as HTMLTextAreaElement).value).toBe("My revised note");
  expect((screen.getByRole("radio", { name: "Đã nắm vững" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(collection[0]).toMatchObject({ notes: "My revised note", studyStatus: "MASTERED" }));
  expect(saveQuestion).toHaveBeenLastCalledWith(item.id, { notes: "My revised note", studyStatus: "MASTERED", version: 7 });
});

it("ignores old responses after the user changes category again", async () => {
  let resolveOld!: (data: object) => void;
  let resolveNew!: (data: object) => void;
  getQuestions.mockResolvedValueOnce(page("Initial question"))
    .mockReturnValueOnce(new Promise((resolve) => { resolveOld = resolve; }))
    .mockReturnValueOnce(new Promise((resolve) => { resolveNew = resolve; }));
  render(<QuestionBankPage />);
  await screen.findByText("Initial question");
  fireEvent.click(screen.getByRole("button", { name: "Kỹ thuật", exact: true }));
  await waitFor(() => expect(getQuestions).toHaveBeenCalledTimes(2));
  fireEvent.click(screen.getByRole("button", { name: "Hành vi và tình huống" }));
  await waitFor(() => expect(getQuestions).toHaveBeenCalledTimes(3));
  expect(getQuestions.mock.calls[1][1].aborted).toBe(true);
  await act(async () => { resolveNew(page("LATEST question")); });
  await act(async () => { resolveOld(page("STALE question")); });
  expect(screen.getByText("LATEST question")).toBeTruthy();
  expect(screen.queryByText("STALE question")).toBeNull();
  expect(screen.getByRole("button", { name: "Hành vi và tình huống" }).className).toContain("--active");
});

it("shows initial API errors and can retry the same query", async () => {
  getQuestions.mockRejectedValueOnce(new Error("Backend unavailable"));
  render(<QuestionBankPage />);
  expect((await screen.findByRole("alert")).textContent).toContain("Backend unavailable");
  expect(screen.queryByText("Không tìm thấy câu hỏi nào phù hợp.")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(await screen.findByText("Initial question")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(getQuestions).toHaveBeenCalledTimes(2);
});

it("does not show previous results as if they matched a failed filter request", async () => {
  getQuestions.mockResolvedValueOnce(page("Initial question")).mockRejectedValueOnce(new Error("Network failed"));
  render(<QuestionBankPage />);
  await screen.findByText("Initial question");
  fireEvent.click(screen.getByRole("button", { name: "Hành vi và tình huống" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Network failed");
  expect(screen.queryByText("Initial question")).toBeNull();
});

it("recovers to the last valid page if the requested page no longer exists", async () => {
  getQuestions.mockResolvedValueOnce({ ...page("Initial question"), totalElements: 13, totalPages: 2 })
    .mockResolvedValueOnce({ content: [], totalElements: 12, totalPages: 1 })
    .mockResolvedValueOnce({ ...page("Remaining question"), totalElements: 12 });
  render(<QuestionBankPage />);
  await screen.findByText("Initial question");
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  expect(await screen.findByText("Remaining question")).toBeTruthy();
  expect(getQuestions.mock.calls.map(([params]) => params.page)).toEqual([0, 1, 0]);
  expect(screen.queryByText("Không tìm thấy câu hỏi nào phù hợp.")).toBeNull();
});

it("shows real empty results separately from errors", async () => {
  getQuestions.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });
  render(<QuestionBankPage />);
  expect(await screen.findByText("Không tìm thấy câu hỏi nào phù hợp.")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("shows filter loading errors and retries without losing the question list", async () => {
  getFilters.mockRejectedValueOnce(new Error("Filter API unavailable"));
  render(<QuestionBankPage />);
  expect((await screen.findByRole("alert")).textContent).toContain("Filter API unavailable");
  expect(await screen.findByText("Initial question")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Tải lại bộ lọc" }));
  expect(await screen.findByRole("button", { name: "Kỹ thuật", exact: true })).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(getQuestions).toHaveBeenCalledTimes(1);
});

it("expands and collapses answers and clears expansion when changing level", async () => {
  render(<QuestionBankPage />);
  await screen.findByText("Initial question");
  expect(screen.queryByText("Initial answer")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Xem câu trả lời" }));
  expect(screen.getByText("Initial answer")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ẩn câu trả lời" }));
  expect(screen.queryByText("Initial answer")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Xem câu trả lời" }));
  fireEvent.click(screen.getByRole("button", { name: "Nâng cao" }));
  await screen.findByText("Initial question");
  expect(getQuestions.mock.calls.at(-1)?.[0].level).toBe("Senior");
  expect(screen.queryByText("Initial answer")).toBeNull();
});

it("debounces and trims search, resets its page, and does not reset pagination on mount", async () => {
  vi.useFakeTimers();
  getQuestions.mockImplementation(async ({ page: index, keyword }: { page: number; keyword?: string }) => ({
    ...page(`Question page ${index} ${keyword ?? ""}`), totalElements: 13, totalPages: 2,
  }));
  render(<QuestionBankPage />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  await act(async () => { await vi.advanceTimersByTimeAsync(401); });
  expect(getQuestions.mock.calls.map(([params]) => params.page)).toEqual([0, 1]);
  fireEvent.change(screen.getByPlaceholderText("Tìm kiếm câu hỏi..."), { target: { value: "  react  " } });
  await act(async () => { await vi.advanceTimersByTimeAsync(399); });
  expect(getQuestions).toHaveBeenCalledTimes(2);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(getQuestions).toHaveBeenCalledTimes(3);
  expect(getQuestions.mock.calls[2][0]).toMatchObject({ keyword: "react", page: 0 });
  expect(screen.getByText("Question page 0 react")).toBeTruthy();
});

it("cancels pending question and filter requests on unmount", () => {
  getQuestions.mockReturnValue(new Promise(() => {}));
  getFilters.mockReturnValue(new Promise(() => {}));
  const { unmount } = render(<QuestionBankPage />);
  const questionSignal: AbortSignal = getQuestions.mock.calls[0][1];
  const filterSignal: AbortSignal = getFilters.mock.calls[0][0];
  unmount();
  expect(questionSignal.aborted).toBe(true);
  expect(filterSignal.aborted).toBe(true);
});

it("resets to the first page and closes the answer when changing the page size", async () => {
  getQuestions.mockImplementation(async ({ page: index, size }: { page: number; size: number }) => ({
    ...page(`Question ${index * size + 1}`), totalElements: 55, totalPages: Math.ceil(55 / size),
  }));
  render(<QuestionBankPage />); await screen.findByText("Question 1");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("Question 13");
  fireEvent.click(screen.getByRole("button", { name: "Xem câu trả lời" }));
  expect(screen.getByText("Initial answer")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Số mục mỗi trang"), { target: { value: "24" } });
  await screen.findByText("Question 1");
  expect(getQuestions.mock.calls.at(-1)?.[0]).toMatchObject({ page: 0, size: 24 });
  expect(screen.queryByText("Initial answer")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("Question 25");
  fireEvent.click(screen.getByRole("button", { name: "Kỹ thuật", exact: true }));
  await screen.findByText("Question 1");
  expect(getQuestions.mock.calls.at(-1)?.[0]).toMatchObject({ page: 0, size: 24, category: "Technical" });
});
