import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminUserManagementPage from "../src/pages/admin/AdminUserManagementPage";
import ContentStatusActions from "../src/pages/admin/ContentStatusActions";
import { parseQuestionImport } from "../src/utils/questionBankValidation";

const api = vi.hoisted(() => ({ getUsers: vi.fn(), getUserStatistics: vi.fn(), updateUserRole: vi.fn(), setUserStatus: vi.fn(), setContentStatus: vi.fn() }));
vi.mock("../src/services/adminService", () => ({ default: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 1, role: "ADMIN", authProvider: "LOCAL", hasPassword: true } }) }));
const target = { id: 2, username: "candidate", email: "candidate@example.test", role: "USER", authProvider: "LOCAL", enabled: true, emailVerified: true };
const statistics = { total: 100, active: 99, suspended: 1, administrators: 2, verified: 80, awaitingVerification: 20 };
const open = () => render(<MemoryRouter><AdminUserManagementPage /></MemoryRouter>);
beforeEach(() => {
  vi.resetAllMocks();
  api.getUsers.mockResolvedValue({ content: [target], totalElements: 1, totalPages: 1 });
  api.getUserStatistics.mockResolvedValue(statistics);
});

it("requires explicit identity confirmation before a role change and keeps credentials out of browser storage", async () => {
  open(); await screen.findByText("candidate");
  fireEvent.click(screen.getByRole("button", { name: "Đổi quyền" }));
  expect(api.updateUserRole).not.toHaveBeenCalled();
  const dialog = screen.getByRole("dialog", { name: "Xác nhận đổi quyền" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Xác nhận đổi quyền" }));
  expect(await within(dialog).findByRole("alert")).toBeTruthy(); expect(api.updateUserRole).not.toHaveBeenCalled();
  api.updateUserRole.mockResolvedValue({ ...target, role: "ADMIN" });
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "MyAdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Xác nhận đổi quyền" }));
  await waitFor(() => expect(api.updateUserRole).toHaveBeenCalledExactlyOnceWith(2, { role: "ADMIN", currentPassword: "MyAdminPassword123!" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(JSON.stringify(localStorage)).not.toContain("MyAdminPassword123!"); expect(JSON.stringify(sessionStorage)).not.toContain("MyAdminPassword123!");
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
