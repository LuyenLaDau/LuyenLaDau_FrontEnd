import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AuthProvider } from "../src/hooks/AuthProvider";
import { useAuth } from "../src/hooks/useAuth";
import type { AuthResponse } from "../src/types";
const { service } = vi.hoisted(() => ({ service: { getCurrentUser: vi.fn(), refreshToken: vi.fn(), isAuthenticated: vi.fn(), login: vi.fn(), register: vi.fn(), googleLogin: vi.fn(), logout: vi.fn(), storeSession: vi.fn(), clearSession: vi.fn() } }));
vi.mock("../src/services", () => ({ authService: service }));
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }
const profile: AuthResponse = { userId: 42, username: "owner", email: "owner@example.test", avatarUrl: null, createdAt: "", role: "USER", accessToken: "new-access", refreshToken: "new-refresh" };
beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); service.refreshToken.mockRejectedValue(new Error("No session")); service.isAuthenticated.mockReturnValue(false); service.clearSession.mockImplementation(() => localStorage.clear()); });
it("does not request an account refresh for a visitor without an account session", async () => {
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.isAuthenticated).toBe(false);
  expect(service.refreshToken).not.toHaveBeenCalled();
});
it("still restores an existing account through its refresh cookie", async () => {
  localStorage.setItem("lld_auth_user", JSON.stringify(profile));
  service.refreshToken.mockResolvedValue(profile);
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.isAuthenticated).toBe(true));
  expect(service.refreshToken).toHaveBeenCalledTimes(1);
});
it("does not restore an account after the user has cleared the session", async () => {
  localStorage.setItem("lld_auth_user", JSON.stringify(profile)); localStorage.setItem("accessToken", "old-access");
  const pending = deferred<AuthResponse>(); service.getCurrentUser.mockReturnValue(pending.promise);
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  act(() => result.current.clearSession()); await act(async () => pending.resolve(profile));
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.isAuthenticated).toBe(false); expect(localStorage.getItem("lld_auth_user")).toBeNull();
});
it("does not save tokens from a login that completes after logout", async () => {
  const pending = deferred<AuthResponse>(); service.login.mockReturnValue(pending.promise);
  const { result } = renderHook(useAuth, { wrapper: AuthProvider }); await waitFor(() => expect(result.current.isLoading).toBe(false));
  let operation!: Promise<{ success: boolean }>;
  act(() => { operation = result.current.login("owner@example.test", "Password123!"); });
  act(() => result.current.clearSession()); await act(async () => pending.resolve(profile));
  expect((await operation).success).toBe(false); expect(service.storeSession).not.toHaveBeenCalled(); expect(result.current.user).toBeNull();
});
it("responds to logout in another browser tab", async () => {
  service.login.mockResolvedValue(profile); const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  await act(async () => { await result.current.login("owner@example.test", "Password123!"); });
  expect(result.current.isAuthenticated).toBe(true);
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: "lld_auth_user", newValue: null })));
  expect(result.current.isAuthenticated).toBe(false);
});

it("does not resurrect a session from a late password-change response after logout", async () => {
  service.login.mockResolvedValue(profile); const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  await act(async () => { await result.current.login("owner@example.test", "Password123!"); });
  act(() => result.current.clearSession());
  act(() => result.current.applySession({ ...profile, accessToken: "late-access", refreshToken: "late-refresh" }));
  expect(result.current.user).toBeNull(); expect(service.storeSession).toHaveBeenCalledTimes(1);
});
