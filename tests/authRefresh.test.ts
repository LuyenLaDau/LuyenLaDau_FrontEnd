import { afterEach, beforeEach, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "../src/api/apiClient";
import "../src/api/interceptors";
import { refreshAccessToken } from "../src/api/refreshAccessToken";
import { AUTH_STORAGE_KEYS } from "../src/constants";
import { clearAccessToken, getAccessToken, setAccessToken } from "../src/utils/tokenStore";

const originalAdapter = apiClient.defaults.adapter;
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }
function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError("Expired", "ERR_BAD_REQUEST", config, undefined, { config, data: {}, status: 401, statusText: "Unauthorized", headers: new AxiosHeaders() });
}
beforeEach(() => {
  localStorage.clear(); clearAccessToken(); setAccessToken("old-access");
  apiClient.defaults.adapter = async config => {
    if (config.headers.get("Authorization") === "Bearer old-access") throw unauthorized(config);
    return { config, data: { result: "ok" }, status: 200, statusText: "OK", headers: new AxiosHeaders() };
  };
});
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = originalAdapter; clearAccessToken(); localStorage.clear(); });

it("shares one token rotation for concurrent failed requests", async () => {
  const pending = deferred<{ data: { result: { accessToken: string } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const requests = [apiClient.get("/one"), apiClient.get("/two")];
  await vi.waitFor(() => expect(rotate).toHaveBeenCalledTimes(1));
  pending.resolve({ data: { result: { accessToken: "new-access" } } });
  expect((await Promise.all(requests)).map(response => response.data.result)).toEqual(["ok", "ok"]);
  expect(rotate).toHaveBeenCalledTimes(1);
  expect(getAccessToken()).toBe("new-access");
  expect(rotate).toHaveBeenCalledWith(`${apiClient.defaults.baseURL}/auth/refresh`, {}, expect.objectContaining({ withCredentials: true }));
  expect(localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN)).toBeNull();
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
  const rotate = vi.spyOn(axios, "post").mockResolvedValue({ data: { result: { accessToken: "new-access" } } });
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
  expect(getAccessToken()).toBe("old-access");
  expect(localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN)).toBeNull();
});
it("does not refresh a rejected login mutation", async () => {
  const rotate = vi.spyOn(axios, "post");
  await expect(apiClient.post("/auth/login", {})).rejects.toThrow("Expired");
  expect(rotate).not.toHaveBeenCalled();
});
it("does not overwrite a newer login when an earlier refresh completes", async () => {
  const pending = deferred<{ data: { result: { accessToken: string } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const request = apiClient.get("/private");
  const assertion = expect(request).rejects.toThrow("Authentication changed");
  await vi.waitFor(() => expect(rotate).toHaveBeenCalled());
  setAccessToken("another-login-access");
  pending.resolve({ data: { result: { accessToken: "stale-new-access" } } });
  await assertion;
  expect(getAccessToken()).toBe("another-login-access");
  expect(localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN)).toBeNull();
});
it("does not restore an access token after logout during initial refresh", async () => {
  clearAccessToken();
  const pending = deferred<{ data: { result: { accessToken: string } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const refresh = refreshAccessToken();
  const assertion = expect(refresh).rejects.toThrow("Authentication changed");
  await vi.waitFor(() => expect(rotate).toHaveBeenCalledTimes(1));
  clearAccessToken();
  pending.resolve({ data: { result: { accessToken: "stale-access" } } });
  await assertion;
  expect(getAccessToken()).toBeNull();
});
