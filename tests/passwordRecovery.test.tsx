import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import RecoveryPage from "../src/pages/auth/RecoveryPage";

const { clearSession } = vi.hoisted(() => ({ clearSession: vi.fn() }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ clearSession }) }));
const original = apiClient.defaults.adapter;
const requests: { path?: string; data: Record<string, string> }[] = [];
let fail: "otp" | "smtp" | undefined;
beforeEach(() => {
  clearSession.mockReset(); requests.length = 0; fail = undefined; localStorage.clear(); sessionStorage.clear();
  apiClient.defaults.adapter = async config => {
    requests.push({ path: config.url, data: JSON.parse(config.data) });
    if ((fail === "otp" && config.url === "/auth/reset-password") || (fail === "smtp" && config.url === "/auth/forgot-password")) {
      throw new AxiosError("fixture", "ERR_BAD_REQUEST", config, undefined, { config, status: fail === "otp" ? 400 : 503, statusText: "Error", headers: new AxiosHeaders(),
        data: { code: fail === "otp" ? 1023 : 1016, message: fail === "otp" ? "Mã OTP không đúng hoặc đã hết hạn." : "Chức năng gửi email chưa sẵn sàng." } });
    }
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: { code: 1000,
      message: config.url === "/auth/reset-password" ? "Đã thiết lập mật khẩu. Vui lòng đăng nhập lại." : "Nếu email thuộc tài khoản, bạn sẽ nhận được mã OTP." } };
  };
});
afterEach(() => { apiClient.defaults.adapter = original; vi.useRealTimers(); });
function open(path = "/forgot-password", state?: Record<string, unknown>) {
  render(<MemoryRouter initialEntries={[{ pathname: path, state }]}><Routes>
    <Route path="/forgot-password" element={<RecoveryPage mode="forgot" />} />
    <Route path="/reset-password" element={<RecoveryPage mode="reset" />} />
    <Route path="/login" element={<p>Trang đăng nhập</p>} />
  </Routes></MemoryRouter>);
}
function fillReset(otp = "012345", confirm = "NewPassword123!") {
  fireEvent.change(screen.getByLabelText("Mã OTP"), { target: { value: otp } });
  fireEvent.change(screen.getByLabelText("Mật khẩu mới"), { target: { value: "NewPassword123!" } });
  fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), { target: { value: confirm } });
}
it("moves from email to OTP and sends email, leading-zero OTP and password through the real HTTP service", async () => {
  open(); fireEvent.change(screen.getByLabelText("Email"), { target: { value: " Owner@Example.Test " } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));
  await screen.findByLabelText("Mã OTP");
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("owner@example.test");
  expect((screen.getByLabelText("Email") as HTMLInputElement).disabled).toBe(true);
  fillReset(); fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
  await screen.findByText("Đã thiết lập mật khẩu. Vui lòng đăng nhập lại.");
  expect(requests).toEqual([
    { path: "/auth/forgot-password", data: { email: "owner@example.test" } },
    { path: "/auth/reset-password", data: { email: "owner@example.test", otp: "012345", newPassword: "NewPassword123!" } },
  ]);
  expect(clearSession).toHaveBeenCalledOnce(); expect(localStorage.length).toBe(0); expect(sessionStorage.length).toBe(0);
  expect(screen.queryByLabelText("Mã OTP")).toBeNull();
});
it("rejects incomplete OTP and mismatched passwords before contacting the backend", async () => {
  open("/reset-password", { recoveryEmail: "owner@example.test" }); fillReset("12345");
  fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Vui lòng nhập đủ 6 chữ số của mã OTP.");
  fillReset("012345", "Different123!"); fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Mật khẩu xác nhận không khớp.");
  expect(requests).toHaveLength(0); expect(clearSession).not.toHaveBeenCalled();
});
it("shows invalid OTP errors and lets the user correct the code without losing their new password", async () => {
  fail = "otp"; open("/reset-password", { recoveryEmail: "owner@example.test" }); fillReset();
  fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Mã OTP không đúng hoặc đã hết hạn.");
  expect((screen.getByLabelText("Mật khẩu mới") as HTMLInputElement).value).toBe("NewPassword123!");
  expect(clearSession).not.toHaveBeenCalled(); fail = undefined;
  fireEvent.change(screen.getByLabelText("Mã OTP"), { target: { value: "654321" } });
  fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));
  await screen.findByText("Đã thiết lập mật khẩu. Vui lòng đăng nhập lại."); expect(clearSession).toHaveBeenCalledOnce();
});
it("waits sixty seconds before resending and clears the previous code after a resend", async () => {
  vi.useFakeTimers(); const now = Date.now(); vi.setSystemTime(now);
  open("/reset-password", { recoveryEmail: "owner@example.test", resendAvailableAt: now + 60000 });
  fillReset(); const disabled = screen.getByRole("button", { name: "Gửi lại mã sau 60s" }) as HTMLButtonElement;
  expect(disabled.disabled).toBe(true); fireEvent.click(disabled); expect(requests).toHaveLength(0);
  await act(async () => { vi.advanceTimersByTime(60000); });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Gửi lại mã OTP" })); });
  expect(requests).toEqual([{ path: "/auth/forgot-password", data: { email: "owner@example.test" } }]);
  expect((screen.getByLabelText("Mã OTP") as HTMLInputElement).value).toBe("");
  expect((screen.getByRole("button", { name: "Gửi lại mã sau 60s" }) as HTMLButtonElement).disabled).toBe(true);
});
it("keeps the email form open when SMTP is unavailable", async () => {
  fail = "smtp"; open(); fireEvent.change(screen.getByLabelText("Email"), { target: { value: "owner@example.test" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));
  expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Chức năng gửi email chưa sẵn sàng.");
  expect(screen.queryByLabelText("Mã OTP")).toBeNull(); expect(clearSession).not.toHaveBeenCalled();
});
it("ignores a late OTP-send response after the user has returned to login", async () => {
  let finish!: () => void;
  apiClient.defaults.adapter = config => new Promise(resolve => { finish = () => resolve({ config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: {} }); });
  open(); fireEvent.change(screen.getByLabelText("Email"), { target: { value: "owner@example.test" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi mã OTP" }));
  await waitFor(() => expect(finish).toBeDefined()); fireEvent.click(screen.getByRole("link", { name: "Về đăng nhập" }));
  await screen.findByText("Trang đăng nhập"); await act(async () => { finish(); });
  expect(screen.queryByLabelText("Mã OTP")).toBeNull(); expect(clearSession).not.toHaveBeenCalled();
});
