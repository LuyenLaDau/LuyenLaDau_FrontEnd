import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import CVUploadPage from "../src/pages/onboarding/CVUploadPage";
import OnboardingLayout from "../src/layouts/OnboardingLayout";

const parseCv = vi.hoisted(() => vi.fn());
vi.mock("../src/services", () => ({ interviewService: { parseCv } }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { username: "owner" } }) }));
function Destination() { const location = useLocation(); return <output>{JSON.stringify(location.state)}</output>; }
function open() {
  render(<MemoryRouter initialEntries={["/cv-upload"]}><Routes>
    <Route element={<OnboardingLayout />}><Route path="/cv-upload" element={<CVUploadPage />} /><Route path="/setup" element={<Destination />} /></Route>
  </Routes></MemoryRouter>);
}
beforeEach(() => parseCv.mockReset());
it("shows shared public chrome and requires a CV to continue", () => {
  open();
  const header = within(screen.getByRole("banner", { name: "Điều hướng chính" }));
  expect(header.getByRole("link", { name: "Đăng nhập" }).getAttribute("href")).toBe("/login");
  expect(header.getByRole("link", { name: "Bắt đầu ngay" }).getAttribute("href")).toBe("/register");
  expect(screen.getByRole("contentinfo").className).toBe("footer-academic");
  expect(screen.queryByRole("button", { name: "Bỏ qua, thiết lập thủ công" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
  expect(screen.getByRole("alert").textContent).toBe("Vui lòng chọn CV trước khi tiếp tục.");
  expect(parseCv).not.toHaveBeenCalled();
});
it("parses a selected CV and passes its content to setup", async () => {
  parseCv.mockResolvedValue({ status: "success", markdown_text: "CV content" });
  open();
  const file = new File(["CV"], "candidate.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText("Tệp CV"), { target: { files: [file] } });
  expect(screen.getByText("candidate.pdf")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
  expect(await screen.findByText('{"cvMarkdown":"CV content"}')).toBeTruthy();
  expect(parseCv).toHaveBeenCalledWith(file);
});
