import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { authService } from "../services";
import { AUTH_STORAGE_KEYS } from "../constants";
import { toUserProfile, removeRefreshTokenCookie } from "../utils";
import type { UserProfile, AuthContextType } from "../types";

// ── Context ──────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextType | null>(null);

// ── Provider ─────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const hasRestoredRef = useRef(false);

  /** Restore session from localStorage + verify via GET /auth/me */
  useEffect(() => {
    if (hasRestoredRef.current) return;
    hasRestoredRef.current = true;

    const restoreSession = async () => {
      const storedUser = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
      const accessToken = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);

      if (storedUser && accessToken) {
        try {
          const authResponse = await authService.getCurrentUser();
          const profile = toUserProfile(authResponse);
          setUser(profile);
          localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
        } catch {
          localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
          removeRefreshTokenCookie();
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    restoreSession();
  }, []);

  /** POST /auth/login */
  const login = useCallback(async (email: string, password: string) => {
    try {
      const authResponse = await authService.login({ email, password });
      const profile = toUserProfile(authResponse);
      setUser(profile);
      localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
      return { success: true };
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Email hoặc mật khẩu không đúng";
      return { success: false, error: errorMessage };
    }
  }, []);

  /** POST /auth/register */
  const register = useCallback(
    async (username: string, email: string, password: string) => {
      try {
        const authResponse = await authService.register({ username, email, password });
        const profile = toUserProfile(authResponse);
        setUser(profile);
        localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err.response?.data?.message || "Đăng ký thất bại. Vui lòng thử lại.";
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  /** POST /auth/google — Google OAuth login with idToken */
  const googleLogin = useCallback(async (idToken: string) => {
    try {
      const authResponse = await authService.googleLogin(idToken);
      const profile = toUserProfile(authResponse);
      setUser(profile);
      localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(profile));
      return { success: true };
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Đăng nhập Google thất bại";
      return { success: false, error: errorMessage };
    }
  }, []);

  /** POST /auth/logout */
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Even if API fails, clear local state
    }
    setUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, isLoading, login, register, googleLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ─────────────────────────────────────────────────────────
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
