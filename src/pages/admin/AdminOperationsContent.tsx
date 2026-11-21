import { useEffect, useState } from "react";
import { FiActivity, FiUsers, FiLayers, FiMail, FiClock, FiAlertTriangle, FiRefreshCw, FiCheck, FiX, FiEye, FiUser, FiSend, FiRepeat, FiFilter, FiArrowRight } from "react-icons/fi";
import Pagination from "../../components/ui/Pagination";
import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiError";
import type { PaginatedResponse } from "../../types";
import type { AdminAuditEvent, AdminMailJob } from "../../types/admin.types";
import AdminActionModal from "./AdminActionModal";
import { useAdminDialog } from "./useAdminDialog";
import "./AdminConsole.css";
import "./AdminOperationsPage.css";

const actions: Record<string, string> = {
  USER_ROLE_CHANGED: "Đổi quyền", USER_SUSPENDED: "Khóa tài khoản", USER_REACTIVATED: "Mở khóa tài khoản",
  PROBLEM_CREATED: "Tạo bài tập", PROBLEM_UPDATED: "Sửa bài tập", PROBLEM_ARCHIVED: "Lưu trữ bài tập", PROBLEM_DELETED: "Xóa bài tập", PROBLEM_STATUS_CHANGED: "Đổi trạng thái bài tập",
  QUESTION_CREATED: "Tạo câu hỏi", QUESTION_IMPORTED: "Nhập câu hỏi", QUESTION_UPDATED: "Sửa câu hỏi", QUESTION_ARCHIVED: "Lưu trữ câu hỏi", QUESTION_STATUS_CHANGED: "Đổi trạng thái câu hỏi",
  MAIL_RETRIED: "Gửi lại email",
  USER_AI_ENABLED: "Bật AI cho tài khoản", USER_AI_DISABLED: "Tắt AI cho tài khoản", AI_ENABLED: "Bật AI toàn hệ thống", AI_DISABLED: "Tắt AI toàn hệ thống",
};
const targetNames: Record<string, string> = { USER: "Tài khoản", PROBLEM: "Bài tập", QUESTION: "Câu hỏi", MAIL_JOB: "Email", AI_SYSTEM: "Hệ thống AI" };
const count = (value: number) => value.toLocaleString("vi-VN");
const date = (value: string) => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString("vi-VN") : "—";
function pretty(value: string) {
  if (!value) return "Không có dữ liệu";
  try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
}

function AuditDetail({ event, onClose }: { event: AdminAuditEvent; onClose: () => void }) {
  const { titleId, ...dialog } = useAdminDialog(onClose);
  return <div className="admin-confirm-overlay">
    <div className="admin-confirm admin-operations__detail" {...dialog}>
      <header className="admin-operations__detail-header"><div><span className="admin-operations__eyebrow">{actions[event.action] || event.action}</span><h2 id={titleId}>Chi tiết thay đổi</h2></div>
        <button className="admin-operations__icon-button" aria-label="Đóng chi tiết" onClick={onClose}><FiX size={20} /></button>
      </header>
      <div className="admin-operations__detail-body">
        <dl className="admin-operations__detail-meta">
          <div><dt>Thời gian</dt><dd>{date(event.createdAt)}</dd></div>
          <div><dt>Người thực hiện</dt><dd>Tài khoản #{event.actorId}</dd></div>
          <div><dt>Đối tượng</dt><dd>{targetNames[event.targetType] || event.targetType} · {event.targetId}</dd></div>
          <div><dt>Mã nhật ký</dt><dd>{event.id}</dd></div>
        </dl>
        <div className="admin-operations__comparison">
          <section><h3>Trước thay đổi</h3><pre tabIndex={0}>{pretty(event.beforeState)}</pre></section>
          <section><h3>Sau thay đổi</h3><pre tabIndex={0}>{pretty(event.afterState)}</pre></section>
        </div>
      </div>
      <footer className="admin-operations__detail-footer"><button className="admin-operations__button" onClick={onClose}>Đóng</button></footer>
    </div>
  </div>;
}

export default function AdminOperationsContent({ section: tab }: { section: "audit" | "mail" }) {
  const [page, setPage] = useState(0), [size, setSize] = useState(12), [reload, setReload] = useState(0);
  const [targetType, setTargetType] = useState(""), [action, setAction] = useState("");
  const [retry, setRetry] = useState<AdminMailJob | null>(null), [detail, setDetail] = useState<AdminAuditEvent | null>(null);
  const [notice, setNotice] = useState("");
  const key = JSON.stringify([tab, page, size, targetType, action, reload]);
  const [loaded, setLoaded] = useState<{ key: string; audit?: PaginatedResponse<AdminAuditEvent>; mail?: PaginatedResponse<AdminMailJob>; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const result = tab === "audit"
          ? await adminService.getAudit(page, size, { ...(targetType ? { targetType } : {}), ...(action ? { action } : {}) }, controller.signal)
          : await adminService.getMailJobs(page, size, controller.signal);
        if (controller.signal.aborted) return;
        const lastPage = Math.max(0, result.totalPages - 1);
        if (page > lastPage) { setPage(lastPage); return; }
        setLoaded(tab === "audit" ? { key, audit: result as PaginatedResponse<AdminAuditEvent> } : { key, mail: result as PaginatedResponse<AdminMailJob> });
      } catch (error) {
        if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được dữ liệu quản trị.") });
      }
    };
    void load();
    return () => controller.abort();
  }, [tab, page, size, key, targetType, action]);
  const refresh = () => setReload(value => value + 1);
  const clearFilters = () => { setTargetType(""); setAction(""); setPage(0); };
  const paginated = current?.audit || current?.mail;
  const auditRows = current?.audit?.content ?? [], mailRows = current?.mail?.content ?? [];
  const filtered = !!(targetType || action);
  const title = tab === "audit" ? "Nhật ký hoạt động" : "Hàng đợi email";
  const Icon = tab === "audit" ? FiActivity : FiMail;
  const metrics = tab === "audit" ? [
    { label: "Thao tác khớp bộ lọc", value: paginated?.totalElements ?? 0, note: "", icon: FiActivity },
    { label: "Thay đổi tài khoản", value: auditRows.filter(event => event.targetType === "USER").length, note: "Trong trang hiện tại", icon: FiUsers },
    { label: "Thay đổi nội dung", value: auditRows.filter(event => ["PROBLEM", "QUESTION"].includes(event.targetType)).length, note: "Trong trang hiện tại", icon: FiLayers },
    { label: "Thao tác email", value: auditRows.filter(event => event.targetType === "MAIL_JOB").length, note: "Trong trang hiện tại", icon: FiMail },
  ] : [
    { label: "Email trong hàng đợi", value: paginated?.totalElements ?? 0, note: "", icon: FiMail },
    { label: "Đang chờ gửi", value: mailRows.filter(job => !job.failed).length, note: "Trong trang hiện tại", icon: FiClock },
    { label: "Gửi thất bại", value: mailRows.filter(job => job.failed).length, note: "Trong trang hiện tại", icon: FiAlertTriangle },
    { label: "Lượt thử gửi", value: mailRows.reduce((total, job) => total + job.attempts, 0), note: "Tổng lượt thử trong trang hiện tại", icon: FiRepeat },
  ];

  return <div className="admin-operations">
    <header className="admin-operations__header"><h1>{title}</h1><button className="admin-operations__button" disabled={!current} onClick={refresh}><FiRefreshCw size={14} />Làm mới dữ liệu</button></header>
    <section className="admin-operations__metrics" aria-label={tab === "audit" ? "Thống kê nhật ký" : "Thống kê hàng đợi email"} aria-busy={!current}>
      {metrics.map(({ label, value, note, icon: MetricIcon }) => <article key={label}><div><span>{label}</span><MetricIcon size={18} aria-hidden="true" /></div><strong>{paginated ? count(value) : "—"}</strong>{note && <p>{note}</p>}</article>)}
    </section>
    {notice && <div className="admin-operations__notice" role="status"><FiCheck size={17} /><span>{notice}</span><button className="admin-operations__icon-button" aria-label="Đóng thông báo" onClick={() => setNotice("")}><FiX size={15} /></button></div>}
    <section className="admin-operations__panel" aria-labelledby="operations-list-title">
      <div className="admin-operations__panel-heading"><div><h2 id="operations-list-title">{tab === "audit" ? "Lịch sử thao tác quản trị" : "Danh sách email"}</h2><p>{paginated ? count(paginated.totalElements) + (tab === "audit" ? " thao tác khớp bộ lọc" : " email đang chờ hoặc thất bại") : current?.error ? "Chưa tải được dữ liệu" : "Đang cập nhật danh sách…"}</p></div><Icon size={22} aria-hidden="true" /></div>
      {tab === "audit" ? <div className="admin-operations__filters">
        <div className="admin-operations__filter-field"><label htmlFor="operations-target-type">Loại đối tượng</label><select id="operations-target-type" value={targetType} onChange={event => { setTargetType(event.target.value); setPage(0); }}><option value="">Tất cả đối tượng</option>{Object.entries(targetNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        <div className="admin-operations__filter-field"><label htmlFor="operations-action">Thao tác</label><select id="operations-action" value={action} onChange={event => { setAction(event.target.value); setPage(0); }}><option value="">Tất cả thao tác</option>{Object.entries(actions).filter(([value]) => value !== "USER_ROLE_CHANGED").map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        {filtered && <button className="admin-operations__text-button" onClick={clearFilters}><FiX size={13} />Xóa bộ lọc</button>}
      </div> : <div className="admin-operations__mail-note"><FiSend size={16} /><p>Email gửi thành công được gỡ khỏi hàng đợi. Gửi lại chỉ áp dụng cho thư đã thất bại và vẫn tuân thủ thời gian chờ, giới hạn OTP.</p></div>}
      {!current ? <div className="admin-operations__state" role="status"><FiRefreshCw size={24} className="admin-operations__spin" /><p>Đang tải dữ liệu…</p></div> : current.error ?
        <div className="admin-operations__state admin-operations__state--error" role="alert"><FiAlertTriangle size={30} /><h3>{tab === "audit" ? "Chưa tải được nhật ký" : "Chưa tải được hàng đợi email"}</h3><p>{current.error}</p><button className="admin-operations__button" onClick={refresh}><FiRefreshCw size={14} />Thử lại</button></div> : paginated?.content.length === 0 ?
        <div className="admin-operations__state"><Icon size={30} /><h3>{tab === "audit" ? "Chưa có thao tác quản trị phù hợp." : "Không có email đang chờ hoặc thất bại."}</h3><p>{tab === "audit" ? filtered ? "Thử bộ lọc khác để xem lại các thao tác đã ghi nhận." : "Các thao tác quản trị sẽ xuất hiện tại đây khi được ghi nhận." : "Thư gửi thành công được tự động gỡ khỏi danh sách này."}</p>{tab === "audit" && filtered && <button className="admin-operations__button" onClick={clearFilters}><FiFilter size={14} />Xem tất cả thao tác</button>}</div> :
        <div className={"admin-operations__table-wrap admin-operations__table-wrap--" + tab} role="region" aria-label={tab === "audit" ? "Bảng nhật ký hoạt động" : "Bảng hàng đợi email"} tabIndex={0}>
          {tab === "audit" ? <table><thead><tr><th scope="col">Thời gian</th><th scope="col">Người thực hiện</th><th scope="col">Thao tác</th><th scope="col">Đối tượng</th><th scope="col">Thay đổi</th></tr></thead><tbody>{auditRows.map(event => <tr key={event.id}>
            <td><time dateTime={event.createdAt}>{date(event.createdAt)}</time></td>
            <td><span className="admin-operations__actor"><FiUser size={12} />Tài khoản #{event.actorId}</span></td>
            <td><strong className="admin-operations__action-name">{actions[event.action] || event.action}</strong></td>
            <td><span className="admin-operations__tag">{targetNames[event.targetType] || event.targetType}</span><small className="admin-operations__target-id">{event.targetId}</small></td>
            <td><button className="admin-operations__text-button" onClick={() => setDetail(event)}><FiEye size={14} />Xem trước / sau<FiArrowRight size={11} /></button></td>
          </tr>)}</tbody></table> : <table><thead><tr><th scope="col">Người nhận</th><th scope="col">Mục đích</th><th scope="col">Trạng thái</th><th scope="col">Số lần thử</th><th scope="col">Lịch thử tiếp theo</th><th scope="col">Thao tác</th></tr></thead><tbody>{mailRows.map(job => <tr key={job.id}>
            <td><span className="admin-operations__job-id">#{job.id}</span><strong className="admin-operations__recipient">{job.email}</strong></td>
            <td><span className="admin-operations__purpose">{job.purpose === "RESET_PASSWORD" ? "Đặt lại mật khẩu" : job.purpose === "VERIFY_EMAIL" ? "Xác minh email" : job.purpose}</span></td>
            <td><span className={"admin-operations__tag admin-operations__tag--" + (job.failed ? "failed" : "pending")}>{job.failed ? <FiAlertTriangle size={11} /> : <FiClock size={11} />}{job.failed ? "Thất bại" : "Đang chờ"}</span>{job.lastFailure && <small className="admin-operations__failure">{job.lastFailure === "SMTP_AUTHENTICATION_FAILED" ? "Máy chủ email từ chối xác thực" : "Chưa gửi được tới máy chủ email"}</small>}</td>
            <td><span className="admin-operations__attempts">{count(job.attempts)}</span></td>
            <td><time dateTime={job.nextAttemptAt}>{date(job.nextAttemptAt)}</time></td>
            <td><button className="admin-operations__button admin-operations__button--compact" disabled={!job.failed} onClick={() => setRetry(job)}><FiRepeat size={12} />Gửi lại</button></td>
          </tr>)}</tbody></table>}
        </div>}
      {paginated && <div className="admin-operations__pagination"><Pagination page={page} pageSize={size} totalElements={paginated.totalElements} totalPages={paginated.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} /></div>}
    </section>
    {detail && <AuditDetail event={detail} onClose={() => setDetail(null)} />}
    {retry && <AdminActionModal title="Xác nhận gửi lại email" description={`Gửi lại thư tới ${retry.email}. Mã OTP mới chỉ được tạo khi gửi thành công; giới hạn thử sai và thời gian chờ vẫn được giữ.`} confirmLabel="Đưa vào hàng đợi" onClose={() => setRetry(null)} onConfirm={async confirmation => {
      await adminService.retryMail(retry.id, confirmation); setRetry(null); setNotice("Đã đưa thư vào hàng đợi gửi lại."); refresh();
    }} />}
  </div>;
}
