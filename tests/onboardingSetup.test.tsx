import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import QuickSetupPage from "../src/pages/onboarding/QuickSetupPage";
import { AiAccessContext } from "../src/hooks/aiAccessContext";

const getPersonas = vi.hoisted(() => vi.fn());
vi.mock("../src/services", () => ({ interviewService: { getPersonas } }));
vi.mock("../src/hooks/AiAccessProvider", () => ({
  AiAccessProvider: ({ children }: { children: ReactNode }) => <>{children}</>, AiAccessNotice: () => null,
}));
function Destination() { const location = useLocation(); return <output data-testid="session-payload">{JSON.stringify(location.state)}</output>; }
function open(cvMarkdown: string | undefined = "Uploaded CV", allowed = true) {
  render(<MemoryRouter initialEntries={[{ pathname: "/setup", state: { cvMarkdown } }]}>
    <AiAccessContext.Provider value={{ allowed, message: "" }}><Routes>
      <Route path="/setup" element={<QuickSetupPage />} />
      <Route path="/interviews/session" element={<Destination />} />
    </Routes></AiAccessContext.Provider>
  </MemoryRouter>);
}
async function review() {
  await screen.findByRole("radio", { name: /Tech Lead/ });
  fireEvent.click(screen.getByRole("button", { name: "Tiếp tục: Xem lại cấu hình" }));
}
beforeEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  getPersonas.mockReset().mockResolvedValue([
    { id: "1", code: "STRICT_TECH_LEAD", name: "Tech Lead", description: "Technical questions" },
    { id: "2", code: "FRIENDLY_HR", name: "Friendly HR", description: "Behavioral questions" },
  ]);
});
it("reviews the isolated trial choices and starts chat with the uploaded CV", async () => {
  sessionStorage.setItem("interview_role", "Existing preference");
  open();
  fireEvent.click(await screen.findByRole("radio", { name: /Friendly HR/ }));
  for (const minutes of [5, 10, 15]) expect(screen.getByRole("radio", { name: `${minutes} phút` })).toBeTruthy();
  expect(screen.queryByRole("radio", { name: "30 phút" })).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "5 phút" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Giao tiếp" }));
  await review();
  expect(screen.getByText("Friendly HR")).toBeTruthy();
  expect(screen.getByText("5 phút")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Quay lại cấu hình" }));
  expect((screen.getByRole("radio", { name: "5 phút" }) as HTMLInputElement).checked).toBe(true);
  await review();
  fireEvent.click(screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }));
  const state = JSON.parse((await screen.findByTestId("session-payload")).textContent || "{}");
  expect(state.startPayload).toMatchObject({ cvMarkdown: "Uploaded CV", personaCode: "FRIENDLY_HR",
    interviewMode: "chat", durationMinutes: 5, strictMode: false, focusAreas: ["Technical Depth", "Communication"] });
  expect(state.startPayload.startRequestId).toBeTruthy();
  expect(sessionStorage.length).toBe(1);
  expect(sessionStorage.getItem("interview_role")).toBe("Existing preference");
});
it("requires a focus area before review", async () => {
  open(); await screen.findByRole("radio", { name: /Tech Lead/ });
  fireEvent.click(screen.getByRole("checkbox", { name: "Kiến thức chuyên môn" }));
  expect((screen.getByRole("button", { name: "Tiếp tục: Xem lại cấu hình" }) as HTMLButtonElement).disabled).toBe(true);
});
it("requires camera preview confirmation for strict chat and releases the camera on start", async () => {
  const stop = vi.fn();
  const track = { stop, addEventListener: vi.fn() };
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
    getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track], getVideoTracks: () => [track] }),
  } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  open(); await review();
  fireEvent.click(screen.getByRole("radio", { name: /Nghiêm ngặt/ }));
  const start = screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }) as HTMLButtonElement;
  expect(start.disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra camera" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: /Tôi nhìn rõ/ }));
  expect(start.disabled).toBe(false);
  fireEvent.click(start);
  const state = JSON.parse((await screen.findByTestId("session-payload")).textContent || "{}");
  expect(state.startPayload).toMatchObject({ interviewMode: "chat", strictMode: true });
  expect(stop).toHaveBeenCalled();
});
it("keeps strict start blocked when permission is denied and allows returning to chat", async () => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
    getUserMedia: vi.fn().mockRejectedValue(new Error("Permission denied")),
  } });
  open(); await review();
  fireEvent.click(screen.getByRole("radio", { name: /Nghiêm ngặt/ }));
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra camera" }));
  await screen.findByRole("alert");
  expect((screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("radio", { name: "Phỏng vấn chat" }));
  expect((screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }) as HTMLButtonElement).disabled).toBe(false);
});
it("requires the CV step when no uploaded content is present", () => {
  open("");
  expect(screen.getByRole("link", { name: "Quay lại bước chọn CV" }).getAttribute("href")).toBe("/cv-upload");
  expect(screen.queryByRole("button", { name: "Bắt đầu phỏng vấn" })).toBeNull();
});
it("preserves existing AI access restrictions", async () => {
  open("CV", false); await review();
  expect((screen.getByRole("button", { name: "Bắt đầu phỏng vấn" }) as HTMLButtonElement).disabled).toBe(true);
});
it("allows retrying an empty persona catalog without continuing prematurely", async () => {
  getPersonas.mockResolvedValueOnce([]);
  open(); await screen.findByRole("alert");
  expect((screen.getByRole("button", { name: "Tiếp tục: Xem lại cấu hình" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Thử tải lại" }));
  await screen.findByRole("radio", { name: /Tech Lead/ });
  expect((screen.getByRole("button", { name: "Tiếp tục: Xem lại cấu hình" }) as HTMLButtonElement).disabled).toBe(false);
});
