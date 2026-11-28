/**
 * WebAudioQueueManager
 *
 * Provides seamless, zero-gap audio playback for streaming TTS chunks
 * using browser Web Audio API with precise time scheduling.
 *
 * Features:
 * - Decodes base64 WAV/PCM audio in real-time.
 * - Schedules continuous playback with Math.max(currentTime, nextPlayTime).
 * - Micro fade-in and fade-out envelope to eliminate click/pop artifacts.
 * - Barge-in support (instant stopAll() upon candidate speaking).
 * - Mute / Unmute toggling with volume gain node.
 */

export class WebAudioQueueManager {
  private audioCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private nextPlayTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private isMuted: boolean = false;
  private onPlaybackStateChange?: (isPlaying: boolean) => void;
  private activeChunkCount: number = 0;
  private generation = 0;
  private pending: Promise<void> = Promise.resolve();
  private addPauses: boolean;
  private idleWaiters = new Set<() => void>();
  private onError?: (error: unknown) => void;
  private onPlaybackStart?: (text: string) => void;
  private startTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(options?: { onPlaybackStateChange?: (isPlaying: boolean) => void; addPauses?: boolean; onError?: (error: unknown) => void; onPlaybackStart?: (text: string) => void }) {
    this.onPlaybackStateChange = options?.onPlaybackStateChange;
    this.addPauses = options?.addPauses !== false;
    this.onError = options?.onError;
    this.onPlaybackStart = options?.onPlaybackStart;
  }

  private initAudioContext(): AudioContext {
    if (!this.audioCtx || this.audioCtx.state === "closed") {
      const AudioCtxClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) throw new Error("Trình duyệt không hỗ trợ phát âm thanh");
      this.audioCtx = new AudioCtxClass();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = this.isMuted ? 0 : 1;
      this.gainNode.connect(this.audioCtx.destination);
      this.nextPlayTime = this.audioCtx.currentTime;
    }

    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    return this.audioCtx;
  }

  public async resume(): Promise<void> {
    const ctx = this.initAudioContext();
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch (err) {
        console.warn("[WebAudioQueue] resume failed:", err);
      }
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : 1;
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Enqueues and schedules a base64 encoded audio chunk (WAV/PCM)
   * with intelligent cadence pauses based on sentence punctuation (. , ? !).
   */
  public enqueueBase64Audio(base64Data: string, sentenceText?: string): Promise<void> {
    const generation = this.generation;
    const next = this.pending.then(() => this.decodeAndSchedule(base64Data, sentenceText, generation));
    this.pending = next.catch(() => undefined);
    return next;
  }

  private async decodeAndSchedule(base64Data: string, sentenceText: string | undefined, generation: number): Promise<void> {
    if (generation !== this.generation) return;
    if (this.isMuted) return;

    try {
      const ctx = this.initAudioContext();

      // Convert Base64 to ArrayBuffer
      const binaryString = window.atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const arrayBuffer = bytes.buffer;

      // Decode audio
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      if (generation !== this.generation || this.isMuted || ctx.state === "closed") return;

      // Create audio source node
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      // Micro fade-in & fade-out via chunk GainNode to prevent audio clicks/pops
      const chunkGain = ctx.createGain();
      const FADE_TIME = 0.005; // 5ms fade
      const now = ctx.currentTime;
      const startTime = Math.max(now + 0.01, this.nextPlayTime);
      const endTime = startTime + audioBuffer.duration;

      chunkGain.gain.setValueAtTime(0, startTime);
      chunkGain.gain.linearRampToValueAtTime(1, startTime + FADE_TIME);
      chunkGain.gain.setValueAtTime(1, Math.max(startTime + FADE_TIME, endTime - FADE_TIME));
      chunkGain.gain.linearRampToValueAtTime(0, endTime);

      source.connect(chunkGain);
      chunkGain.connect(this.gainNode || ctx.destination);

      source.start(startTime);
      if (sentenceText && this.onPlaybackStart) {
        const timer = setTimeout(() => {
          this.startTimers.delete(timer);
          if (generation === this.generation) this.onPlaybackStart?.(sentenceText);
        }, Math.max(0, (startTime - ctx.currentTime) * 1000));
        this.startTimers.add(timer);
      }

      // Calculate natural inter-chunk pause based on punctuation (. , ? !)
      let interChunkPause = 0.12; // default 120ms breathing gap
      if (sentenceText) {
        const trimmed = sentenceText.trim();
        if (trimmed.endsWith("?") || trimmed.endsWith("?!")) {
          interChunkPause = 0.28; // 280ms thoughtful pause after asking an interview question
        } else if (trimmed.endsWith(".") || trimmed.endsWith("!")) {
          interChunkPause = 0.20; // 200ms natural sentence boundary pause
        } else if (trimmed.endsWith(",") || trimmed.endsWith(";")) {
          interChunkPause = 0.10; // 100ms clause breath pause
        } else if (trimmed.endsWith("...") || trimmed.endsWith(":")) {
          interChunkPause = 0.22; // 220ms pause for colon / ellipsis
        }
      }

      this.nextPlayTime = endTime + (this.addPauses ? interChunkPause : 0);
      this.activeSources.push(source);
      this.activeChunkCount++;

      if (this.activeChunkCount === 1) {
        this.onPlaybackStateChange?.(true);
      }

      source.onended = () => {
        if (generation !== this.generation) return;
        const idx = this.activeSources.indexOf(source);
        if (idx !== -1) {
          this.activeSources.splice(idx, 1);
        }
        this.activeChunkCount = Math.max(0, this.activeChunkCount - 1);
        if (this.activeChunkCount === 0) {
          this.onPlaybackStateChange?.(false);
          this.resolveIdle();
        }
      };
    } catch (err) {
      console.warn("[WebAudioQueue] Failed to decode and schedule audio chunk:", err);
      this.onError?.(err);
      throw err;
    }
  }

  /**
   * Stop all active playback immediately and reset scheduled queue (Barge-in / Stop)
   */
  public stopAll() {
    this.generation++;
    for (const timer of this.startTimers) clearTimeout(timer);
    this.startTimers.clear();
    this.pending = Promise.resolve();
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch { /* A source may already have ended. */ }
    }
    this.activeSources = [];
    this.activeChunkCount = 0;
    if (this.audioCtx) {
      this.nextPlayTime = this.audioCtx.currentTime;
    } else {
      this.nextPlayTime = 0;
    }
    this.onPlaybackStateChange?.(false);
    this.resolveIdle();
  }

  public async whenIdle() {
    const generation = this.generation;
    await this.pending;
    if (generation !== this.generation || this.activeChunkCount === 0) return;
    await new Promise<void>(resolve => this.idleWaiters.add(resolve));
  }
  private resolveIdle() { for (const resolve of this.idleWaiters) resolve(); this.idleWaiters.clear(); }

  public close() {
    this.stopAll();
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      this.audioCtx.close();
    }
    this.audioCtx = null;
    this.gainNode = null;
  }
}
