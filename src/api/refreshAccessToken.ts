import axios from "axios";
import apiClient from "./apiClient";
import { getTokenGeneration, setSession } from "../utils/tokenStore";
import type { ApiResponse, AuthResponse } from "../types";

export async function refreshAccessToken(): Promise<AuthResponse> {
  const rotate = async () => {
    const generation = getTokenGeneration();
    const { data } = await axios.post<ApiResponse<AuthResponse>>(
      `${apiClient.defaults.baseURL}/auth/refresh`, {}, { timeout: 30000, withCredentials: true },
    );
    if (!data.result.userId) throw new Error("Invalid session response");
    if (getTokenGeneration() !== generation) throw new Error("Authentication changed");
    setSession();
    return data.result;
  };
  return navigator.locks ? navigator.locks.request("lld-token-refresh", rotate) : rotate();
}
