/**
 * Authentication related types
 * Aligned with backend DTOs: LoginRequest, RegisterRequest, AuthResponse
 */

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}

/**
 * Matches backend AuthResponse (flat structure, not nested).
 * Backend fields: accessToken, refreshToken, userId, username, email, avatarUrl, role, createdAt
 */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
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
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    username: string,
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  googleLogin: (idToken: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}
