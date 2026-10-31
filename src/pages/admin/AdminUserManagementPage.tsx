import { useState, useEffect } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import { FiSearch, FiShield, FiTrash2, FiUsers, FiUserCheck, FiUserPlus, FiChevronLeft, FiChevronRight, FiAlertTriangle } from "react-icons/fi";
import { useAuth } from "../../hooks/useAuth";
import adminService from "../../services/adminService";
import type { AdminUserResponse, AdminUserFilters } from "../../types/admin.types";

/**
 * AdminUserManagementPage — Quản lý người dùng
 * Bảng danh sách users với search, filter, phân trang, đổi role, xóa user.
 */
export default function AdminUserManagementPage() {
  const { user: currentUser } = useAuth();

  // ── State ──
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AdminUserFilters>({
    keyword: "",
    role: "",
    page: 0,
    size: 10,
  });

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<AdminUserResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Role change loading state
  const [changingRoleId, setChangingRoleId] = useState<number | null>(null);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    void adminService.getUsers(filters).then(data => {
      if (!active) return;
      setUsers(data.content); setTotalElements(data.totalElements); setTotalPages(data.totalPages); setError(null);
    }).catch(error => { if (active) setError(getApiErrorMessage(error, "Không thể tải danh sách người dùng")); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [filters, reload]);

  // ── Handlers ──
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsLoading(true);
    setFilters((prev) => ({ ...prev, keyword: e.target.value, page: 0 }));
  };

  const handleRoleFilter = (role: "" | "USER" | "ADMIN") => {
    setIsLoading(true);
    setFilters((prev) => ({ ...prev, role, page: 0 }));
  };

  const handlePageChange = (newPage: number) => {
    setIsLoading(true);
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleToggleRole = async (user: AdminUserResponse) => {
    if (user.id === currentUser?.userId) return;
    const newRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setChangingRoleId(user.id);
    try {
      await adminService.updateUserRole(user.id, { role: newRole });
      setIsLoading(true); setReload(value => value + 1);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Không thể đổi role");
      setError(msg);
    } finally {
      setChangingRoleId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminService.deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      setIsLoading(true); setReload(value => value + 1);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Không thể xóa người dùng");
      setError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Computed stats ──
  const totalUsers = totalElements;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const userCount = users.filter((u) => u.role === "USER").length;

  // ── Helpers ──
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getInitials = (username: string) => {
    return username.slice(0, 2).toUpperCase();
  };

  const getProviderLabel = (provider: string) => {
    switch (provider) {
      case "LOCAL": return "Email";
      case "GOOGLE": return "Google";
      case "BOTH": return "Email + Google";
      default: return provider;
    }
  };

  return (
    <div className="admin-users">
      {/* ── Header ── */}
      <div className="admin-users__header">
        <div>
          <h1 className="admin-users__title">Quản Lý Người Dùng</h1>
          <span className="admin-users__meta">
            Tổng cộng {totalUsers} tài khoản trong hệ thống
          </span>
        </div>
      </div>

      {/* ── Stats Cards ── */}
      <div className="admin-users__stats">
        <div className="admin-users__stat-card">
          <FiUsers size={20} />
          <div>
            <span className="admin-users__stat-value">{totalUsers}</span>
            <span className="admin-users__stat-label">Tổng Users</span>
          </div>
        </div>
        <div className="admin-users__stat-card admin-users__stat-card--admin">
          <FiShield size={20} />
          <div>
            <span className="admin-users__stat-value">{adminCount}</span>
            <span className="admin-users__stat-label">Admins (trang này)</span>
          </div>
        </div>
        <div className="admin-users__stat-card admin-users__stat-card--user">
          <FiUserCheck size={20} />
          <div>
            <span className="admin-users__stat-value">{userCount}</span>
            <span className="admin-users__stat-label">Users (trang này)</span>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Bar ── */}
      <div className="admin-users__toolbar">
        <div className="admin-users__search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên hoặc email..."
            value={filters.keyword}
            onChange={handleSearch}
            className="admin-users__search-input"
          />
        </div>

        <div className="admin-users__filters">
          <button
            className={`admin-users__filter-btn ${filters.role === "" ? "admin-users__filter-btn--active" : ""}`}
            onClick={() => handleRoleFilter("")}
          >
            Tất cả
          </button>
          <button
            className={`admin-users__filter-btn ${filters.role === "USER" ? "admin-users__filter-btn--active" : ""}`}
            onClick={() => handleRoleFilter("USER")}
          >
            User
          </button>
          <button
            className={`admin-users__filter-btn ${filters.role === "ADMIN" ? "admin-users__filter-btn--active" : ""}`}
            onClick={() => handleRoleFilter("ADMIN")}
          >
            Admin
          </button>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="admin-users__error">
          <FiAlertTriangle size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="admin-users__table-wrapper">
        {isLoading ? (
          <div className="admin-users__loading">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải danh sách...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="admin-users__empty">
            <FiUserPlus size={40} />
            <p>Không tìm thấy người dùng nào</p>
          </div>
        ) : (
          <table className="admin-users__table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Email</th>
                <th>Đăng nhập</th>
                <th>Role</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.userId;
                return (
                  <tr key={u.id} className={isSelf ? "admin-users__row--self" : ""}>
                    {/* User info */}
                    <td>
                      <div className="admin-users__user-cell">
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt={u.username} className="admin-users__avatar" />
                        ) : (
                          <div className="admin-users__avatar-placeholder">
                            {getInitials(u.username)}
                          </div>
                        )}
                        <div>
                          <span className="admin-users__username">
                            {u.username}
                            {isSelf && <span className="admin-users__you-badge">Bạn</span>}
                          </span>
                          <span className="admin-users__user-id">ID: {u.id}</span>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="admin-users__email">{u.email}</td>

                    {/* Auth Provider */}
                    <td>
                      <span className={`admin-users__provider admin-users__provider--${u.authProvider.toLowerCase()}`}>
                        {getProviderLabel(u.authProvider)}
                      </span>
                    </td>

                    {/* Role */}
                    <td>
                      <span className={`admin-users__role-badge admin-users__role-badge--${u.role.toLowerCase()}`}>
                        {u.role === "ADMIN" && <FiShield size={12} />}
                        {u.role}
                      </span>
                    </td>

                    {/* Created At */}
                    <td className="admin-users__date">{formatDate(u.createdAt)}</td>

                    {/* Actions */}
                    <td>
                      <div className="admin-users__actions">
                        <button
                          className="admin-users__action-btn admin-users__action-btn--role"
                          onClick={() => handleToggleRole(u)}
                          disabled={isSelf || changingRoleId === u.id}
                          title={isSelf ? "Không thể đổi role chính mình" : `Đổi thành ${u.role === "ADMIN" ? "USER" : "ADMIN"}`}
                        >
                          {changingRoleId === u.id ? (
                            <div className="admin-users__btn-spinner" />
                          ) : (
                            <FiShield size={14} />
                          )}
                        </button>
                        <button
                          className="admin-users__action-btn admin-users__action-btn--delete"
                          onClick={() => setDeleteTarget(u)}
                          disabled={isSelf}
                          title={isSelf ? "Không thể xóa chính mình" : "Xóa người dùng"}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="admin-users__pagination">
          <button
            className="admin-users__page-btn"
            onClick={() => handlePageChange(filters.page - 1)}
            disabled={filters.page === 0}
          >
            <FiChevronLeft size={16} />
          </button>
          <div className="admin-users__page-info">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                className={`admin-users__page-num ${filters.page === i ? "admin-users__page-num--active" : ""}`}
                onClick={() => handlePageChange(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            className="admin-users__page-btn"
            onClick={() => handlePageChange(filters.page + 1)}
            disabled={filters.page >= totalPages - 1}
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div className="admin-users__modal-overlay" onClick={() => !isDeleting && setDeleteTarget(null)}>
          <div className="admin-users__modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-users__modal-icon">
              <FiAlertTriangle size={32} />
            </div>
            <h3 className="admin-users__modal-title">Xác nhận xóa</h3>
            <p className="admin-users__modal-desc">
              Bạn có chắc chắn muốn xóa tài khoản{" "}
              <strong>{deleteTarget.username}</strong> ({deleteTarget.email})?
              <br />
              Hành động này không thể hoàn tác.
            </p>
            <div className="admin-users__modal-actions">
              <button
                className="admin-users__modal-btn admin-users__modal-btn--cancel"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Hủy
              </button>
              <button
                className="admin-users__modal-btn admin-users__modal-btn--delete"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
              >
                {isDeleting ? "Đang xóa..." : "Xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
