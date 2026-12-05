import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import GoogleAuthButton from "../src/components/auth/GoogleAuthButton";
import { validateNewPassword } from "../src/utils/passwordValidation";
const { googleLogin } = vi.hoisted(() => ({ googleLogin: vi.fn() }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ googleLogin }) }));
vi.mock("@react-oauth/google", () => ({
  useGoogleOAuth: () => ({ clientId: "fixture", scriptLoadedSuccessfully: true }),
  GoogleLogin: ({ onSuccess }: { onSuccess: (response: { credential: string }) => void }) => <button onClick={() => onSuccess({ credential: "google-credential-fixture" })}>Google fixture</button>,
}));
function Destination() { const location = useLocation(); return <output>{location.pathname + location.search}</output>; }
function open() { render(<MemoryRouter initialEntries={["/login"]}><Routes><Route path="/login" element={<GoogleAuthButton redirectTo="/try-cv?draft=42" />} /><Route path="/try-cv" element={<Destination />} /></Routes></MemoryRouter>); }
beforeEach(() => {
  googleLogin.mockReset(); localStorage.clear();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width: 358 } as DOMRect));
});
afterEach(() => { vi.restoreAllMocks(); });
it("requires password confirmation before linking a Google email collision and preserves the return URL", async () => {
  googleLogin.mockResolvedValueOnce({ success: false, code: 1013 }).mockResolvedValueOnce({ success: false, code: 1004 }).mockResolvedValueOnce({ success: true });
  open(); fireEvent.click(screen.getByText("Google fixture"));
  await screen.findByRole("heading", { name: "Xác nhận liên kết Google" });
  expect(localStorage.length).toBe(0);
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "wrong" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận liên kết" }));
  await screen.findByRole("alert");
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "Password123!" } });
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận liên kết" }));
  await screen.findByText("/try-cv?draft=42");
  expect(googleLogin).toHaveBeenLastCalledWith("google-credential-fixture", "Password123!");
});
it("clears the Google credential and entered password on cancellation", async () => {
  googleLogin.mockResolvedValue({ success: false, code: 1013 }); open();
  fireEvent.click(screen.getByText("Google fixture")); await screen.findByLabelText("Mật khẩu hiện tại");
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "secret" } });
  fireEvent.click(screen.getByRole("button", { name: "Huỷ liên kết" }));
  fireEvent.click(screen.getByText("Google fixture"));
  expect((await screen.findByLabelText("Mật khẩu hiện tại") as HTMLInputElement).value).toBe(""); expect(localStorage.length).toBe(0);
});
it("rejects weak and multibyte passwords that would exceed bcrypt's byte limit", () => {
  expect(validateNewPassword("Password123!")).toBeNull(); expect(validateNewPassword("short1A")).not.toBeNull();
  expect(validateNewPassword("A1" + "é".repeat(40))).not.toBeNull(); expect(validateNewPassword("lowercase123")).not.toBeNull();
});
