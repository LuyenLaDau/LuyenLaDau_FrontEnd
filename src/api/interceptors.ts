import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "./apiClient";
import { AUTH_STORAGE_KEYS } from "../constants";
import { clearAccessToken, getAccessToken } from "../utils/tokenStore";
import { refreshAccessToken } from "./refreshAccessToken";

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };
let refreshInFlight: Promise<string> | null = null;

async function rotateToken(previousAccess: string | null): Promise<string> {
  return (await refreshAccessToken(previousAccess)).accessToken;
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

apiClient.interceptors.response.use(response => response, async (error: unknown) => {
  if (!axios.isAxiosError(error)) return Promise.reject(error);
  if (error.config?.url !== "/account/ai-access" && [1216, 1217, 1218].includes(error.response?.data?.code)) window.dispatchEvent(new Event("lld-ai-access-changed"));
  const original = error.config as RetryConfig | undefined;
  const authMutation = original?.url && ["/auth/login", "/auth/register", "/auth/google", "/auth/refresh", "/auth/logout", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email", "/auth/verification-code"].includes(original.url);
  if (error.response?.status !== 401 || !original || original._retry || authMutation) return Promise.reject(error);
  original._retry = true;
  try {
    if (!refreshInFlight) {
      const failedAuthorization = AxiosHeaders.from(original.headers).get("Authorization");
      const failedToken = typeof failedAuthorization === "string" && failedAuthorization.startsWith("Bearer ") ? failedAuthorization.slice(7) : null;
      refreshInFlight = rotateToken(failedToken)
        .finally(() => { refreshInFlight = null; });
    }
    const token = await refreshInFlight;
    original.headers = AxiosHeaders.from(original.headers);
    original.headers.set("Authorization", `Bearer ${token}`);
    return apiClient(original);
  } catch (refreshError) {
    if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
      clearAccessToken();
      localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
      window.location.assign("/login");
    }
    return Promise.reject(refreshError);
  }
});
