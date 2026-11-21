import { useEffect, useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FiActivity, FiArrowDownRight, FiArrowRight, FiArrowUpRight, FiBarChart2, FiBookOpen, FiCheck, FiCode, FiCpu, FiFileText, FiGrid, FiMail, FiMessageSquare, FiMinus, FiRefreshCw, FiServer, FiUsers } from "react-icons/fi";
import { ROUTES } from "../../constants";
import adminService from "../../services/adminService";
import type { AdminActivityTotals, AdminAnalytics, AdminContentStatistics, AdminOverview, AdminServices } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";
import "./AdminOverviewPage.css";

const number = (value: number) => value.toLocaleString("vi-VN");
const date = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}`;
const percentage = (value: number, total: number) => total > 0 ? Math.round(value / total * 100) : 0;
const series = [
  { key: "cvEvaluations", name: "Đánh giá CV", color: "var(--color-secondary)" },
  { key: "interviews", name: "Phỏng vấn", color: "var(--color-tertiary)" },
  { key: "submissions", name: "Chạy / nộp code", color: "var(--color-primary)" },
] as const;
const contentStates = [
  { key: "published", label: "Đã xuất bản", className: "published" },
  { key: "draft", label: "Bản nháp", className: "draft" },
  { key: "archived", label: "Lưu trữ", className: "archived" },
] as const;

function Change({ current, previous }: { current: number; previous: number }) {
  const delta = current - previous;
  const Icon = delta > 0 ? FiArrowUpRight : delta < 0 ? FiArrowDownRight : FiMinus;
  const label = previous > 0 ? `${delta > 0 ? "+" : ""}${(delta / previous * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%` : current > 0 ? "Mới trong kỳ" : "Không đổi";
  return <span className={`admin-overview__change ${delta > 0 ? "admin-overview__change--up" : delta < 0 ? "admin-overview__change--down" : ""}`}><Icon size={13} aria-hidden="true" />{label}<span>so với kỳ trước</span></span>;
}

function ContentRow({ title, data, to, icon: Icon }: { title: string; data: AdminContentStatistics; to: string; icon: typeof FiCode }) {
  const total = data.published + data.draft + data.archived;
  return <div className="admin-overview__content-row">
    <div className="admin-overview__content-heading"><Link to={to}><Icon size={17} aria-hidden="true" />{title}<FiArrowRight size={14} aria-hidden="true" /></Link><span><strong>{number(total)}</strong> nội dung</span></div>
    <div className="admin-overview__stack" role="img" aria-label={`${title}: ${contentStates.map(state => `${number(data[state.key])} ${state.label.toLowerCase()}`).join(", ")}`}>
      {contentStates.map(state => <span key={state.key} className={`admin-overview__segment admin-overview__segment--${state.className}`} style={{ width: `${total ? data[state.key] / total * 100 : 0}%` }} />)}
    </div>
    <dl className="admin-overview__content-numbers">{contentStates.map(state => <div key={state.key}><dt><i className={`admin-overview__dot admin-overview__dot--${state.className}`} />{state.label}</dt><dd>{number(data[state.key])}</dd></div>)}</dl>
    {total === 0 && <p className="admin-overview__hint">Chưa có nội dung trong nhóm này.</p>}
  </div>;
}

function Loading({ children }: { children: ReactNode }) { return <div className="admin-overview__loading" role="status"><FiRefreshCw size={17} aria-hidden="true" />{children}</div>; }
function Failure({ message, retry }: { message: string; retry: () => void }) { return <div className="admin-overview__error" role="alert"><p>{message}</p><button className="admin-overview__button" onClick={retry}>Thử lại <FiRefreshCw size={14} /></button></div>; }

export default function AdminOverviewPage() {
  const [days, setDays] = useState(30), [revision, setRevision] = useState(0), [showTable, setShowTable] = useState(false);
  const [overview, setOverview] = useState<{ revision: number; data?: AdminOverview; error?: string }>();
  const [services, setServices] = useState<{ revision: number; data?: AdminServices; error?: string }>();
  const key = `${days}:${revision}`;
  const [analytics, setAnalytics] = useState<{ key: string; data?: AdminAnalytics; error?: string }>();
  const summary = overview?.revision === revision ? overview : undefined;
  const health = services?.revision === revision ? services : undefined;
  const report = analytics?.key === key ? analytics : undefined;
  const data = report?.data, totals = summary?.data;
  const chartId = useId();
  const refresh = () => setRevision(value => value + 1);
  useEffect(() => {
    const controller = new AbortController();
    void adminService.getOverview(controller.signal).then(data => { if (!controller.signal.aborted) setOverview({ revision, data }); })
      .catch(error => { if (!controller.signal.aborted) setOverview({ revision, error: getApiErrorMessage(error, "Không tải được thống kê tổng quan.") }); });
    void adminService.getServices(controller.signal).then(data => { if (!controller.signal.aborted) setServices({ revision, data }); })
      .catch(error => { if (!controller.signal.aborted) setServices({ revision, error: getApiErrorMessage(error, "Chưa kiểm tra được trạng thái dịch vụ.") }); });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    const controller = new AbortController();
    void adminService.getAnalytics(days, controller.signal).then(data => { if (!controller.signal.aborted) setAnalytics({ key, data }); })
      .catch(error => { if (!controller.signal.aborted) setAnalytics({ key, error: getApiErrorMessage(error, "Không tải được dữ liệu biểu đồ.") }); });
    return () => controller.abort();
  }, [days, key]);

  const period = data?.activity.reduce<AdminActivityTotals>((total, day) => ({ newUsers: total.newUsers + day.newUsers, cvEvaluations: total.cvEvaluations + day.cvEvaluations, interviews: total.interviews + day.interviews, submissions: total.submissions + day.submissions }), { newUsers: 0, cvEvaluations: 0, interviews: 0, submissions: 0 });
  const metrics = totals ? [
    { label: "Tổng tài khoản", value: totals.users.total, key: "newUsers", note: "tài khoản mới", icon: FiUsers },
    { label: "CV đã đánh giá", value: totals.cvEvaluations, key: "cvEvaluations", note: "lượt đánh giá", icon: FiFileText },
    { label: "Phiên phỏng vấn", value: totals.interviews, key: "interviews", note: "phiên được tạo", icon: FiMessageSquare },
    { label: "Lượt chạy / nộp code", value: totals.submissions, key: "submissions", note: "lượt thực thi", icon: FiCode },
  ] as const : [];
  const interviewTotal = data ? data.interviews.completed + data.interviews.inProgress + data.interviews.abandoned : 0;
  const completion = data ? percentage(data.interviews.completed, interviewTotal) : 0;
  const activityTotal = period ? period.cvEvaluations + period.interviews + period.submissions : 0;

  return <div className="admin-overview">
    <header className="admin-overview__header"><div><h1>Tổng quan quản trị</h1></div>
      <button className="admin-overview__button" disabled={!summary || !report || !health} onClick={refresh}><FiRefreshCw size={15} aria-hidden="true" />Làm mới dữ liệu</button>
    </header>
    <div className="admin-overview__toolbar"><div><span className="admin-overview__live-dot" />Dữ liệu toàn hệ thống{data && <span className="admin-overview__updated">Cập nhật {new Date(data.generatedAt).toLocaleString("vi-VN", { timeZone: data.timezone, hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })} · UTC+7</span>}</div>
      <div className="admin-overview__period" role="group" aria-label="Khoảng thống kê">{[7, 30, 90].map(value => <button key={value} aria-pressed={days === value} onClick={() => setDays(value)}>{value} ngày</button>)}</div>
    </div>
    {!summary && <Loading>Đang tải thống kê tổng quan…</Loading>}
    {summary?.error && <Failure message={summary.error} retry={refresh} />}
    {totals && <section className="admin-overview__metrics" aria-label="Chỉ số tổng quan">{metrics.map(({ label, value, key, note, icon: Icon }, index) => <article className="admin-overview__metric" key={key}>
      <div className="admin-overview__metric-top"><span>{label}</span><Icon size={19} aria-hidden="true" /></div><strong className="admin-overview__metric-value">{number(value)}</strong>
      <div className="admin-overview__metric-period">{period ? <><b>+{number(period[key])}</b> {note} / {days} ngày</> : "Tổng từ trước đến nay"}</div>
      {data && period && <Change current={period[key]} previous={data.previousPeriod[key]} />}<span className="admin-overview__metric-index">0{index + 1}</span>
    </article>)}</section>}

    {!report && <Loading>Đang tổng hợp biểu đồ {days} ngày…</Loading>}
    {report?.error && <Failure message={report.error} retry={refresh} />}
    <div className="admin-overview__grid">
      <section className="admin-overview__panel admin-overview__activity" aria-labelledby="admin-activity-title"><header className="admin-overview__panel-header"><div><span className="admin-overview__eyebrow">NHỊP HOẠT ĐỘNG</span><h2 id="admin-activity-title">Hoạt động luyện tập</h2></div>
        <button className="admin-overview__view" onClick={() => setShowTable(value => !value)} aria-pressed={showTable}>{showTable ? <FiBarChart2 size={16} /> : <FiGrid size={16} />}{showTable ? "Biểu đồ" : "Dạng bảng"}</button></header>
        {data && period ? <><div className="admin-overview__activity-summary"><strong>{number(activityTotal)}</strong><span>lượt trong {days} ngày <small>{date(data.startDate)} — {date(data.endDate)}</small></span></div>
          <ul className="admin-overview__legend">{series.map(item => <li key={item.key}><i style={{ background: item.color }} />{item.name}<b>{number(period[item.key])}</b></li>)}</ul>
          {activityTotal === 0 ? <div className="admin-overview__empty"><FiActivity size={32} /><strong>Chưa có hoạt động trong khoảng này</strong><p>Biểu đồ sẽ xuất hiện khi có lượt đánh giá CV, phỏng vấn hoặc chạy code.</p></div> : showTable ?
            <div className="admin-overview__table"><table><caption>Số lượt luyện tập theo ngày, UTC+7</caption><thead><tr><th>Ngày</th>{series.map(item => <th key={item.key}>{item.name}</th>)}</tr></thead><tbody>{data.activity.map(day => <tr key={day.date}><td>{date(day.date)}</td>{series.map(item => <td key={item.key}>{number(day[item.key])}</td>)}</tr>)}</tbody></table></div> :
            <div className="admin-overview__chart" role="img" aria-label={`Biểu đồ hoạt động ${days} ngày; ${number(period.cvEvaluations)} lượt đánh giá CV, ${number(period.interviews)} phiên phỏng vấn, ${number(period.submissions)} lượt chạy hoặc nộp code. Có thể chuyển sang dạng bảng để xem từng ngày.`}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}><AreaChart data={data.activity} margin={{ top: 20, right: 16, bottom: 8, left: -12 }} accessibilityLayer>
                <defs>{series.map((item, index) => <linearGradient key={item.key} id={`${chartId}-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={item.color} stopOpacity={0.15} /><stop offset="100%" stopColor={item.color} stopOpacity={0.01} /></linearGradient>)}</defs>
                <CartesianGrid stroke="var(--color-neutral-200)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="date" tickFormatter={date} minTickGap={40} axisLine={false} tickLine={false} tickMargin={12} tick={{ fontSize: 16, fill: "var(--color-neutral)", fontFamily: "var(--font-body)" }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 16, fill: "var(--color-neutral)", fontFamily: "var(--font-body)" }} />
                <Tooltip labelFormatter={value => date(String(value))} formatter={value => number(Number(value))} contentStyle={{ background: "#fffdf8", border: "1px solid var(--color-primary)", font: "16px var(--font-body)", borderRadius: 0 }} />
                {series.map((item, index) => <Area key={item.key} type="monotone" dataKey={item.key} name={item.name} stroke={item.color} strokeWidth={2} fill={`url(#${chartId}-${index})`} isAnimationActive={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fffdf8" }} />)}
              </AreaChart></ResponsiveContainer>
            </div>}
        </> : <p className="admin-overview__placeholder">{report?.error ? "Chưa tải được số liệu biểu đồ." : "Đang chuẩn bị dữ liệu…"}</p>}
      </section>

      <section className="admin-overview__panel" aria-labelledby="admin-accounts-title"><header className="admin-overview__panel-header"><div><span className="admin-overview__eyebrow">CỘNG ĐỒNG</span><h2 id="admin-accounts-title">Tình trạng tài khoản</h2></div><FiUsers size={19} /></header>
        {totals ? <><div className="admin-overview__ring" role="img" aria-label={`${number(totals.users.active)} tài khoản hoạt động, ${number(totals.users.suspended)} tài khoản bị khóa`} style={{ background: totals.users.total ? `conic-gradient(var(--color-tertiary) 0% ${percentage(totals.users.active, totals.users.total)}%, var(--color-neutral-200) ${percentage(totals.users.active, totals.users.total)}% 100%)` : "var(--color-neutral-200)" }}>
          <div><strong>{totals.users.total ? `${percentage(totals.users.active, totals.users.total)}%` : "—"}</strong><span>đang hoạt động</span></div></div>
          <dl className="admin-overview__account-counts"><div><dt><i className="admin-overview__dot admin-overview__dot--published" />Đang hoạt động</dt><dd>{number(totals.users.active)}</dd></div><div><dt><i className="admin-overview__dot admin-overview__dot--archived" />Đang bị khóa</dt><dd>{number(totals.users.suspended)}</dd></div></dl>
          <div className="admin-overview__verification"><div><span>Email đã xác minh</span><strong>{number(totals.users.verified)} / {number(totals.users.total)}</strong></div><progress aria-label="Tỷ lệ tài khoản đã xác minh email" value={totals.users.verified} max={Math.max(1, totals.users.total)} /><p>{number(totals.users.awaitingVerification)} tài khoản đang chờ xác minh</p></div>
          <Link className="admin-overview__link" to={ROUTES.ADMIN_USERS}>Quản lý người dùng <FiArrowRight size={14} /></Link>
        </> : <p className="admin-overview__placeholder">{summary?.error ? "Chưa tải được dữ liệu tài khoản." : "Đang tải tài khoản…"}</p>}
      </section>

      <section className="admin-overview__panel" aria-labelledby="admin-content-title"><header className="admin-overview__panel-header"><div><span className="admin-overview__eyebrow">KHO NỘI DUNG</span><h2 id="admin-content-title">Sẵn sàng cho buổi luyện tập</h2></div><FiBookOpen size={19} /></header>
        {data ? <><ContentRow title="Ngân hàng câu hỏi" data={data.questions} to={ROUTES.ADMIN_QUESTIONS} icon={FiBookOpen} /><ContentRow title="Bài tập lập trình" data={data.problems} to={ROUTES.ADMIN_PROBLEMS} icon={FiCode} /></> : <p className="admin-overview__placeholder">{report?.error ? "Chưa tải được phân bố nội dung." : "Đang tổng hợp nội dung…"}</p>}
      </section>
      <section className="admin-overview__panel admin-overview__interviews" aria-labelledby="admin-interviews-title"><header className="admin-overview__panel-header"><div><span className="admin-overview__eyebrow">PHỎNG VẤN</span><h2 id="admin-interviews-title">Từ luyện tập đến hoàn thành</h2></div></header>
        {data ? <><div className="admin-overview__completion"><strong>{interviewTotal ? `${completion}%` : "—"}</strong><FiCheck size={25} /><p>phiên đã hoàn thành <span>{number(data.interviews.completed)} / {number(interviewTotal)} phiên từ trước đến nay</span></p></div>
          <progress value={data.interviews.completed} max={Math.max(1, interviewTotal)} aria-label="Tỷ lệ phiên phỏng vấn đã hoàn thành" />
          <dl className="admin-overview__account-counts"><div><dt>Chưa kết thúc</dt><dd>{number(data.interviews.inProgress)}</dd></div><div><dt>Đã dừng</dt><dd>{number(data.interviews.abandoned)}</dd></div></dl>
          <div className="admin-overview__modes"><span><FiMessageSquare size={13} />Chat <b>{number(data.interviews.chat)}</b></span><span><FiActivity size={13} />Voice <b>{number(data.interviews.voice)}</b></span></div>
          {interviewTotal > data.interviews.chat + data.interviews.voice && <p className="admin-overview__hint">{number(interviewTotal - data.interviews.chat - data.interviews.voice)} phiên chưa phân loại hình thức.</p>}
        </> : <p className="admin-overview__placeholder">{report?.error ? "Chưa tải được dữ liệu phỏng vấn." : "Đang tổng hợp phiên phỏng vấn…"}</p>}
      </section>
    </div>

    <section className="admin-overview__services" aria-labelledby="admin-services-title"><div className="admin-overview__section-heading"><div><span className="admin-overview__eyebrow">VẬN HÀNH</span><h2 id="admin-services-title">Các dịch vụ kết nối</h2></div><span className="admin-overview__hint">Trạng thái kết nối tại lần kiểm tra gần nhất</span></div>
      {health?.error && <p role="alert" className="admin-overview__service-error">{health.error}</p>}
      <div className="admin-overview__service-grid">
        <div className="admin-overview__service"><FiCpu size={21} /><div><h3>Dịch vụ AI</h3><p>{health?.data?.ai.reachable ? health.data.ai.model || "Đã kết nối" : health?.data ? "Chưa kết nối" : health?.error ? "Chưa kiểm tra được" : "Đang kiểm tra…"}</p></div><span className={`admin-overview__status ${health?.data?.ai.reachable ? "admin-overview__status--good" : ""}`}>{health?.data ? health.data.ai.reachable ? "Đã kết nối" : "Cần kiểm tra" : "—"}</span><Link to={ROUTES.ADMIN_AI}>Quản lý AI <FiArrowRight size={13} /></Link></div>
        <div className="admin-overview__service"><FiServer size={21} /><div><h3>Thực thi mã nguồn</h3><p>Judge0 · {health?.data ? health.data.judgeReachable ? "Đã kết nối" : "Chưa kết nối" : health?.error ? "Chưa kiểm tra được" : "Đang kiểm tra…"}</p></div><span className={`admin-overview__status ${health?.data?.judgeReachable ? "admin-overview__status--good" : ""}`}>{health?.data ? health.data.judgeReachable ? "Đã kết nối" : "Cần kiểm tra" : "—"}</span><Link to={ROUTES.ADMIN_PROBLEMS}>Quản lý bài tập <FiArrowRight size={13} /></Link></div>
        <div className="admin-overview__service"><FiMail size={21} /><div><h3>Gửi email</h3><p>{totals ? `${number(totals.mailPending)} đang chờ · ${number(totals.mailFailed)} thất bại` : "Chưa có số liệu hàng đợi"}</p></div><span className={`admin-overview__status ${totals?.mailConfigured && totals.mailFailed === 0 ? "admin-overview__status--good" : ""}`}>{totals ? totals.mailConfigured ? totals.mailFailed > 0 ? "Có thư lỗi" : "Đã cấu hình" : "Chưa cấu hình" : "—"}</span><Link to={ROUTES.ADMIN_MAIL_JOBS}>Xem hàng đợi <FiArrowRight size={13} /></Link></div>
      </div>
    </section>
  </div>;
}
