import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSpeechInput } from "../src/utils/speechInput";

class Recorder {
  static instances: Recorder[] = [];
  static isTypeSupported = (type: string) => type.startsWith("audio/webm");
  state = "inactive"; mimeType = "audio/webm";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null; onerror: (() => void) | null = null;
  constructor() { Recorder.instances.push(this); }
  start() { this.state = "recording"; }
  stop() {
    this.state = "inactive";
    setTimeout(() => { this.ondataavailable?.({ data: new Blob(["final audio"]) }); this.onstop?.(); }, 0);
  }
}
const trackStop = vi.fn();
let volume = 0;
const stream = { getTracks: () => [{ stop: trackStop }] } as unknown as MediaStream;
class Context {
  createAnalyser() { return { fftSize: 1024, getFloatTimeDomainData: (samples: Float32Array) => samples.fill(volume) }; }
  createMediaStreamSource() { return { connect: vi.fn(), disconnect: vi.fn() }; }
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
}
beforeEach(() => {
  vi.useFakeTimers(); Recorder.instances = []; volume = 0; trackStop.mockClear();
  vi.stubGlobal("MediaRecorder", Recorder); vi.stubGlobal("AudioContext", Context);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
function setup(transcribe = vi.fn<(_: Blob, signal: AbortSignal) => Promise<string>>().mockResolvedValue("Final words")) {
  const text = vi.fn(), error = vi.fn(), recording = vi.fn(), onSpeech = vi.fn(), onTranscribing = vi.fn();
  const input = createSpeechInput("vi", text, recording, error, { transcribe, onSpeech, onTranscribing });
  return { input, text, error, recording, transcribe, onSpeech, onTranscribing };
}
it("flushes the final recorder event and waits for transcription before completing stop", async () => {
  let complete!: (text: string) => void;
  const env = setup(vi.fn(() => new Promise(resolve => { complete = resolve; })));
  volume = 0.1; env.input.start(); await vi.advanceTimersByTimeAsync(180);
  let settled = false;
  const stopping = env.input.stopAndWait().then(() => { settled = true; });
  await vi.advanceTimersByTimeAsync(0);
  expect(env.transcribe).toHaveBeenCalledTimes(1);
  expect((env.transcribe.mock.calls[0][0] as Blob).size).toBeGreaterThan(0);
  expect(settled).toBe(false);
  complete("Last answer"); await stopping;
  expect(env.text).toHaveBeenCalledExactlyOnceWith("Last answer");
  expect(trackStop).toHaveBeenCalled(); expect(env.onTranscribing).toHaveBeenLastCalledWith(false);
});
it("serializes independent segments and delivers each exactly once", async () => {
  const completions: Array<(text: string) => void> = [];
  const env = setup(vi.fn(() => new Promise(resolve => { completions.push(resolve); })));
  volume = 0.1; env.input.start(); await vi.advanceTimersByTimeAsync(40000);
  expect(Recorder.instances.length).toBeGreaterThanOrEqual(2);
  expect(env.transcribe).toHaveBeenCalledTimes(1);
  const stopping = env.input.stopAndWait(); await vi.advanceTimersByTimeAsync(0);
  completions[0]("First"); await vi.advanceTimersByTimeAsync(0);
  expect(env.transcribe).toHaveBeenCalledTimes(2);
  completions[1]("Second"); await vi.advanceTimersByTimeAsync(0);
  if (completions[2]) completions[2]("Third");
  await stopping;
  expect(env.text.mock.calls.map(call => call[0]).slice(0, 2)).toEqual(["First", "Second"]);
});
it("rejects drain after an upload failure instead of permitting partial answer submission", async () => {
  const env = setup(vi.fn().mockRejectedValue(new Error("PhoWhisper unavailable")));
  volume = 0.1; env.input.start(); await vi.advanceTimersByTimeAsync(180);
  const stopping = env.input.stopAndWait();
  const assertion = expect(stopping).rejects.toThrow("PhoWhisper unavailable");
  await vi.advanceTimersByTimeAsync(0); await assertion;
  expect(env.error).toHaveBeenCalledOnce(); expect(env.text).not.toHaveBeenCalled();
  await expect(env.input.stopAndWait()).rejects.toThrow("PhoWhisper unavailable");
});
it("cancels the upload and ignores a late transcript after abort", async () => {
  let complete!: (text: string) => void;
  const env = setup(vi.fn(() => new Promise(resolve => { complete = resolve; })));
  volume = 0.1; env.input.start(); await vi.advanceTimersByTimeAsync(20001);
  const signal = env.transcribe.mock.calls[0][1] as AbortSignal;
  env.input.abort(); expect(signal.aborted).toBe(true);
  complete("Delayed speaker echo"); await vi.advanceTimersByTimeAsync(0);
  expect(env.text).not.toHaveBeenCalled();
});
it("waits for pending microphone permission and flushes after it starts", async () => {
  let grant!: (stream: MediaStream) => void;
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockReturnValue(new Promise(resolve => { grant = resolve; }));
  const env = setup(); volume = 0.1; env.input.start(); grant(stream);
  await vi.advanceTimersByTimeAsync(180);
  const stopping = env.input.stopAndWait(); await vi.advanceTimersByTimeAsync(0); await stopping;
  expect(env.text).toHaveBeenCalledWith("Final words");
});
it("releases a microphone acquired after cancellation without uploading audio", async () => {
  let grant!: (stream: MediaStream) => void;
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockReturnValue(new Promise(resolve => { grant = resolve; }));
  const env = setup(); env.input.start(); env.input.abort(); grant(stream);
  await vi.advanceTimersByTimeAsync(0);
  expect(trackStop).toHaveBeenCalled(); expect(env.transcribe).not.toHaveBeenCalled();
});
it("reports permission denial and rejects subsequent submission", async () => {
  vi.spyOn(navigator.mediaDevices, "getUserMedia").mockRejectedValue(new Error("Microphone denied"));
  const env = setup(); env.input.start(); await vi.advanceTimersByTimeAsync(0);
  expect(env.error).toHaveBeenCalledWith("Microphone denied");
  await expect(env.input.stopAndWait()).rejects.toThrow("Microphone denied");
});
it("detects speech and silence before any transcript is available", async () => {
  const env = setup(); volume = 0.1; env.input.start(); await vi.advanceTimersByTimeAsync(0);
  expect(env.onSpeech).toHaveBeenLastCalledWith(true);
  volume = 0; await vi.advanceTimersByTimeAsync(300);
  expect(env.onSpeech).toHaveBeenLastCalledWith(false);
  expect(env.text).not.toHaveBeenCalled(); env.input.abort();
});
it("uploads a spoken phrase promptly after silence without waiting for the 20 second segment", async () => {
  const env = setup(); volume = 0.1;
  env.input.start(); await vi.advanceTimersByTimeAsync(600);
  volume = 0; await vi.advanceTimersByTimeAsync(800);
  expect(env.transcribe).toHaveBeenCalledOnce();
  expect(env.text).toHaveBeenCalledWith("Final words");
  expect(trackStop).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(2000);
  expect(env.transcribe).toHaveBeenCalledOnce();
  env.input.abort();
});
it("does not upload a silent segment or a brief sound", async () => {
  const env = setup(); env.input.start(); await vi.advanceTimersByTimeAsync(1000);
  volume = 0.1; await vi.advanceTimersByTimeAsync(60);
  volume = 0; await vi.advanceTimersByTimeAsync(200);
  const stopping = env.input.stopAndWait(); await vi.advanceTimersByTimeAsync(0); await stopping;
  expect(env.transcribe).not.toHaveBeenCalled();
  expect(env.text).not.toHaveBeenCalled();
});
it("retains later phrases in the recorder while slow STT drains the bounded queue", async () => {
  const env = setup(vi.fn(() => new Promise<string>(() => {})));
  env.input.start(); await vi.advanceTimersByTimeAsync(0);
  for (let phrase = 0; phrase < 5; phrase++) {
    volume = 0.1; await vi.advanceTimersByTimeAsync(600);
    volume = 0; await vi.advanceTimersByTimeAsync(800);
  }
  expect(env.error).not.toHaveBeenCalled();
  expect(env.transcribe).toHaveBeenCalledOnce();
  expect(trackStop).not.toHaveBeenCalled();
  expect(Recorder.instances.at(-1)?.state).toBe("recording");
  env.input.abort();
});
it("preserves the final voiced segment when slow STT spans a periodic rollover", async () => {
  const completions: Array<(text: string) => void> = [];
  const env = setup(vi.fn(() => new Promise<string>(resolve => completions.push(resolve))));
  env.input.start(); await vi.advanceTimersByTimeAsync(0);
  for (let phrase = 0; phrase < 2; phrase++) {
    volume = 0.1; await vi.advanceTimersByTimeAsync(600);
    volume = 0; await vi.advanceTimersByTimeAsync(800);
  }
  volume = 0.1; await vi.advanceTimersByTimeAsync(25000);
  const stopping = env.input.stopAndWait();
  await vi.advanceTimersByTimeAsync(0);
  expect(env.error).not.toHaveBeenCalled();
  for (const phrase of ["First", "Second", "Final"]) {
    completions.shift()!(phrase); await vi.advanceTimersByTimeAsync(0);
  }
  await stopping;
  expect(env.text.mock.calls.map(call => call[0])).toEqual(["First", "Second", "Final"]);
});
