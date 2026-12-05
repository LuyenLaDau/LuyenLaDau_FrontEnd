import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios, { AxiosError, AxiosHeaders } from "axios";
import apiClient from "../src/api/apiClient";
import "../src/api/interceptors";
import { AuthProvider } from "../src/hooks/AuthProvider";
import GoogleAuthButton from "../src/components/auth/GoogleAuthButton";
import { clearSession, hasSession } from "../src/utils/tokenStore";
vi.mock("@react-oauth/google", () => ({
  useGoogleOAuth: () => ({ clientId: "fixture", scriptLoadedSuccessfully: true }),
  GoogleLogin: ({ onSuccess }: { onSuccess: (response: { credential: string }) => void }) => <button onClick={() => onSuccess({ credential: "google-credential-fixture" })}>Choose Google</button>,
}));
const original = apiClient.defaults.adapter;
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = original; localStorage.clear(); clearSession(); });
it("carries the password proof through the real auth provider and HTTP service without persisting the Google credential", async () => {
  localStorage.clear(); clearSession();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width: 358 } as DOMRect));
  vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("No session", "ERR_BAD_REQUEST", undefined, undefined,
    { status: 401, statusText: "Unauthorized", data: {}, config: { headers: new AxiosHeaders() }, headers: new AxiosHeaders() }));
  const requests: { idToken: string; currentPassword?: string }[] = [];
  apiClient.defaults.adapter = async config => {
    if (config.url !== "/auth/google") throw new Error("Unexpected request");
    const data = JSON.parse(config.data); requests.push(data);
    if (!data.currentPassword || data.currentPassword === "wrong") {
      throw new AxiosError("Account confirmation required", "ERR_BAD_REQUEST", config, undefined, {
        config, status: data.currentPassword ? 401 : 409, statusText: "Conflict", headers: new AxiosHeaders(),
        data: { code: data.currentPassword ? 1004 : 1013, message: "Confirmation required" },
      });
    }
    return { config, status: 200, statusText: "OK", headers: new AxiosHeaders(), data: { result: {
      userId: 42, username: "owner", email: "owner@example.test", role: "USER", createdAt: "", avatarUrl: null,
      googleLinked: true, hasPassword: true, authProvider: "BOTH",
    } } };
  };
  render(<AuthProvider><MemoryRouter initialEntries={["/login"]}><Routes>
    <Route path="/login" element={<GoogleAuthButton redirectTo="/profile" />} /><Route path="/profile" element={<p>Linked account</p>} />
  </Routes></MemoryRouter></AuthProvider>);
  fireEvent.click(screen.getByText("Choose Google")); await screen.findByLabelText("Mật khẩu hiện tại");
  expect(localStorage.getItem("accessToken")).toBeNull();
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "wrong" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận liên kết" })); await screen.findByRole("alert");
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận liên kết" })); await screen.findByText("Linked account");
  expect(requests).toHaveLength(3); expect(requests[2]).toEqual({ idToken: "google-credential-fixture", currentPassword: "Password123!" });
  expect(hasSession()).toBe(true);
  expect(localStorage.getItem("accessToken")).toBeNull();
  expect(localStorage.getItem("lld_auth_user")).not.toContain("google-credential-fixture");
  expect(localStorage.getItem("lld_auth_user")).not.toContain("Password123!");
});
