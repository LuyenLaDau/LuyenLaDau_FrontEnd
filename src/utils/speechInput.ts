interface RecognitionResult { isFinal: boolean; 0: { transcript: string } }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onspeechstart: (() => void) | null; onspeechend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
interface SpeechInputOptions { onInterim?: (text: string) => void; onActivity?: () => void; onSpeech?: (speaking: boolean) => void; onEnd?: () => void; recoverNoSpeech?: boolean }

export function createSpeechInput(language: "vi" | "en", onText: (text: string) => void,
                                  onRecording: (recording: boolean) => void, onError: (message: string) => void,
                                  options: SpeechInputOptions = {}) {
  const browser = window as SpeechWindow;
  const Constructor = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  if (!Constructor) throw new Error("Trình duyệt chưa hỗ trợ nhập giọng nói. Bạn có thể nhập câu trả lời bằng bàn phím.");
  const recognition = new Constructor();
  recognition.lang = language === "en" ? "en-US" : "vi-VN";
  recognition.continuous = true;
  recognition.interimResults = !!options.onInterim;
  let listening = false, stopping = false, starting = false, closed = false;
  const delivered = new Set<number>();
  let finish: (() => void) | null = null;
  let fail: ((error: Error) => void) | null = null;
  let wait: Promise<void> | null = null;
  recognition.onspeechstart = () => { if (!closed) options.onSpeech?.(true); };
  recognition.onspeechend = () => { if (!closed) options.onSpeech?.(false); };
  recognition.onstart = () => { if (closed) return; starting = false; listening = true; onRecording(true); if (stopping) recognition.stop(); };
  recognition.onend = () => { starting = false; listening = false; stopping = false; onRecording(false); finish?.(); if (!closed) options.onEnd?.(); };
  recognition.onerror = event => {
    starting = false; listening = false; stopping = false; onRecording(false);
    if (closed) return;
    if (event.error === "no-speech" && options.recoverNoSpeech) { finish?.(); return; }
    const message = `Không thể nhận dạng giọng nói (${event.error}). Vui lòng nhập văn bản hoặc thử lại.`;
    fail?.(new Error(message)); onError(message);
  };
  recognition.onresult = event => {
    if (closed) return;
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i][0].transcript.trim()) options.onActivity?.();
      if (event.results[i].isFinal && !delivered.has(i)) { delivered.add(i); onText(event.results[i][0].transcript); }
    }
    options.onInterim?.(Array.from(event.results).filter(result => !result.isFinal).map(result => result[0].transcript).join(" ").trim());
  };
  const stop = () => { if ((listening || starting) && !stopping) { stopping = true; if (listening) recognition.stop(); } };
  return {
    start: () => { starting = true; try { recognition.start(); } catch (error) { starting = false; throw error; } }, stop,
    abort: () => { closed = true; starting = false; listening = false; stopping = false; fail?.(new Error("Đã dừng nhận giọng nói.")); recognition.onresult = null; recognition.onstart = null; recognition.onerror = null; recognition.onend = null; recognition.onspeechstart = null; recognition.onspeechend = null; recognition.abort(); },
    stopAndWait: (): Promise<void> => {
      if (!listening && !starting) return Promise.resolve();
      if (wait) return wait;
      wait = new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          listening = false; stopping = false; recognition.abort(); onRecording(false);
          reject(new Error("Chưa nhận được bản ghi giọng nói cuối. Vui lòng kiểm tra phần văn bản trước khi gửi."));
        }, 3000);
        finish = () => { clearTimeout(timer); resolve(); };
        fail = error => { clearTimeout(timer); reject(error); };
        stop();
      }).finally(() => { wait = null; finish = null; fail = null; });
      return wait;
    },
  };
}
