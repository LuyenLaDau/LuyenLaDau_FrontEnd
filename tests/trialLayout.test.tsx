import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PublicLayout from "../src/layouts/PublicLayout";
import TrialCVPage from "../src/pages/home/TrialCVPage";

const auth = vi.hoisted(() => ({ user: null as null | { username: string }, isAuthenticated: false, isLoading: false }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => auth }));

it.each([false, true])("keeps both trial header actions and the homepage chrome when authenticated=%s", authenticated => {
  auth.isAuthenticated = authenticated;
  auth.user = authenticated ? { username: "owner" } : null;
  render(<MemoryRouter initialEntries={["/try-cv"]}><Routes>
    <Route element={<PublicLayout />}><Route path="/try-cv" element={<TrialCVPage />} /></Route>
  </Routes></MemoryRouter>);
  const banner = screen.getByRole("banner", { name: "Điều hướng chính" });
  expect(banner.className).toBe("header-academic");
  expect(within(banner).getByRole("link", { name: "Đăng nhập" }).getAttribute("href")).toBe("/login");
  expect(within(banner).getByRole("link", { name: "Bắt đầu ngay" }).getAttribute("href")).toBe("/register");
  expect(within(banner).getByRole("link", { name: "Quy trình" }).getAttribute("href")).toBe("/#how-it-works");
  const footer = screen.getByRole("contentinfo");
  expect(footer.className).toBe("footer-academic");
  expect(within(footer).getByRole("link", { name: "CV Scanner (ATS)" }).getAttribute("href")).toBe("/#features");
  expect(screen.getByRole("heading", { name: "Đánh giá CV với AI" })).toBeTruthy();
});
