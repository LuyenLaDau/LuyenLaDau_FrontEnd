import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios, { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import { AuthProvider } from "../src/hooks/AuthProvider";
import ProtectedRoute from "../src/components/guards/ProtectedRoute";
import AccountPage from "../src/pages/account/AccountPage";
import { clearSession, hasSession, setSession } from "../src/utils/tokenStore";

const originalAdapter = apiClient.defaults.adapter;
const profile = { userId: 42, username: "owner", email: "owner@example.test", role: "USER", avatarUrl: null,
  createdAt: "", hasPassword: true, googleLinked: true, authProvider: "BOTH", emailVerified: true, emailDeliveryAvailable: true };
let logoutFails = false;
const requests: string[] = [];

beforeEach(() => {
  localStorage.clear(); clearSession(); setSession(); logoutFails = false; requests.length = 0;
  localStorage.setItem("lld_auth_user", JSON.stringify(profile));
  vi.spyOn(axios, "post").mockResolvedValue({ data: { result: profile } });
  apiClient.defaults.adapter = async config => {
    if (config.method === "post") {
      if (config.url !== "/account/logout-all") throw new Error("Unexpected account mutation");
      requests.push(config.url);
      if (logoutFails) throw new AxiosError("Unavailable", "ERR_BAD_RESPONSE", config, undefined, {
        config, status: 503, statusText: "Unavailable", headers: new AxiosHeaders(),
        data: { message: "Chưa thể đăng xuất tất cả phiên. Vui lòng thử lại." },
      });
    }
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(),
      data: { result: profile, message: "Đã đăng xuất tất cả các phiên." } };
  };
});
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = originalAdapter; localStorage.clear(); clearSession(); });

async function open() {
  render(<AuthProvider><MemoryRouter initialEntries={["/profile"]}><Routes>
    <Route element={<ProtectedRoute />}><Route path="/profile" element={<AccountPage />} /></Route>
    <Route path="/login" element={<p>Login destination</p>} />
  </Routes></MemoryRouter></AuthProvider>);
  return await screen.findByRole("button", { name: "Đăng xuất tất cả các phiên" });
}

it("calls logout-all, clears the current session and returns to login", async () => {
  fireEvent.click(await open());
  await screen.findByText("Login destination");
  expect(requests).toEqual(["/account/logout-all"]);
  expect(hasSession()).toBe(false);
  expect(localStorage.getItem("lld_auth_user")).toBeNull();
});

it("shows an error and keeps the current session when the server cannot revoke all sessions", async () => {
  logoutFails = true;
  fireEvent.click(await open());
  expect((await screen.findByRole("alert")).textContent).toBe("Chưa thể đăng xuất tất cả phiên. Vui lòng thử lại.");
  expect(hasSession()).toBe(true);
  expect(localStorage.getItem("lld_auth_user")).not.toBeNull();
  expect(screen.queryByText("Login destination")).toBeNull();
});
