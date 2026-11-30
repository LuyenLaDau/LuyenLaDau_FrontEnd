import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import TrialPersonaPicker from "../src/pages/onboarding/TrialPersonaPicker";
import type { PersonaResponse } from "../src/types";

const preview = vi.hoisted(() => vi.fn());
vi.mock("../src/services", () => ({ interviewService: { getPersonaVoicePreviewUrl: preview } }));
const personas: PersonaResponse[] = [
  { code: "STRICT_TECH_LEAD", name: "Tech Lead", description: "Technical questions", role: "Technical Interviewer", difficulty: "HIGH", tags: [], focusAreas: ["Java", "System Design"], avatarUrl: null },
  { code: "BEHAVIORAL_HR", name: "Friendly HR", description: "Behavioral questions", role: "HR", difficulty: "LOW", tags: ["Communication"], focusAreas: [], avatarUrl: null },
];
beforeEach(() => {
  vi.restoreAllMocks();
  preview.mockReset();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
it("selects a persona while showing its image, difficulty and focus areas", () => {
  const onChange = vi.fn();
  render(<TrialPersonaPicker personas={personas} selectedCode={personas[0].code} onChange={onChange} />);
  expect((screen.getByRole("radio", { name: "Tech Lead" }) as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole("img", { name: "Tech Lead" }).getAttribute("src")).toBe("/avatars/strict-tech-lead.png");
  expect(screen.getByText("HIGH")).toBeTruthy();
  expect(screen.getByText("Java · System Design")).toBeTruthy();
  expect(screen.getByText("Communication")).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Friendly HR" }));
  expect(onChange).toHaveBeenCalledWith("BEHAVIORAL_HR");
});
it("opens details without changing the selection, then selects from the dialog", () => {
  const onChange = vi.fn();
  render(<TrialPersonaPicker personas={personas} selectedCode={personas[0].code} onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Xem thông tin Friendly HR" }));
  expect(screen.getByRole("dialog", { name: "Friendly HR" })).toBeTruthy();
  expect(screen.getByText("Behavioral questions")).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Chọn Persona Này" }));
  expect(onChange).toHaveBeenCalledWith("BEHAVIORAL_HR");
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("stops voice playback and releases the preview URL when leaving the picker", async () => {
  const pause = vi.fn();
  const play = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("Audio", vi.fn(function () { return { play, pause, onended: null, onerror: null }; }));
  const revoke = vi.fn();
  vi.stubGlobal("URL", { revokeObjectURL: revoke });
  preview.mockResolvedValue("blob:preview");
  const { unmount } = render(<TrialPersonaPicker personas={personas} selectedCode={personas[0].code} onChange={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Nghe thử giọng Tech Lead" }));
  await waitFor(() => expect(play).toHaveBeenCalled());
  unmount();
  expect(pause).toHaveBeenCalled();
  expect(revoke).toHaveBeenCalledWith("blob:preview");
  vi.unstubAllGlobals();
});
