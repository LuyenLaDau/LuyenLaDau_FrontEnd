import { useEffect, useRef, useState } from "react";

/** Guest preflight only: no authenticated proctor endpoints or account state. */
export default function TrialCameraCheck({ onReady }: { onReady: (ready: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stream.current?.getTracks().forEach(track => track.stop()); };
  }, []);
  const check = async () => {
    if (pending) return;
    setPending(true); setActive(false); setError(""); onReady(false);
    try {
      stream.current?.getTracks().forEach(track => track.stop());
      const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (!mounted.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      media.getVideoTracks().forEach(track => track.addEventListener("ended", () => {
        if (mounted.current) { setActive(false); onReady(false); }
      }));
      if (video.current) { video.current.srcObject = media; await video.current.play(); }
      if (mounted.current) setActive(true);
    } catch {
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = null;
      if (mounted.current) setError("Chưa mở được camera. Hãy cấp quyền camera hoặc chọn phỏng vấn chat.");
    }
    finally { if (mounted.current) setPending(false); }
  };
  return <section className="guest-setup__camera" aria-label="Kiểm tra camera">
    <h2>Kiểm tra camera trước khi bắt đầu</h2>
    <p>Đặt camera ngang tầm mắt, bảo đảm khuôn mặt nằm rõ trong khung hình.</p>
    <video ref={video} autoPlay muted playsInline aria-label="Hình ảnh kiểm tra camera" />
    <button type="button" disabled={pending} onClick={() => void check()}>{pending ? "Đang mở camera..." : "Kiểm tra camera"}</button>
    {active && <label><input type="checkbox" onChange={event => onReady(event.target.checked)} /> Tôi nhìn rõ hình ảnh của mình trong camera.</label>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
