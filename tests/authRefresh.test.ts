import { afterEach, beforeEach, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "../src/api/apiClient";
import "../src/api/interceptors";
import { refreshAccessToken } from "../src/api/refreshAccessToken";
import { clearSession, hasSession, setSession } from "../src/utils/tokenStore";

const originalAdapter = apiClient.defaults.adapter;
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }
function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError("Expired", "ERR_BAD_REQUEST", config, undefined,
    { config, data: {}, status: 401, statusText: "Unauthorized", headers: new AxiosHeaders() });
}
beforeEach(() => {
  localStorage.clear(); clearSession(); setSession();
  const attempts = new Map<string, number>();
  apiClient.defaults.adapter = async config => {
    expect(config.headers.get("Authorization")).toBeFalsy();
    expect(config.withCredentials).toBe(true);
    const count = attempts.get(config.url || "") || 0;
    attempts.set(config.url || "", count + 1);
    if (count === 0) throw unauthorized(config);
    return { config, data: { result: "ok" }, status: 200, statusText: "OK", headers: new AxiosHeaders() };
  };
});
afterEach(() => { vi.restoreAllMocks(); apiClient.defaults.adapter = originalAdapter; clearSession(); localStorage.clear(); });

it("shares one cookie refresh for concurrent failed requests", async () => {
  const pending = deferred<{ data: { result: { userId: number } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const requests = [apiClient.get("/one"), apiClient.get("/two")];
  await vi.waitFor(() => expect(rotate).toHaveBeenCalledTimes(1));
  pending.resolve({ data: { result: { userId: 1 } } });
  expect((await Promise.all(requests)).map(response => response.data.result)).toEqual(["ok", "ok"]);
  expect(rotate).toHaveBeenCalledTimes(1);
  expect(rotate).toHaveBeenCalledWith(`${apiClient.defaults.baseURL}/auth/refresh`, {}, expect.objectContaining({ withCredentials: true }));
  expect(hasSession()).toBe(true);
  expect(localStorage.getItem("accessToken")).toBeNull();
});
it("preserves the session marker when refresh fails temporarily", async () => {
  vi.spyOn(axios, "post").mockRejectedValue(new AxiosError("Temporary server error", "ERR_BAD_RESPONSE", undefined, undefined,
    { status: 500, statusText: "Error", data: {}, config: { headers: new AxiosHeaders() }, headers: new AxiosHeaders() }));
  await expect(apiClient.get("/private")).rejects.toThrow("Temporary server error");
  expect(hasSession()).toBe(true);
});
it("does not refresh a rejected login mutation", async () => {
  const rotate = vi.spyOn(axios, "post");
  await expect(apiClient.post("/auth/login", {})).rejects.toThrow("Expired");
  expect(rotate).not.toHaveBeenCalled();
});
it.each(["/trials/status", "/trials/interviews/session/finish", "/trials/interviews/session/feedback", "/trials/cv/report/document", "http://localhost:8080/trials/status"])("never refreshes account tokens for a guest request: %s", async url => {
  const rotate = vi.spyOn(axios, "post");
  await expect(apiClient.get(url)).rejects.toThrow("Expired");
  expect(rotate).not.toHaveBeenCalled();
  expect(hasSession()).toBe(true);
});
it("does not restore a session after logout during refresh", async () => {
  const pending = deferred<{ data: { result: { userId: number } } }>();
  const rotate = vi.spyOn(axios, "post").mockReturnValue(pending.promise);
  const refresh = refreshAccessToken();
  const assertion = expect(refresh).rejects.toThrow("Authentication changed");
  await vi.waitFor(() => expect(rotate).toHaveBeenCalledTimes(1));
  clearSession();
  pending.resolve({ data: { result: { userId: 1 } } });
  await assertion;
  expect(hasSession()).toBe(false);
});
