import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminUserManagementPage from "../src/pages/admin/AdminUserManagementPage";
import ContentStatusActions from "../src/pages/admin/ContentStatusActions";
import { parseQuestionImport } from "../src/utils/questionBankValidation";

const api = vi.hoisted(() => ({ getUsers: vi.fn(), getAiSystemAccess: vi.fn(), setAiSystemAccess: vi.fn(), setUserAiAccess: vi.fn(), getUserStatistics: vi.fn(), setUserStatus: vi.fn(), setContentStatus: vi.fn() }));
vi.mock("../src/services/adminService", () => ({ default: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 1, role: "ADMIN", authProvider: "LOCAL", hasPassword: true } }) }));
const target = { id: 2, username: "candidate", email: "candidate@example.test", role: "USER", authProvider: "LOCAL", enabled: true, emailVerified: true };
const statistics = { total: 100, active: 99, suspended: 1, administrators: 1, verified: 80, awaitingVerification: 20 };
const open = () => render(<MemoryRouter><AdminUserManagementPage /></MemoryRouter>);
beforeEach(() => {
  vi.resetAllMocks(); api.getAiSystemAccess.mockResolvedValue({ enabled: true });
  api.getUsers.mockResolvedValue({ content: [target], totalElements: 1, totalPages: 1 });
  api.getUserStatistics.mockResolvedValue(statistics);
});

it("toggles AI for one user without locking their account and preserves a failed confirmation", async () => {
  let aiEnabled = true;
  api.getUsers.mockImplementation(async () => ({ content: [{ ...target, aiEnabled }], totalElements: 1, totalPages: 1 }));
  open(); await screen.findByText("candidate");
  fireEvent.click(screen.getByRole("button", { name: "Tắt AI", exact: true }));
  const dialog = screen.getByRole("dialog", { name: "Xác nhận tắt AI cho tài khoản" });
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  api.setUserAiAccess.mockRejectedValueOnce(new Error("Xác nhận chưa hợp lệ"));
  fireEvent.click(within(dialog).getByRole("button", { name: "Tắt AI", exact: true }));
  await within(dialog).findByText("Xác nhận chưa hợp lệ");
  expect(screen.getByText("AI được phép")).toBeTruthy(); expect(api.getUsers).toHaveBeenCalledOnce();
  api.setUserAiAccess.mockImplementationOnce(async () => { aiEnabled = false; });
  fireEvent.click(within(dialog).getByRole("button", { name: "Tắt AI", exact: true }));
  expect(await screen.findByText("AI đã tắt")).toBeTruthy();
  expect(api.setUserAiAccess.mock.calls[1]).toEqual([2, false, { currentPassword: "AdminPassword123!" }]);
  expect(api.setUserStatus).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Bật AI", exact: true })).toBeTruthy();
});

it("requires explicit identity confirmation before suspension and keeps credentials out of browser storage", async () => {
  open(); await screen.findByText("candidate");
  fireEvent.click(screen.getByRole("button", { name: "Khóa tài khoản" }));
  expect(api.setUserStatus).not.toHaveBeenCalled();
  const dialog = screen.getByRole("dialog", { name: "Xác nhận khóa tài khoản" });
  fireEvent.change(within(dialog).getByLabelText("Lý do khóa"), { target: { value: "Spam" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Khóa tài khoản" }));
  expect(await within(dialog).findByRole("alert")).toBeTruthy(); expect(api.setUserStatus).not.toHaveBeenCalled();
  api.setUserStatus.mockResolvedValue({ ...target, enabled: false });
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "MyAdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Khóa tài khoản" }));
  await waitFor(() => expect(api.setUserStatus).toHaveBeenCalledExactlyOnceWith(2, false, "Spam", { currentPassword: "MyAdminPassword123!" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(JSON.stringify(localStorage)).not.toContain("MyAdminPassword123!"); expect(JSON.stringify(sessionStorage)).not.toContain("MyAdminPassword123!");
});

it("provides no role assignment or role filter and protects the sole administrator", async () => {
  api.getUsers.mockResolvedValue({ content: [target, { ...target, id: 1, username: "system-admin", email: "admin@example.test", role: "ADMIN" }], totalElements: 2, totalPages: 1 });
  open(); await screen.findByText("system-admin");
  expect(screen.queryByRole("button", { name: "Đổi quyền" })).toBeNull();
  expect(screen.queryByLabelText("Quyền")).toBeNull();
  const adminRow = screen.getByText("system-admin").closest("tr")!;
  expect(within(adminRow).queryByRole("button")).toBeNull();
  expect(within(adminRow).getByText("Quản trị viên hệ thống")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Khóa tài khoản" })).toHaveLength(1);
});

it("requires a reason for suspension, preserves the account and recovers when its last filtered page disappears", async () => {
  let enabled = true;
  const rows = Array.from({ length: 13 }, (_, i) => ({ ...target, id: i + 2, username: `candidate-${i + 2}`, email: `candidate-${i + 2}@example.test` }));
  api.getUsers.mockImplementation(async filters => {
    const matching = enabled ? rows : rows.slice(0, 12);
    return { content: matching.slice(filters.page * filters.size, (filters.page + 1) * filters.size), totalElements: matching.length, totalPages: Math.ceil(matching.length / filters.size) };
  });
  api.setUserStatus.mockImplementation(async () => { enabled = false; return { ...target, enabled: false }; });
  open(); await screen.findByText("candidate-2");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("candidate-14");
  fireEvent.click(screen.getByRole("button", { name: "Khóa tài khoản" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Khóa tài khoản" }));
  expect(await within(dialog).findByRole("alert")).toBeTruthy(); expect(api.setUserStatus).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Lý do khóa"), { target: { value: "Spam" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Khóa tài khoản" }));
  await screen.findByText("candidate-2");
  expect(api.setUserStatus).toHaveBeenCalledExactlyOnceWith(14, false, "Spam", { currentPassword: "AdminPassword123!" });
  expect(api.getUsers.mock.calls.at(-1)![0].page).toBe(0);
});

it("does not treat filtered totals as global account statistics and cancels superseded requests", async () => {
  open(); await screen.findByText("candidate");
  expect(screen.getByText("100")).toBeTruthy();
  expect(screen.getByText("Khớp bộ lọc: 1 tài khoản.")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Tìm tài khoản"), { target: { value: "someone" } });
  await waitFor(() => expect(api.getUsers.mock.calls.at(-1)![0].keyword).toBe("someone"));
  expect(api.getUsers.mock.calls[0][1].aborted).toBe(true);
});

it("resets pagination for status tabs and clears both search and status filters", async () => {
  const rows = Array.from({ length: 13 }, (_, index) => ({ ...target, id: index + 2, username: `candidate-${index + 2}`, enabled: index < 12 }));
  api.getUsers.mockImplementation(async filters => {
    const matching = rows.filter(row => (filters.enabled === undefined || row.enabled === filters.enabled) && (!filters.keyword || row.username.includes(filters.keyword)));
    return { content: matching.slice(filters.page * filters.size, (filters.page + 1) * filters.size), totalElements: matching.length, totalPages: Math.ceil(matching.length / filters.size) };
  });
  open(); await screen.findByText("candidate-2");
  fireEvent.click(screen.getByRole("button", { name: "Sau" })); await screen.findByText("candidate-14");
  fireEvent.click(screen.getByRole("button", { name: "Đang hoạt động", exact: true }));
  await screen.findByText("candidate-2");
  expect(api.getUsers.mock.calls.at(-1)![0]).toMatchObject({ enabled: true, page: 0 });
  expect(screen.getByRole("button", { name: "Đang hoạt động", exact: true }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.change(screen.getByLabelText("Tìm tài khoản"), { target: { value: "absent" } });
  expect(await screen.findByText("Không tìm thấy người dùng nào.")).toBeTruthy();
  expect(screen.getByText("100", { exact: true })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc", exact: true }));
  await screen.findByText("candidate-2");
  expect(api.getUsers.mock.calls.at(-1)![0]).toMatchObject({ keyword: "", page: 0 });
  expect(api.getUsers.mock.calls.at(-1)![0].enabled).toBeUndefined();
  expect((screen.getByLabelText("Tìm tài khoản") as HTMLInputElement).value).toBe("");
});

it("does not keep old global totals when refreshing statistics fails and can recover", async () => {
  open(); await screen.findByText("100", { exact: true }); await screen.findByText("candidate");
  api.getUserStatistics.mockRejectedValueOnce(new Error("Statistics unavailable"));
  fireEvent.click(screen.getByRole("button", { name: "Làm mới dữ liệu" }));
  expect(await screen.findByText("Statistics unavailable")).toBeTruthy();
  const metrics = screen.getByRole("region", { name: "Thống kê tài khoản" });
  expect(within(metrics).queryByText("100", { exact: true })).toBeNull();
  expect(within(metrics).getAllByText("—")).toHaveLength(5);
  expect(await screen.findByText("candidate")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại thống kê" }));
  expect(await within(metrics).findByText("100", { exact: true })).toBeTruthy();
});

it("reactivates a user with identity confirmation and no suspension reason", async () => {
  api.getUsers.mockResolvedValue({ content: [{ ...target, enabled: false, disabledReason: "Spam" }], totalElements: 1, totalPages: 1 });
  api.setUserStatus.mockResolvedValue({ ...target, enabled: true });
  open(); await screen.findByText("candidate");
  fireEvent.click(screen.getByRole("button", { name: "Mở khóa", exact: true }));
  const dialog = screen.getByRole("dialog", { name: "Xác nhận mở khóa" });
  expect(within(dialog).queryByLabelText("Lý do khóa")).toBeNull();
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Mở khóa", exact: true }));
  await waitFor(() => expect(api.setUserStatus).toHaveBeenCalledExactlyOnceWith(2, true, "", { currentPassword: "AdminPassword123!" }));
});

it("sends the reviewed content version on publication and does not publish before confirmation", async () => {
  const changed = vi.fn(); api.setContentStatus.mockResolvedValue(undefined);
  render(<MemoryRouter><ContentStatusActions kind="problems" id={3} title="Example" status="DRAFT" version={7} onChanged={changed} /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Xuất bản" })); expect(api.setContentStatus).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xuất bản" }));
  await waitFor(() => expect(api.setContentStatus).toHaveBeenCalledExactlyOnceWith("problems", 3, "PUBLISHED", 7));
  expect(changed).toHaveBeenCalledOnce();
});

it("rejects repeated question text in an import before making any API request", () => {
  expect(() => parseQuestionImport(JSON.stringify([{ question: "Same  question", answer: "a" }, { question: "same question", answer: "b" }]))).toThrow("Mục thứ 2");
});
