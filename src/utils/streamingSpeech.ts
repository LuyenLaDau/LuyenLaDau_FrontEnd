export interface SpeechOutput { begin(): void; push(token: string): void; finish(): void; cancel(): void; dispose?(): void }
export interface SpeechOutputCallbacks {
  onPlaying: (value: boolean) => void; onIdle: () => void; onError: (message: string) => void;
  onSpoken: (text: string) => void; onNotice?: (message: string) => void;
  onBeforePlayback?: () => void;
}
/** Output adapter only: reads the existing interviewer's token stream, never generates text. */
export class StreamingSpeech implements SpeechOutput {
  private buffer = "";
  private pending = 0;
  private finished = false;
  private generation = 0;
  private synthesis: SpeechSynthesis;
  private language: string;
  private onPlaying: (value: boolean) => void;
  private onIdle: () => void;
  private onError: (message: string) => void;
  private onSpoken?: (text: string) => void;
  private onBeforePlayback?: () => void;

  constructor(language: "vi" | "en", onPlaying: (value: boolean) => void, onIdle: () => void, onError: (message: string) => void, onSpoken?: (text: string) => void, onBeforePlayback?: () => void) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) throw new Error("Trình duyệt chưa hỗ trợ đọc giọng nói. Bạn vẫn có thể đọc câu hỏi và nhập câu trả lời.");
    this.synthesis = window.speechSynthesis; this.language = language === "en" ? "en-US" : "vi-VN";
    this.onPlaying = onPlaying; this.onIdle = onIdle; this.onError = onError;
    this.onSpoken = onSpoken;
    this.onBeforePlayback = onBeforePlayback;
  }
  begin() { this.cancel(); this.finished = false; this.synthesis.resume(); }
  push(token: string) {
    if (this.finished) return;
    this.buffer += token;
    let match: RegExpExecArray | null;
    while ((match = /[.!?。！？](?:\s+)|\n+/.exec(this.buffer))) {
      const end = match.index + match[0].length;
      this.enqueue(this.buffer.slice(0, end)); this.buffer = this.buffer.slice(end);
    }
    // Bound time-to-first-speech for long sentences, without adding or changing words.
    if (this.buffer.trim().split(/\s+/).length >= 24) {
      const end = this.buffer.lastIndexOf(" ");
      this.enqueue(this.buffer.slice(0, end)); this.buffer = this.buffer.slice(end);
    }
  }
  finish() { this.enqueue(this.buffer); this.buffer = ""; this.finished = true; this.checkIdle(); }
  private enqueue(text: string) {
    const spoken = text.replace(/[`*_#]/g, "").trim();
    if (!spoken) return;
    const generation = this.generation;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = this.language; utterance.rate = 1;
    const voice = this.synthesis.getVoices().find(item => item.lang.toLowerCase().startsWith(this.language.slice(0, 2)));
    if (voice) utterance.voice = voice;
    this.pending++;
    utterance.onstart = () => { if (generation === this.generation) { this.onSpoken?.(spoken); this.onPlaying(true); } };
    utterance.onend = () => { if (generation === this.generation) { this.pending--; this.checkIdle(); } };
    utterance.onerror = () => { if (generation === this.generation) { this.cancel(); this.onError("Chưa phát được giọng đọc. Bạn có thể đọc câu hỏi trong hội thoại và trả lời bằng văn bản."); } };
    this.onBeforePlayback?.();
    this.synthesis.speak(utterance);
  }
  private checkIdle() {
    if (this.pending === 0) { this.onPlaying(false); if (this.finished) this.onIdle(); }
  }
  cancel() { this.generation++; this.buffer = ""; this.pending = 0; this.finished = true; this.synthesis.cancel(); this.onPlaying(false); }
}
