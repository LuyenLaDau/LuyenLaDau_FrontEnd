import { afterEach, beforeEach, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "../src/api/apiClient";
import "../src/api/interceptors";
import { AUTH_STORAGE_KEYS } from "../src/constants";
import { getRefreshTokenCookie, setRefreshTokenCookie, removeRefreshTokenCookie } from "../src/utils/cookie";

const originalAdapter = apiClient.defaults.adapter;
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }
function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError("Expired", "ERR_BAD_REQUEST", config, undefined, { config, data: {}, status: 401, statusText: "Unauthorized", headers: new AxiosHeaders() });
}
beforeEach(() => {
  localStorage.clear(); removeRefreshTokenCookie();
  localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, "old-access");
  setRefreshTokenCookie("old-refresh");
  apiClient.defaults.adapter = async config => {
    if (config.headers.get("Authorization") === "Bearer old-access") throw unauthorized(config);
    return { config, data: { result: "ok" }, status: 200, statusText: "OK", headers: new AxiosHeaders() };
  };
});
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = originalAdapter; removeRefreshTokenCookie(); localStorage.clear(); });

it("shares one token rotation for concurrent failed requests", async () => {
  const pending = deferred<{ data: { result: { accessToken: string; refreshToken: string } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const requests = [apiClient.get("/one"), apiClient.get("/two")];
  await vi.waitFor(() => expect(rotate).toHaveBeenCalledTimes(1));
  pending.resolve({ data: { result: { accessToken: "new-access", refreshToken: "new-refresh" } } });
  expect((await Promise.all(requests)).map(response => response.data.result)).toEqual(["ok", "ok"]);
  expect(rotate).toHaveBeenCalledTimes(1);
  expect(getRefreshTokenCookie()).toBe("new-refresh");
});
it("reuses the new token when an old 401 arrives after rotation finished", async () => {
  const late = deferred<void>();
  const adapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async config => {
    if (config.url === "/late" && config.headers.get("Authorization") === "Bearer old-access") {
      await late.promise; throw unauthorized(config);
    }
    if (typeof adapter !== "function") throw new Error("Test adapter unavailable");
    return adapter(config);
  };
  const rotate = vi.spyOn(axios, "post").mockResolvedValue({ data: { result: { accessToken: "new-access", refreshToken: "new-refresh" } } });
  const slow = apiClient.get("/late");
  await apiClient.get("/first");
  late.resolve();
  await expect(slow).resolves.toHaveProperty("status", 200);
  expect(rotate).toHaveBeenCalledTimes(1);
});
it("preserves credentials when refresh fails temporarily", async () => {
  vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("Temporary server error", "ERR_BAD_RESPONSE", undefined, undefined,
    { status: 500, statusText: "Error", data: {}, config: { headers: new AxiosHeaders() }, headers: new AxiosHeaders() }));
  await expect(apiClient.get("/private")).rejects.toThrow("Temporary server error");
  expect(getRefreshTokenCookie()).toBe("old-refresh");
  expect(localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN)).toBe("old-access");
});
it("does not refresh a rejected login mutation", async () => {
  const rotate = vi.spyOn(axios, "post");
  await expect(apiClient.post("/auth/login", {})).rejects.toThrow("Expired");
  expect(rotate).not.toHaveBeenCalled();
});
it("does not overwrite a newer login when an earlier refresh completes", async () => {
  const pending = deferred<{ data: { result: { accessToken: string; refreshToken: string } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const request = apiClient.get("/private");
  const assertion = expect(request).rejects.toThrow("Authentication changed");
  await vi.waitFor(() => expect(rotate).toHaveBeenCalled());
  setRefreshTokenCookie("another-login-refresh");
  localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, "another-login-access");
  pending.resolve({ data: { result: { accessToken: "stale-new-access", refreshToken: "stale-new-refresh" } } });
  await assertion;
  expect(getRefreshTokenCookie()).toBe("another-login-refresh");
  expect(localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN)).toBe("another-login-access");
});
