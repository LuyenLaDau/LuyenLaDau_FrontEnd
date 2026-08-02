/**
 * Mock authentication data
 * Demo account for development/testing
 */

export interface MockUser {
  id: string;
  email: string;
  name: string;
  avatar: string;
  role: "student" | "admin";
}

export const MOCK_CREDENTIALS = {
  email: "demo@luyenladau.vn",
  password: "demo123",
};

export const MOCK_USER: MockUser = {
  id: "USR-2024-KM",
  email: "demo@luyenladau.vn",
  name: "Nguyễn Văn Demo",
  avatar: "NVD",
  role: "student",
};
