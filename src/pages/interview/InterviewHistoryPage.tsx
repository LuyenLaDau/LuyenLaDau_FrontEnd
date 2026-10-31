import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiClock, FiPlus, FiRefreshCw } from "react-icons/fi";
import Pagination from "../../components/ui/Pagination";
import { interviewService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import type { InterviewAttemptPage } from "../../types/interview.types";
import "./InterviewHistory.css";
import { interviewDate, interviewLevels } from "../../utils/interviewLabels";


export default function InterviewHistoryPage() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(12);
  const [attempt, setAttempt] = useState(0);
  const key = `${page}:${size}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; data?: InterviewAttemptPage; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  useEffect(() => {
    const controller = new AbortController();
    void interviewService.getAttempts(page, size, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && page >= data.totalPages) { setPage(data.totalPages - 1); return; }
      setLoaded({ key, data });
    }).catch(error => { if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được lịch sử phỏng vấn.") }); });
    return () => controller.abort();
  }, [page, size, key]);
  return <div className="interview-history">
    <header className="interview-history__header"><div><h1>Lịch sử phỏng vấn</h1><p>Mỗi lần luyện được lưu riêng. Xem lại hội thoại, luyện lại và theo dõi kết quả của bạn.</p></div>
      <Link className="interview-action interview-action--gold" to="/interviews"><FiPlus />Phỏng vấn mới</Link></header>
    {!current && <p className="interview-notice" role="status">Đang tải lịch sử phỏng vấn…</p>}
    {current?.error && <div className="interview-notice" role="alert"><p>{current.error}</p><button className="interview-action" onClick={() => setAttempt(value => value + 1)}>Thử tải lại</button></div>}
    {current?.data && <>
      {current.data.content.length === 0 ? <div className="interview-notice"><FiClock size={28} /><h2>Chưa có phiên phỏng vấn</h2><p>Bắt đầu một phiên để lưu hội thoại và kết quả tại đây.</p><Link className="interview-action" to="/interviews">Bắt đầu phỏng vấn</Link></div> :
        <div className="interview-history__list">{current.data.content.map(item => <article className="interview-attempt" key={item.sessionId}>
          <div className="interview-attempt__heading"><div><span className="interview-eyebrow">{interviewDate(item.startedAt)}</span><h2>{item.targetRole}</h2></div>
            <span className={`interview-status interview-status--${item.status.toLowerCase()}`}>{item.status === "COMPLETED" ? "Đã hoàn thành" : item.status === "IN_PROGRESS" ? "Chưa hoàn thành" : "Đã dừng"}</span></div>
          <p>{item.personaName} · {interviewLevels[item.seniorityLevel] || item.seniorityLevel} · {item.durationMinutes} phút · {item.language === "en" ? "Tiếng Anh" : "Tiếng Việt"}{item.strictMode ? " · Có giám sát camera" : ""}</p>
          {item.retryOfSessionId && <p>Luyện lại từ phiên trước · <Link to={`/interviews/review?id=${item.retryOfSessionId}`}>Xem phiên trước</Link></p>}
          <div className="interview-attempt__footer"><strong className="interview-attempt__score">{item.overallScore != null ? <>{Number(item.overallScore).toLocaleString("vi-VN")}<small>/100</small></> : <small>Chưa có điểm</small>}</strong>
            <div className="interview-actions">{item.status === "IN_PROGRESS" ? <Link className="interview-action" to={`/interviews/session?id=${item.sessionId}`}>Tiếp tục / kết thúc</Link> : <>
              <Link className="interview-action" to={`/interviews/review?id=${item.sessionId}`}>Xem hội thoại</Link>
              {item.status === "COMPLETED" && <Link className="interview-action" to={`/interviews/evaluation?id=${item.sessionId}`}>{item.retryOfSessionId ? "Kết quả & so sánh" : "Xem kết quả"}</Link>}
              <Link className="interview-action interview-action--gold" to={`/interviews/retry?id=${item.sessionId}`}><FiRefreshCw />Luyện lại</Link>
            </>}</div></div>
        </article>)}</div>}
      {current.data.totalElements > 0 && <Pagination page={page} pageSize={size} totalElements={current.data.totalElements} totalPages={current.data.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} />}
    </>}
  </div>;
}
