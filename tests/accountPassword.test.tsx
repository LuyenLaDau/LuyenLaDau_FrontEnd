import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import AccountPage from "../src/pages/account/AccountPage";
import type { AccountProfile } from "../src/services/accountService";

const { applySession, syncUser } = vi.hoisted(() => ({ applySession: vi.fn(), syncUser: vi.fn() }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ applySession, syncUser, clearSession: vi.fn() }) }));
vi.mock("@react-oauth/google", () => ({ useGoogleOAuth: () => ({ clientId: "", scriptLoadedSuccessfully: false }), GoogleLogin: () => null }));
const original = apiClient.defaults.adapter;
let profile: AccountProfile;
const requests: { path?: string; body: Record<string, string> }[] = [];
beforeEach(() => {
  applySession.mockReset(); syncUser.mockReset(); requests.length = 0; localStorage.clear();
  profile = { userId: 42, username: "google_owner", email: "owner@example.test", role: "USER", avatarUrl: null, createdAt: "",
    hasPassword: false, googleLinked: true, emailVerified: true, authProvider: "GOOGLE", emailDeliveryAvailable: false };
  apiClient.defaults.adapter = async config => {
    let result: unknown = profile;
    if (config.method === "post") {
      const body = JSON.parse(config.data); requests.push({ path: config.url, body });
      if (config.url !== "/account/password") throw new Error("Password setup must not request an email or OTP");
      if (profile.hasPassword && body.currentPassword !== "Password123!") {
        throw new AxiosError("Incorrect password", "ERR_BAD_REQUEST", config, undefined, { config, status: 400, statusText: "Bad Request", headers: new AxiosHeaders(),
          data: { code: 1017, message: "Mật khẩu hiện tại không đúng." } });
      }
      profile = { ...profile, hasPassword: true, authProvider: "BOTH" };
      result = { ...profile, accessToken: "renewed-access", refreshToken: "renewed-refresh" };
    }
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: { code: 1000, result } };
  };
});
afterEach(() => { apiClient.defaults.adapter = original; });
async function open() { render(<MemoryRouter><AccountPage /></MemoryRouter>); await screen.findByLabelText("Tên đăng nhập"); }
function fillNext(confirm = "NewPassword123!") {
  fireEvent.change(screen.getByLabelText("Mật khẩu mới", { exact: true }), { target: { value: "NewPassword123!" } });
  fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), { target: { value: confirm } });
}
it("sets the first password directly without an old password or SMTP and updates the session and account form", async () => {
  await open(); expect(screen.queryByLabelText("Mật khẩu hiện tại", { exact: true })).toBeNull();
  expect((screen.getByRole("button", { name: "Thiết lập mật khẩu", exact: true }) as HTMLButtonElement).disabled).toBe(false);
  expect(screen.queryByRole("button", { name: "Bỏ liên kết Google" })).toBeNull();
  fillNext(); fireEvent.click(screen.getByRole("button", { name: "Thiết lập mật khẩu", exact: true }));
  await screen.findByText("Đã thiết lập mật khẩu. Các phiên đăng nhập khác đã được kết thúc.");
  expect(requests).toEqual([{ path: "/account/password", body: { newPassword: "NewPassword123!" } }]);
  expect(applySession).toHaveBeenCalledWith(expect.objectContaining({ hasPassword: true, googleLinked: true, authProvider: "BOTH", accessToken: "renewed-access" }));
  expect(syncUser).toHaveBeenCalledWith(expect.objectContaining({ hasPassword: true }));
  expect(screen.getByLabelText("Mật khẩu hiện tại", { exact: true })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Đổi mật khẩu", exact: true })).toBeTruthy();
  expect((screen.getByLabelText("Mật khẩu mới", { exact: true }) as HTMLInputElement).value).toBe("");
  expect(localStorage.length).toBe(0);
});
it("requires the old password for existing credentials and only accepts a correct proof", async () => {
  profile = { ...profile, hasPassword: true, authProvider: "BOTH" }; await open(); fillNext();
  fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBe("Vui lòng nhập mật khẩu hiện tại."); expect(requests).toHaveLength(0);
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại", { exact: true }), { target: { value: "wrong" } });
  fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBe("Mật khẩu hiện tại không đúng."); expect(applySession).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại", { exact: true }), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu", exact: true }));
  await screen.findByText("Đã đổi mật khẩu. Các phiên đăng nhập khác đã được kết thúc.");
  expect(requests.at(-1)).toEqual({ path: "/account/password", body: { currentPassword: "Password123!", newPassword: "NewPassword123!" } });
  expect(applySession).toHaveBeenCalledOnce();
});
it("requires matching strong new passwords even when creating the first password", async () => {
  await open(); fillNext("Different123!"); fireEvent.click(screen.getByRole("button", { name: "Thiết lập mật khẩu", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBe("Mật khẩu xác nhận không khớp.");
  fireEvent.change(screen.getByLabelText("Mật khẩu mới", { exact: true }), { target: { value: "weak" } });
  fireEvent.click(screen.getByRole("button", { name: "Thiết lập mật khẩu", exact: true }));
  expect((await screen.findByRole("alert")).textContent).toBeTruthy(); expect(requests).toHaveLength(0); expect(applySession).not.toHaveBeenCalled();
});
