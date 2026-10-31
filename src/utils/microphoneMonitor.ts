/** Local volume feedback only: the analyser is never connected to an output or uploader. */
export function monitorMicrophone(onSample: (level: number, speaking: boolean) => void) {
  let stopped = false;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastSound = -Infinity;
  const release = () => {
    if (timer) clearTimeout(timer);
    source?.disconnect();
    stream?.getTracks().forEach(track => track.stop());
    if (context) void context.close().catch(() => {});
    source = null; stream = null; context = null;
  };
  const start = async () => {
    // Recognition remains usable if local volume analysis is unavailable or denied.
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) return;
    try {
      const captured = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: true, noiseSuppression: true, autoGainControl: true,
      } });
      if (stopped) { captured.getTracks().forEach(track => track.stop()); return; }
      stream = captured;
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      await context.resume();
      if (stopped) return;
      const samples = new Float32Array(analyser.fftSize);
      const sample = () => {
        if (stopped) return;
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        if (rms > 0.018) lastSound = performance.now();
        onSample(Math.min(1, rms * 7), performance.now() - lastSound < 180);
        timer = setTimeout(sample, 60);
      };
      sample();
    } catch { release(); }
  };
  void start();
  return { stop: () => { stopped = true; release(); } };
}
