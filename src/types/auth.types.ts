/**
 * Authentication related types
 * Aligned with backend DTOs: LoginRequest, RegisterRequest, AuthResponse
 */

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}
export interface RegistrationResponse {
  email: string;
  verificationRequired: boolean;
}

/**
 * Matches backend AuthResponse (flat structure, not nested).
 * Backend fields: accessToken, refreshToken, userId, username, email, avatarUrl, role, createdAt
 */
export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  userId: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
  authProvider?: "LOCAL" | "GOOGLE" | "BOTH";
  hasPassword?: boolean;
  googleLinked?: boolean;
  emailVerified?: boolean;
}

/**
 * Frontend user profile derived from AuthResponse.
 * Maps backend fields to a client-friendly shape.
 */
export interface UserProfile {
  userId: number;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
  authProvider?: "LOCAL" | "GOOGLE" | "BOTH";
  hasPassword?: boolean;
  googleLinked?: boolean;
  emailVerified?: boolean;
}

export interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

/**
 * Shape of the AuthContext value exposed by AuthProvider.
 * Separating this into types/ keeps the hook file lean.
 */
export interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string; code?: number; email?: string }>;
  register: (
    username: string,
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string; email?: string }>;
  googleLogin: (idToken: string, currentPassword?: string) => Promise<{ success: boolean; error?: string; code?: number }>;
  logout: () => Promise<void>;
  clearSession: () => void;
  applySession: (response: AuthResponse) => void;
  syncUser: (profile: UserProfile) => void;
}
