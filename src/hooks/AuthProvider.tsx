import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import axios from "axios";
import { authService } from "../services";
import { AUTH_STORAGE_KEYS } from "../constants";
import { toUserProfile } from "../utils";
import type { AuthResponse, UserProfile } from "../types";
import { AuthContext } from "./authContext";
import { getApiErrorMessage } from "../utils/apiError";
import { clearCvDrafts } from "../utils/cvDraftStore";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem(AUTH_STORAGE_KEYS.USER) || authService.isAuthenticated());
  const generation = useRef(0);
  const syncUser = useCallback((profile: UserProfile) => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
    if (!stored || !authService.isAuthenticated()) return;
    try { if ((JSON.parse(stored) as UserProfile).userId !== profile.userId) return; } catch { return; }
    setUser(profile); localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
  }, []);
  const commitSession = useCallback((response: AuthResponse) => {
    const previous = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
    if (previous) {
      try {
        if ((JSON.parse(previous) as UserProfile).userId !== response.userId) void clearCvDrafts().catch(() => undefined);
      } catch { void clearCvDrafts().catch(() => undefined); }
    }
    generation.current++; authService.storeSession(response);
    const profile = toUserProfile(response); setUser(profile); localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
  }, []);
  const applySession = useCallback((response: AuthResponse) => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
    if (!stored || !authService.isAuthenticated()) return;
    try { if ((JSON.parse(stored) as UserProfile).userId !== response.userId) return; } catch { return; }
    commitSession(response);
  }, [commitSession]);
  const clearSession = useCallback(() => {
    generation.current++; authService.clearSession(); setUser(null);
    void clearCvDrafts().catch(() => undefined);
  }, []);

  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key !== AUTH_STORAGE_KEYS.USER) return;
      if (event.newValue === null) {
        clearSession();
        return;
      }
      // Each tab has its own in-memory access token. Restore from the shared
      // HttpOnly refresh cookie when another tab changes the session.
      try {
        const before = event.oldValue ? JSON.parse(event.oldValue) as UserProfile : null;
        const after = event.newValue ? JSON.parse(event.newValue) as UserProfile : null;
        if (before?.userId === after?.userId && authService.isAuthenticated()) return;
      } catch { /* Reload if either stored profile is malformed. */ }
      window.location.reload();
    };
    window.addEventListener("storage", changed); return () => window.removeEventListener("storage", changed);
  }, [clearSession]);
  useEffect(() => {
    // A stored profile is only a hint to restore an account, never authentication.
    // Visitors without an account must not call /auth/refresh on every page load.
    if (!localStorage.getItem(AUTH_STORAGE_KEYS.USER) && !authService.isAuthenticated()) {
      return;
    }
    let active = true; const attempt = generation.current;
    const current = () => active && attempt === generation.current;
    void (async () => {
      try {
        const response = await authService.refreshToken();
        if (current()) {
          const profile = toUserProfile(response);
          setUser(profile);
          localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
        }
      }
      catch (error) {
        if (!current()) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) clearSession();
        else setUser(null);
      }
    })().finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [clearSession, syncUser]);

  const authenticate = useCallback(async (action: () => Promise<AuthResponse>, fallback: string) => {
    const attempt = ++generation.current;
    try {
      const response = await action();
      if (attempt !== generation.current) return { success: false, error: "Phiên đăng nhập đã thay đổi. Vui lòng thử lại." };
      commitSession(response); return { success: true };
    } catch (error) {
      const data = axios.isAxiosError<{ code?: number; result?: { email?: string } }>(error) ? error.response?.data : undefined;
      return { success: false, error: getApiErrorMessage(error, fallback), code: data?.code,
        email: data?.code === 1024 ? data.result?.email : undefined };
    }
  }, [commitSession]);
  const login = useCallback((identifier: string, password: string) => authenticate(() => authService.login({ identifier, password }), "Email, tên đăng nhập hoặc mật khẩu không đúng."), [authenticate]);
  const register = useCallback(async (username: string, email: string, password: string) => {
    const attempt = ++generation.current;
    try {
      const response = await authService.register({ username, email, password });
      if (attempt !== generation.current) return { success: false, error: "Phiên đăng nhập đã thay đổi. Vui lòng thử lại." };
      if (!response.verificationRequired || !response.email) return { success: false, error: "Chưa nhận được yêu cầu xác minh email. Vui lòng thử lại." };
      return { success: true, email: response.email };
    } catch (error) { return { success: false, error: getApiErrorMessage(error, "Đăng ký thất bại.") }; }
  }, []);
  const googleLogin = useCallback((idToken: string, currentPassword?: string) => authenticate(() => authService.googleLogin(idToken, currentPassword), "Đăng nhập Google thất bại."), [authenticate]);
  const logout = useCallback(async () => {
    try { await authService.logout(); } catch { /* Clear local access even if the server is unavailable. */ }
    finally { clearSession(); }
  }, [clearSession]);

  return <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, googleLogin, logout, clearSession, applySession, syncUser }}>{children}</AuthContext.Provider>;
}
