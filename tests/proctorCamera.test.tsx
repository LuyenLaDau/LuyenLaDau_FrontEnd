import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProctorCameraBox from "../src/components/proctor/ProctorCameraBox";
import CameraCalibrationModal from "../src/components/proctor/CameraCalibrationModal";
import type { ProctorTelemetry } from "../src/services/proctorService";

const { connect } = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock("../src/services/proctorService", () => ({
  proctorService: { connectProctorWebSocket: connect },
}));

let deliver: (data: ProctorTelemetry) => void;
const alignedTelemetry: ProctorTelemetry = {
  status: "NORMAL", timestamp: 1000, server_fps: 6, faces_count: 1,
  primary_face: { bbox: [120, 60, 80, 120], landmarks: [], score: .99 },
  pose: { yaw: 0, pitch: 0, roll: 0 },
  quality: { is_blurred: false, blur_variance: 150, is_underexposed: false,
    face_luminance: 125, is_backlight: false, backlight_diff: 0 },
  active_alerts: [], penalty_occurred: false, penalty_deduction: 0,
  current_integrity_score: 100, total_penalties_count: 0, frame_size: [320, 240],
};

it("requires a face within the displayed guide and revokes readiness on monitoring errors", async () => {
  const start = vi.fn();
  render(<CameraCalibrationModal isOpen onClose={vi.fn()} onStartInterview={start} />);
  const enter = screen.getByRole("button", { name: "Vào phòng phỏng vấn" }) as HTMLButtonElement;
  expect(enter.disabled).toBe(true);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  act(() => deliver({ ...alignedTelemetry, primary_face: { bbox: [5, 60, 80, 120], landmarks: [], score: .99 } }));
  expect(enter.disabled).toBe(true);
  fireEvent.click(enter); expect(start).not.toHaveBeenCalled();
  act(() => deliver(alignedTelemetry)); expect(enter.disabled).toBe(false);
  act(() => connect.mock.calls[0][0].onError(new Error("Disconnected")));
  expect(enter.disabled).toBe(true);
  act(() => deliver(alignedTelemetry)); fireEvent.click(enter);
  expect(start).toHaveBeenCalledOnce();
});

it.each([
  { primary_face: null },
  { primary_face: { bbox: [150, 110, 10, 10], landmarks: [], score: .99 } },
  { primary_face: { bbox: [40, 20, 240, 210], landmarks: [], score: .99 } },
  { faces_count: 2 },
  { frame_size: [0, 0] },
] as Partial<ProctorTelemetry>[])("does not accept unusable face alignment %j", async update => {
  render(<CameraCalibrationModal isOpen onClose={vi.fn()} onStartInterview={vi.fn()} />);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  act(() => deliver({ ...alignedTelemetry, ...update }));
  expect((screen.getByRole("button", { name: "Vào phòng phỏng vấn" }) as HTMLButtonElement).disabled).toBe(true);
});

it("keeps monitoring active while its preview and history are collapsed", async () => {
  const { container } = render(<ProctorCameraBox sessionId="session-42" />);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  const video = container.querySelector("video");
  const collapse = screen.getByRole("button", { name: "Thu gọn camera" });
  expect(collapse.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(collapse);
  expect(screen.getByRole("button", { name: "Mở hình camera" }).getAttribute("aria-expanded")).toBe("false");
  expect(container.querySelector("video")).toBe(video);
  expect(connect).toHaveBeenCalledOnce();
});
it("keeps the camera and socket alive when parent callbacks change during a voice turn", async () => {
  const available = vi.fn();
  const { rerender } = render(<ProctorCameraBox sessionId="session-42" onAvailabilityChange={vi.fn()} onIntegrityUpdate={vi.fn()} />);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  rerender(<ProctorCameraBox sessionId="session-42" onAvailabilityChange={available} onIntegrityUpdate={vi.fn()} />);
  act(() => deliver(alignedTelemetry));
  expect(available).toHaveBeenCalledWith(true);
  expect(connect).toHaveBeenCalledOnce();
  expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledOnce();
});
it("does not label a disconnected camera as normal and keeps the preview mounted", async () => {
  const { container } = render(<ProctorCameraBox sessionId="session-42" />);
  expect(screen.getByText("Đang kết nối")).toBeTruthy();
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  const video = container.querySelector("video");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  act(() => connect.mock.calls[0][0].onError(new Error("Disconnected")));
  expect(screen.getByText("Gián đoạn")).toBeTruthy();
  expect(screen.queryByText("Đang giám sát")).toBeNull();
  expect(container.querySelector("video")).toBe(video);
});
it("shows a monitoring connection error even after camera permission was granted", async () => {
  render(<CameraCalibrationModal isOpen onClose={vi.fn()} onStartInterview={vi.fn()} />);
  await waitFor(() => expect(connect).toHaveBeenCalledOnce());
  act(() => connect.mock.calls[0][0].onError(new Error("Disconnected")));
  expect(screen.getByRole("alert").textContent).toContain("Không thể xác minh camera");
  expect(screen.queryByText("Đang mở camera...")).toBeNull();
});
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
  expect(screen.queryByText("Lần trừ điểm gần đây")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Chi tiết giám sát" }));
  expect(screen.getByText(/Có người thứ hai/)).toBeTruthy();
  expect(screen.getByText(/−10 điểm/)).toBeTruthy();
  const handle = screen.getByRole("button", { name: "Kéo để di chuyển camera" });
  const camera = screen.getByLabelText("Camera giám sát phỏng vấn");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(camera.style.left).toBe("30px");
});
