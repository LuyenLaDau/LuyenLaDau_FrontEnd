import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import apiClient from "./apiClient";
import { AUTH_STORAGE_KEYS } from "../constants";
import { getRefreshTokenCookie, setRefreshTokenCookie, removeRefreshTokenCookie } from "../utils/cookie";

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };
let refreshInFlight: Promise<string> | null = null;

async function rotateToken(previousAccess: string | null): Promise<string> {
  const rotate = async () => {
    // Another tab may have rotated the cookie while this tab waited for the lock.
    const latest = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    if (latest && latest !== previousAccess) return latest;
    const refreshToken = getRefreshTokenCookie();
    if (!refreshToken) throw new Error("Session expired");
    const { data } = await axios.post(`${apiClient.defaults.baseURL}/auth/refresh`, { refreshToken }, { timeout: 30000 });
    if (getRefreshTokenCookie() !== refreshToken) throw new Error("Authentication changed while refreshing");
    const { accessToken, refreshToken: nextRefresh } = data.result as { accessToken: string; refreshToken: string };
    if (!accessToken || !nextRefresh) throw new Error("Invalid token response");
    localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    setRefreshTokenCookie(nextRefresh);
    return accessToken;
  };
  return navigator.locks ? navigator.locks.request("lld-token-refresh", rotate) : rotate();
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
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
    // A temporary network/server error must not destroy a still-valid refresh cookie.
    if (!getRefreshTokenCookie() || (axios.isAxiosError(refreshError) && refreshError.response?.status === 401)) {
      localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
      removeRefreshTokenCookie();
      window.location.assign("/login");
    }
    return Promise.reject(refreshError);
  }
});
