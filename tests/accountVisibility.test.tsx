import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Sidebar from "../src/components/layout/Sidebar";
import DashboardPage from "../src/pages/dashboard/DashboardPage";
import AccountPage from "../src/pages/account/AccountPage";

const { auth, getAccount } = vi.hoisted(() => ({
  auth: { user: { userId: 42, username: "owner", email: "owner@example.test", role: "USER" as "USER" | "ADMIN", emailVerified: false },
    logout: vi.fn(), applySession: vi.fn(), syncUser: vi.fn(), clearSession: vi.fn() },
  getAccount: vi.fn(),
}));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("../src/hooks/useDashboardOverview", () => ({ useDashboardOverview: () => ({ data: undefined, isLoading: false, error: null, retry: vi.fn() }) }));
vi.mock("../src/services/accountService", () => ({ accountService: { get: getAccount } }));

beforeEach(() => {
  vi.clearAllMocks(); auth.user.role = "USER";
  getAccount.mockResolvedValue({ ...auth.user, hasPassword: true, emailVerified: true, emailDeliveryAvailable: true });
});

it.each(["USER", "ADMIN"] as const)("shows the account entry only to USER in the sidebar and dashboard for %s", role => {
  auth.user.role = role;
  render(<MemoryRouter><Sidebar /><DashboardPage /></MemoryRouter>);
  expect(screen.queryAllByRole("link", { name: "Tài khoản và bảo mật" })).toHaveLength(role === "USER" ? 2 : 0);
  expect(screen.queryAllByRole("link", { name: "Xác minh email" })).toHaveLength(role === "USER" ? 1 : 0);
  expect(screen.getByRole("button", { name: "Đăng xuất" })).toBeTruthy();
  if (role === "ADMIN") expect(screen.getByRole("link", { name: "Quản lý người dùng" })).toBeTruthy();
});

it("redirects an admin opening the account URL before loading the account form", async () => {
  auth.user.role = "ADMIN";
  render(<MemoryRouter initialEntries={["/profile"]}><Routes>
    <Route path="/profile" element={<AccountPage />} />
    <Route path="/admin" element={<p>Admin destination</p>} />
  </Routes></MemoryRouter>);
  expect(await screen.findByText("Admin destination")).toBeTruthy();
  expect(getAccount).not.toHaveBeenCalled();
  expect(screen.queryByRole("heading", { name: "Tài khoản và bảo mật" })).toBeNull();
});

it("continues to load account settings for a regular user", async () => {
  render(<MemoryRouter initialEntries={["/profile"]}><AccountPage /></MemoryRouter>);
  expect(await screen.findByLabelText("Tên đăng nhập")).toBeTruthy();
  expect(getAccount).toHaveBeenCalledOnce();
  expect((screen.getByLabelText("Email") as HTMLInputElement).disabled).toBe(true);
});
