import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import AiSystemControl from "../src/pages/admin/AiSystemControl";

const api = vi.hoisted(() => ({ getAiSystemAccess: vi.fn(), setAiSystemAccess: vi.fn() }));
vi.mock("../src/services/adminService", () => ({ default: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 10, role: "ADMIN", hasPassword: true } }) }));
beforeEach(() => { vi.resetAllMocks(); api.getAiSystemAccess.mockResolvedValue({ enabled: true }); });

it("requires explicit identity confirmation, retains errors and disables duplicates while saving", async () => {
  render(<AiSystemControl />);
  const off = await screen.findByRole("button", { name: "Tắt AI toàn hệ thống", exact: true });
  await waitFor(() => expect((off as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(off);
  let dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Hủy", exact: true }));
  expect(api.setAiSystemAccess).not.toHaveBeenCalled();
  fireEvent.click(off); dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Tắt AI", exact: true }));
  await within(dialog).findByRole("alert"); expect(api.setAiSystemAccess).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  api.setAiSystemAccess.mockRejectedValueOnce(new Error("Không thể lưu cấu hình"));
  fireEvent.click(within(dialog).getByRole("button", { name: "Tắt AI", exact: true }));
  await within(dialog).findByText("Không thể lưu cấu hình");
  expect(screen.getByText("Đang bật cho người dùng")).toBeTruthy();
  let finish!: (data: { enabled: boolean }) => void;
  api.setAiSystemAccess.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Tắt AI", exact: true }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Đang thực hiện…", exact: true }));
  expect(api.setAiSystemAccess).toHaveBeenCalledTimes(2);
  finish({ enabled: false });
  expect(await screen.findByRole("button", { name: "Bật AI toàn hệ thống", exact: true })).toBeTruthy();
  expect(api.setAiSystemAccess.mock.calls[1]).toEqual([false, { currentPassword: "AdminPassword123!" }]);
});

it("loads the control independently of AI health and can turn the system back on", async () => {
  api.getAiSystemAccess.mockResolvedValue({ enabled: false }); api.setAiSystemAccess.mockResolvedValue({ enabled: true });
  render(<AiSystemControl />);
  fireEvent.click(await screen.findByRole("button", { name: "Bật AI toàn hệ thống", exact: true }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/Các tài khoản bị tắt AI riêng vẫn giữ nguyên trạng thái đó/)).toBeTruthy();
  fireEvent.change(within(dialog).getByLabelText("Mật khẩu quản trị hiện tại"), { target: { value: "AdminPassword123!" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Bật AI", exact: true }));
  expect(await screen.findByText("Đang bật cho người dùng")).toBeTruthy();
});

it("does not guess an enabled state after a configuration failure and allows retry", async () => {
  api.getAiSystemAccess.mockRejectedValueOnce(new Error("Control unavailable"));
  render(<AiSystemControl />);
  await screen.findByText("Control unavailable");
  expect(screen.queryByText("Đang bật cho người dùng")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Tải lại cấu hình AI", exact: true }));
  expect(await screen.findByText("Đang bật cho người dùng")).toBeTruthy();
});
