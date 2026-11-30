import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PersonaSpeech } from "../src/utils/personaSpeech";
const { access, read, queue, playback } = vi.hoisted(() => ({
  access: vi.fn(), read: vi.fn(),
  playback: { onStart: null as ((text: string) => void) | null },
  queue: { resume: vi.fn(), stopAll: vi.fn(), close: vi.fn(), whenIdle: vi.fn(), enqueueBase64Audio: vi.fn() },
}));
vi.mock("../src/services/interviewService", () => ({ interviewService: { getAiAccess: access, readTts: read } }));
vi.mock("../src/utils/audioQueue", () => ({ WebAudioQueueManager: class {
  constructor(options: { onPlaybackStart: (text: string) => void }) { playback.onStart = options.onPlaybackStart; }
  resume = queue.resume; stopAll = queue.stopAll; close = queue.close;
  whenIdle = queue.whenIdle; enqueueBase64Audio = queue.enqueueBase64Audio;
} }));
function setup(language: "vi" | "en" = "vi") {
  const spoken: Array<{ text: string; lang: string; onstart?: () => void }> = [];
  vi.stubGlobal("SpeechSynthesisUtterance", class { text: string; constructor(text: string) { this.text = text; } });
  vi.stubGlobal("speechSynthesis", { getVoices: () => [], cancel: vi.fn(), resume: vi.fn(),
    speak: (utterance: typeof spoken[number]) => { spoken.push(utterance); utterance.onstart?.(); } });
  const callbacks = { onPlaying: vi.fn(), onIdle: vi.fn(), onError: vi.fn(), onSpoken: vi.fn(), onNotice: vi.fn(), onBeforePlayback: vi.fn() };
  const output = new PersonaSpeech(language, "BEHAVIORAL_HR", callbacks);
  return { output, callbacks, spoken };
}
beforeEach(() => {
  vi.clearAllMocks(); access.mockReset().mockResolvedValue("short-lived-preview-ticket"); read.mockReset();
  queue.resume.mockResolvedValue(undefined); queue.whenIdle.mockResolvedValue(undefined); queue.enqueueBase64Audio.mockResolvedValue(undefined);
});
afterEach(() => vi.unstubAllGlobals());
it("uses the persona reader for exact shared-model text and waits for audio completion before declaring idle", async () => {
  const env = setup(); let ended!: () => void;
  queue.whenIdle.mockReturnValue(new Promise<void>(resolve => { ended = resolve; }));
  read.mockImplementation(async (text, _persona, _token, onAudio) => { onAudio("real-wav-fixture", text); });
  const text = "Bạn có thể mô tả dự án gần đây nhất không?";
  env.output.begin(); env.output.push(text); env.output.finish();
  await vi.waitFor(() => expect(queue.whenIdle).toHaveBeenCalled());
  expect(read).toHaveBeenCalledWith(text, "behavioral_hr", "short-lived-preview-ticket", expect.any(Function), expect.any(AbortSignal));
  expect(queue.enqueueBase64Audio).toHaveBeenCalledWith("real-wav-fixture", text);
  expect(env.callbacks.onBeforePlayback).toHaveBeenCalled();
  expect(env.callbacks.onSpoken).not.toHaveBeenCalled();
  playback.onStart?.(text); expect(env.callbacks.onSpoken).toHaveBeenCalledWith(text); expect(env.callbacks.onIdle).not.toHaveBeenCalled();
  ended(); await vi.waitFor(() => expect(env.callbacks.onIdle).toHaveBeenCalled()); env.output.dispose();
});
it("aborts pending synthesis on interruption and ignores audio arriving after cancellation", async () => {
  const env = setup(); let end!: () => void;
  read.mockReturnValue(new Promise<void>(resolve => { end = resolve; }));
  env.output.begin(); env.output.push("Bạn mô tả cách xử lý transaction như thế nào? ");
  await vi.waitFor(() => expect(read).toHaveBeenCalled());
  const args = read.mock.calls[0]; env.output.cancel();
  expect(args[4].aborted).toBe(true);
  args[3]("late-audio", "late text"); end(); await Promise.resolve();
  expect(queue.enqueueBase64Audio).not.toHaveBeenCalled(); expect(env.callbacks.onSpoken).not.toHaveBeenCalled(); env.output.dispose();
});
it("announces unavailable natural speech and falls back to reading the same text without another LLM", async () => {
  const env = setup(); read.mockRejectedValue(new Error("TTS unavailable"));
  const text = "Bạn hãy giải thích cách tối ưu truy vấn?";
  env.output.begin(); env.output.push(text); env.output.finish();
  await vi.waitFor(() => expect(env.spoken.length).toBeGreaterThan(0));
  expect(env.spoken.map(item => item.text).join(" ")).toBe(text);
  expect(env.callbacks.onNotice).toHaveBeenCalledWith(expect.stringContaining("Đang dùng giọng hệ thống"));
  expect(env.callbacks.onError).not.toHaveBeenCalled(); env.output.dispose();
});
it("falls back when a received audio chunk cannot be decoded", async () => {
  const env = setup();
  read.mockImplementation(async (text, _persona, _token, onAudio) => { onAudio("invalid-wav", text); });
  queue.enqueueBase64Audio.mockRejectedValueOnce(new Error("Audio decode failed"));
  env.output.begin(); env.output.push("Bạn hãy mô tả dự án gần nhất?"); env.output.finish();
  await vi.waitFor(() => expect(env.spoken.length).toBeGreaterThan(0));
  expect(env.spoken[0].text).toBe("Bạn hãy mô tả dự án gần nhất?");
  expect(env.callbacks.onNotice).toHaveBeenCalled(); env.output.dispose();
});
it("retains English speech without invoking a Vietnamese-only persona voice", () => {
  const env = setup("en"); env.output.begin(); env.output.push("Explain your project?"); env.output.finish();
  expect(env.spoken[0].lang).toBe("en-US"); expect(read).not.toHaveBeenCalled(); env.output.dispose();
});
it("lets received audio finish and switches only the unread sentence after a later TTS failure", async () => {
  const env = setup(); let finishAudio!: () => void;
  queue.whenIdle.mockReturnValue(new Promise<void>(resolve => { finishAudio = resolve; }));
  read.mockImplementationOnce(async (text, _persona, _token, onAudio) => { onAudio("first-wav", text); }).mockRejectedValueOnce(new Error("Second sentence disconnected"));
  const first = "Bạn hãy giới thiệu về dự án đã làm. "; const second = "Bạn đã tối ưu truy vấn như thế nào?";
  env.output.begin(); env.output.push(first + second); env.output.finish();
  await vi.waitFor(() => expect(env.callbacks.onNotice).toHaveBeenCalled());
  expect(env.spoken).toHaveLength(0); finishAudio();
  await vi.waitFor(() => expect(env.spoken.length).toBeGreaterThan(0));
  expect(env.spoken.map(item => item.text).join(" ")).toBe(second); env.output.dispose();
});
it("does not replay an already received clause when synthesis disconnects halfway through the request", async () => {
  const env = setup();
  read.mockImplementation(async (_text, _persona, _token, onAudio) => { onAudio("partial-wav", "Bạn hãy nói về dự án,"); throw new Error("Interrupted TTS"); });
  env.output.begin(); env.output.push("Bạn hãy nói về dự án, rồi giải thích cách xử lý đồng thời?"); env.output.finish();
  await vi.waitFor(() => expect(env.spoken.length).toBeGreaterThan(0));
  expect(env.spoken.map(item => item.text).join(" ")).toBe("rồi giải thích cách xử lý đồng thời?"); env.output.dispose();
});
