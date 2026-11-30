import { afterEach, expect, it, vi } from "vitest";
import { VoiceConversation } from "../src/utils/voiceConversation";
import { StreamingSpeech } from "../src/utils/streamingSpeech";
import type { createSpeechInput } from "../src/utils/speechInput";

class Recognition {
  static instance: Recognition;
  lang = ""; continuous = false; interimResults = false;
  onstart: (() => void) | null = null; onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onspeechstart: (() => void) | null = null; onspeechend: (() => void) | null = null;
  onresult: ((event: { resultIndex: number; results: Array<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null = null;
  onlevel: ((level: number, speaking: boolean) => void) | null = null;
  queuedResult: Recognition["onresult"] = null;
  finalOnStop = "";
  results: Array<{ isFinal: boolean; 0: { transcript: string } }> = [];
  constructor() { Recognition.instance = this; }
  start() { this.queuedResult = this.onresult; this.onstart?.(); }
  stop() { if (this.finalOnStop) this.text(this.finalOnStop, true); this.onend?.(); }
  abort = vi.fn();
  text(text: string, isFinal: boolean) {
    const index = this.results.length && !this.results.at(-1)!.isFinal ? this.results.length - 1 : this.results.length;
    this.results[index] = { isFinal, 0: { transcript: text } };
    this.onresult?.({ resultIndex: index, results: [...this.results] });
  }
}
// Controller tests exercise the capture adapter contract; recorder/upload tests live in speechInput.test.ts.
vi.mock("../src/utils/speechInput", () => ({
  createSpeechInput: (...args: Parameters<typeof createSpeechInput>) => {
    const [language, onText, onRecording, onError, options] = args;
    const input = new Recognition();
    input.lang = language === "vi" ? "vi-VN" : "en-US";
    input.interimResults = !!options.onInterim;
    input.onstart = () => onRecording(true);
    input.onend = () => { onRecording(false); options.onEnd?.(); };
    input.onspeechstart = () => options.onSpeech?.(true);
    input.onspeechend = () => options.onSpeech?.(false);
    input.onlevel = options.onLevel || null;
    const delivered = new Set<number>();
    input.onresult = event => {
      if (!input.onresult) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal && !delivered.has(i)) { delivered.add(i); onText(event.results[i][0].transcript); }
      }
      options.onInterim?.(event.results.filter(item => !item.isFinal).map(item => item[0].transcript).join(" "));
    };
    input.onerror = event => onError(event.error);
    let drained: Promise<void> | null = null;
    return {
      start: () => input.start(), stop: () => input.stop(),
      stopAndWait: () => drained ??= Promise.resolve().then(() => input.stop()),
      abort: () => { input.abort(); input.onresult = null; input.onstart = null; input.onend = null; input.onerror = null; },
    };
  },
}));
class Utterance {
  text: string; lang = ""; rate = 1; voice?: unknown;
  onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror: (() => void) | null = null;
  constructor(text: string) { this.text = text; }
}
function environment(onInputLevel?: (value: number) => void) {
  vi.useFakeTimers(); vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  const utterances: Utterance[] = [];
  const synthesis = { speak: vi.fn((value: Utterance) => { utterances.push(value); value.onstart?.(); }),
    cancel: vi.fn(), resume: vi.fn(), getVoices: () => [{ lang: "vi-VN" }] };
  vi.stubGlobal("speechSynthesis", synthesis);
  let draft = "";
  const options = { transcribe: vi.fn().mockResolvedValue(""), language: "vi" as const, getDraft: () => draft, setDraft: (value: string) => { draft = value; },
    submit: vi.fn<(_: string) => Promise<boolean>>(), onListening: vi.fn(), onPlaying: vi.fn(), onInterim: vi.fn(), onActive: vi.fn(), onError: vi.fn(), onInputLevel, onUserSpeaking: vi.fn() };
  const driver = new VoiceConversation(options);
  return { driver, options, synthesis, utterances, draft: () => draft };
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("ends a voice turn from microphone silence even before PhoWhisper returns any words", async () => {
  const env = environment(); env.driver.start("");
  Recognition.instance.onspeechstart?.();
  Recognition.instance.finalOnStop = "Final PhoWhisper transcript";
  Recognition.instance.onspeechend?.();
  env.options.submit.mockImplementation(async () => { env.driver.settled(true); return true; });
  await vi.advanceTimersByTimeAsync(1000);
  expect(env.options.submit).toHaveBeenCalledExactlyOnceWith("Final PhoWhisper transcript");
  env.driver.dispose();
});

it("allows a typed answer after a transcription failure has paused voice capture", async () => {
  const env = environment(); env.driver.start("");
  Recognition.instance.onerror?.({ error: "PhoWhisper unavailable" });
  env.options.setDraft("Typed answer after failure");
  env.options.submit.mockImplementation(async () => { env.driver.settled(true); return true; });
  await env.driver.submit();
  expect(env.options.submit).toHaveBeenCalledExactlyOnceWith("Typed answer after failure");
  env.driver.dispose();
});

it("signals speech before the first word and submits promptly after a genuine quiet pause", async () => {
  const env = environment(); env.driver.start("");
  Recognition.instance.onspeechstart?.();
  expect(env.options.onUserSpeaking).toHaveBeenLastCalledWith(true);
  expect(env.options.onInterim).not.toHaveBeenCalled();
  Recognition.instance.text("Short answer", true);
  env.options.submit.mockImplementation(async () => { env.driver.settled(true); return true; });
  await vi.advanceTimersByTimeAsync(999); expect(env.options.submit).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1); expect(env.options.submit).toHaveBeenCalledExactlyOnceWith("Short answer");
  env.driver.dispose();
});

it("keeps waiting while real microphone activity continues even when recognition results lag", async () => {
  const env = environment(vi.fn()); env.driver.start("");
  Recognition.instance.text("The first few words", true);
  await vi.advanceTimersByTimeAsync(900); Recognition.instance.onlevel?.(0.6, true);
  await vi.advanceTimersByTimeAsync(900); expect(env.options.submit).not.toHaveBeenCalled();
  Recognition.instance.text("and the rest of my answer.", true);
  env.options.submit.mockImplementation(async () => { env.driver.settled(true); return true; });
  await vi.advanceTimersByTimeAsync(700);
  expect(env.options.submit).toHaveBeenCalledExactlyOnceWith("The first few words and the rest of my answer.");
  expect(env.options.onInputLevel).toHaveBeenCalledWith(0.6); env.driver.dispose();
});

it("opens the microphone after the saved opening question and accepts only final words", async () => {
  const env = environment(); env.driver.start("Original server question?");
  expect(env.utterances[0].text).toBe("Original server question?");
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  env.utterances[0].onend?.(); await vi.advanceTimersByTimeAsync(400);
  expect(env.options.onListening).toHaveBeenLastCalledWith(true);
  const recognition = Recognition.instance;
  expect(recognition.lang).toBe("vi-VN"); expect(recognition.interimResults).toBe(true);
  recognition.text("Unconfirmed partial", false);
  expect(env.options.onInterim).toHaveBeenCalledWith("Unconfirmed partial"); expect(env.draft()).toBe("");
  recognition.text("Actual final spoken answer", true);
  let finish!: (value: boolean) => void;
  env.options.submit.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  await vi.advanceTimersByTimeAsync(1700);
  expect(env.options.submit).toHaveBeenCalledExactlyOnceWith("Actual final spoken answer");
  expect(env.options.submit).not.toHaveBeenCalledWith("Unconfirmed partial");
  env.driver.settled(true); finish(true); env.driver.dispose();
});
it("speaks chat tokens before completion while keeping the microphone closed through playback", async () => {
  const env = environment(); env.driver.start("");
  Recognition.instance.text("My answer", true);
  let finish!: (value: boolean) => void;
  env.options.submit.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const submitting = env.driver.submit(); await vi.advanceTimersByTimeAsync(0);
  env.driver.begin(); env.driver.push("First shared model sentence. ");
  expect(env.utterances.at(-1)?.text).toBe("First shared model sentence.");
  env.driver.push("Next original question?");
  env.utterances.at(-1)?.onend?.();
  expect(env.options.onListening.mock.calls.at(-1)).toEqual([false]);
  env.driver.settled(true); finish(true); await submitting;
  expect(env.utterances.at(-1)?.text).toBe("Next original question?");
  expect(env.options.onListening.mock.calls.at(-1)).toEqual([false]);
  env.utterances.at(-1)?.onend?.(); await vi.advanceTimersByTimeAsync(400);
  expect(env.options.onListening.mock.calls.at(-1)).toEqual([true]); env.driver.dispose();
});
it("finishing captures the last final recognition result without automatically starting another turn", async () => {
  const env = environment(); env.driver.start("");
  Recognition.instance.text("Last unfinished words", false);
  Recognition.instance.finalOnStop = "Last finalized answer before grading";
  await env.driver.stop(); await vi.runAllTimersAsync();
  expect(env.draft()).toBe("Last finalized answer before grading"); expect(env.options.submit).not.toHaveBeenCalled();
  expect(env.options.onActive).toHaveBeenLastCalledWith(false); env.driver.dispose();
});
it("finishing during automatic microphone drain keeps the draft for the shared finish handler without submitting twice", async () => {
  const env = environment(); env.driver.start(""); Recognition.instance.text("Final real answer", true);
  const automatic = env.driver.submit(); const stopping = env.driver.stop();
  await Promise.all([automatic, stopping]);
  expect(env.draft()).toBe("Final real answer"); expect(env.options.submit).not.toHaveBeenCalled(); env.driver.dispose();
});
it("manual interruption cancels reading without changing or generating the model question", async () => {
  const env = environment(); env.driver.start("Saved original question?");
  const old = env.utterances[0]; env.driver.interrupt();
  expect(env.synthesis.cancel).toHaveBeenCalled(); expect(env.options.submit).not.toHaveBeenCalled();
  const count = env.options.onListening.mock.calls.length;
  old.onend?.(); expect(env.options.onListening.mock.calls.length).toBe(count);
  await vi.advanceTimersByTimeAsync(180);
  expect(env.options.onListening).toHaveBeenCalledWith(true); env.driver.dispose();
});
it("recognition or model failure pauses automatic conversation and preserves the answer for retry", async () => {
  const env = environment(); env.driver.start(""); Recognition.instance.text("Keep my real answer", true);
  env.driver.settled(false); await vi.runAllTimersAsync();
  expect(env.draft()).toBe("Keep my real answer"); expect(env.options.onActive).toHaveBeenLastCalledWith(false);
  expect(env.options.onError).toHaveBeenCalled(); expect(env.options.submit).not.toHaveBeenCalled(); env.driver.dispose();
});
it("mute drains final speech and prevents silence-based submission until explicitly resumed", async () => {
  const env = environment(); env.driver.start(""); Recognition.instance.finalOnStop = "Draft to review";
  await env.driver.setMuted(true); await vi.advanceTimersByTimeAsync(3000);
  expect(env.draft()).toBe("Draft to review"); expect(env.options.submit).not.toHaveBeenCalled();
  await env.driver.setMuted(false); expect(env.options.onListening).toHaveBeenLastCalledWith(true); env.driver.dispose();
});
it("streams long text without invented punctuation or words and ignores playback events after cancellation", () => {
  const env = environment(); const idle = vi.fn(); const output = new StreamingSpeech("vi", vi.fn(), idle, vi.fn());
  output.begin(); const words = Array.from({ length: 30 }, (_, index) => `word${index}`).join(" ");
  output.push(words); expect(env.utterances[0].text).toBe(words.slice(0, words.lastIndexOf(" ")));
  output.finish(); expect(env.utterances[1].text).toBe("word29");
  output.cancel(); env.utterances.forEach(utterance => utterance.onend?.()); expect(idle).not.toHaveBeenCalled();
});
it("does not submit a self transcript and accepts real speech after playback", async () => {
  const env = environment(); const question = "Bạn hãy giới thiệu dự án của bạn.";
  env.driver.start(question); const cancelCount = env.synthesis.cancel.mock.calls.length;
  Recognition.instance.text(question, false); Recognition.instance.text(question, true);
  await vi.advanceTimersByTimeAsync(2000);
  expect(env.draft()).toBe(""); expect(env.options.submit).not.toHaveBeenCalled();
  expect(env.synthesis.cancel.mock.calls.length).toBe(cancelCount);
  env.utterances[0].onend?.(); await vi.advanceTimersByTimeAsync(400);
  Recognition.instance.text("Để tôi giải thích thêm", false);
  expect(env.synthesis.cancel.mock.calls.length).toBe(cancelCount);
  Recognition.instance.text("Để tôi giải thích thêm về dự án", true);
  expect(env.draft()).toBe("Để tôi giải thích thêm về dự án"); env.driver.dispose();
});
it("ignores microphone text during the model turn and accepts the next answer afterward", async () => {
  const env = environment(); env.driver.start(""); Recognition.instance.text("First answer", true);
  let finishFirst!: () => void;
  env.options.submit.mockImplementationOnce(async () => {
    env.options.setDraft(""); env.driver.begin(); env.driver.push("Bạn mô tả chi tiết cách triển khai. ");
    await new Promise<void>(resolve => { finishFirst = resolve; });
    env.driver.settled(true); return true;
  }).mockImplementationOnce(async () => { env.options.setDraft(""); env.driver.begin(); env.driver.settled(true); return true; });
  const first = env.driver.submit(); await vi.advanceTimersByTimeAsync(0);
  Recognition.instance.text("Tôi muốn bổ sung về xử lý đồng thời", false);
  Recognition.instance.text("Tôi muốn bổ sung về xử lý đồng thời", true);
  await vi.advanceTimersByTimeAsync(1200);
  expect(env.options.submit).toHaveBeenCalledTimes(1);
  expect(env.draft()).toBe("");
  finishFirst(); await first; await vi.advanceTimersByTimeAsync(0);
  env.utterances.at(-1)?.onend?.(); await vi.advanceTimersByTimeAsync(400);
  Recognition.instance.text("Tôi muốn bổ sung về xử lý đồng thời", true);
  await vi.advanceTimersByTimeAsync(1000);
  expect(env.options.submit).toHaveBeenCalledTimes(2);
  expect(env.options.submit.mock.calls[1][0]).toBe("Tôi muốn bổ sung về xử lý đồng thời");
  expect(env.options.onError).not.toHaveBeenCalled(); env.driver.dispose();
});
it("reports microphone failure when opening capture after the question", async () => {
  const env = environment();
  const start = vi.spyOn(Recognition.prototype, "start").mockImplementation(() => { throw new Error("Microphone denied"); });
  env.driver.start("Original saved question?");
  expect(env.utterances).toHaveLength(1);
  env.utterances[0].onend?.(); await vi.advanceTimersByTimeAsync(400);
  expect(env.options.onError).toHaveBeenCalledWith("Microphone denied");
  start.mockRestore(); env.driver.dispose();
});
it("closes speaker recognition before playback and ignores wrong or delayed self-transcripts without cancelling speech", async () => {
  const env = environment(); env.driver.start("Saved interviewer question?");
  const recognizer = Recognition.instance; const cancellations = env.synthesis.cancel.mock.calls.length;
  expect(recognizer.abort).toHaveBeenCalled(); expect(recognizer.onresult).toBeNull();
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  recognizer.queuedResult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "Wrong ASR text that does not match the AI at all" } }] });
  await vi.advanceTimersByTimeAsync(5000);
  expect(env.draft()).toBe(""); expect(env.options.submit).not.toHaveBeenCalled();
  expect(env.synthesis.cancel.mock.calls.length).toBe(cancellations);
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  env.utterances[0].onend?.();
  await vi.advanceTimersByTimeAsync(399); expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  await vi.advanceTimersByTimeAsync(1); expect(env.options.onListening).toHaveBeenLastCalledWith(true);
  expect(Recognition.instance).not.toBe(recognizer);
  Recognition.instance.text("My actual answer after the speaker finishes", true);
  expect(env.draft()).toBe("My actual answer after the speaker finishes"); env.driver.dispose();
});
it("keeps the speaker gate closed in network gaps between chunks until the entire turn has played", async () => {
  const env = environment(); env.driver.start(""); env.driver.begin();
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  env.driver.push("First interviewer sentence. "); env.utterances.at(-1)?.onend?.();
  await vi.advanceTimersByTimeAsync(4000); expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  env.driver.push("Second interviewer sentence?"); env.driver.settled(true);
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  env.utterances.at(-1)?.onend?.(); await vi.advanceTimersByTimeAsync(400);
  expect(env.options.onListening).toHaveBeenLastCalledWith(true); env.driver.dispose();
});
it("explicit interruption of speaker playback reopens a fresh microphone after a short tail", async () => {
  const env = environment(); env.driver.start("Saved interviewer question?");
  const old = env.utterances[0]; env.driver.interrupt();
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  await vi.advanceTimersByTimeAsync(180); expect(env.options.onListening).toHaveBeenLastCalledWith(true);
  const calls = env.options.onListening.mock.calls.length;
  old.onend?.(); await vi.advanceTimersByTimeAsync(600); expect(env.options.onListening.mock.calls.length).toBe(calls);
  Recognition.instance.text("Actual spoken interruption", true); expect(env.draft()).toBe("Actual spoken interruption"); env.driver.dispose();
});
it("stopping or muting during speaker playback cannot reopen the microphone from a delayed callback", async () => {
  const env = environment(); env.driver.start("Saved interviewer question?");
  await env.driver.setMuted(true); env.utterances[0].onend?.(); await vi.advanceTimersByTimeAsync(500);
  expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  await env.driver.setMuted(false); await vi.advanceTimersByTimeAsync(400);
  expect(env.options.onListening).toHaveBeenLastCalledWith(true);
  env.driver.begin(); env.driver.push("Next question from model. ");
  await env.driver.stop(); await vi.advanceTimersByTimeAsync(5000);
  expect(env.options.onActive).toHaveBeenLastCalledWith(false); expect(env.options.onListening).toHaveBeenLastCalledWith(false);
  expect(env.options.submit).not.toHaveBeenCalled(); env.driver.dispose();
});
