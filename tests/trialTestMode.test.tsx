import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { TrialInterviewRoomPage } from "../src/pages/home/TrialInterviewPages";

const mode = vi.hoisted(() => ({ testMode: true }));

vi.mock("../src/services/trialService", () => ({ trialService: {
  bootstrap: vi.fn().mockResolvedValue(undefined),
  status: vi.fn().mockImplementation(async () => ({ testMode: mode.testMode })),
  getInterview: vi.fn().mockResolvedValue({ sessionId: "test", targetRole: "Developer", personaName: "Engineer", messages:
    Array.from({ length: 5 }, (_, index) => ({ id: index, sender: "USER", content: "Answer", createdAt: new Date().toISOString() })) }),
} }));

it.each([true, false])("after five turns, input is enabled only when testMode=%s", async enabled => {
  mode.testMode = enabled;
  HTMLElement.prototype.scrollTo = vi.fn();
  render(<MemoryRouter initialEntries={["/try-interview/session/test"]}><Routes>
    <Route path="/try-interview/session/:id" element={<TrialInterviewRoomPage />} />
  </Routes></MemoryRouter>);
  await screen.findByRole("heading", { name: "Developer" });
  await waitFor(() => expect((screen.getByRole("textbox") as HTMLTextAreaElement).disabled).toBe(!enabled));
});
