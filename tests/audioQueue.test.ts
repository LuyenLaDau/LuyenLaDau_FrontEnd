import { afterEach, expect, it, vi } from "vitest";
import { WebAudioQueueManager } from "../src/utils/audioQueue";

function audioEnvironment() {
  const sources: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; connect: ReturnType<typeof vi.fn>; onended?: () => void; buffer?: unknown }> = [];
  const context = { state: "running", currentTime: 0, destination: {}, resume: vi.fn().mockResolvedValue(undefined), close: vi.fn().mockResolvedValue(undefined),
    createGain: () => ({ connect: vi.fn(), gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() } }),
    decodeAudioData: vi.fn(), createBufferSource: () => { const source = { start: vi.fn(), stop: vi.fn(), connect: vi.fn() }; sources.push(source); return source; } };
  vi.stubGlobal("AudioContext", class { constructor() { return context; } });
  return { context, sources };
}
afterEach(() => vi.unstubAllGlobals());

it("does not play audio whose decode finishes after stopAll", async () => {
  const { context, sources } = audioEnvironment();
  let resolve!: (buffer: { duration: number }) => void;
  context.decodeAudioData.mockReturnValue(new Promise(done => { resolve = done; }));
  const queue = new WebAudioQueueManager();
  const decoding = queue.enqueueBase64Audio("YQ==");
  await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalled());
  queue.stopAll(); resolve({ duration: 1 }); await decoding;
  expect(sources).toHaveLength(0);
});
it("serializes decoding so streaming sentences keep their order", async () => {
  const { context, sources } = audioEnvironment();
  let resolveFirst!: (buffer: { duration: number }) => void;
  context.decodeAudioData.mockReturnValueOnce(new Promise(done => { resolveFirst = done; })).mockResolvedValue({ duration: 1 });
  const queue = new WebAudioQueueManager();
  const first = queue.enqueueBase64Audio("YQ=="), second = queue.enqueueBase64Audio("Yg==");
  await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalledTimes(1));
  resolveFirst({ duration: 1 }); await Promise.all([first, second]);
  expect(sources).toHaveLength(2);
  expect(sources[1].start.mock.calls[0][0]).toBeGreaterThan(sources[0].start.mock.calls[0][0] + 1);
});
it("does not add a second pause to persona audio that already contains natural silence", async () => {
  const { context, sources } = audioEnvironment(); context.decodeAudioData.mockResolvedValue({ duration: 1 });
  const queue = new WebAudioQueueManager({ addPauses: false });
  await queue.enqueueBase64Audio("YQ==", "First sentence."); await queue.enqueueBase64Audio("Yg==", "Next sentence.");
  expect(sources[1].start.mock.calls[0][0] - sources[0].start.mock.calls[0][0]).toBeCloseTo(1);
  let idle = false; const waiting = queue.whenIdle().then(() => { idle = true; });
  await Promise.resolve(); expect(idle).toBe(false);
  sources[0].onended?.(); sources[1].onended?.(); await waiting; expect(idle).toBe(true); queue.close();
});
it("reports the phrase at its playback time and discards future phrase callbacks on cancellation", async () => {
  vi.useFakeTimers();
  try {
    const { context } = audioEnvironment(); context.decodeAudioData.mockResolvedValue({ duration: 1 });
    const started = vi.fn(); const queue = new WebAudioQueueManager({ addPauses: false, onPlaybackStart: started });
    await queue.enqueueBase64Audio("YQ==", "Actually playing first."); await queue.enqueueBase64Audio("Yg==", "Queued second.");
    expect(started).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10); expect(started).toHaveBeenCalledExactlyOnceWith("Actually playing first.");
    queue.stopAll(); await vi.advanceTimersByTimeAsync(3000);
    expect(started).toHaveBeenCalledTimes(1); queue.close();
  } finally { vi.useRealTimers(); }
});
