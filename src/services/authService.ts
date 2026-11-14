import { apiClient } from "../api";
import { AUTH_STORAGE_KEYS } from "../constants";
import { clearAccessToken, getAccessToken, setAccessToken } from "../utils/tokenStore";
import { refreshAccessToken } from "../api/refreshAccessToken";
import type { ApiResponse, AuthResponse, LoginCredentials, RegisterCredentials, RegistrationResponse } from "../types";

/**
 * Authentication Service
 * Calls real backend endpoints: /auth/login, /auth/register, /auth/logout, /auth/me, /auth/refresh
 *
 * Token storage strategy:
 *  - Access token  → memory (short-lived)
 *  - Refresh token → server-managed HttpOnly cookie
 *
 * Backend wraps all responses in ApiResponse<T> = { code, message, result: T }
 */
const authService = {
  storeSession(response: AuthResponse) {
    if (!response.accessToken) throw new Error("Không nhận được phiên đăng nhập hợp lệ.");
    setAccessToken(response.accessToken);
  },
  clearSession() {
    clearAccessToken();
    localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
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

  /** POST /auth/logout — backend reads the HttpOnly cookie */
  async logout(): Promise<void> {
    try {
      await apiClient.post("/auth/logout", {});
    } finally {
      clearAccessToken();
      localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
    }
  },

  /** GET /auth/me — requires valid JWT in Authorization header */
  async getCurrentUser(): Promise<AuthResponse> {
    const { data } = await apiClient.get<ApiResponse<AuthResponse>>("/auth/me");
    return data.result;
  },

  /** POST /auth/refresh */
  async refreshToken(): Promise<AuthResponse> {
    return refreshAccessToken(getAccessToken());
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
    return getAccessToken();
  },

  isAuthenticated(): boolean {
    return !!getAccessToken();
  },
};

export default authService;
