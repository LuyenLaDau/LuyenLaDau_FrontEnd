import apiClient from "../api/apiClient";
import type { ApiResponse, AuthResponse, UserProfile } from "../types";

export interface AccountProfile extends UserProfile {
  hasPassword: boolean;
  googleLinked: boolean;
  emailVerified: boolean;
  emailDeliveryAvailable: boolean;
}
async function message(path: string, data?: unknown) {
  const response = await apiClient.post<ApiResponse<void>>(path, data); return response.data.message || "Yêu cầu đã được tiếp nhận.";
}
export const accountService = {
  async get(signal?: AbortSignal) { return (await apiClient.get<ApiResponse<AccountProfile>>("/account", { signal })).data.result; },
  async update(username: string) { return (await apiClient.patch<ApiResponse<UserProfile>>("/account/profile", { username })).data.result; },
  forgot: (email: string) => message("/auth/forgot-password", { email }),
  reset: (email: string, otp: string, newPassword: string) => message("/auth/reset-password", { email, otp, newPassword }),
  verify: (email: string, otp: string) => message("/auth/verify-email", { email, otp }),
  resendVerification: (email: string) => message("/auth/verification-code", { email }),
  requestVerification: () => message("/account/email/verification"),
  requestPasswordSetup: () => message("/account/password/setup"),
  logoutAll: () => message("/account/logout-all"),
  async changePassword(currentPassword: string | undefined, newPassword: string) { return (await apiClient.post<ApiResponse<AuthResponse>>("/account/password", { currentPassword, newPassword })).data.result; },
  async linkGoogle(idToken: string, currentPassword: string) { return (await apiClient.post<ApiResponse<AuthResponse>>("/account/google", { idToken, currentPassword })).data.result; },
  async unlinkGoogle(currentPassword: string) { return (await apiClient.delete<ApiResponse<AuthResponse>>("/account/google", { data: { currentPassword } })).data.result; },
};
