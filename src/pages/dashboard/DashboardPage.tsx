import { useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../../components/ui/Pagination";
import { FiArrowRight, FiClock, FiCode, FiFileText, FiMessageSquare, FiRefreshCw, FiTrendingUp } from "react-icons/fi";
import { useAuth } from "../../hooks/useAuth";
import { useDashboardOverview } from "../../hooks/useDashboardOverview";
import "./DashboardPage.css";
import "../../styles/workspaces.css";

const RECENT_SESSIONS_PAGE_SIZE = 5;

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const { data, error, isLoading, retry } = useDashboardOverview();
  const [recentPage, setRecentPage] = useState(0);
  const recentSessions = data?.recentSessions ?? [];
  const recentTotalPages = Math.ceil(recentSessions.length / RECENT_SESSIONS_PAGE_SIZE);
  const currentRecentPage = Math.min(recentPage, Math.max(0, recentTotalPages - 1));
  const visibleSessions = recentSessions.slice(
    currentRecentPage * RECENT_SESSIONS_PAGE_SIZE,
    (currentRecentPage + 1) * RECENT_SESSIONS_PAGE_SIZE,
  );
  const metrics = data ? [
    { label: "CV đã đánh giá", value: data.cvEvaluations, icon: FiFileText },
    { label: "Phỏng vấn đã chấm", value: data.completedInterviews, icon: FiMessageSquare },
    { label: "Điểm phỏng vấn trung bình", value: data.averageInterviewScore ?? "—", icon: FiTrendingUp },
    { label: "Phút luyện phỏng vấn", value: data.interviewMinutes, icon: FiClock },
  ] : [];

  return <div className="dashboard dashboard--overview practice-workspace">
    <header className="dashboard__header">
      <div>
        <h1 className="dashboard__title">Xin chào, {user?.username || "bạn"}</h1>
        <p className="dashboard__intro">Theo dõi các lần luyện tập và kết quả của bạn.</p>{!isAdmin && <Link to="/profile" className="dashboard__link">Tài khoản và bảo mật</Link>}</div>
      <Link to="/interviews" className="dashboard__btn dashboard__btn--primary">Luyện phỏng vấn <FiArrowRight size={16} /></Link>
    </header>
    {!isAdmin && user?.emailVerified === false && <p className="dashboard__notice">Email của bạn chưa được xác minh. <Link className="dashboard__link" to="/profile">Xác minh email</Link></p>}

    <nav className="dashboard__actions dashboard__quick-actions" aria-label="Truy cập nhanh">
      <Link to="/rubrics" className="dashboard__action-card"><FiFileText size={20} /><span>Đánh giá CV</span><FiArrowRight size={15} /></Link>
      <Link to="/live-coding" className="dashboard__action-card"><FiCode size={20} /><span>Luyện lập trình</span><FiArrowRight size={15} /></Link>
      <Link to="/performance" className="dashboard__action-card"><FiTrendingUp size={20} /><span>Xem tiến độ</span><FiArrowRight size={15} /></Link>
    </nav>

    {isLoading && <div className="dashboard__notice" role="status"><FiRefreshCw className="animate-spin" size={18} />Đang tải thống kê...</div>}
    {error && <div className="dashboard__notice dashboard__notice--error" role="alert"><p>{error}</p><button className="dashboard__btn" onClick={retry}>Thử lại</button></div>}
    {data && <>
      <div className="dashboard__metrics">
        {metrics.map(({ label, value, icon: Icon }) => <div className="dashboard__metric" key={label}>
          <div className="dashboard__metric-label"><Icon size={17} /><span>{label}</span></div>
          <strong className="dashboard__metric-value">{value}</strong>
          {label === "Điểm phỏng vấn trung bình" && <span className="dashboard__metric-note">{data.averageInterviewScore === null ? "Chưa có bài được chấm" : "Trên thang điểm 100"}</span>}
        </div>)}
      </div>

      <div className="dashboard__body">
        <div className="dashboard__left">
          {data.activeSessionId && <section className="dashboard__resume">
            <span className="dashboard__label">PHIÊN ĐANG DIỄN RA</span><h2>Tiếp tục buổi luyện tập của bạn</h2>
            <p>Trở lại phiên phỏng vấn và hoàn thành phần trả lời còn lại.</p>
            <Link to={`/interviews/session?id=${encodeURIComponent(data.activeSessionId)}`} className="dashboard__btn dashboard__btn--primary">Tiếp tục phiên <FiArrowRight size={15} /></Link>
          </section>}
          <section className="dashboard__section" aria-labelledby="dashboard-recent-title">
            <div className="dashboard__section-header"><h2 id="dashboard-recent-title">Phỏng vấn gần đây</h2><span className="dashboard__label">LỊCH SỬ LUYỆN TẬP</span></div>
            {data.recentSessions.length === 0 ? <div className="dashboard__empty"><FiMessageSquare size={30} /><h3>Bạn chưa có phiên phỏng vấn</h3>
              <p>Bắt đầu buổi luyện tập đầu tiên để theo dõi kết quả tại đây.</p><Link to="/interviews" className="dashboard__link">Bắt đầu luyện tập <FiArrowRight size={14} /></Link></div> :
              <ul className="dashboard__sessions">{visibleSessions.map(session => <li className="dashboard__session" key={session.sessionId}>
                <div className="dashboard__session-heading"><strong>{session.targetRole}</strong><span className={`dashboard__session-status dashboard__session-status--${session.status.toLowerCase()}`}>
                  {session.status === "COMPLETED" ? "Đã chấm" : session.status === "ABANDONED" ? "Đã đóng" : "Chưa hoàn tất"}</span></div>
                <p className="dashboard__session-meta">{session.personaName} · {new Date(session.startedAt).toLocaleString("vi-VN")}</p>
                <div className="dashboard__session-footer"><span>{session.status === "COMPLETED" ? `Điểm: ${session.score ?? "—"}/100` : "Chưa có điểm đánh giá"}</span>
                  {session.status === "COMPLETED" ? <Link className="dashboard__link" to={`/interviews/evaluation?id=${encodeURIComponent(session.sessionId)}`}>Xem báo cáo và hội thoại <FiArrowRight size={14} /></Link> :
                    session.status === "IN_PROGRESS" && <Link className="dashboard__link" to={`/interviews/session?id=${encodeURIComponent(session.sessionId)}`}>Mở phiên <FiArrowRight size={14} /></Link>}</div>
              </li>)}</ul>}
            {recentSessions.length > 0 && <Pagination
              page={currentRecentPage}
              pageSize={RECENT_SESSIONS_PAGE_SIZE}
              totalElements={recentSessions.length}
              totalPages={recentTotalPages}
              onPageChange={setRecentPage}
            />}
          </section>
        </div>

        <aside className="dashboard__summary" aria-label="Tổng quan kết quả">
          <section className="dashboard__section"><span className="dashboard__label">HỒ SƠ ỨNG TUYỂN</span><h2>Điểm CV trung bình</h2>
            <p className="dashboard__summary-score">{data.averageCvScore ?? "—"}<span>/100</span></p>
            <p className="dashboard__summary-note">{data.cvEvaluations === 0 ? "Tải CV để nhận đánh giá và gợi ý cải thiện." : `Từ ${data.cvEvaluations} bản đánh giá CV đã lưu.`}</p>
            <Link className="dashboard__link" to="/rubrics">Đánh giá CV <FiArrowRight size={14} /></Link></section>
          <section className="dashboard__section"><span className="dashboard__label">LUYỆN LẬP TRÌNH</span><h2>Kết quả bài code</h2>
            <dl className="dashboard__code-stats"><div><dt>Bài đã chấm</dt><dd>{data.codeSubmissions}</dd></div><div><dt>Được chấp nhận</dt><dd>{data.acceptedSubmissions}</dd></div></dl>
            <Link className="dashboard__link" to="/live-coding">Mở bài luyện tập <FiArrowRight size={14} /></Link></section>
        </aside>
      </div>
    </>}
  </div>;
}
