import axios from "axios";
import apiClient from "./apiClient";
import { getAccessToken, getTokenGeneration, setAccessToken } from "../utils/tokenStore";
import type { ApiResponse, AuthResponse } from "../types";

export async function refreshAccessToken(previousAccess: string | null = null): Promise<AuthResponse> {
  const rotate = async () => {
    const latest = getAccessToken();
    if (latest && latest !== previousAccess) return { accessToken: latest } as AuthResponse;
    const generation = getTokenGeneration();
    const { data } = await axios.post<ApiResponse<AuthResponse>>(
      `${apiClient.defaults.baseURL}/auth/refresh`, {}, { timeout: 30000, withCredentials: true },
    );
    if (!data.result.accessToken) throw new Error("Invalid token response");
    if (getTokenGeneration() !== generation) throw new Error("Authentication changed");
    setAccessToken(data.result.accessToken);
    return data.result;
  };
  return navigator.locks ? navigator.locks.request("lld-token-refresh", rotate) : rotate();
}
