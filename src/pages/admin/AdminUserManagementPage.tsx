import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import Pagination from "../../components/ui/Pagination";
import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiError";
import type { PaginatedResponse } from "../../types";
import type { AdminUserResponse, AdminUserFilters, AdminUserStatistics } from "../../types/admin.types";
import AdminActionModal from "./AdminActionModal";
import "./AdminConsole.css";

export default function AdminUserManagementPage() {
  const { user: actor } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [filters, setFilters] = useState<AdminUserFilters>({ keyword: "", role: "", page: 0, size: 12 });
  const [reload, setReload] = useState(0);
  const key = JSON.stringify([filters, reload]);
  const [loaded, setLoaded] = useState<{ key: string; data?: PaginatedResponse<AdminUserResponse>; error?: string }>();
  const [statistics, setStatistics] = useState<AdminUserStatistics>();
  const [statsError, setStatsError] = useState("");
  const [action, setAction] = useState<{ user: AdminUserResponse; kind: "role" | "status" } | null>(null);
  const [notice, setNotice] = useState("");
  const current = loaded?.key === key ? loaded : undefined;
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
    void adminService.getUserStatistics(controller.signal).then(data => { if (!controller.signal.aborted) { setStatistics(data); setStatsError(""); } })
      .catch(failure => { if (!controller.signal.aborted) setStatsError(getApiErrorMessage(failure, "Không tải được thống kê tài khoản.")); });
    return () => controller.abort();
  }, [reload]);
  return <div className="admin-console">
    <header className="admin-console__header"><div><h1>Quản lý người dùng</h1><p>Khóa hoặc mở khóa tài khoản, quản lý quyền và giữ nguyên lịch sử luyện tập.</p></div><button className="admin-button" onClick={() => setReload(value => value + 1)}>Tải lại</button></header>
    {statistics && <div className="admin-console__stats">{([
      ["Tổng tài khoản", statistics.total], ["Đang hoạt động", statistics.active], ["Đang bị khóa", statistics.suspended], ["Quản trị viên hoạt động", statistics.administrators], ["Đã xác minh email", statistics.verified], ["Chờ xác minh", statistics.awaitingVerification],
    ] as const).map(([label, value]) => <div className="admin-console__stat" key={label}><strong>{value.toLocaleString("vi-VN")}</strong><span>{label}</span></div>)}</div>}
    {statsError && <p role="alert" className="admin-console__notice admin-console__notice--error">{statsError}</p>}
    <div className="admin-console__filters"><label>Tìm tài khoản<input value={keyword} maxLength={200} placeholder="Tên hoặc email…" onChange={event => setKeyword(event.target.value)} /></label>
      <label>Quyền<select value={filters.role} onChange={event => setFilters(previous => ({ ...previous, role: event.target.value as AdminUserFilters["role"], page: 0 }))}><option value="">Tất cả</option><option value="USER">Người dùng</option><option value="ADMIN">Quản trị viên</option></select></label>
      <label>Trạng thái<select value={filters.enabled === undefined ? "" : String(filters.enabled)} onChange={event => setFilters(previous => ({ ...previous, enabled: event.target.value === "" ? undefined : event.target.value === "true", page: 0 }))}><option value="">Tất cả</option><option value="true">Đang hoạt động</option><option value="false">Đang bị khóa</option></select></label>
    </div>
    {notice && <p role="status" className="admin-console__notice">{notice}</p>}
    {!current && <p role="status">Đang tải danh sách…</p>}
    {current?.error && <div role="alert" className="admin-console__notice admin-console__notice--error">{current.error}<button className="admin-button" onClick={() => setReload(value => value + 1)}>Thử lại</button></div>}
    {current?.data && <>
      <p>Khớp bộ lọc: {current.data.totalElements.toLocaleString("vi-VN")} tài khoản.</p>
      {current.data.content.length === 0 ? <p className="admin-console__notice">Không tìm thấy người dùng nào.</p> : <div className="admin-console__table"><table><thead><tr><th>Tài khoản</th><th>Quyền và xác minh</th><th>Trạng thái</th><th>Hoạt động gần nhất</th><th>Thao tác</th></tr></thead><tbody>
        {current.data.content.map(user => <tr key={user.id}><td><strong>{user.username || "Chưa đặt tên"}</strong><small>{user.email}</small><small>Mã: {user.id} · {user.authProvider === "BOTH" ? "Email + Google" : user.authProvider === "GOOGLE" ? "Google" : "Email"}</small></td>
          <td>{user.role === "ADMIN" ? "Quản trị viên" : "Người dùng"}<small>{user.emailVerified ? "Email đã xác minh" : user.registrationPending ? "Chờ xác minh email" : "Email chưa xác minh"}</small></td>
          <td><span className={`admin-tag ${user.enabled === false ? "admin-tag--warning" : "admin-tag--good"}`}>{user.enabled === false ? "Đang bị khóa" : "Đang hoạt động"}</span>{user.disabledReason && <small>{user.disabledReason}</small>}</td>
          <td>{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("vi-VN") : "Chưa ghi nhận"}</td>
          <td><div className="admin-console__actions"><button className="admin-button" disabled={user.id === actor?.userId} onClick={() => setAction({ user, kind: "role" })}>Đổi quyền</button><button className="admin-button" disabled={user.id === actor?.userId} onClick={() => setAction({ user, kind: "status" })}>{user.enabled === false ? "Mở khóa" : "Khóa tài khoản"}</button></div>{user.id === actor?.userId && <small>Tài khoản của bạn</small>}</td>
        </tr>)}
      </tbody></table></div>}
      <Pagination page={filters.page} pageSize={filters.size} totalElements={current.data.totalElements} totalPages={current.data.totalPages} onPageChange={page => setFilters(previous => ({ ...previous, page }))} onPageSizeChange={size => setFilters(previous => ({ ...previous, size, page: 0 }))} />
    </>}
    {action && <AdminActionModal key={`${action.kind}:${action.user.id}`} title={action.kind === "role" ? "Xác nhận đổi quyền" : action.user.enabled === false ? "Xác nhận mở khóa" : "Xác nhận khóa tài khoản"}
      description={action.kind === "role" ? `${action.user.email}: ${action.user.role === "ADMIN" ? "Quản trị viên → Người dùng" : "Người dùng → Quản trị viên"}. Các phiên đăng nhập cũ sẽ bị thu hồi.` : `${action.user.email}. Lịch sử CV, phỏng vấn và lập trình được giữ nguyên. ${action.user.enabled === false ? "Người dùng có thể đăng nhập lại sau khi mở khóa." : "Các phiên đăng nhập và mã OTP đang chờ sẽ bị thu hồi."}`}
      confirmLabel={action.kind === "role" ? "Xác nhận đổi quyền" : action.user.enabled === false ? "Mở khóa" : "Khóa tài khoản"} requireReason={action.kind === "status" && action.user.enabled !== false} onClose={() => setAction(null)}
      onConfirm={async (confirmation, reason) => {
        if (action.kind === "role") await adminService.updateUserRole(action.user.id, { role: action.user.role === "ADMIN" ? "USER" : "ADMIN", ...confirmation });
        else await adminService.setUserStatus(action.user.id, action.user.enabled === false, reason, confirmation);
        setAction(null); setNotice("Đã cập nhật tài khoản và ghi nhật ký quản trị."); setReload(value => value + 1);
      }} />}
  </div>;
}
