import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ROUTES } from "../../constants";
import Pagination from "../../components/ui/Pagination";
import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiError";
import type { PaginatedResponse } from "../../types";
import type { AdminOverview, AdminAuditEvent, AdminMailJob, AdminServices } from "../../types/admin.types";
import AdminActionModal from "./AdminActionModal";
import "./AdminConsole.css";

const actions: Record<string, string> = { USER_ROLE_CHANGED: "Đổi quyền", USER_SUSPENDED: "Khóa tài khoản", USER_REACTIVATED: "Mở khóa tài khoản", PROBLEM_CREATED: "Tạo bài code", PROBLEM_UPDATED: "Sửa bài code", PROBLEM_ARCHIVED: "Lưu trữ bài code", PROBLEM_STATUS_CHANGED: "Đổi trạng thái bài code", QUESTION_CREATED: "Tạo câu hỏi", QUESTION_IMPORTED: "Nhập câu hỏi", QUESTION_UPDATED: "Sửa câu hỏi", QUESTION_ARCHIVED: "Lưu trữ câu hỏi", QUESTION_STATUS_CHANGED: "Đổi trạng thái câu hỏi", MAIL_RETRIED: "Gửi lại email" };
const date = (value: string) => new Date(value).toLocaleString("vi-VN");
function pretty(value: string) { try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; } }

type Section = "overview" | "audit" | "mail";
const sections = {
  overview: { title: "Tổng quan quản trị", description: "Thống kê dữ liệu và trạng thái dịch vụ của hệ thống." },
  audit: { title: "Nhật ký hoạt động", description: "Theo dõi thao tác quản trị và các thay đổi dữ liệu." },
  mail: { title: "Hàng đợi email", description: "Theo dõi email đang chờ, email thất bại và gửi lại." },
};

export default function AdminOperationsPage({ section = "overview" }: { section?: Section }) {
  const [params] = useSearchParams();
  if (section === "overview") {
    if (params.get("tab") === "audit") return <Navigate to={ROUTES.ADMIN_AUDIT} replace />;
    if (params.get("tab") === "mail") return <Navigate to={ROUTES.ADMIN_MAIL_JOBS} replace />;
  }
  return <AdminOperationsContent key={section} section={section} />;
}

function AdminOperationsContent({ section: tab }: { section: Section }) {
  const [page, setPage] = useState(0); const [size, setSize] = useState(12); const [reload, setReload] = useState(0);
  const [targetType, setTargetType] = useState("");
  const [retry, setRetry] = useState<AdminMailJob | null>(null); const [notice, setNotice] = useState("");
  const key = `${tab}:${page}:${size}:${targetType}:${reload}`;
  const [loaded, setLoaded] = useState<{ key: string; overview?: AdminOverview; audit?: PaginatedResponse<AdminAuditEvent>; mail?: PaginatedResponse<AdminMailJob>; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  const [services, setServices] = useState<AdminServices>();
  const [servicesError, setServicesError] = useState("");
  useEffect(() => {
    if (tab !== "overview") return;
    const controller = new AbortController();
    void adminService.getServices(controller.signal).then(data => { if (!controller.signal.aborted) { setServices(data); setServicesError(""); } })
      .catch(error => { if (!controller.signal.aborted) setServicesError(getApiErrorMessage(error, "Chưa kiểm tra được dịch vụ.")); });
    return () => controller.abort();
  }, [tab, reload]);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        if (tab === "overview") { const overview = await adminService.getOverview(controller.signal); if (!controller.signal.aborted) setLoaded({ key, overview }); }
        else {
          const result = tab === "audit" ? await adminService.getAudit(page, size, { ...(targetType ? { targetType } : {}) }, controller.signal) : await adminService.getMailJobs(page, size, controller.signal);
          if (controller.signal.aborted) return;
          if (page > Math.max(0, result.totalPages - 1)) { setPage(Math.max(0, result.totalPages - 1)); return; }
          setLoaded(tab === "audit" ? { key, audit: result as PaginatedResponse<AdminAuditEvent> } : { key, mail: result as PaginatedResponse<AdminMailJob> });
        }
      } catch (error) { if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được dữ liệu quản trị.") }); }
    };
    void load(); return () => controller.abort();
  }, [tab, page, size, key, targetType]);
  const overview = current?.overview;
  const paginated = current?.audit || current?.mail;
  return <div className="admin-console"><header className="admin-console__header"><div><h1>{sections[tab].title}</h1><p>{sections[tab].description}</p></div><button className="admin-button" onClick={() => setReload(value => value + 1)}>Tải lại</button></header>
    {notice && <p className="admin-console__notice" role="status">{notice}</p>}
    {!current && <p role="status">Đang tải dữ liệu…</p>}
    {current?.error && <div className="admin-console__notice admin-console__notice--error" role="alert">{current.error}<button className="admin-button" onClick={() => setReload(value => value + 1)}>Thử lại</button></div>}
    {overview && <><div className="admin-console__stats">{([
      ["Tổng tài khoản", overview.users.total], ["Tài khoản hoạt động", overview.users.active], ["Tài khoản bị khóa", overview.users.suspended], ["CV đã đánh giá", overview.cvEvaluations], ["Phiên phỏng vấn", overview.interviews], ["Lượt chạy / nộp code", overview.submissions], ["Bài code (mọi trạng thái)", overview.problems], ["Câu hỏi (mọi trạng thái)", overview.questions], ["Email đang chờ", overview.mailPending], ["Email thất bại", overview.mailFailed],
    ] as const).map(([label, value]) => <div className="admin-console__stat" key={label}><strong>{value.toLocaleString("vi-VN")}</strong><span>{label}</span></div>)}</div>
      <p className="admin-console__notice">{overview.mailConfigured ? "Đã có cấu hình gửi email. Xem hàng đợi để kiểm tra kết quả gửi thực tế." : "Chưa đủ cấu hình gửi email. Chức năng OTP cần được cấu hình trước khi mở đăng ký."}</p>
      <div className="admin-console__actions"><Link className="admin-button" to="/admin/users">Quản lý người dùng</Link><Link className="admin-button" to="/admin/problems">Quản lý bài code</Link><Link className="admin-button" to="/admin/questions">Quản lý câu hỏi</Link></div>
      <p className="admin-console__notice">Kho câu hỏi và kho tri thức AI được quản lý riêng. Thay đổi câu hỏi không tự huấn luyện lại model hoặc cập nhật kho vector.</p>
      {servicesError && <p role="alert" className="admin-console__notice admin-console__notice--error">{servicesError}</p>}
      {services && <section className="admin-console__notice"><h2>Trạng thái dịch vụ</h2><p>AI: {services.ai.reachable ? "Đã kết nối" : "Chưa kết nối"} · Judge0: {services.judgeReachable ? "Đã kết nối" : "Chưa kết nối"}</p>{services.ai.reachable && <p>Model: {services.ai.model || "Chưa xác định"} · {services.ai.provider === "local" ? "Chạy local" : services.ai.provider === "cloud" ? "Qua API" : "Chưa xác định provider"} · Embedding: {services.ai.embeddingLoaded ? "Đã nạp" : "Chưa nạp"}</p>}<p>Kiểm tra này xác nhận kết nối dịch vụ; cần chạy một lượt thử trên staging để xác nhận model xử lý thành công.</p></section>}
    </>}
    {tab === "audit" && <div className="admin-console__filters"><label>Loại đối tượng<select value={targetType} onChange={event => { setTargetType(event.target.value); setPage(0); }}><option value="">Tất cả</option><option value="USER">Tài khoản</option><option value="PROBLEM">Bài code</option><option value="QUESTION">Câu hỏi</option><option value="MAIL_JOB">Email</option></select></label></div>}
    {current?.audit && <>{current.audit.content.length === 0 ? <p className="admin-console__notice">Chưa có thao tác quản trị phù hợp.</p> : <div className="admin-console__table"><table><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Thao tác / đối tượng</th><th>Thay đổi</th></tr></thead><tbody>{current.audit.content.map(event => <tr key={event.id}><td>{date(event.createdAt)}</td><td>Tài khoản #{event.actorId}</td><td>{actions[event.action] || event.action}<small>{event.targetType} · {event.targetId}</small></td><td><details><summary>Xem trước / sau</summary><strong>Trước</strong><pre>{pretty(event.beforeState)}</pre><strong>Sau</strong><pre>{pretty(event.afterState)}</pre></details></td></tr>)}</tbody></table></div>}</>}
    {current?.mail && <><p>Email gửi thành công được gỡ khỏi hàng đợi. Gửi lại chỉ áp dụng cho thư đã thất bại và vẫn tuân thủ thời gian chờ, giới hạn OTP.</p>{current.mail.content.length === 0 ? <p className="admin-console__notice">Không có email đang chờ hoặc thất bại.</p> : <div className="admin-console__table"><table><thead><tr><th>Người nhận</th><th>Mục đích</th><th>Trạng thái</th><th>Số lần thử</th><th>Thao tác</th></tr></thead><tbody>{current.mail.content.map(job => <tr key={job.id}><td>{job.email}</td><td>{job.purpose === "RESET_PASSWORD" ? "Đặt lại mật khẩu" : "Xác minh email"}</td><td><span className="admin-tag">{job.failed ? "Thất bại" : "Đang chờ"}</span><small>{job.lastFailure === "SMTP_AUTHENTICATION_FAILED" ? "Máy chủ email từ chối xác thực" : job.lastFailure ? "Chưa gửi được tới máy chủ email" : ""}</small><small>Lịch thử: {date(job.nextAttemptAt)}</small></td><td>{job.attempts}</td><td><button className="admin-button" disabled={!job.failed} onClick={() => setRetry(job)}>Gửi lại</button></td></tr>)}</tbody></table></div>}</>}
    {paginated && <Pagination page={page} pageSize={size} totalElements={paginated.totalElements} totalPages={paginated.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} />}
    {retry && <AdminActionModal title="Xác nhận gửi lại email" description={`Gửi lại thư tới ${retry.email}. Mã OTP mới chỉ được tạo khi gửi thành công; giới hạn thử sai và thời gian chờ vẫn được giữ.`} confirmLabel="Đưa vào hàng đợi" onClose={() => setRetry(null)} onConfirm={async confirmation => { await adminService.retryMail(retry.id, confirmation); setRetry(null); setNotice("Đã đưa thư vào hàng đợi gửi lại."); setReload(value => value + 1); }} />}
  </div>;
}
