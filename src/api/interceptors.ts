import axios from "axios";
import apiClient from "./apiClient";
import { AUTH_STORAGE_KEYS } from "../constants";
import {
  getRefreshTokenCookie,
  setRefreshTokenCookie,
  removeRefreshTokenCookie,
} from "../utils";

/**
 * Request interceptor — attach JWT access token to every outgoing request.
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response interceptor — handle 401 with automatic token refresh.
 *
 * Flow:
 *  1. If a request fails with 401 and has NOT been retried yet,
 *     attempt to refresh the access token via POST /auth/refresh.
 *  2. On success → save new tokens (access → localStorage, refresh → cookie), replay original request.
 *  3. On failure → clear all tokens, redirect to /login.
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const shouldRefresh =
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== "/auth/login" &&
      originalRequest.url !== "/auth/refresh" &&
      originalRequest.url !== "/auth/logout";

    if (shouldRefresh) {
      originalRequest._retry = true;
      const refreshToken = getRefreshTokenCookie();

      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${apiClient.defaults.baseURL}/auth/refresh`,
            { refreshToken },
            { headers: { "Content-Type": "application/json" } }
          );

          const newAccessToken = data.result.accessToken;
          const newRefreshToken = data.result.refreshToken;

          localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, newAccessToken);
          setRefreshTokenCookie(newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);
        } catch {
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
          removeRefreshTokenCookie();
          window.location.href = "/login";
          return Promise.reject(error);
        }
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);
