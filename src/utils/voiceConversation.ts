import { createSpeechInput } from "./speechInput";
import { StreamingSpeech, type SpeechOutput, type SpeechOutputCallbacks } from "./streamingSpeech";
import { stripSpeechEcho } from "./speechEcho";
import { monitorMicrophone } from "./microphoneMonitor";

export interface VoiceTurnController {
  stop: () => Promise<void>;
  begin?: () => void;
  push?: (token: string) => void;
  settled?: (committed: boolean) => void;
}
export interface VoiceConversationOptions {
  language: "vi" | "en";
  audioOutput?: "speakers" | "headphones";
  getDraft: () => string;
  setDraft: (text: string) => void;
  submit: (text: string) => Promise<boolean>;
  onListening: (value: boolean) => void;
  onPlaying: (value: boolean) => void;
  onInterim: (text: string) => void;
  onActive: (value: boolean) => void;
  onError: (message: string) => void;
  onUserSpeaking?: (value: boolean) => void;
  onInputLevel?: (value: number) => void;
  onInputActivity?: (value: boolean) => void;
  onNotice?: (message: string) => void;
  createOutput?: (callbacks: SpeechOutputCallbacks) => SpeechOutput;
}

/** Voice is an input/output adapter around the canonical chat turn, not another interviewer. */
export class VoiceConversation implements VoiceTurnController {
  private options: VoiceConversationOptions;
  private input: ReturnType<typeof createSpeechInput> | null = null;
  private output: SpeechOutput;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private restart: ReturnType<typeof setTimeout> | null = null;
  private active = false;
  private processing = false;
  private draining = false;
  private playing = false;
  private ignoreOutput = false;
  private muted = false;
  private disposed = false;
  private stopping: Promise<void> | null = null;
  private submissionEpoch = 0;
  private submissionOperation = 0;
  private inputPresent = false;
  private queued = false;
  private speechEndsAt = 0;
  private audible: string[] = [];
  private echoUntil = 0;
  private playbackProtected = false;
  private resumeCapture: ReturnType<typeof setTimeout> | null = null;
  private meter: ReturnType<typeof monitorMicrophone> | null = null;

  constructor(options: VoiceConversationOptions) {
    this.options = options;
    const callbacks: SpeechOutputCallbacks = {
      onPlaying: value => { this.playing = value; if (!value) this.echoUntil = Date.now() + 900; options.onPlaying(value); },
      onIdle: () => this.resumeInputAfterPlayback(), onError: message => this.fail(message),
      onSpoken: text => { this.audible = [...this.audible.slice(-11), text]; }, onNotice: options.onNotice,
      onBeforePlayback: () => this.protectSpeakerPlayback(),
    };
    this.output = options.createOutput?.(callbacks) || new StreamingSpeech(options.language, callbacks.onPlaying, callbacks.onIdle, callbacks.onError, callbacks.onSpoken, callbacks.onBeforePlayback);
  }
  start(question: string) {
    if (this.disposed) return;
    // Verify recognition before speaking, so unsupported browsers get a useful failure immediately.
    this.makeInput().abort();
    this.active = true; this.muted = false; this.options.onActive(true);
    this.listen();
    if (!this.active) return;
    this.output.begin(); this.output.push(question); this.output.finish();
  }
  private clearTimers() {
    if (this.timer) clearTimeout(this.timer);
    if (this.restart) clearTimeout(this.restart);
    if (this.resumeCapture) clearTimeout(this.resumeCapture);
    this.timer = null; this.restart = null;
    this.resumeCapture = null;
  }
  private makeInput() {
    return createSpeechInput(this.options.language, text => {
      const accepted = this.candidateText(text);
      if (accepted) { this.options.setDraft(`${this.options.getDraft()} ${accepted}`.trim()); this.activity(accepted); }
    }, value => {
      this.options.onListening(value);
      if (value && this.active && !this.muted && !this.playbackProtected && this.options.onInputLevel) {
        this.meter ??= monitorMicrophone((level, speaking) => {
          this.options.onInputLevel?.(level); this.options.onInputActivity?.(speaking);
          // A slow recognizer must not end a turn while the candidate is still making sound.
          if (speaking && this.timer && !this.draining) this.scheduleSubmission(1000);
        });
      } else if (!value) this.stopMeter();
    }, message => this.fail(message), {
      onInterim: text => { const accepted = this.candidateText(text); this.options.onInterim(accepted); if (accepted) this.activity(accepted); },
      onSpeech: speaking => { if (this.active && !this.muted && !this.playbackProtected) this.options.onUserSpeaking?.(speaking); },
      onEnd: () => {
        this.inputPresent = false;
        this.options.onUserSpeaking?.(false);
        if (this.active && !this.draining && !this.muted && !this.playbackProtected) {
          this.restart = setTimeout(() => this.listen(), 200);
        }
      }, recoverNoSpeech: true,
    });
  }
  private listen() {
    if (!this.active || this.draining || this.muted || this.disposed || this.inputPresent || this.playbackProtected) return;
    if (this.restart) clearTimeout(this.restart);
    this.input?.abort();
    try { this.input = this.makeInput(); this.inputPresent = true; this.input.start(); }
    catch (error) { this.fail(error instanceof Error ? error.message : "Không mở được micro."); }
  }
  private stopMeter() {
    this.meter?.stop(); this.meter = null;
    this.options.onInputLevel?.(0); this.options.onInputActivity?.(false);
  }
  async submit() {
    if (this.draining || this.disposed) return;
    if (this.processing) { this.queued = true; return; }
    const epoch = this.submissionEpoch;
    this.clearTimers(); this.draining = true;
    try {
      await this.input?.stopAndWait();
      this.options.onInterim("");
      if (epoch !== this.submissionEpoch || this.disposed) return;
      const answer = this.options.getDraft().trim();
      this.draining = false;
      if (!answer) { this.listen(); return; }
      this.processing = true;
      this.queued = false;
      const operation = ++this.submissionOperation;
      await this.options.submit(answer);
      if (this.processing && operation === this.submissionOperation) this.settled(false);
    } catch (error) {
      this.draining = false; this.processing = false;
      this.fail(error instanceof Error ? error.message : "Chưa gửi được câu trả lời. Nội dung đã nhận vẫn được giữ lại.");
    }
  }
  begin() {
    this.clearTimers(); this.processing = true; this.ignoreOutput = false;
    this.output.begin();
    if (this.playbackProtected) this.resumeInputAfterPlayback(180); else this.listen();
  }
  push(token: string) { if (!this.ignoreOutput && this.active) this.output.push(token); }
  settled(committed: boolean) {
    this.processing = false;
    if (!committed) { this.fail("Phản hồi chưa hoàn tất. Câu trả lời đã nhận được giữ lại; hãy thử gửi lại."); return; }
    if (!this.ignoreOutput && this.active) this.output.finish();
    this.listen();
    if (this.queued && this.active && Date.now() >= this.speechEndsAt) void this.submit();
  }
  interrupt() { this.ignoreOutput = true; this.output.cancel(); this.resumeInputAfterPlayback(180); }
  private protectSpeakerPlayback() {
    if (this.options.audioOutput === "headphones" || !this.active || this.disposed) return;
    if (this.resumeCapture) clearTimeout(this.resumeCapture);
    this.resumeCapture = null;
    if (this.playbackProtected) return;
    this.playbackProtected = true;
    this.clearTimers();
    // Abort instead of stop: speaker sound must never be finalized as a candidate answer.
    this.input?.abort(); this.input = null; this.inputPresent = false;
    this.stopMeter();
    this.options.onListening(false); this.options.onInterim(""); this.options.onUserSpeaking?.(false);
  }
  private resumeInputAfterPlayback(delay = 400) {
    if (!this.playbackProtected) { this.listen(); return; }
    if (!this.active || this.disposed) return;
    if (this.resumeCapture) clearTimeout(this.resumeCapture);
    // Keep the same recognizer closed throughout all chunks and the room's short echo tail.
    this.resumeCapture = setTimeout(() => {
      this.resumeCapture = null; this.playbackProtected = false; this.listen();
    }, delay);
  }
  private candidateText(text: string) {
    if ((this.muted && !this.draining) || this.disposed || this.playbackProtected) return "";
    return this.playing || Date.now() < this.echoUntil ? stripSpeechEcho(text, this.audible) : text.trim();
  }
  private activity(text: string) {
    if (!this.active || this.draining) return;
    if (!this.ignoreOutput) this.interrupt();
    this.options.onUserSpeaking?.(true);
    this.queued = false;
    this.scheduleSubmission(/[.!?。！？]$/.test(text) ? 700 : 1000);
  }
  private scheduleSubmission(delay: number) {
    if (this.timer) clearTimeout(this.timer);
    this.speechEndsAt = Date.now() + delay;
    this.timer = setTimeout(() => { this.timer = null; this.options.onUserSpeaking?.(false); void this.submit(); }, delay);
  }
  async setMuted(value: boolean) {
    this.muted = value;
    if (value) {
      this.stopMeter();
      this.submissionEpoch++;
      this.clearTimers(); this.draining = true;
      try { await this.input?.stopAndWait(); } finally { this.inputPresent = false; this.draining = false; this.options.onInterim(""); this.options.onUserSpeaking?.(false); }
    } else this.listen();
  }
  stop(): Promise<void> {
    if (this.stopping) return this.stopping;
    this.submissionEpoch++; this.active = false; this.clearTimers(); this.stopMeter(); this.output.cancel(); this.draining = true; this.options.onActive(false);
    this.stopping = (async () => {
      try { await this.input?.stopAndWait(); this.options.onInterim(""); }
      finally { this.inputPresent = false; this.draining = false; this.stopping = null; this.options.onUserSpeaking?.(false); }
    })();
    return this.stopping;
  }
  private fail(message: string) {
    this.submissionEpoch++; this.active = false; this.processing = false; this.inputPresent = false; this.clearTimers(); this.output.cancel(); this.input?.abort();
    this.stopMeter(); this.options.onUserSpeaking?.(false);
    this.options.onListening(false); this.options.onActive(false); this.options.onError(message);
  }
  dispose() { this.submissionEpoch++; this.disposed = true; this.active = false; this.inputPresent = false; this.clearTimers(); this.stopMeter(); this.output.dispose?.(); this.output.cancel(); this.input?.abort(); }
}
