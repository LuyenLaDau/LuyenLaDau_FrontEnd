interface SpeechInputOptions {
  transcribe: (audio: Blob, signal: AbortSignal) => Promise<string>;
  onInterim?: (text: string) => void;
  onActivity?: () => void;
  onSpeech?: (speaking: boolean) => void;
  onLevel?: (level: number, speaking: boolean) => void;
  onTranscribing?: (value: boolean) => void;
  onEnd?: () => void;
  recoverNoSpeech?: boolean;
}

/** Independent audio segments; stopAndWait flushes final recorder data and uploads. */
export function createSpeechInput(_language: "vi" | "en", onText: (text: string) => void,
  onRecording: (recording: boolean) => void, onError: (message: string) => void, options: SpeechInputOptions) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext)
    throw new Error("Trình duyệt chưa hỗ trợ thu âm. Bạn có thể nhập câu trả lời bằng bàn phím.");
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let recorder: MediaRecorder | null = null;
  let segmentTimer: ReturnType<typeof setTimeout> | null = null;
  let sampleTimer: ReturnType<typeof setTimeout> | null = null;
  let startup: Promise<void> | null = null;
  let drain: Promise<void> | null = null;
  let segmentDone: Promise<void> = Promise.resolve();
  let queue: Promise<void> = Promise.resolve();
  let closed = false, stopping = false, started = false, speaking = false;
  let lastSound = -Infinity, pending = 0;
  let voicedSamples = 0;
  let failure: Error | null = null;
  const controller = new AbortController();
  const release = () => {
    if (segmentTimer) clearTimeout(segmentTimer);
    if (sampleTimer) clearTimeout(sampleTimer);
    source?.disconnect(); source = null;
    stream?.getTracks().forEach(track => track.stop()); stream = null;
    if (context) void context.close().catch(() => {});
    context = null;
    options.onSpeech?.(false); options.onLevel?.(0, false); onRecording(false);
  };
  const fail = (error: unknown) => {
    if (closed) return;
    failure = error instanceof Error ? error : new Error("Không thể chuyển giọng nói thành văn bản.");
    closed = true; controller.abort();
    if (recorder?.state === "recording") recorder.stop();
    release(); options.onTranscribing?.(false); onError(failure.message);
  };
  const upload = (audio: Blob) => {
    if (!audio.size || closed) return;
    if (++pending > 3) { fail(new Error("Nhận dạng chưa theo kịp. Hãy tạm dừng và kiểm tra văn bản đã nhận.")); return; }
    options.onTranscribing?.(true);
    queue = queue.then(async () => {
      if (closed) return;
      const text = await options.transcribe(audio, controller.signal);
      if (!closed && text.trim()) { onText(text.trim()); options.onActivity?.(); }
    }).catch(fail).finally(() => {
      pending--; if (!pending && !closed) options.onTranscribing?.(false);
    });
  };
  const beginSegment = () => {
    if (closed || stopping || !stream) return;
    voicedSamples = 0;
    const mimeType = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"]
      .find(type => MediaRecorder.isTypeSupported(type));
    const current = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 64000 } : undefined);
    recorder = current;
    const chunks: Blob[] = [];
    segmentDone = new Promise<void>(resolve => {
      current.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      current.onerror = () => { fail(new Error("Thu âm bị gián đoạn. Hãy kiểm tra micro và thử lại.")); resolve(); };
      current.onstop = () => {
        // Never ask Whisper to infer words from an empty or brief noisy recording.
        if (voicedSamples >= 3) upload(new Blob(chunks, { type: current.mimeType }));
        resolve();
        if (!closed && !stopping) {
          try { beginSegment(); } catch (error) { fail(error); }
        }
      };
    });
    current.start();
    const segmentStartedAt = performance.now();
    const rollSegment = () => {
      if (closed || stopping || current.state !== "recording") return;
      // Reserve a queue slot for the final answer rather than cancelling captured speech.
      if (pending >= 2) {
        if (performance.now() - segmentStartedAt >= 110000) {
          // Drain before the server's 120-second audio limit is reached.
          void stopAndWait().catch(fail);
        } else segmentTimer = setTimeout(rollSegment, 1000);
      } else current.stop();
    };
    segmentTimer = setTimeout(rollSegment, 20000);
  };
  const start = () => {
    if (started || closed) return;
    started = true;
    startup = (async () => {
      const captured = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: true, noiseSuppression: true, autoGainControl: true,
      } });
      if (closed) { captured.getTracks().forEach(track => track.stop()); return; }
      stream = captured;
      context = new AudioContext();
      const analyser = context.createAnalyser(); analyser.fftSize = 1024;
      source = context.createMediaStreamSource(stream); source.connect(analyser);
      await context.resume();
      if (closed) return;
      beginSegment();
      onRecording(true);
      const samples = new Float32Array(analyser.fftSize);
      const sample = () => {
        if (closed || stopping) return;
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        if (rms > 0.018) { lastSound = performance.now(); voicedSamples++; }
        const active = performance.now() - lastSound < 180;
        if (active !== speaking) { speaking = active; options.onSpeech?.(active); }
        options.onLevel?.(Math.min(1, rms * 7), active);
        // Flush a phrase during a pause so recognition can overlap the turn-end timer.
        // Keep the microphone open; each recorder still produces an independent container.
        if (pending < 2 && voicedSamples >= 3 && performance.now() - lastSound >= 600 && recorder?.state === "recording") {
          if (segmentTimer) clearTimeout(segmentTimer);
          recorder.stop();
        }
        sampleTimer = setTimeout(sample, 60);
      };
      sample();
    })().catch(fail);
  };
  const stopAndWait = (): Promise<void> => {
    if (drain) return drain;
    drain = (async () => {
      await startup;
      if (failure) throw failure;
      if (closed || !started) return;
      stopping = true;
      if (segmentTimer) clearTimeout(segmentTimer);
      if (sampleTimer) clearTimeout(sampleTimer);
      if (recorder?.state === "recording") recorder.stop();
      await segmentDone;
      release();
      await queue;
      if (failure) throw failure;
      if (!closed) { closed = true; options.onInterim?.(""); options.onEnd?.(); }
    })();
    return drain;
  };
  return {
    start, stop: () => { void stopAndWait().catch(() => {}); }, stopAndWait,
    abort: () => {
      closed = true; controller.abort();
      if (recorder?.state === "recording") recorder.stop();
      release(); options.onTranscribing?.(false);
    },
  };
}
