import { afterEach, expect, it, vi } from "vitest";
import { createSpeechInput } from "../src/utils/speechInput";

class FakeRecognition {
  static instance: FakeRecognition;
  lang = ""; continuous = false; interimResults = false;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onresult: ((event: { resultIndex: number; results: Array<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null = null;
  stop = vi.fn(); abort = vi.fn();
  constructor() { FakeRecognition.instance = this; }
  start() { this.onstart?.(); }
}
afterEach(() => vi.unstubAllGlobals());
it("waits for final recognition text before completing microphone stop", async () => {
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  const text = vi.fn();
  const input = createSpeechInput("en", text, vi.fn(), vi.fn());
  input.start();
  const stopped = input.stopAndWait();
  const recognition = FakeRecognition.instance;
  expect(recognition.lang).toBe("en-US");
  expect(recognition.stop).toHaveBeenCalledTimes(1);
  recognition.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "The final spoken words" } }] });
  recognition.onend?.();
  await stopped;
  expect(text).toHaveBeenCalledWith("The final spoken words");
});
it("does not silently continue submission when recognition fails during stop", async () => {
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  const input = createSpeechInput("vi", vi.fn(), vi.fn(), vi.fn());
  input.start();
  const stopped = input.stopAndWait();
  const assertion = expect(stopped).rejects.toThrow("not-allowed");
  FakeRecognition.instance.onerror?.({ error: "not-allowed" });
  await assertion;
});
it("waits for a microphone that has been requested but has not started yet", async () => {
  class DeferredRecognition extends FakeRecognition { start() {} }
  vi.stubGlobal("SpeechRecognition", DeferredRecognition);
  const text = vi.fn(); const input = createSpeechInput("vi", text, vi.fn(), vi.fn());
  input.start(); let settled = false;
  const stopped = input.stopAndWait().then(() => { settled = true; });
  await Promise.resolve(); expect(settled).toBe(false);
  FakeRecognition.instance.onstart?.(); expect(FakeRecognition.instance.stop).toHaveBeenCalledTimes(1);
  FakeRecognition.instance.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "Final words after delayed microphone start" } }] });
  FakeRecognition.instance.onend?.(); await stopped;
  expect(text).toHaveBeenCalledWith("Final words after delayed microphone start");
});
it("cannot deliver a queued echo or wait for final text after aborting a recognizer", async () => {
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  const text = vi.fn(); const input = createSpeechInput("vi", text, vi.fn(), vi.fn()); input.start();
  const queued = FakeRecognition.instance.onresult; input.abort();
  queued?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "Delayed loudspeaker echo" } }] });
  await input.stopAndWait(); expect(text).not.toHaveBeenCalled();
});
