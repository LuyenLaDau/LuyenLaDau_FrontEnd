import { Link } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiBarChart2, FiCheckCircle, FiCode, FiFileText, FiMessageSquare, FiRefreshCw, FiTrendingUp } from "react-icons/fi";
import Skeleton from "../../components/ui/Skeleton";
import { useDashboardOverview } from "../../hooks/useDashboardOverview";
import "./PerformancePage.css";

const formatScore = (score: number | null) => score === null ? "—" : score.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const formatDay = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });

function ScoreBar({ score, label }: { score: number | null; label: string }) {
  return score === null ? <div className="performance-page__bar" aria-hidden="true" /> :
    <div className="performance-page__bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
      <span style={{ "--value": Math.max(0, Math.min(100, score)) / 100 } as React.CSSProperties} />
    </div>;
}

export default function PerformancePage() {
  const { data, error, isLoading, retry } = useDashboardOverview();
  const metrics = data ? [
    { label: "Điểm CV trung bình", value: formatScore(data.averageCvScore), unit: data.averageCvScore === null ? "" : "/100", note: data.averageCvScore === null ? "Chưa có CV được chấm" : "Từ các lần đánh giá CV", icon: FiFileText },
    { label: "Điểm phỏng vấn trung bình", value: formatScore(data.averageInterviewScore), unit: data.averageInterviewScore === null ? "" : "/100", note: data.averageInterviewScore === null ? "Chưa có phỏng vấn được chấm" : "Từ các phiên đã có kết quả", icon: FiMessageSquare },
    { label: "Bài lập trình đã chấm", value: data.codeSubmissions, unit: "", note: "Các bài nộp đã có kết quả", icon: FiCode },
    { label: "Bài lập trình đạt", value: data.acceptedSubmissions, unit: "", note: "Vượt qua các kiểm thử của bài tập", icon: FiCheckCircle },
  ] : [];
  const hasWeeklyResults = data?.weeklyProgress.some(day => day.sessions > 0);
  const hasSkills = data && data.completedInterviews > 0 && data.skills.length > 0;

  return <div className="performance-page">
    <header className="performance-page__header">
      <div>
        <Link to="/dashboard" viewTransition className="performance-page__back"><FiArrowLeft size={15} />Về trang tổng quan</Link>
        <h1>Tiến độ luyện tập</h1>
        <p>Theo dõi kết quả CV, phỏng vấn và lập trình từ các bài đã lưu trong tài khoản của bạn.</p>
      </div>
      <Link to="/interviews" viewTransition className="performance-page__button">Luyện phỏng vấn <FiArrowRight size={15} /></Link>
    </header>

    {isLoading && (
      <div role="status" aria-label="Đang tải tiến độ luyện tập" className="motion-fade">
        <span className="lld-sr-only">Đang tải tiến độ luyện tập...</span>
        <section className="performance-page__metrics motion-skeleton-group" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <article className="performance-page__metric" key={idx}>
              <Skeleton width="72%" height={16} />
              <div style={{ marginTop: "0.9rem" }}>
                <Skeleton width={88} height={36} />
              </div>
              <div style={{ marginTop: "0.65rem" }}>
                <Skeleton width="84%" height={14} />
              </div>
            </article>
          ))}
        </section>
        <div className="performance-page__body motion-skeleton-group" aria-hidden="true">
          {[0, 1].map((panel) => (
            <section className="performance-page__panel" key={panel}>
              <div className="performance-page__panel-header">
                <Skeleton variant="rectangular" width={20} height={20} />
                <div style={{ flex: 1 }}>
                  <Skeleton width="54%" height={20} />
                  <div style={{ marginTop: "0.45rem" }}>
                    <Skeleton width="78%" height={14} />
                  </div>
                </div>
              </div>
              <div style={{ display: "grid", gap: "1.1rem" }}>
                {[0, 1, 2, 3].map((row) => (
                  <div key={row}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.45rem" }}>
                      <Skeleton width="42%" height={15} />
                      <Skeleton width={56} height={15} />
                    </div>
                    <Skeleton width="100%" height={8} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    )}
    {error && <div className="performance-page__notice performance-page__notice--error" role="alert"><p>{error}</p>
      <button type="button" className="performance-page__button performance-page__button--outlined" onClick={retry}><FiRefreshCw size={15} />Thử lại</button>
    </div>}

    {data && <div className="motion-content-ready">
      <section className="performance-page__metrics motion-stagger" aria-label="Thống kê luyện tập">
        {metrics.map(({ label, value, unit, note, icon: Icon }) => <article className="performance-page__metric" key={label}>
          <h2><Icon size={18} aria-hidden="true" />{label}</h2>
          <p className="performance-page__metric-value">{value}{unit && <span>{unit}</span>}</p>
          <p className="performance-page__metric-note">{note}</p>
        </article>)}
      </section>

      <div className="performance-page__body">
        <section className="performance-page__panel" aria-labelledby="performance-weekly-heading">
          <header className="performance-page__panel-header"><FiBarChart2 size={20} aria-hidden="true" /><div>
            <h2 id="performance-weekly-heading">Phỏng vấn trong 7 ngày qua</h2>
            <p>Số phiên được chấm và điểm trung bình mỗi ngày.</p>
          </div></header>
          {hasWeeklyResults ? <ul className="performance-page__weekly">
            {data.weeklyProgress.map(day => <li className="performance-page__day" key={day.date}>
              <div className="performance-page__day-heading"><time dateTime={day.date}>{formatDay(day.date)}</time>
                <span>{day.averageScore === null ? "Chưa có điểm" : `${formatScore(day.averageScore)}/100`}</span>
              </div>
              <ScoreBar score={day.averageScore} label={`Điểm phỏng vấn ngày ${formatDay(day.date)}`} />
              <p>{day.sessions} phiên được chấm</p>
            </li>)}
          </ul> : <div className="performance-page__empty"><FiBarChart2 size={30} aria-hidden="true" />
            <h3>Chưa có kết quả trong tuần</h3><p>Hoàn thành và chấm một phiên phỏng vấn để theo dõi tiến độ tại đây.</p>
            <Link to="/interviews" className="performance-page__text-link">Bắt đầu phỏng vấn <FiArrowRight size={14} /></Link>
          </div>}
        </section>

        <section className="performance-page__panel" aria-labelledby="performance-skills-heading">
          <header className="performance-page__panel-header"><FiTrendingUp size={20} aria-hidden="true" /><div>
            <h2 id="performance-skills-heading">Điểm kỹ năng trung bình</h2><p>Tổng hợp từ các phiên phỏng vấn đã được chấm.</p>
          </div></header>
          {hasSkills ? <ul className="performance-page__skills">
            {data.skills.map(skill => <li className="performance-page__skill" key={skill.name}>
              <div className="performance-page__skill-heading"><span>{skill.name}</span>
                <strong>{skill.score === null ? "Chưa có dữ liệu" : `${formatScore(skill.score)}/100`}</strong>
              </div>
              <ScoreBar score={skill.score} label={`Điểm kỹ năng ${skill.name}`} />
            </li>)}
          </ul> : <div className="performance-page__empty"><FiTrendingUp size={30} aria-hidden="true" />
            <h3>Chưa có dữ liệu kỹ năng</h3><p>Kết quả phỏng vấn sẽ giúp bạn nhận biết các kỹ năng cần luyện thêm.</p>
            <Link to="/interviews" className="performance-page__text-link">Luyện phỏng vấn <FiArrowRight size={14} /></Link>
          </div>}
        </section>
      </div>
    </div>}
  </div>;
}
