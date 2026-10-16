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

  constructor(options?: { onPlaybackStateChange?: (isPlaying: boolean) => void }) {
    this.onPlaybackStateChange = options?.onPlaybackStateChange;
  }

  private initAudioContext(): AudioContext {
    if (!this.audioCtx || this.audioCtx.state === "closed") {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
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
  public async enqueueBase64Audio(base64Data: string, sentenceText?: string): Promise<void> {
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

      this.nextPlayTime = endTime + interChunkPause;
      this.activeSources.push(source);
      this.activeChunkCount++;

      if (this.activeChunkCount === 1) {
        this.onPlaybackStateChange?.(true);
      }

      source.onended = () => {
        const idx = this.activeSources.indexOf(source);
        if (idx !== -1) {
          this.activeSources.splice(idx, 1);
        }
        this.activeChunkCount = Math.max(0, this.activeChunkCount - 1);
        if (this.activeChunkCount === 0) {
          this.onPlaybackStateChange?.(false);
        }
      };
    } catch (err) {
      console.warn("[WebAudioQueue] Failed to decode and schedule audio chunk:", err);
    }
  }

  /**
   * Stop all active playback immediately and reset scheduled queue (Barge-in / Stop)
   */
  public stopAll() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {}
    }
    this.activeSources = [];
    this.activeChunkCount = 0;
    if (this.audioCtx) {
      this.nextPlayTime = this.audioCtx.currentTime;
    } else {
      this.nextPlayTime = 0;
    }
    this.onPlaybackStateChange?.(false);
  }

  public close() {
    this.stopAll();
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      this.audioCtx.close();
    }
    this.audioCtx = null;
    this.gainNode = null;
  }
}
