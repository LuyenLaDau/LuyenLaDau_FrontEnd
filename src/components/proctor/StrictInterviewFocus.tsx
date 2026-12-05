import { useEffect, useRef, useState } from "react";
import { FiAlertTriangle, FiShield } from "react-icons/fi";
import "./StrictInterviewFocus.css";

export default function StrictInterviewFocus({ enabled }: { enabled: boolean }) {
  return enabled ? <FocusReminder /> : null;
}

function FocusReminder() {
  const [warning, setWarning] = useState(false);
  const acknowledge = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const warn = () => setWarning(true);
    const onVisibility = () => { if (document.visibilityState === "hidden") warn(); };
    window.addEventListener("blur", warn);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", warn);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  useEffect(() => {
    if (!warning) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acknowledge.current?.focus();
    return () => previousFocus.current?.focus();
  }, [warning]);
  return <>
    <aside className="strict-focus-reminder" role="note"><FiShield aria-hidden="true" /><p><strong>Chế độ nghiêm ngặt · Giữ tập trung tại tab này.</strong> Không chuyển tab, mở cửa sổ khác hoặc rời màn hình phỏng vấn trong suốt phiên.</p></aside>
    {warning && <div className="proctor-modal__overlay">
      <section className="proctor-modal__content strict-focus-dialog" role="alertdialog" aria-modal="true" aria-labelledby="strict-focus-title" aria-describedby="strict-focus-description"
        onKeyDown={event => { if (event.key === "Tab") { event.preventDefault(); acknowledge.current?.focus(); } }}>
        <span className="proctor-modal__tag">Chế độ nghiêm ngặt</span>
        <div className="proctor-modal__title-row"><div className="proctor-modal__icon-box"><FiAlertTriangle aria-hidden="true" size={22} /></div><h2 className="proctor-modal__title" id="strict-focus-title">Hãy tập trung vào buổi phỏng vấn</h2></div>
        <div className="proctor-modal__rules-box" id="strict-focus-description">Bạn vừa rời tab hoặc cửa sổ phỏng vấn. Vui lòng quay lại và không chuyển sang tab hay ứng dụng khác khi đang ở chế độ nghiêm ngặt. Thời gian phỏng vấn vẫn tiếp tục chạy.</div>
        <div className="proctor-modal__footer"><button ref={acknowledge} type="button" className="proctor-modal__btn-primary" onClick={() => setWarning(false)}>Đã hiểu · Tiếp tục phỏng vấn</button></div>
      </section>
    </div>}
  </>;
}
