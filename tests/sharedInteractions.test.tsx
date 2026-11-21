import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import MockInterviewSetupPage from "../src/pages/interview/MockInterviewSetupPage";
import Input from "../src/components/ui/Input";

const getPersonas = vi.hoisted(() => vi.fn());
vi.mock("../src/services", () => ({ interviewService: { getPersonas } }));
beforeEach(() => {
  vi.resetAllMocks(); sessionStorage.clear();
  getPersonas.mockResolvedValue([
    { id: "1", code: "STRICT_TECH_LEAD", name: "Tech Lead", difficulty: "Hard", tags: ["Java"], focusAreas: ["Backend"], avatarUrl: "", description: "Technical questions" },
    { id: "2", code: "FRIENDLY_HR", name: "Friendly HR", difficulty: "Easy", tags: ["Teamwork"], focusAreas: ["Behavioral"], avatarUrl: "", description: "Behavioral questions" },
  ]);
});

it("supports Enter/Space on persona and mode cards and ignores keyboard events from nested actions", async () => {
  render(<MemoryRouter><MockInterviewSetupPage /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Tiếp Theo: Chọn Phỏng Vấn Viên" }));
  const lead = await screen.findByRole("button", { name: "Chọn Tech Lead", exact: true });
  const hr = screen.getByRole("button", { name: "Chọn Friendly HR", exact: true });
  await waitFor(() => expect(lead.getAttribute("aria-pressed")).toBe("true"));
  fireEvent.keyDown(hr, { key: "Enter" });
  expect(hr.getAttribute("aria-pressed")).toBe("true");
  expect(lead.getAttribute("aria-pressed")).toBe("false");
  fireEvent.keyDown(lead, { key: " " });
  expect(lead.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(within(hr).getByTitle("Xem thông tin chi tiết interviewer"), { key: "Enter" });
  expect(lead.getAttribute("aria-pressed")).toBe("true");
  const voice = screen.getByRole("button", { name: /Phỏng vấn qua Giọng nói/ });
  fireEvent.keyDown(voice, { key: " " });
  expect(voice.getAttribute("aria-pressed")).toBe("true");
  const chat = screen.getByRole("button", { name: /Phỏng vấn bằng Chat/ });
  fireEvent.keyDown(chat, { key: "Enter" });
  expect(chat.getAttribute("aria-pressed")).toBe("true");
  expect(voice.getAttribute("aria-pressed")).toBe("false");
});

it("keeps a disabled password field's visibility control disabled", () => {
  render(<Input label="Mật khẩu" type="password" disabled value="secret" readOnly />);
  const toggle = screen.getByRole("button", { name: "Hiện mật khẩu" }) as HTMLButtonElement;
  expect(toggle.disabled).toBe(true);
  fireEvent.click(toggle);
  expect((screen.getByLabelText("Mật khẩu") as HTMLInputElement).type).toBe("password");
});
