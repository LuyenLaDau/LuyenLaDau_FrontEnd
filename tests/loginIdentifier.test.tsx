import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import { AuthProvider } from "../src/hooks/AuthProvider";
import LoginPage from "../src/pages/auth/LoginPage";
import VerifyEmailPage from "../src/pages/auth/VerifyEmailPage";
import { removeRefreshTokenCookie } from "../src/utils/cookie";

vi.mock("@react-oauth/google", () => ({ useGoogleOAuth: () => ({ clientId: "", scriptLoadedSuccessfully: false }), GoogleLogin: () => null }));
const original = apiClient.defaults.adapter;
let failureCode: number | undefined;
const requests: { identifier: string; password: string }[] = [];
beforeEach(() => {
  localStorage.clear(); removeRefreshTokenCookie(); requests.length = 0; failureCode = undefined;
  apiClient.defaults.adapter = async config => {
    if (config.url !== "/auth/login") throw new Error("Unexpected request");
    requests.push(JSON.parse(config.data));
    if (failureCode) throw new AxiosError("Login rejected", "ERR_BAD_REQUEST", config, undefined, {
      config, status: 403, statusText: "Forbidden", headers: new AxiosHeaders(),
      data: { code: failureCode, message: "Login rejected", result: failureCode === 1024 ? { email: "owner@example.test" } : null },
    });
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: { result: {
      userId: 42, username: "owner", email: "owner@example.test", role: "USER", createdAt: "", avatarUrl: null,
      accessToken: "fixture-access", refreshToken: "fixture-refresh",
    } } };
  };
});
afterEach(() => { apiClient.defaults.adapter = original; localStorage.clear(); removeRefreshTokenCookie(); });
function open() {
  render(<AuthProvider><MemoryRouter initialEntries={[{ pathname: "/login", state: { from: "/library" } }]}><Routes>
    <Route path="/login" element={<LoginPage />} /><Route path="/library" element={<p>Library destination</p>} />
    <Route path="/verify-email" element={<VerifyEmailPage />} />
  </Routes></MemoryRouter></AuthProvider>);
}
function submit(identifier: string) {
  fireEvent.change(screen.getByLabelText("Email hoặc tên đăng nhập"), { target: { value: identifier } });
  fireEvent.change(screen.getByLabelText("Mật khẩu", { exact: true }), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Đăng nhập", exact: true }));
}
it.each([" Owner ", " OWNER@example.test "])("logs in with identifier %s and returns to the requested page", async identifier => {
  open(); submit(identifier); await screen.findByText("Library destination");
  expect(requests).toEqual([{ identifier: identifier.trim(), password: "Password123!" }]);
  expect(localStorage.getItem("accessToken")).toBe("fixture-access");
});
it("uses the account email returned by the server when a username login needs verification", async () => {
  failureCode = 1024; open(); submit("owner"); await screen.findByRole("heading", { name: "Xác minh email" });
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("owner@example.test");
  expect(localStorage.getItem("accessToken")).toBeNull();
});
it.each(["", "ab", "qa user", "owner@", "owner name@example.test"])("rejects malformed identifier %s without a login request", async identifier => {
  open(); submit(identifier);
  expect(requests).toHaveLength(0); expect(screen.getByLabelText("Email hoặc tên đăng nhập").getAttribute("aria-invalid")).toBe("true");
});
it("keeps a failed username login on the form without a session", async () => {
  failureCode = 1004; open(); submit("owner"); await screen.findByRole("alert");
  expect(screen.queryByText("Library destination")).toBeNull(); expect(localStorage.getItem("accessToken")).toBeNull();
});
