import { interviewService } from "../services/interviewService";
import { WebAudioQueueManager } from "./audioQueue";
import { StreamingSpeech, type SpeechOutput, type SpeechOutputCallbacks } from "./streamingSpeech";

/** VieNeu speaks the shared model's exact text. It cannot generate interview questions. */
export class PersonaSpeech implements SpeechOutput {
  private callbacks: SpeechOutputCallbacks;
  private language: "vi" | "en";
  private persona: string;
  private queue: WebAudioQueueManager;
  private buffer = "";
  private sentences: string[] = [];
  private fullTurn = "";
  private generation = 0;
  private finished = false;
  private running = false;
  private controller: AbortController | null = null;
  private access: { token: string; time: number } | null = null;
  private fallback: StreamingSpeech | null = null;
  private useFallback = false;
  private currentText = "";
  private deliveredText = "";
  private fallbackWaiting = false;
  private fallbackBuffer = "";
  constructor(language: "vi" | "en", persona: string, callbacks: SpeechOutputCallbacks) {
    this.callbacks = callbacks; this.language = language; this.persona = persona.toLowerCase();
    this.queue = new WebAudioQueueManager({ onPlaybackStateChange: callbacks.onPlaying, addPauses: false,
      onPlaybackStart: callbacks.onSpoken });
    // VieNeu's installed voices are Vietnamese; retain the configured English output when needed.
    this.useFallback = language === "en";
  }
  begin() {
    this.cancel(); this.finished = false;
    if (this.useFallback) this.browser().begin();
    else {
      const generation = this.generation;
      void this.queue.resume().catch(() => { if (generation === this.generation) this.fallbackToBrowser(true); });
    }
  }
  private browser() {
    this.fallback ??= new StreamingSpeech(this.language, this.callbacks.onPlaying, this.callbacks.onIdle, this.callbacks.onError, this.callbacks.onSpoken, this.callbacks.onBeforePlayback);
    return this.fallback;
  }
  push(token: string) {
    if (this.finished) return;
    this.fullTurn += token;
    if (this.useFallback) { if (this.fallbackWaiting) this.fallbackBuffer += token; else this.browser().push(token); return; }
    this.buffer += token;
    let match: RegExpExecArray | null;
    while ((match = /[.!?。！？](?:\s+)|\n+/.exec(this.buffer))) {
      let end = match.index + match[0].length;
      if (this.buffer.slice(0, end).trim().split(/\s+/).length < 5) {
        const following = /[.!?。！？](?:\s+)|\n+/.exec(this.buffer.slice(end));
        if (!following) break;
        end += following.index + following[0].length;
      }
      this.sentences.push(this.buffer.slice(0, end)); this.buffer = this.buffer.slice(end);
    }
    // Preserve natural clauses instead of making the reader restart every few words.
    if (this.buffer.trim().split(/\s+/).length > 35) {
      const end = Math.max(this.buffer.lastIndexOf(","), this.buffer.lastIndexOf(";"));
      if (end > 0) { this.sentences.push(this.buffer.slice(0, end + 1)); this.buffer = this.buffer.slice(end + 1); }
    }
    void this.drain();
  }
  finish() {
    this.finished = true;
    if (this.useFallback) { if (!this.fallbackWaiting) this.browser().finish(); return; }
    if (this.buffer.trim()) this.sentences.push(this.buffer);
    this.buffer = ""; void this.drain();
  }
  private async drain() {
    if (this.running || this.useFallback) return;
    this.running = true;
    const generation = this.generation;
    try {
      while (this.sentences.length && generation === this.generation && !this.useFallback) {
        const text = this.sentences.shift()!.replace(/[`*_#]/g, "").trim();
        if (!text) continue;
        this.currentText = text; this.deliveredText = "";
        const controller = new AbortController(); this.controller = controller;
        const audioTasks: Promise<void>[] = [];
        let playbackError: unknown = null;
        let timeout = window.setTimeout(() => controller.abort(), 30000);
        try {
          if (!this.access || Date.now() - this.access.time > 240000) this.access = { token: await interviewService.getAiAccess(), time: Date.now() };
          if (generation !== this.generation) return;
          await interviewService.readTts(text, this.persona, this.access.token, (audio, sentence) => {
            if (generation !== this.generation || controller.signal.aborted) return;
            clearTimeout(timeout); timeout = window.setTimeout(() => controller.abort(), 30000);
            this.callbacks.onBeforePlayback?.();
            audioTasks.push(this.queue.enqueueBase64Audio(audio, sentence).then(
              () => { this.deliveredText += `${sentence} `; }, error => { playbackError = error; }));
          }, controller.signal);
          await Promise.all(audioTasks);
          if (playbackError) throw playbackError;
          this.currentText = ""; this.deliveredText = "";
        } finally { clearTimeout(timeout); }
      }
      if (this.finished && generation === this.generation) {
        await this.queue.whenIdle();
        if (generation === this.generation) this.callbacks.onIdle();
      }
    } catch {
      if (generation === this.generation) this.fallbackToBrowser();
    } finally {
      if (generation === this.generation) {
        this.running = false;
        if (this.sentences.length && !this.useFallback) void this.drain();
      }
    }
  }
  private unreadCurrentText() {
    const source = [...this.currentText.matchAll(/[\p{L}\p{N}]+/gu)];
    const delivered = [...this.deliveredText.matchAll(/[\p{L}\p{N}]+/gu)];
    if (!delivered.length || delivered.length > source.length) return this.currentText;
    if (!delivered.every((word, index) => word[0].normalize("NFKC").toLowerCase() === source[index][0].normalize("NFKC").toLowerCase())) return this.currentText;
    const last = source[delivered.length - 1];
    return this.currentText.slice(last.index + last[0].length).replace(/^[\s,.;:!?]+/, "");
  }
  private fallbackToBrowser(replayAll = false) {
    if (this.useFallback) return;
    this.useFallback = true; this.fallbackWaiting = true; this.controller?.abort();
    const remaining = [...this.sentences, this.buffer].filter(Boolean).join(" ");
    this.fallbackBuffer = replayAll ? this.fullTurn : remaining;
    this.sentences = []; this.buffer = "";
    if (replayAll) this.queue.stopAll();
    this.callbacks.onNotice?.("Giọng người phỏng vấn chưa sẵn sàng hoặc bị gián đoạn. Đang dùng giọng hệ thống; bạn vẫn có thể tiếp tục nói chuyện.");
    const generation = this.generation;
    void this.queue.whenIdle().then(() => {
      if (generation !== this.generation) return;
      if (!replayAll) this.fallbackBuffer = [this.unreadCurrentText(), remaining].filter(Boolean).join(" ");
      this.fallbackWaiting = false;
      const speech = this.browser(); speech.begin(); speech.push(this.fallbackBuffer); this.fallbackBuffer = "";
      if (this.finished) speech.finish();
    }).catch(() => { if (generation === this.generation) this.callbacks.onError("Chưa phát được giọng đọc. Hãy kiểm tra âm thanh hoặc mở phần hội thoại để tiếp tục."); });
  }
  cancel() {
    this.generation++; this.controller?.abort(); this.queue.stopAll(); this.fallback?.cancel();
    this.buffer = ""; this.fullTurn = ""; this.sentences = []; this.finished = true; this.running = false;
    this.currentText = ""; this.deliveredText = ""; this.fallbackWaiting = false; this.fallbackBuffer = "";
  }
  dispose() { this.cancel(); this.queue.close(); }
}
