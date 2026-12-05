import type { ProctorTelemetry } from "../../services/proctorService";

// These fractions also size the visible oval in CameraCalibrationModal.
export const CAMERA_GUIDE = { width: .6, height: .75 };

export function faceFitsCameraGuide(telemetry: ProctorTelemetry): boolean {
  const box = telemetry.primary_face?.bbox;
  const [frameWidth, frameHeight] = telemetry.frame_size || [];
  if (!box || ![...box, frameWidth, frameHeight].every(Number.isFinite)
    || frameWidth <= 0 || frameHeight <= 0 || box[2] <= 0 || box[3] <= 0) return false;
  const [x, y, width, height] = [box[0] / frameWidth, box[1] / frameHeight, box[2] / frameWidth, box[3] / frameHeight];
  // A very distant face can be centered but is too small to calibrate reliably.
  if (width < .18 || height < .25) return false;
  const cx = x + width / 2, cy = y + height / 2;
  const points = [[cx, y], [cx, y + height], [x, cy], [x + width, cy]];
  return points.every(([px, py]) =>
    ((px - .5) / (CAMERA_GUIDE.width / 2)) ** 2
    + ((py - .5) / (CAMERA_GUIDE.height / 2)) ** 2 <= 1);
}
