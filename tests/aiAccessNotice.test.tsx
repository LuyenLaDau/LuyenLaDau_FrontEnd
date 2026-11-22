import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AiAccessProvider, AiAccessNotice } from "../src/hooks/AiAccessProvider";
import { useAiAccess } from "../src/hooks/aiAccessContext";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: api }));
vi.mock("../src/hooks/useAuth", () => ({ useAuth: () => ({ user: { userId: 20 } }) }));
function Consumer() { const { allowed } = useAiAccess(); return <><button disabled={!allowed}>Gửi yêu cầu AI</button><button>Xem lịch sử</button></>; }
const open = (path = "/dashboard") => render(<MemoryRouter initialEntries={[path]}><AiAccessProvider><AiAccessNotice /><Consumer /></AiAccessProvider></MemoryRouter>);
beforeEach(() => { vi.resetAllMocks(); });
it("shows a suspension notice, disables AI only, and refreshes when policy changes", async () => {
  api.get.mockResolvedValue({ data: { result: { allowed: false, message: "AI đang bảo trì" } } });
  open(); await screen.findByText("AI đang bảo trì");
  expect((screen.getByRole("button", { name: "Gửi yêu cầu AI" }) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole("button", { name: "Xem lịch sử" }) as HTMLButtonElement).disabled).toBe(false);
  api.get.mockResolvedValue({ data: { result: { allowed: true, message: "" } } });
  await act(async () => { window.dispatchEvent(new Event("lld-ai-access-changed")); });
  expect(screen.queryByText("AI đang bảo trì")).toBeNull();
  expect((screen.getByRole("button", { name: "Gửi yêu cầu AI" }) as HTMLButtonElement).disabled).toBe(false);
});
it("does not enable AI if permissions cannot be verified", async () => {
  api.get.mockRejectedValue(new Error("Backend unavailable")); open();
  await screen.findByText(/Chưa kiểm tra được quyền sử dụng AI/);
  expect((screen.getByRole("button", { name: "Gửi yêu cầu AI" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Xem lịch sử" }));
});
