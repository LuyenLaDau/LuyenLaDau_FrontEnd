import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FiBarChart2, FiClock, FiMic, FiX } from "react-icons/fi";
import "./TrialUpgradeModal.css";

export default function TrialUpgradeModal({ isOpen, onClose, feature }: { isOpen: boolean; onClose: () => void; feature: "CV" | "interview" }) {
  const dialog = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { onClose(); return; }
      if (event.key !== "Tab" || !dialog.current) return;
      const items = [...dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", handleKey);
    return () => { window.removeEventListener("keydown", handleKey); previous?.focus(); };
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return <div className="trial-upgrade__backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialog} className="trial-upgrade" role="dialog" aria-modal="true" aria-labelledby="trial-upgrade-title">
      <button ref={closeButton} className="trial-upgrade__close" type="button" onClick={onClose} aria-label="Đóng"><FiX /></button>
      <p className="trial-upgrade__eyebrow">TIẾP TỤC HÀNH TRÌNH</p>
      <h2 id="trial-upgrade-title">Bạn đã hoàn tất lượt thử {feature === "CV" ? "đánh giá CV" : "phỏng vấn"}</h2>
      <p>Tạo tài khoản để tiếp tục luyện tập và theo dõi tiến độ của bạn.</p>
      <ul className="trial-upgrade__features">
        <li><FiClock aria-hidden="true" /><span>Lưu lịch sử CV và các buổi phỏng vấn</span></li>
        <li><FiMic aria-hidden="true" /><span>Luyện phỏng vấn bằng giọng nói và nhiều persona</span></li>
        <li><FiBarChart2 aria-hidden="true" /><span>Theo dõi điểm số và tiến bộ theo thời gian</span></li>
      </ul>
      <div className="trial-upgrade__actions">
        <Link className="trial-upgrade__primary" state={{ from: feature === "CV" ? "/rubrics" : "/interviews" }} to="/register">Đăng ký để tiếp tục</Link>
        <Link className="trial-upgrade__secondary" state={{ from: feature === "CV" ? "/rubrics" : "/interviews" }} to="/login">Đăng nhập</Link>
      </div>
      <button className="trial-upgrade__later" type="button" onClick={onClose}>Để sau, xem kết quả</button>
    </section>
  </div>;
}
