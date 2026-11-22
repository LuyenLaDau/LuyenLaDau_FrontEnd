import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Sidebar from "../src/components/layout/Sidebar";
import AdminRoute from "../src/components/guards/AdminRoute";
import AdminAiManagementPage from "../src/pages/admin/AdminAiManagementPage";

const { api, auth } = vi.hoisted(() => ({
  api: { getAiStatus: vi.fn(), getAiSystemAccess: vi.fn(), setAiSystemAccess: vi.fn(), testAi: vi.fn(), getKnowledge: vi.fn(), createKnowledge: vi.fn(), updateKnowledge: vi.fn(), deleteKnowledge: vi.fn() },
  auth: { user: { userId: 1, username: "admin", email: "admin@example.test", role: "ADMIN", hasPassword: true }, isLoading: false, logout: vi.fn() },
}));
vi.mock("../src/services/adminService", () => ({ default: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => auth }));

const document = { id: 9, content: "Indexes speed up database lookups.", metadata: { doc_type: "qa", custom: { keep: true } }, version: "a".repeat(64) };
const open = () => render(<MemoryRouter initialEntries={["/admin/ai"]}><Sidebar /><Routes>
  <Route element={<AdminRoute />}><Route path="/admin/ai" element={<AdminAiManagementPage />} /></Route>
  <Route path="/dashboard" element={<p>Dashboard destination</p>} />
</Routes></MemoryRouter>);

beforeEach(() => {
  vi.resetAllMocks(); api.getAiSystemAccess.mockResolvedValue({ enabled: true }); auth.user.role = "ADMIN";
  api.getAiStatus.mockResolvedValue({ reachable: true, provider: "local", model: "fixture-model", embeddingModel: "multilingual", embeddingLoaded: false, contextWindow: 8192, hybridMemoryEnabled: true, recentTurns: 4 });
  api.getKnowledge.mockResolvedValue({ content: [document], totalElements: 1, totalPages: 1, currentPage: 0, pageSize: 12 });
  api.createKnowledge.mockResolvedValue(document); api.updateKnowledge.mockResolvedValue(document); api.deleteKnowledge.mockResolvedValue(undefined);
  api.testAi.mockResolvedValue({ provider: "local", model: "fixture-model", response: "An index speeds up reads.", durationMs: 42 });
});

it("exposes a dedicated admin menu entry with model and knowledge details, without running inference on load", async () => {
  open();
  expect(await screen.findByText("fixture-model")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Quản lý AI" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Tổng quan quản trị" }).getAttribute("aria-current")).toBeNull();
  expect(await screen.findByText(document.content, { selector: "p" })).toBeTruthy();
  fireEvent.click(screen.getByText("Xem toàn bộ tài liệu"));
  expect(screen.getByText(/"keep": true/)).toBeTruthy();
  expect(api.testAi).not.toHaveBeenCalled();
});

it("blocks regular users before loading administrator data", async () => {
  auth.user.role = "USER"; open();
  expect(await screen.findByText("Dashboard destination")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Quản lý AI" })).toBeNull();
  expect(api.getAiStatus).not.toHaveBeenCalled(); expect(api.getKnowledge).not.toHaveBeenCalled();
});

it("creates a document and reloads only after it has been saved", async () => {
  open(); await screen.findByText(document.content, { selector: "p" });
  fireEvent.click(screen.getByRole("button", { name: "Thêm tài liệu" }));
  const dialog = screen.getByRole("dialog");
  expect(api.createKnowledge).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Nội dung tài liệu"), { target: { value: "Explain transactions" } });
  fireEvent.change(within(dialog).getByLabelText("Nguồn"), { target: { value: "Manual reference" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Lưu tài liệu" }));
  await waitFor(() => expect(api.createKnowledge).toHaveBeenCalledOnce());
  expect(api.createKnowledge.mock.calls[0][0]).toEqual({ content: "Explain transactions", metadata: { doc_type: "knowledge", source_file: "Manual reference" } });
  expect(await screen.findByText("Đã thêm tài liệu và tạo embedding.")).toBeTruthy();
  await waitFor(() => expect(api.getKnowledge).toHaveBeenCalledTimes(2));
});

it("preserves original metadata and version on edit and retains the form on conflict", async () => {
  open(); await screen.findByText(document.content, { selector: "p" });
  api.updateKnowledge.mockRejectedValue(new Error("Tài liệu đã thay đổi. Hãy tải lại."));
  fireEvent.click(screen.getByRole("button", { name: "Sửa" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Nội dung tài liệu"), { target: { value: "Updated content" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Lưu tài liệu" }));
  expect(await within(dialog).findByRole("alert")).toBeTruthy();
  expect(api.updateKnowledge.mock.calls[0].slice(0, 2)).toEqual([document, { content: "Updated content", metadata: document.metadata }]);
  expect((within(dialog).getByLabelText("Nội dung tài liệu") as HTMLTextAreaElement).value).toBe("Updated content");
  expect(api.getKnowledge).toHaveBeenCalledOnce();
});

it("requires delete confirmation and returns to the previous page when its last document disappears", async () => {
  let deleted = false;
  api.getKnowledge.mockImplementation(async (page: number) => ({ content: [document], totalElements: deleted ? 12 : 13, totalPages: deleted ? 1 : 2, currentPage: page, pageSize: 12 }));
  api.deleteKnowledge.mockImplementation(async () => { deleted = true; });
  open(); await screen.findByText(document.content, { selector: "p" });
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.[0]).toBe(1));
  await screen.findByText(document.content, { selector: "p" });
  fireEvent.click(screen.getByRole("button", { name: "Xóa" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Hủy" }));
  expect(api.deleteKnowledge).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Xóa" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xóa tài liệu" }));
  await waitFor(() => expect(api.deleteKnowledge).toHaveBeenCalledExactlyOnceWith(document));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.[0]).toBe(0));
  expect(await screen.findByText("Đã xóa tài liệu khỏi kho tri thức.")).toBeTruthy();
});

it("resets pagination when searching and cancels superseded list requests", async () => {
  api.getKnowledge.mockResolvedValue({ content: [document], totalElements: 13, totalPages: 2 });
  open(); await screen.findByText(document.content, { selector: "p" });
  fireEvent.click(screen.getByRole("button", { name: "Sau" }));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.[0]).toBe(1));
  fireEvent.change(screen.getByLabelText("Tìm tài liệu"), { target: { value: " indexes " } });
  fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm" }));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.slice(0, 3)).toEqual([0, 12, "indexes"]));
  expect(api.getKnowledge.mock.calls[0][3].aborted).toBe(true);
});

it("clears a previous test response when a new inference fails and prevents double submission", async () => {
  open(); await screen.findByText("fixture-model");
  fireEvent.click(screen.getByRole("button", { name: "Chạy thử AI" }));
  expect(await screen.findByText("An index speeds up reads.")).toBeTruthy();
  api.testAi.mockRejectedValue(new Error("AI unavailable"));
  fireEvent.click(screen.getByRole("button", { name: "Chạy thử AI" }));
  expect(await screen.findByText("AI unavailable")).toBeTruthy();
  expect(screen.queryByText("An index speeds up reads.")).toBeNull();
  let complete!: (value: unknown) => void;
  api.testAi.mockReturnValue(new Promise(resolve => { complete = resolve; }));
  fireEvent.click(screen.getByRole("button", { name: "Chạy thử AI" }));
  const button = screen.getByRole("button", { name: "Đang chạy thử…" });
  fireEvent.click(button); expect((button as HTMLButtonElement).disabled).toBe(true);
  expect(api.testAi).toHaveBeenCalledTimes(3);
  complete({ provider: "local", model: "fixture-model", response: "Recovered response", durationMs: 100 });
  expect(await screen.findByText("Recovered response")).toBeTruthy();
});

it("keeps unavailable knowledge distinct from an empty database and allows retry", async () => {
  api.getKnowledge.mockRejectedValueOnce(new Error("Knowledge store unavailable"));
  api.getAiStatus.mockResolvedValue({ reachable: false });
  open(); expect(await screen.findByText("Knowledge store unavailable")).toBeTruthy();
  expect(screen.queryByText("Kho tri thức chưa có tài liệu.")).toBeNull();
  expect(await screen.findByText("Không kết nối được dịch vụ AI")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Tải lại kho tri thức" }));
  expect(await screen.findByText(document.content, { selector: "p" })).toBeTruthy();
});

it("can submit the same search again after a failed request", async () => {
  open(); await screen.findByText(document.content, { selector: "p" });
  api.getKnowledge.mockRejectedValueOnce(new Error("Temporary pooler failure"));
  fireEvent.change(screen.getByLabelText("Tìm tài liệu"), { target: { value: "indexes" } });
  fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm", exact: true }));
  await screen.findByText("Temporary pooler failure");
  expect(screen.queryByText(document.content, { selector: "p" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm", exact: true }));
  expect(await screen.findByText(document.content, { selector: "p" })).toBeTruthy();
  expect(api.getKnowledge.mock.calls.at(-1)?.slice(0, 3)).toEqual([0, 12, "indexes"]);
});

it("hides a previous model after status refresh fails and retries independently of knowledge", async () => {
  open(); await screen.findByText("fixture-model");
  api.getAiStatus.mockRejectedValueOnce(new Error("Status unavailable"));
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra kết nối", exact: true }));
  await screen.findByText("Status unavailable");
  expect(screen.queryByText("fixture-model")).toBeNull();
  expect(screen.getByText(document.content, { selector: "p" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại kết nối", exact: true }));
  expect(await screen.findByText("fixture-model")).toBeTruthy();
  expect(api.getKnowledge).toHaveBeenCalledOnce();
});

it("clears a search and resets pagination without changing any documents", async () => {
  api.getKnowledge.mockResolvedValue({ content: [document], totalElements: 13, totalPages: 2 });
  open(); await screen.findByText(document.content, { selector: "p" });
  fireEvent.change(screen.getByLabelText("Tìm tài liệu"), { target: { value: "indexes" } });
  fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm", exact: true }));
  await screen.findByText(document.content, { selector: "p" });
  fireEvent.click(screen.getByRole("button", { name: "Sau", exact: true }));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.[0]).toBe(1));
  fireEvent.click(screen.getByRole("button", { name: "Xóa tìm kiếm", exact: true }));
  await waitFor(() => expect(api.getKnowledge.mock.calls.at(-1)?.slice(0, 3)).toEqual([0, 12, ""]));
  expect((screen.getByLabelText("Tìm tài liệu") as HTMLInputElement).value).toBe("");
  expect(api.updateKnowledge).not.toHaveBeenCalled();
  expect(api.deleteKnowledge).not.toHaveBeenCalled();
});
