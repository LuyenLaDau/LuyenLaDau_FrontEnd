import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProctorCameraBox from "../src/components/proctor/ProctorCameraBox";
import type { ProctorTelemetry } from "../src/services/proctorService";

const { connect } = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock("../src/services/proctorService", () => ({
  proctorService: { connectProctorWebSocket: connect },
}));

let deliver: (data: ProctorTelemetry) => void;
beforeEach(() => {
  connect.mockReset().mockImplementation(({ onTelemetry }) => {
    deliver = onTelemetry;
    return { sendFrameBlob: vi.fn(), close: vi.fn() };
  });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
    getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }),
  } });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

it("shows every active rule, actual deduction and supports moving the camera", async () => {
  render(<ProctorCameraBox sessionId="session-42" />);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  act(() => deliver({
    status: "PENALTY", timestamp: 1000, server_fps: 10, faces_count: 1,
    pose: { yaw: 0, pitch: 0, roll: 0 },
    quality: { is_blurred: false, blur_variance: 100, is_underexposed: false,
      face_luminance: 125, is_backlight: false, backlight_diff: 0 },
    active_alerts: [
      { rule: "occlusion", message: "Một mắt bị che", stage: "penalty", duration: 10 },
      { rule: "multiple_faces", message: "Có người thứ hai", stage: "warning", duration: 5 },
    ],
    instant_violations: { occlusion: "Một mắt bị che", multiple_faces: "Có người thứ hai" },
    penalty_occurred: true, penalty_deduction: 10,
    penalty_events: [{ timestamp: 10, rule: "occlusion", message: "Một mắt bị che", deduction: 10 }],
    current_integrity_score: 90, total_penalties_count: 1, frame_size: [640, 480],
  }));
  expect(screen.getByText(/Có người thứ hai/)).toBeTruthy();
  expect(screen.getByText(/−10 điểm/)).toBeTruthy();
  const handle = screen.getByRole("button", { name: "Kéo để di chuyển camera" });
  const camera = screen.getByLabelText("Camera giám sát phỏng vấn");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(camera.style.left).toBe("30px");
});
