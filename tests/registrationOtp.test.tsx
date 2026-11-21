import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import axios, { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import { AuthProvider } from "../src/hooks/AuthProvider";
import { useAuth } from "../src/hooks/useAuth";
import RegisterPage from "../src/pages/auth/RegisterPage";
import LoginPage from "../src/pages/auth/LoginPage";
import VerifyEmailPage from "../src/pages/auth/VerifyEmailPage";
import { clearAccessToken, getAccessToken } from "../src/utils/tokenStore";

vi.mock("@react-oauth/google", () => ({ useGoogleOAuth: () => ({ clientId: "", scriptLoadedSuccessfully: false }), GoogleLogin: () => null }));
const original = apiClient.defaults.adapter;
const requests: { path?: string; body: Record<string, string> }[] = [];
let verified = false; let unavailable = false;
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); clearAccessToken(); requests.length = 0; verified = false; unavailable = false;
  vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("No session", "ERR_BAD_REQUEST", undefined, undefined,
    { status: 401, statusText: "Unauthorized", data: {}, config: { headers: new AxiosHeaders() }, headers: new AxiosHeaders() }));
  apiClient.defaults.adapter = async config => {
    const body = config.data ? JSON.parse(config.data) : {}; requests.push({ path: config.url, body });
    const reject = (code: number, message: string, status: number) => { throw new AxiosError(message, "ERR_BAD_REQUEST", config, undefined,
      { config, status, statusText: "Error", headers: new AxiosHeaders(), data: { code, message } }); };
    if (unavailable && config.url === "/auth/register") reject(1016, "Chức năng gửi email chưa sẵn sàng.", 503);
    if (config.url === "/auth/login" && !verified) reject(1024, "Vui lòng xác minh email.", 403);
    if (config.url === "/auth/verify-email") {
      if (body.otp !== "012345") reject(1025, "Mã OTP xác minh không đúng hoặc đã hết hạn.", 400);
      verified = true;
    }
    const result = config.url === "/auth/register" ? { email: "new@example.test", verificationRequired: true } :
      config.url === "/auth/login" ? { userId: 42, username: "new_owner", email: "new@example.test", role: "USER", createdAt: "", avatarUrl: null,
        emailVerified: true, accessToken: "verified-access", refreshToken: "verified-refresh" } : undefined;
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: { code: 1000, result,
      message: config.url === "/auth/verify-email" ? "Email đã được xác minh. Bạn có thể đăng nhập." : "Nếu email thuộc tài khoản, bạn sẽ nhận được mã OTP." } };
  };
});
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = original; localStorage.clear(); clearAccessToken(); });
function Destination() { const location = useLocation(); return <p>{location.pathname + location.search}</p>; }
function SessionStatus() { const { isAuthenticated } = useAuth(); return <output data-testid="session">{isAuthenticated ? "authenticated" : "guest"}</output>; }
function open(path = "/register", state: Record<string, unknown> = {}) {
  render(<AuthProvider><MemoryRouter initialEntries={[{ pathname: path, state: { from: "/try-cv?draft=selected-cv", ...state } }]}>
    <SessionStatus /><Routes>
      <Route path="/register" element={<RegisterPage />} /><Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/login" element={<LoginPage />} /><Route path="/try-cv" element={<Destination />} />
    </Routes>
  </MemoryRouter></AuthProvider>);
}
function fillRegistration() {
  fireEvent.change(screen.getByLabelText("Tên đăng nhập"), { target: { value: "new_owner" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: " New@Example.Test " } });
  fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "Password123!" } });
  fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu"), { target: { value: "Password123!" } });
}
it("requires registration OTP without storing tokens, then preserves the CV return URL through verification and login", async () => {
  open(); fillRegistration(); fireEvent.click(screen.getByRole("button", { name: "Đăng ký", exact: true }));
  await screen.findByRole("heading", { name: "Xác minh email" });
  expect(screen.getByTestId("session").textContent).toBe("guest"); expect(localStorage.length).toBe(0); expect(getAccessToken()).toBeNull();
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("new@example.test");
  expect((screen.getByLabelText("Email") as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByRole("button", { name: /Gửi lại mã sau/ }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Mã OTP"), { target: { value: "999999" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác minh email", exact: true }));
  await screen.findByRole("alert"); expect(localStorage.length).toBe(0);
  fireEvent.change(screen.getByLabelText("Mã OTP"), { target: { value: "012345" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác minh email", exact: true }));
  await screen.findByText("Email đã được xác minh. Bạn có thể đăng nhập."); expect(localStorage.length).toBe(0);
  fireEvent.click(screen.getByRole("link", { name: "Đăng nhập", exact: true }));
  await screen.findByRole("heading", { name: "Đăng nhập", exact: true });
  expect((screen.getByLabelText("Email hoặc tên đăng nhập") as HTMLInputElement).value).toBe("new@example.test");
  fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Đăng nhập", exact: true }));
  await screen.findByText("/try-cv?draft=selected-cv");
  expect(getAccessToken()).toBe("verified-access"); expect(localStorage.getItem("accessToken")).toBeNull();
  expect(requests.filter(request => request.path === "/auth/verify-email").map(request => request.body))
    .toEqual([{ email: "new@example.test", otp: "999999" }, { email: "new@example.test", otp: "012345" }]);
  expect(JSON.stringify(localStorage)).not.toContain("Password123!"); expect(JSON.stringify(localStorage)).not.toContain("012345");
});
it("routes a pending account from login to OTP without establishing a session", async () => {
  open("/login"); fireEvent.change(screen.getByLabelText("Email hoặc tên đăng nhập"), { target: { value: "new@example.test" } });
  fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Đăng nhập", exact: true }));
  await screen.findByRole("heading", { name: "Xác minh email" });
  expect(localStorage.length).toBe(0); expect(getAccessToken()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Gửi lại mã OTP" }));
  await screen.findByRole("status"); expect(requests.at(-1)).toEqual({ path: "/auth/verification-code", body: { email: "new@example.test" } });
});
it("does not claim registration succeeded when email delivery is unavailable", async () => {
  unavailable = true; open(); fillRegistration(); fireEvent.click(screen.getByRole("button", { name: "Đăng ký", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBe("Chức năng gửi email chưa sẵn sàng.");
  expect(screen.queryByLabelText("Mã OTP")).toBeNull(); expect(localStorage.length).toBe(0);
});
it("validates incomplete verification codes locally and clears the previous code when resending", async () => {
  open("/verify-email", { verificationEmail: "new@example.test" });
  fireEvent.change(screen.getByLabelText("Mã OTP"), { target: { value: "12345" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác minh email", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBe("Vui lòng nhập đủ 6 chữ số của mã OTP.");
  expect(requests.filter(request => request.path === "/auth/verify-email")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Gửi lại mã OTP" })); await screen.findByRole("status");
  expect((screen.getByLabelText("Mã OTP") as HTMLInputElement).value).toBe("");
  expect((screen.getByRole("button", { name: /Gửi lại mã sau/ }) as HTMLButtonElement).disabled).toBe(true);
  expect(localStorage.length).toBe(0);
});
