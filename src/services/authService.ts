import { apiClient } from "../api";
import { AUTH_STORAGE_KEYS } from "../constants";
import {
  setRefreshTokenCookie,
  getRefreshTokenCookie,
  removeRefreshTokenCookie,
} from "../utils";
import type { ApiResponse, AuthResponse, LoginCredentials, RegisterCredentials, RegistrationResponse } from "../types";

/**
 * Authentication Service
 * Calls real backend endpoints: /auth/login, /auth/register, /auth/logout, /auth/me, /auth/refresh
 *
 * Token storage strategy:
 *  - Access token  → localStorage (short-lived, 15 min)
 *  - Refresh token → Cookie with SameSite=Strict + 7-day TTL (more secure than localStorage)
 *
 * Backend wraps all responses in ApiResponse<T> = { code, message, result: T }
 */
const authService = {
  storeSession(response: AuthResponse) {
    if (!response.accessToken || !response.refreshToken) throw new Error("Không nhận được phiên đăng nhập hợp lệ.");
    localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, response.accessToken);
    setRefreshTokenCookie(response.refreshToken);
  },
  clearSession() {
    localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
    removeRefreshTokenCookie();
  },
  /** POST /auth/login */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>("/auth/login", credentials);
    const authData = data.result;

    return authData;
  },

  /** POST /auth/register */
  async register(credentials: RegisterCredentials): Promise<RegistrationResponse> {
    const { data } = await apiClient.post<ApiResponse<RegistrationResponse>>("/auth/register", credentials);
    const authData = data.result;

    return authData;
  },

  /** POST /auth/logout — backend requires refreshToken in body */
  async logout(): Promise<void> {
    const refreshToken = getRefreshTokenCookie();
    try {
      if (refreshToken) {
        await apiClient.post("/auth/logout", { refreshToken });
      }
    } finally {
      if (getRefreshTokenCookie() === refreshToken || !getRefreshTokenCookie()) {
        localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        removeRefreshTokenCookie();
      }
    }
  },

  /** GET /auth/me — requires valid JWT in Authorization header */
  async getCurrentUser(): Promise<AuthResponse> {
    const { data } = await apiClient.get<ApiResponse<AuthResponse>>("/auth/me");
    return data.result;
  },

  /** POST /auth/refresh */
  async refreshToken(): Promise<AuthResponse> {
    const refreshToken = getRefreshTokenCookie();
    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    const { data } = await apiClient.post<ApiResponse<AuthResponse>>("/auth/refresh", {
      refreshToken,
    });
    const authData = data.result;

    localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, authData.accessToken);
    setRefreshTokenCookie(authData.refreshToken);

    return authData;
  },

  /** POST /auth/google — send Google ID token, backend verifies and returns JWT */
  async googleLogin(idToken: string, currentPassword?: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>("/auth/google", {
      idToken,
      currentPassword,
    });
    const authData = data.result;

    return authData;
  },

  getAccessToken(): string | null {
    return localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
  },
};

export default authService;
