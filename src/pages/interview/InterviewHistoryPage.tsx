import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiClock, FiPlus, FiRefreshCw } from "react-icons/fi";
import Pagination from "../../components/ui/Pagination";
import { interviewService } from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import type { InterviewAttempt, InterviewAttemptGroup, InterviewAttemptGroupPage } from "../../types/interview.types";
import "./InterviewHistory.css";
import { interviewDate, interviewLevels } from "../../utils/interviewLabels";


function AttemptCard({ item, retryNumber }: { item: InterviewAttempt; retryNumber?: number }) {
  const Title = retryNumber ? "h3" : "h2";
  return <article className={`interview-attempt ${retryNumber ? "interview-attempt--retry" : ""}`}>
    <div className="interview-attempt__heading"><div><span className={`interview-attempt__label ${retryNumber ? "" : "interview-attempt__label--original"}`}>{retryNumber ? `Luyện lại lần ${retryNumber}` : "Phiên đầu tiên"}</span><span className="interview-eyebrow">{interviewDate(item.startedAt)}</span><Title>{item.targetRole}</Title></div>
      <span className={`interview-status interview-status--${item.status.toLowerCase()}`}>{item.status === "COMPLETED" ? "Đã hoàn thành" : item.status === "IN_PROGRESS" ? "Chưa hoàn thành" : "Đã dừng"}</span></div>
    <p>{item.personaName} · {interviewLevels[item.seniorityLevel] || item.seniorityLevel} · {item.durationMinutes} phút · {item.language === "en" ? "Tiếng Anh" : "Tiếng Việt"}{item.strictMode ? " · Có giám sát camera" : ""}</p>
    {retryNumber && item.retryOfSessionId && <p><Link to={`/interviews/review?id=${item.retryOfSessionId}`}>Xem phiên đã chọn để luyện lại</Link></p>}
    <div className="interview-attempt__footer"><strong className="interview-attempt__score">{item.overallScore != null ? <>{Number(item.overallScore).toLocaleString("vi-VN")}<small>/100</small></> : <small>Chưa có điểm</small>}</strong>
      <div className="interview-actions">{item.status === "IN_PROGRESS" ? <Link className="interview-action" to={`/interviews/session?id=${item.sessionId}`}>Tiếp tục / kết thúc</Link> : <>
        <Link className="interview-action" viewTransition to={`/interviews/review?id=${item.sessionId}`}>Xem hội thoại</Link>
        {item.status === "COMPLETED" && <Link className="interview-action" viewTransition to={`/interviews/evaluation?id=${item.sessionId}`}>{retryNumber ? "Kết quả & so sánh" : "Xem kết quả"}</Link>}
        <Link className="interview-action interview-action--gold" viewTransition to={`/interviews/retry?id=${item.sessionId}`}><FiRefreshCw />Luyện lại</Link>
      </>}</div></div>
  </article>;
}

function AttemptGroup({ group }: { group: InterviewAttemptGroup }) {
  const [expanded, setExpanded] = useState(false);
  const retriesId = useId();
  const ongoing = group.retries.filter(item => item.status === "IN_PROGRESS").length;
  return <section className="interview-group" aria-label={`Nhóm phỏng vấn ${group.original.targetRole}, ${interviewDate(group.original.startedAt)}`}>
    <AttemptCard item={group.original} />
    {group.retries.length > 0 && <>
      <button className="interview-group__toggle" aria-expanded={expanded} aria-controls={retriesId} onClick={() => setExpanded(value => !value)}>
        <span><strong>{expanded ? "Thu gọn" : "Xem"} {group.retries.length} lần luyện lại</strong><small>{ongoing > 0 && `${ongoing} lần chưa hoàn thành · `}{group.lastPracticedAt ? `Luyện gần nhất: ${interviewDate(group.lastPracticedAt)}` : "Mỗi lần có hội thoại và kết quả riêng"}</small></span>
        <FiChevronDown aria-hidden="true" className={expanded ? "is-expanded" : ""} />
      </button>
      {expanded && <div id={retriesId} className="interview-group__retries" role="region" aria-label={`Các lần luyện lại của ${group.original.targetRole}`}>
        {group.retries.map((item, index) => <AttemptCard key={item.sessionId} item={item} retryNumber={index + 1} />)}
      </div>}
    </>}
  </section>;
}

export default function InterviewHistoryPage() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(12);
  const [attempt, setAttempt] = useState(0);
  const key = `${page}:${size}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; data?: InterviewAttemptGroupPage; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  useEffect(() => {
    const controller = new AbortController();
    void interviewService.getAttemptGroups(page, size, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data.totalPages > 0 && page >= data.totalPages) { setPage(data.totalPages - 1); return; }
      setLoaded({ key, data });
    }).catch(error => { if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được lịch sử phỏng vấn.") }); });
    return () => controller.abort();
  }, [page, size, key]);
  return <div className="interview-history">
    <header className="interview-history__header"><div><h1>Lịch sử phỏng vấn</h1><p>Các lần luyện lại được gom dưới phiên đầu tiên. Mở từng nhóm để xem hội thoại và so sánh kết quả.</p></div>
      <Link className="interview-action interview-action--gold" viewTransition to="/interviews"><FiPlus />Phỏng vấn mới</Link></header>
    {!current && <p className="interview-notice" role="status">Đang tải lịch sử phỏng vấn…</p>}
    {current?.error && <div className="interview-notice" role="alert"><p>{current.error}</p><button className="interview-action" onClick={() => setAttempt(value => value + 1)}>Thử tải lại</button></div>}
    {current?.data && <>
      {current.data.content.length === 0 ? <div className="interview-notice"><FiClock size={28} /><h2>Chưa có phiên phỏng vấn</h2><p>Bắt đầu một phiên để lưu hội thoại và kết quả tại đây.</p><Link className="interview-action" to="/interviews">Bắt đầu phỏng vấn</Link></div> :
        <div className="interview-history__list">{current.data.content.map(group => <AttemptGroup group={group} key={group.original.sessionId} />)}</div>}
      {current.data.totalElements > 0 && <Pagination page={page} pageSize={size} totalElements={current.data.totalElements} totalPages={current.data.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} />}
    </>}
  </div>;
}
