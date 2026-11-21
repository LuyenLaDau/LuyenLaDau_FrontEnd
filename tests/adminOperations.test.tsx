import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AdminOperationsPage from "../src/pages/admin/AdminOperationsPage";
import type { AdminAuditEvent, AdminMailJob } from "../src/types/admin.types";

const api = vi.hoisted(() => ({ getAudit: vi.fn(), getMailJobs: vi.fn(), retryMail: vi.fn() }));
vi.mock("../src/services/adminService", () => ({ default: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 10, role: "ADMIN", hasPassword: true } }) }));
const event: AdminAuditEvent = { id: "audit-1", actorId: 10, action: "USER_SUSPENDED", targetType: "USER", targetId: "42", beforeState: '{"enabled":true}', afterState: '{"enabled":false,"reason":"Spam"}', createdAt: "2026-11-20T05:30:00Z" };
const job: AdminMailJob = { id: 12, email: "candidate@example.test", purpose: "RESET_PASSWORD", attempts: 3, failed: true, nextAttemptAt: "2026-11-20T06:00:00Z", lastFailure: "SMTP_AUTHENTICATION_FAILED" };
const pending: AdminMailJob = { ...job, id: 13, email: "pending@example.test", purpose: "VERIFY_EMAIL", attempts: 0, failed: false, lastFailure: null };
const open = (section: "audit" | "mail" = "audit") => render(<MemoryRouter><AdminOperationsPage section={section} /></MemoryRouter>);
beforeEach(() => {
  vi.resetAllMocks();
  api.getAudit.mockResolvedValue({ content: [event], totalElements: 1, totalPages: 1 });
  api.getMailJobs.mockResolvedValue({ content: [job, pending], totalElements: 2, totalPages: 1 });
  api.retryMail.mockResolvedValue(undefined);
});

it("loads each dedicated page independently and labels page statistics separately from matched totals", async () => {
  api.getAudit.mockResolvedValue({ content: [event, { ...event, id: "audit-2", targetType: "PROBLEM", action: "PROBLEM_CREATED" }, { ...event, id: "audit-3", targetType: "MAIL_JOB", action: "MAIL_RETRIED" }], totalElements: 100, totalPages: 9 });
  const rendered = open();
  const metrics = await screen.findByRole("region", { name: "Thống kê nhật ký" });
  await waitFor(() => expect(within(metrics).getByText("100", { exact: true })).toBeTruthy());
  expect(within(metrics).getAllByText("Trong trang hiện tại")).toHaveLength(3);
  expect(api.getMailJobs).not.toHaveBeenCalled();
  rendered.unmount(); open("mail");
  expect(await screen.findByRole("region", { name: "Bảng hàng đợi email" })).toBeTruthy();
  expect(screen.getByText("Đặt lại mật khẩu")).toBeTruthy();
  expect(screen.getByText("Xác minh email")).toBeTruthy();
  expect(within(screen.getByRole("region", { name: "Thống kê hàng đợi email" })).getByText("3", { exact: true })).toBeTruthy();
});

it("shows full audit snapshots and returns focus after Escape", async () => {
  open();
  const trigger = await screen.findByRole("button", { name: "Xem trước / sau" });
  trigger.focus(); fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Chi tiết thay đổi" });
  expect(within(dialog).getByText(/"enabled": true/)).toBeTruthy();
  expect(within(dialog).getByText(/"reason": "Spam"/)).toBeTruthy();
  expect(within(dialog).getByText("audit-1")).toBeTruthy();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it("handles unknown historical actions and raw snapshot text without crashing", async () => {
  api.getAudit.mockResolvedValue({ content: [{ ...event, action: "LEGACY_ACTION", targetType: "LEGACY_TYPE", createdAt: "invalid-date", beforeState: "", afterState: "legacy raw text" }], totalElements: 1, totalPages: 1 });
  open(); await screen.findByText("LEGACY_ACTION");
  fireEvent.click(screen.getByRole("button", { name: "Xem trước / sau" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText("Không có dữ liệu")).toBeTruthy();
  expect(within(dialog).getByText("legacy raw text")).toBeTruthy();
  expect(within(dialog).getByText("—")).toBeTruthy();
});

it("combines action and target filters, resets the page and clears both filters", async () => {
  api.getAudit.mockResolvedValue({ content: [event], totalElements: 13, totalPages: 2 });
  open(); await screen.findByText("Khóa tài khoản", { selector: "strong" });
  fireEvent.click(screen.getByRole("button", { name: "Sau", exact: true }));
  await waitFor(() => expect(api.getAudit.mock.calls.at(-1)?.[0]).toBe(1));
  fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "USER" } });
  fireEvent.change(screen.getByLabelText("Thao tác"), { target: { value: "USER_SUSPENDED" } });
  await waitFor(() => expect(api.getAudit.mock.calls.at(-1)?.slice(0, 3)).toEqual([0, 12, { targetType: "USER", action: "USER_SUSPENDED" }]));
  expect(api.getAudit.mock.calls[0][3].aborted).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Xóa bộ lọc", exact: true }));
  await waitFor(() => expect(api.getAudit.mock.calls.at(-1)?.slice(0, 3)).toEqual([0, 12, {}]));
});

it("ignores a superseded audit filter response", async () => {
  let finishOld!: (value: unknown) => void;
  api.getAudit.mockResolvedValueOnce({ content: [event], totalElements: 1, totalPages: 1 })
    .mockReturnValueOnce(new Promise(resolve => { finishOld = resolve; }))
    .mockResolvedValueOnce({ content: [{ ...event, id: "new-event", action: "MAIL_RETRIED", targetType: "MAIL_JOB" }], totalElements: 1, totalPages: 1 });
  open(); await screen.findByText("Khóa tài khoản", { selector: "strong" });
  fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "USER" } });
  fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "MAIL_JOB" } });
  await screen.findByText("Gửi lại email", { selector: "strong" });
  await act(async () => { finishOld({ content: [event], totalElements: 1, totalPages: 1 }); });
  expect(screen.queryByText("Khóa tài khoản", { selector: "strong" })).toBeNull();
  expect(api.getAudit.mock.calls[1][3].aborted).toBe(true);
});

it.each(["audit", "mail"] as const)("hides stale %s rows and counts after a failed refresh and allows retry", async section => {
  const method = section === "audit" ? api.getAudit : api.getMailJobs;
  open(section);
  const tableName = section === "audit" ? "Bảng nhật ký hoạt động" : "Bảng hàng đợi email";
  await screen.findByRole("region", { name: tableName });
  method.mockRejectedValueOnce(new Error("Temporary failure"));
  fireEvent.click(screen.getByRole("button", { name: "Làm mới dữ liệu" }));
  await screen.findByText("Temporary failure");
  expect(screen.queryByRole("region", { name: tableName })).toBeNull();
  const metrics = screen.getByRole("region", { name: section === "audit" ? "Thống kê nhật ký" : "Thống kê hàng đợi email" });
  expect(within(metrics).getAllByText("—")).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Thử lại", exact: true }));
  expect(await screen.findByRole("region", { name: tableName })).toBeTruthy();
});

it("shows an empty filtered audit list with a clear-filter action", async () => {
  open(); await screen.findByRole("region", { name: "Bảng nhật ký hoạt động" });
  api.getAudit.mockResolvedValueOnce({ content: [], totalElements: 0, totalPages: 0 });
  fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "QUESTION" } });
  await screen.findByText("Chưa có thao tác quản trị phù hợp.");
  fireEvent.click(screen.getByRole("button", { name: "Xem tất cả thao tác", exact: true }));
  await screen.findByRole("region", { name: "Bảng nhật ký hoạt động" });
  expect(api.getAudit.mock.calls.at(-1)?.[2]).toEqual({});
});

it("only allows failed mail retries and preserves administrator confirmation and error recovery", async () => {
  open("mail");
  const table = await screen.findByRole("region", { name: "Bảng hàng đợi email" });
  const pendingRow = within(table).getByText(pending.email).closest("tr")!;
  expect((within(pendingRow).getByRole("button", { name: "Gửi lại" }) as HTMLButtonElement).disabled).toBe(true);
  const failedRow = within(table).getByText(job.email).closest("tr")!;
  fireEvent.click(within(failedRow).getByRole("button", { name: "Gửi lại" }));
  let dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
  expect(api.retryMail).not.toHaveBeenCalled();
  fireEvent.click(within(failedRow).getByRole("button", { name: "Gửi lại" }));
  dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Đưa vào hàng đợi" }));
  await within(dialog).findByText("Vui lòng xác nhận mật khẩu hoặc tài khoản Google.");
  expect(api.retryMail).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  api.retryMail.mockRejectedValueOnce(new Error("Chưa hết thời gian chờ"));
  fireEvent.click(within(dialog).getByRole("button", { name: "Đưa vào hàng đợi" }));
  await within(dialog).findByText("Chưa hết thời gian chờ");
  expect(api.getMailJobs).toHaveBeenCalledOnce();
  let finish!: () => void;
  api.retryMail.mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve; }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Đưa vào hàng đợi" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Đang thực hiện…" }));
  expect(api.retryMail).toHaveBeenCalledTimes(2);
  expect(api.retryMail.mock.calls[1]).toEqual([12, { currentPassword: "AdminPassword123!" }]);
  await act(async () => { finish(); });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(await screen.findByText("Đã đưa thư vào hàng đợi gửi lại.")).toBeTruthy();
  expect(api.getMailJobs).toHaveBeenCalledTimes(2);
});

it("returns to a valid page when a retried message disappears from the queue", async () => {
  let retried = false;
  api.getMailJobs.mockImplementation(async (page: number) => ({ content: page === 1 && retried ? [] : [job], totalElements: retried ? 12 : 13, totalPages: retried ? 1 : 2 }));
  api.retryMail.mockImplementation(async () => { retried = true; });
  open("mail"); await screen.findByText(job.email);
  fireEvent.click(screen.getByRole("button", { name: "Sau", exact: true }));
  await waitFor(() => expect(api.getMailJobs.mock.calls.at(-1)?.[0]).toBe(1));
  await screen.findByText(job.email);
  fireEvent.click(screen.getByRole("button", { name: "Gửi lại", exact: true }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Đưa vào hàng đợi" }));
  await waitFor(() => expect(api.getMailJobs.mock.calls.at(-1)?.[0]).toBe(0));
  expect(await screen.findByText("Trang 1 / 1")).toBeTruthy();
});
