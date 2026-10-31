import { afterEach, expect, it, vi } from "vitest";
import { monitorMicrophone } from "../src/utils/microphoneMonitor";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

function environment() {
  vi.useFakeTimers();
  const stop = vi.fn(); const disconnect = vi.fn(); const close = vi.fn().mockResolvedValue(undefined);
  let amplitude = 0;
  class Context {
    createAnalyser() { return { fftSize: 1024, getFloatTimeDomainData: (buffer: Float32Array) => buffer.fill(amplitude) }; }
    createMediaStreamSource() { return { connect: vi.fn(), disconnect }; }
    resume = vi.fn().mockResolvedValue(undefined);
    close = close;
  }
  vi.stubGlobal("AudioContext", Context);
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  return { stop, disconnect, close, getUserMedia, stream, amplitude: (value: number) => { amplitude = value; } };
}

it("reports actual local signal levels without playing audio and releases capture when stopped", async () => {
  const env = environment(); const sample = vi.fn(); const meter = monitorMicrophone(sample);
  await vi.advanceTimersByTimeAsync(0);
  expect(sample).toHaveBeenLastCalledWith(0, false);
  env.amplitude(0.07); await vi.advanceTimersByTimeAsync(60);
  expect(sample.mock.calls.at(-1)![0]).toBeGreaterThan(0.4);
  expect(sample.mock.calls.at(-1)![1]).toBe(true);
  env.amplitude(0); await vi.advanceTimersByTimeAsync(240);
  expect(sample).toHaveBeenLastCalledWith(0, false);
  meter.stop(); const count = sample.mock.calls.length;
  await vi.advanceTimersByTimeAsync(1000);
  expect(sample).toHaveBeenCalledTimes(count);
  expect(env.stop).toHaveBeenCalledOnce(); expect(env.disconnect).toHaveBeenCalledOnce(); expect(env.close).toHaveBeenCalledOnce();
});

it("stops a late permission result after the caller has already muted or left", async () => {
  const env = environment(); let grant!: (value: MediaStream) => void;
  env.getUserMedia.mockReturnValue(new Promise(resolve => { grant = resolve; }));
  const sample = vi.fn(); const meter = monitorMicrophone(sample); meter.stop();
  grant(env.stream); await vi.advanceTimersByTimeAsync(0);
  expect(env.stop).toHaveBeenCalledOnce(); expect(sample).not.toHaveBeenCalled(); expect(env.close).not.toHaveBeenCalled();
});

it("does not fail speech recognition if the optional analyser is denied", async () => {
  const env = environment(); env.getUserMedia.mockRejectedValue(new Error("Permission denied"));
  const sample = vi.fn(); const meter = monitorMicrophone(sample);
  await vi.advanceTimersByTimeAsync(0); meter.stop();
  expect(sample).not.toHaveBeenCalled(); expect(env.close).not.toHaveBeenCalled();
});
