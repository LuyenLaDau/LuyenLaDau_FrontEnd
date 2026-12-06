import { useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../../components/ui/Pagination";
import Skeleton from "../../components/ui/Skeleton";
import { FiArrowRight, FiClock, FiCode, FiFileText, FiMessageSquare, FiTrendingUp } from "react-icons/fi";
import { useAuth } from "../../hooks/useAuth";
import { useDashboardOverview } from "../../hooks/useDashboardOverview";
import { useCountUp } from "../../hooks/useMotion";
import "./DashboardPage.css";
import "../../styles/workspaces.css";

const RECENT_SESSIONS_PAGE_SIZE = 5;

function AnimatedMetricValue({ value }: { value: number | string }) {
  const isNum = typeof value === "number" && Number.isFinite(value);
  const animated = useCountUp(isNum ? value : 0, 640);
  if (!isNum) return <>{value}</>;
  return <span aria-label={String(value)}>{animated}</span>;
}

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
        <p className="dashboard__intro">Theo dõi các lần luyện tập và kết quả của bạn.</p>{!isAdmin && <Link to="/profile" viewTransition className="dashboard__link">Tài khoản và bảo mật</Link>}</div>
      <Link to="/interviews" viewTransition className="dashboard__btn dashboard__btn--primary">Luyện phỏng vấn <FiArrowRight size={16} /></Link>
    </header>
    {!isAdmin && user?.emailVerified === false && <p className="dashboard__notice">Email của bạn chưa được xác minh. <Link className="dashboard__link" to="/profile" viewTransition>Xác minh email</Link></p>}

    <nav className="dashboard__actions dashboard__quick-actions motion-stagger" aria-label="Truy cập nhanh">
      <Link to="/rubrics" viewTransition className="dashboard__action-card"><FiFileText size={20} /><span>Đánh giá CV</span><FiArrowRight size={15} /></Link>
      <Link to="/live-coding" viewTransition className="dashboard__action-card"><FiCode size={20} /><span>Luyện lập trình</span><FiArrowRight size={15} /></Link>
      <Link to="/performance" viewTransition className="dashboard__action-card"><FiTrendingUp size={20} /><span>Xem tiến độ</span><FiArrowRight size={15} /></Link>
    </nav>

    {isLoading && (
      <div role="status" aria-label="Đang tải thống kê" className="motion-fade">
        <span className="lld-sr-only">Đang tải thống kê...</span>
        <div className="dashboard__metrics motion-skeleton-group" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <div className="dashboard__metric" key={idx}>
              <div className="dashboard__metric-label">
                <Skeleton variant="rectangular" width={18} height={18} />
                <Skeleton width="68%" height={15} />
              </div>
              <div style={{ marginTop: "0.75rem" }}>
                <Skeleton width={76} height={36} />
              </div>
              <div style={{ marginTop: "0.6rem" }}>
                <Skeleton width="52%" height={13} />
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard__body" aria-hidden="true">
          <div className="dashboard__left">
            <section className="dashboard__section">
              <div className="dashboard__section-header">
                <Skeleton width={190} height={22} />
                <Skeleton width={120} height={14} />
              </div>
              <div className="dashboard__sessions motion-skeleton-group">
                {[0, 1, 2, 3].map((row) => (
                  <div className="dashboard__session" key={row}>
                    <div className="dashboard__session-heading">
                      <Skeleton width="46%" height={18} />
                      <Skeleton width={78} height={22} />
                    </div>
                    <div style={{ marginTop: "0.55rem" }}>
                      <Skeleton width="62%" height={14} />
                    </div>
                    <div className="dashboard__session-footer" style={{ marginTop: "0.75rem" }}>
                      <Skeleton width={110} height={15} />
                      <Skeleton width={150} height={15} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <aside className="dashboard__summary motion-skeleton-group">
            {[0, 1].map((card) => (
              <section className="dashboard__section" key={card}>
                <Skeleton width={120} height={13} />
                <div style={{ marginTop: "0.55rem" }}>
                  <Skeleton width="68%" height={22} />
                </div>
                <div style={{ marginTop: "0.9rem" }}>
                  <Skeleton width={96} height={38} />
                </div>
                <div style={{ marginTop: "0.75rem" }}>
                  <Skeleton width="84%" height={14} />
                </div>
                <div style={{ marginTop: "0.9rem" }}>
                  <Skeleton width={112} height={15} />
                </div>
              </section>
            ))}
          </aside>
        </div>
      </div>
    )}
    {error && <div className="dashboard__notice dashboard__notice--error" role="alert"><p>{error}</p><button className="dashboard__btn" onClick={retry}>Thử lại</button></div>}
    {data && <div className="motion-content-ready">
      <div className="dashboard__metrics motion-stagger">
        {metrics.map(({ label, value, icon: Icon }) => <div className="dashboard__metric" key={label}>
          <div className="dashboard__metric-label"><Icon size={17} /><span>{label}</span></div>
          <strong className="dashboard__metric-value"><AnimatedMetricValue value={value} /></strong>
          {label === "Điểm phỏng vấn trung bình" && <span className="dashboard__metric-note">{data.averageInterviewScore === null ? "Chưa có bài được chấm" : "Trên thang điểm 100"}</span>}
        </div>)}
      </div>

      <div className="dashboard__body">
        <div className="dashboard__left">
          {data.activeSessionId && <section className="dashboard__resume motion-enter">
            <span className="dashboard__label">PHIÊN ĐANG DIỄN RA</span><h2>Tiếp tục buổi luyện tập của bạn</h2>
            <p>Trở lại phiên phỏng vấn và hoàn thành phần trả lời còn lại.</p>
            <Link to={`/interviews/session?id=${encodeURIComponent(data.activeSessionId)}`} className="dashboard__btn dashboard__btn--primary">Tiếp tục phiên <FiArrowRight size={15} /></Link>
          </section>}
          <section className="dashboard__section" aria-labelledby="dashboard-recent-title">
            <div className="dashboard__section-header"><h2 id="dashboard-recent-title">Phỏng vấn gần đây</h2><span className="dashboard__label">LỊCH SỬ LUYỆN TẬP</span></div>
            {data.recentSessions.length === 0 ? <div className="dashboard__empty"><FiMessageSquare size={30} /><h3>Bạn chưa có phiên phỏng vấn</h3>
              <p>Bắt đầu buổi luyện tập đầu tiên để theo dõi kết quả tại đây.</p><Link to="/interviews" viewTransition className="dashboard__link">Bắt đầu luyện tập <FiArrowRight size={14} /></Link></div> :
              <ul className="dashboard__sessions">{visibleSessions.map(session => <li className="dashboard__session" key={session.sessionId}>
                <div className="dashboard__session-heading"><strong>{session.targetRole}</strong><span className={`dashboard__session-status dashboard__session-status--${session.status.toLowerCase()}`}>
                  {session.status === "COMPLETED" ? "Đã chấm" : session.status === "ABANDONED" ? "Đã đóng" : "Chưa hoàn tất"}</span></div>
                <p className="dashboard__session-meta">{session.personaName} · {new Date(session.startedAt).toLocaleString("vi-VN")}</p>
                <div className="dashboard__session-footer"><span>{session.status === "COMPLETED" ? `Điểm: ${session.score ?? "—"}/100` : "Chưa có điểm đánh giá"}</span>
                  {session.status === "COMPLETED" ? <Link className="dashboard__link" viewTransition to={`/interviews/evaluation?id=${encodeURIComponent(session.sessionId)}`}>Xem báo cáo và hội thoại <FiArrowRight size={14} /></Link> :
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

        <aside className="dashboard__summary motion-stagger" aria-label="Tổng quan kết quả">
          <section className="dashboard__section"><span className="dashboard__label">HỒ SƠ ỨNG TUYỂN</span><h2>Điểm CV trung bình</h2>
            <p className="dashboard__summary-score"><AnimatedMetricValue value={data.averageCvScore ?? "—"} /><span>/100</span></p>
            <p className="dashboard__summary-note">{data.cvEvaluations === 0 ? "Tải CV để nhận đánh giá và gợi ý cải thiện." : `Từ ${data.cvEvaluations} bản đánh giá CV đã lưu.`}</p>
            <Link className="dashboard__link" viewTransition to="/rubrics">Đánh giá CV <FiArrowRight size={14} /></Link></section>
          <section className="dashboard__section"><span className="dashboard__label">LUYỆN LẬP TRÌNH</span><h2>Kết quả bài code</h2>
            <dl className="dashboard__code-stats"><div><dt>Bài đã chấm</dt><dd><AnimatedMetricValue value={data.codeSubmissions} /></dd></div><div><dt>Được chấp nhận</dt><dd><AnimatedMetricValue value={data.acceptedSubmissions} /></dd></div></dl>
            <Link className="dashboard__link" viewTransition to="/live-coding">Mở bài luyện tập <FiArrowRight size={14} /></Link></section>
        </aside>
      </div>
    </div>}
  </div>;
}
