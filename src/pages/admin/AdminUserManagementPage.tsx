import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheck, FiCheckCircle, FiClock, FiLock, FiRefreshCw, FiSearch, FiShield, FiUnlock, FiUsers, FiX } from "react-icons/fi";
import { useAuth } from "../../hooks/useAuth";
import Pagination from "../../components/ui/Pagination";
import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiError";
import type { PaginatedResponse } from "../../types";
import type { AdminUserResponse, AdminUserFilters, AdminUserStatistics } from "../../types/admin.types";
import AdminActionModal from "./AdminActionModal";
import AiSystemControl from "./AiSystemControl";
import "./AdminConsole.css";
import "./AdminUserManagementPage.css";

const count = (value: number) => value.toLocaleString("vi-VN");
const filtersByStatus = [
  { value: undefined, label: "Tất cả tài khoản" },
  { value: true, label: "Đang hoạt động" },
  { value: false, label: "Đang bị khóa" },
] as const;
const metrics = [
  { key: "total", label: "Tổng tài khoản", icon: FiUsers, note: "Toàn hệ thống" },
  { key: "active", label: "Đang hoạt động", icon: FiCheckCircle, note: "Có thể đăng nhập" },
  { key: "suspended", label: "Đang bị khóa", icon: FiLock, note: "Tạm ngừng truy cập" },
  { key: "verified", label: "Đã xác minh email", icon: FiCheck, note: "Email được xác nhận" },
  { key: "awaitingVerification", label: "Chờ xác minh", icon: FiClock, note: "Chưa hoàn tất xác minh" },
] as const;
function LoginTime({ value }: { value?: string | null }) {
  if (!value || Number.isNaN(Date.parse(value))) return <span className="admin-accounts__muted">Chưa ghi nhận</span>;
  const time = new Date(value);
  return <time dateTime={value}><span>{time.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</span><small><FiClock size={11} aria-hidden="true" />{time.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" })}</small></time>;
}

export default function AdminUserManagementPage() {
  const { user: actor } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [filters, setFilters] = useState<AdminUserFilters>({ keyword: "", page: 0, size: 12 });
  const [reload, setReload] = useState(0);
  const key = JSON.stringify([filters, reload]);
  const [loaded, setLoaded] = useState<{ key: string; data?: PaginatedResponse<AdminUserResponse>; error?: string }>();
  const [stats, setStats] = useState<{ revision: number; data?: AdminUserStatistics; error?: string }>();
  const [action, setAction] = useState<AdminUserResponse | null>(null);
  const [aiTarget, setAiTarget] = useState<AdminUserResponse | null>(null);
  const [notice, setNotice] = useState("");
  const searching = filters.keyword !== keyword.trim();
  const current = loaded?.key === key && !searching ? loaded : undefined;
  const currentStats = stats?.revision === reload ? stats : undefined;
  const statistics = currentStats?.data;
  const hasFilters = !!keyword.trim() || filters.enabled !== undefined;
  const refresh = () => setReload(value => value + 1);
  const clearFilters = () => { setKeyword(""); setFilters(previous => ({ ...previous, keyword: "", enabled: undefined, page: 0 })); };
  useEffect(() => {
    const timer = setTimeout(() => setFilters(previous => previous.keyword === keyword.trim() ? previous : { ...previous, keyword: keyword.trim(), page: 0 }), 300);
    return () => clearTimeout(timer);
  }, [keyword]);
  useEffect(() => {
    const controller = new AbortController();
    void adminService.getUsers(filters, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const last = Math.max(0, data.totalPages - 1);
      if (filters.page > last) { setFilters(previous => ({ ...previous, page: last })); return; }
      setLoaded({ key, data });
    }).catch(failure => { if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(failure, "Không tải được danh sách người dùng.") }); });
    return () => controller.abort();
  }, [filters, key]);
  useEffect(() => {
    const controller = new AbortController();
    void adminService.getUserStatistics(controller.signal).then(data => { if (!controller.signal.aborted) setStats({ revision: reload, data }); })
      .catch(failure => { if (!controller.signal.aborted) setStats({ revision: reload, error: getApiErrorMessage(failure, "Không tải được thống kê tài khoản.") }); });
    return () => controller.abort();
  }, [reload]);
  return <div className="admin-accounts">
    <header className="admin-accounts__header"><h1>Quản lý người dùng</h1><button className="admin-accounts__button" disabled={!current || !currentStats} onClick={refresh}><FiRefreshCw size={15} aria-hidden="true" />Làm mới dữ liệu</button></header>
    <section className="admin-accounts__metrics" aria-label="Thống kê tài khoản" aria-busy={!currentStats}>{metrics.map(({ key, label, icon: Icon, note }) => {
      const percent = statistics && statistics.total > 0 ? Math.round(statistics[key] / statistics.total * 100) : 0;
      return <article className={`admin-accounts__metric admin-accounts__metric--${key}`} key={key}><div><span>{label}</span><Icon size={18} aria-hidden="true" /></div>
        <strong>{statistics ? count(statistics[key]) : "—"}</strong><p>{statistics ? key === "total" ? note : <><b>{percent}%</b> tổng tài khoản</> : currentStats?.error ? "Chưa có số liệu" : "Đang tải…"}</p>
        <div className="admin-accounts__metric-track" aria-hidden="true"><span style={{ width: `${statistics ? key === "total" && statistics.total > 0 ? 100 : Math.min(100, percent) : 0}%` }} /></div>
      </article>;
    })}</section>
    <AiSystemControl />
    {currentStats?.error && <div className="admin-accounts__notice admin-accounts__notice--error" role="alert"><FiAlertCircle size={17} /><span>{currentStats.error}</span><button onClick={refresh} className="admin-accounts__text-button">Thử lại thống kê</button></div>}
    {notice && <div className="admin-accounts__notice" role="status"><FiCheckCircle size={17} /><span>{notice}</span><button className="admin-accounts__icon-button" aria-label="Đóng thông báo" onClick={() => setNotice("")}><FiX size={16} /></button></div>}
    <section className="admin-accounts__panel" aria-labelledby="admin-accounts-list-title">
      <div className="admin-accounts__panel-header"><div><h2 id="admin-accounts-list-title">Danh sách tài khoản</h2><p>{current?.data ? `Khớp bộ lọc: ${count(current.data.totalElements)} tài khoản.` : current?.error ? "Chưa tải được danh sách tài khoản" : "Đang cập nhật danh sách…"}</p></div>
        <label className="admin-accounts__search"><span className="admin-accounts__sr-only">Tìm tài khoản</span><FiSearch size={17} aria-hidden="true" /><input value={keyword} maxLength={200} placeholder="Tên đăng nhập hoặc email" onChange={event => setKeyword(event.target.value)} />{keyword && <button type="button" className="admin-accounts__icon-button" aria-label="Xóa từ khóa tìm kiếm" onClick={() => setKeyword("")}><FiX size={15} /></button>}</label>
      </div>
      <div className="admin-accounts__toolbar"><div className="admin-accounts__tabs" role="group" aria-label="Trạng thái tài khoản">{filtersByStatus.map(option => <button key={String(option.value)} aria-pressed={filters.enabled === option.value} onClick={() => setFilters(previous => ({ ...previous, enabled: option.value, page: 0 }))}>{option.value === true ? <FiCheckCircle size={13} /> : option.value === false ? <FiLock size={13} /> : <FiUsers size={13} />}{option.label}</button>)}</div>
        {hasFilters && <button className="admin-accounts__text-button" onClick={clearFilters}><FiX size={13} />Xóa bộ lọc</button>}
      </div>
      {!current && <div className="admin-accounts__state" role="status"><FiRefreshCw className="admin-accounts__spin" size={24} /><p>Đang tải danh sách…</p></div>}
      {current?.error && <div className="admin-accounts__state admin-accounts__state--error" role="alert"><FiAlertCircle size={30} /><h3>Chưa tải được người dùng</h3><p>{current.error}</p><button className="admin-accounts__button" onClick={refresh}><FiRefreshCw size={14} />Thử lại</button></div>}
      {current?.data && <>{current.data.content.length === 0 ? <div className="admin-accounts__state"><FiSearch size={30} /><h3>Không tìm thấy người dùng nào.</h3><p>{hasFilters ? "Thử một từ khóa khác hoặc xóa bộ lọc để xem lại danh sách." : "Chưa có tài khoản để hiển thị."}</p>{hasFilters && <button className="admin-accounts__button" onClick={clearFilters}>Xem tất cả tài khoản</button>}</div> :
        <div className="admin-accounts__table-wrap" role="region" aria-label="Bảng người dùng" tabIndex={0}><table><thead><tr><th scope="col">Tài khoản</th><th scope="col">Xác minh & đăng nhập</th><th scope="col">Trạng thái</th><th scope="col">Quyền AI</th><th scope="col">Hoạt động gần nhất</th><th scope="col">Thao tác</th></tr></thead><tbody>{current.data.content.map(user => <tr key={user.id} className={user.role === "ADMIN" ? "admin-accounts__admin-row" : undefined}>
          <td><div className="admin-accounts__identity"><span className={`admin-accounts__avatar ${user.role === "ADMIN" ? "admin-accounts__avatar--admin" : ""}`} aria-hidden="true">{user.role === "ADMIN" ? <FiShield size={19} /> : (user.username || "ND").slice(0, 2).toUpperCase()}</span><div><strong>{user.username || "Chưa đặt tên"}</strong><span className="admin-accounts__email">{user.email}</span><small>Mã #{user.id}{user.id === actor?.userId && <span className="admin-accounts__self">Tài khoản của bạn</span>}</small></div></div></td>
          <td><span className={`admin-accounts__verification ${user.emailVerified ? "admin-accounts__verification--verified" : ""}`}>{user.emailVerified ? <FiCheckCircle size={13} /> : <FiClock size={13} />}{user.emailVerified ? "Email đã xác minh" : user.registrationPending ? "Chờ xác minh email" : "Email chưa xác minh"}</span><small className="admin-accounts__provider">{user.authProvider === "BOTH" ? "Email + Google" : user.authProvider === "GOOGLE" ? "Google" : "Email & mật khẩu"}</small></td>
          <td><span className={`admin-accounts__badge ${user.enabled === false ? "admin-accounts__badge--locked" : "admin-accounts__badge--active"}`}><i />{user.enabled === false ? "Đang bị khóa" : "Đang hoạt động"}</span>{user.disabledReason && <small className="admin-accounts__reason">{user.disabledReason}</small>}</td>
          <td>{user.role === "ADMIN" ? <span className="admin-accounts__muted">Quản trị</span> : <div className="admin-accounts__ai-access"><span className={`admin-accounts__badge ${user.aiEnabled === false ? "admin-accounts__badge--locked" : "admin-accounts__badge--active"}`}>{user.aiEnabled === false ? "AI đã tắt" : "AI được phép"}</span><button className="admin-accounts__text-button" onClick={() => setAiTarget(user)}>{user.aiEnabled === false ? "Bật AI" : "Tắt AI"}</button></div>}</td>
          <td><LoginTime value={user.lastLoginAt} /></td>
          <td>{user.role === "ADMIN" ? <span className="admin-accounts__protected"><FiShield size={14} />Quản trị viên hệ thống</span> : <button className={`admin-accounts__row-action ${user.enabled === false ? "admin-accounts__row-action--unlock" : ""}`} disabled={user.id === actor?.userId} onClick={() => setAction(user)}>{user.enabled === false ? <FiUnlock size={13} /> : <FiLock size={13} />}{user.enabled === false ? "Mở khóa" : "Khóa tài khoản"}</button>}</td>
        </tr>)}</tbody></table></div>}
        <div className="admin-accounts__pagination"><Pagination page={filters.page} pageSize={filters.size} totalElements={current.data.totalElements} totalPages={current.data.totalPages} onPageChange={page => setFilters(previous => ({ ...previous, page }))} onPageSizeChange={size => setFilters(previous => ({ ...previous, size, page: 0 }))} /></div>
      </>}
    </section>
    {aiTarget && <AdminActionModal title={aiTarget.aiEnabled === false ? "Xác nhận bật AI cho tài khoản" : "Xác nhận tắt AI cho tài khoản"}
      description={`${aiTarget.email}. ${aiTarget.aiEnabled === false ? "Cho phép sử dụng AI trở lại khi AI toàn hệ thống đang bật." : "Chỉ tắt chức năng AI của tài khoản này. Người dùng vẫn đăng nhập, xem lịch sử, ôn câu hỏi và luyện code được."}`}
      confirmLabel={aiTarget.aiEnabled === false ? "Bật AI" : "Tắt AI"} onClose={() => setAiTarget(null)} onConfirm={async confirmation => {
        await adminService.setUserAiAccess(aiTarget.id, aiTarget.aiEnabled === false, confirmation);
        setAiTarget(null); setNotice("Đã cập nhật quyền AI và ghi nhật ký quản trị."); refresh();
      }} />}
    {action && <AdminActionModal key={action.id} title={action.enabled === false ? "Xác nhận mở khóa" : "Xác nhận khóa tài khoản"}
      description={`${action.email}. Lịch sử CV, phỏng vấn và lập trình được giữ nguyên. ${action.enabled === false ? "Người dùng có thể đăng nhập lại sau khi mở khóa." : "Các phiên đăng nhập và mã OTP đang chờ sẽ bị thu hồi."}`}
      confirmLabel={action.enabled === false ? "Mở khóa" : "Khóa tài khoản"} requireReason={action.enabled !== false} onClose={() => setAction(null)}
      onConfirm={async (confirmation, reason) => {
        await adminService.setUserStatus(action.id, action.enabled === false, reason, confirmation);
        setAction(null); setNotice("Đã cập nhật tài khoản và ghi nhật ký quản trị."); setReload(value => value + 1);
      }} />}
  </div>;
}
