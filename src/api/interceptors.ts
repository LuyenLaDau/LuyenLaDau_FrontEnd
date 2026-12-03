import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "./apiClient";
import { AUTH_STORAGE_KEYS } from "../constants";
import { clearSession } from "../utils/tokenStore";
import { refreshAccessToken } from "./refreshAccessToken";

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };
let refreshInFlight: Promise<void> | null = null;

async function rotateToken(): Promise<void> {
  await refreshAccessToken();
}

apiClient.interceptors.response.use(response => response, async (error: unknown) => {
  if (!axios.isAxiosError(error)) return Promise.reject(error);
  if (error.config?.url !== "/account/ai-access" && [1216, 1217, 1218].includes(error.response?.data?.code)) window.dispatchEvent(new Event("lld-ai-access-changed"));
  const original = error.config as RetryConfig | undefined;
  const guestRequest = original?.url && new URL(original.url, apiClient.defaults.baseURL || window.location.origin).pathname.startsWith("/trials/");
  // Trial ownership uses its guest cookie. Account refresh cannot repair it.
  if (guestRequest) return Promise.reject(error);
  const authMutation = original?.url && ["/auth/login", "/auth/register", "/auth/google", "/auth/refresh", "/auth/logout", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email", "/auth/verification-code"].includes(original.url);
  if (error.response?.status !== 401 || !original || original._retry || authMutation) return Promise.reject(error);
  original._retry = true;
  try {
    if (!refreshInFlight) {
      refreshInFlight = rotateToken()
        .finally(() => { refreshInFlight = null; });
    }
    await refreshInFlight;
    original.headers = AxiosHeaders.from(original.headers);
    return apiClient(original);
  } catch (refreshError) {
    if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
      clearSession();
      localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
      window.location.assign("/login");
    }
    return Promise.reject(refreshError);
  }
});
