import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CameraCalibrationModal, StrictPolicyModal } from "../../components";
import { interviewService } from "../../services";
import type { InterviewSessionDetailResponse } from "../../types";
import { getApiErrorMessage } from "../../utils/apiError";
import { interviewDate, interviewLevels } from "../../utils/interviewLabels";
import "./InterviewHistory.css";

export default function InterviewAttemptPage({ mode }: { mode: "retry" | "review" }) {
  const [params] = useSearchParams();
  const id = params.get("id");
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const key = `${id}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; detail?: InterviewSessionDetailResponse; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  const detail = current?.detail;
  const [policy, setPolicy] = useState(false);
  const [calibration, setCalibration] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    void interviewService.getSessionDetail(id).then(detail => { if (active) setLoaded({ key, detail }); })
      .catch(error => { if (active) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được phiên phỏng vấn.") }); });
    return () => { active = false; };
  }, [id, key]);
  const start = () => {
    if (!detail || detail.status === "IN_PROGRESS") return;
    navigate("/interviews/session", { state: { isInitializing: true, retrySourceId: detail.sessionId,
      retryRequestId: crypto.randomUUID(), targetRole: detail.targetRole, personaName: detail.personaName,
      interviewMode: "chat" } });
  };
  return <div className="interview-history">
    <Link className="interview-back" to="/interviews/history">← Lịch sử phỏng vấn</Link>
    <header className="interview-history__header"><div><h1>{mode === "retry" ? "Luyện lại phỏng vấn" : "Hội thoại đã lưu"}</h1><p>{mode === "retry" ? "Tạo một lần luyện mới, giữ nguyên phiên và kết quả trước đó." : "Xem lại câu hỏi và các câu trả lời của phiên này."}</p></div></header>
    {!id && <p className="interview-notice" role="alert">Thiếu ID phiên phỏng vấn.</p>}
    {id && !current && <p className="interview-notice" role="status">Đang tải phiên phỏng vấn…</p>}
    {current?.error && <div className="interview-notice" role="alert"><p>{current.error}</p><button className="interview-action" onClick={() => setAttempt(value => value + 1)}>Thử tải lại</button></div>}
    {detail && <>
      <section className="interview-attempt"><h2>{detail.targetRole}</h2><p>{detail.personaName} · {interviewLevels[detail.seniorityLevel] || detail.seniorityLevel} · {detail.durationMinutes} phút · {detail.language === "en" ? "Tiếng Anh" : "Tiếng Việt"}</p><p>Thời điểm bắt đầu: {interviewDate(detail.startedAt)}</p>
        {mode === "retry" && <><p>Giữ nguyên người phỏng vấn, cấp độ, thời lượng, ngôn ngữ, chế độ giám sát và nội dung CV/JD đã dùng. AI ưu tiên tình huống hoặc câu hỏi khác, với độ khó tương đương; một số chủ đề có thể lặp lại.</p>
          <p>Sau khi hoàn thành, kết quả mới sẽ được đặt cạnh phiên này để bạn so sánh.</p>
          {detail.strictMode && <p>Phiên này có giám sát camera. Bạn cần kiểm tra camera trước khi bắt đầu lại.</p>}
          {detail.status === "IN_PROGRESS" ? <><p>Hãy hoàn thành hoặc dừng phiên hiện tại trước khi luyện lại.</p><Link className="interview-action" to={`/interviews/session?id=${detail.sessionId}`}>Quay lại phiên hiện tại</Link></> : <button className="interview-action interview-action--gold" onClick={() => detail.strictMode ? setPolicy(true) : start()}>Bắt đầu luyện lại</button>}
        </>}
        {mode === "review" && <div className="interview-actions">{detail.status === "COMPLETED" && <Link className="interview-action" to={`/interviews/evaluation?id=${detail.sessionId}`}>Xem kết quả</Link>}{detail.status !== "IN_PROGRESS" && <Link className="interview-action interview-action--gold" to={`/interviews/retry?id=${detail.sessionId}`}>Luyện lại</Link>}</div>}
      </section>
      {mode === "review" && <section className="interview-transcript" aria-label="Hội thoại đã lưu">{detail.messages.filter(message => message.content.trim()).map(message => <article key={message.id} className={`interview-attempt ${message.sender.toUpperCase() === "USER" ? "interview-attempt--candidate" : ""}`}><strong>{message.sender.toUpperCase() === "USER" ? "Ứng viên" : detail.personaName}</strong>{message.deliveryStatus === "INTERRUPTED" && <small> · Bản ghi chưa hoàn tất / đã ngắt lời</small>}<p>{message.content}</p></article>)}{detail.messages.length === 0 && <p className="interview-notice">Phiên này chưa có hội thoại.</p>}</section>}
    </>}
    <StrictPolicyModal isOpen={policy} onClose={() => setPolicy(false)} onProceedToCalibration={() => { setPolicy(false); setCalibration(true); }} />
    <CameraCalibrationModal isOpen={calibration} onClose={() => setCalibration(false)} onStartInterview={() => { setCalibration(false); start(); }} />
  </div>;
}
