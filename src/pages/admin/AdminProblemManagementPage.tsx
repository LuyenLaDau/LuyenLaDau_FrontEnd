import { useState, useEffect, useCallback } from "react";
import {
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiCode,
  FiChevronLeft, FiChevronRight, FiAlertTriangle,
  FiEye, FiEyeOff,
} from "react-icons/fi";
import adminService from "../../services/adminService";
import AdminProblemFormModal from "./AdminProblemFormModal";
import type {
  AdminProblemResponse, AdminProblemFilters, CreateProblemRequest,
} from "../../types/admin.types";

/**
 * AdminProblemManagementPage — Quản lý bài Code (Problems)
 * CRUD problems + test cases, search/filter, phân trang.
 * 100% real API — no mock data.
 */
export default function AdminProblemManagementPage() {
  // ── State ──
  const [problems, setProblems] = useState<AdminProblemResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AdminProblemFilters>({
    keyword: "",
    difficulty: "",
    category: "",
    page: 0,
    size: 10,
  });

  // Modal state
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminProblemResponse | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminProblemResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Fetch problems ──
  const fetchProblems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getProblems(filters);
      setProblems(data.content);
      setTotalElements(data.totalElements);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể tải danh sách bài";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  // ── Handlers ──
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({ ...prev, keyword: e.target.value, page: 0 }));
  };

  const handleDifficultyFilter = (diff: "" | "EASY" | "MEDIUM" | "HARD") => {
    setFilters((prev) => ({ ...prev, difficulty: diff, page: 0 }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  // Open create form
  const handleCreate = () => {
    setEditTarget(null);
    setShowForm(true);
  };

  // Open edit form — fetch full detail first
  const handleEdit = async (problem: AdminProblemResponse) => {
    try {
      const detail = await adminService.getProblemById(problem.id);
      setEditTarget(detail);
      setShowForm(true);
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể tải chi tiết bài";
      setError(msg);
    }
  };

  // Save (create or update)
  const handleSave = async (data: CreateProblemRequest) => {
    setIsSaving(true);
    try {
      if (editTarget) {
        await adminService.updateProblem(editTarget.id, data);
      } else {
        await adminService.createProblem(data);
      }
      setShowForm(false);
      setEditTarget(null);
      await fetchProblems();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể lưu bài";
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminService.deleteProblem(deleteTarget.id);
      setDeleteTarget(null);
      await fetchProblems();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể xóa bài";
      setError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Helpers ──
  const getDifficultyClass = (d: string) => {
    switch (d) {
      case "EASY": return "admin-problems__diff--easy";
      case "MEDIUM": return "admin-problems__diff--medium";
      case "HARD": return "admin-problems__diff--hard";
      default: return "";
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  return (
    <div className="admin-problems">
      {/* ── Header ── */}
      <div className="admin-problems__header">
        <div>
          <span className="admin-problems__ref">ADMIN // PROBLEM_MANAGEMENT</span>
          <h1 className="admin-problems__title">Quản Lý Bài Code</h1>
          <span className="admin-problems__meta">
            Tổng cộng {totalElements} bài trong hệ thống
          </span>
        </div>
        <button className="admin-problems__create-btn" onClick={handleCreate}>
          <FiPlus size={16} />
          Tạo Bài Mới
        </button>
      </div>

      {/* ── Stats Cards ── */}
      <div className="admin-problems__stats">
        <div className="admin-problems__stat-card">
          <FiCode size={20} />
          <div>
            <span className="admin-problems__stat-value">{totalElements}</span>
            <span className="admin-problems__stat-label">Tổng Bài</span>
          </div>
        </div>
        <div className="admin-problems__stat-card admin-problems__stat-card--easy">
          <FiEye size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {problems.filter((p) => p.difficulty === "EASY").length}
            </span>
            <span className="admin-problems__stat-label">Easy (trang này)</span>
          </div>
        </div>
        <div className="admin-problems__stat-card admin-problems__stat-card--medium">
          <FiEyeOff size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {problems.filter((p) => p.difficulty === "MEDIUM").length}
            </span>
            <span className="admin-problems__stat-label">Medium (trang này)</span>
          </div>
        </div>
        <div className="admin-problems__stat-card admin-problems__stat-card--hard">
          <FiAlertTriangle size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {problems.filter((p) => p.difficulty === "HARD").length}
            </span>
            <span className="admin-problems__stat-label">Hard (trang này)</span>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Bar ── */}
      <div className="admin-problems__toolbar">
        <div className="admin-problems__search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm theo tiêu đề..."
            value={filters.keyword}
            onChange={handleSearch}
            className="admin-problems__search-input"
          />
        </div>

        <div className="admin-problems__filters">
          {(["", "EASY", "MEDIUM", "HARD"] as const).map((d) => (
            <button
              key={d}
              className={`admin-problems__filter-btn ${filters.difficulty === d ? "admin-problems__filter-btn--active" : ""}`}
              onClick={() => handleDifficultyFilter(d)}
            >
              {d || "Tất cả"}
            </button>
          ))}
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="admin-problems__error">
          <FiAlertTriangle size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="admin-problems__table-wrapper">
        {isLoading ? (
          <div className="admin-problems__loading">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải danh sách...</p>
          </div>
        ) : problems.length === 0 ? (
          <div className="admin-problems__empty">
            <FiCode size={40} />
            <p>Không tìm thấy bài nào</p>
          </div>
        ) : (
          <table className="admin-problems__table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tiêu đề</th>
                <th>Độ khó</th>
                <th>Category</th>
                <th>Test Cases</th>
                <th>Accepted</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="admin-problems__code">{p.code}</span>
                  </td>
                  <td>
                    <span className="admin-problems__problem-title">{p.title}</span>
                  </td>
                  <td>
                    <span className={`admin-problems__diff ${getDifficultyClass(p.difficulty)}`}>
                      {p.difficulty}
                    </span>
                  </td>
                  <td>
                    <span className="admin-problems__category">{p.category}</span>
                  </td>
                  <td>
                    <span className="admin-problems__tc-count">{p.testCaseCount}</span>
                  </td>
                  <td>
                    <span className="admin-problems__accepted">{p.acceptedRate || "—"}</span>
                  </td>
                  <td className="admin-problems__date">
                    {p.createdAt ? formatDate(p.createdAt) : "—"}
                  </td>
                  <td>
                    <div className="admin-problems__actions">
                      <button
                        className="admin-problems__action-btn admin-problems__action-btn--edit"
                        onClick={() => handleEdit(p)}
                        title="Sửa bài"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        className="admin-problems__action-btn admin-problems__action-btn--delete"
                        onClick={() => setDeleteTarget(p)}
                        title="Xóa bài"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="admin-problems__pagination">
          <button
            className="admin-problems__page-btn"
            onClick={() => handlePageChange(filters.page - 1)}
            disabled={filters.page === 0}
          >
            <FiChevronLeft size={16} />
          </button>
          <div className="admin-problems__page-info">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                className={`admin-problems__page-num ${filters.page === i ? "admin-problems__page-num--active" : ""}`}
                onClick={() => handlePageChange(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            className="admin-problems__page-btn"
            onClick={() => handlePageChange(filters.page + 1)}
            disabled={filters.page >= totalPages - 1}
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      )}

      {/* ── Create/Edit Form Modal ── */}
      {showForm && (
        <AdminProblemFormModal
          problem={editTarget}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          isSaving={isSaving}
        />
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div className="admin-problems__delete-overlay" onClick={() => !isDeleting && setDeleteTarget(null)}>
          <div className="admin-problems__delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-problems__delete-icon">
              <FiAlertTriangle size={32} />
            </div>
            <h3 className="admin-problems__delete-title">Xác nhận xóa</h3>
            <p className="admin-problems__delete-desc">
              Bạn có chắc chắn muốn xóa bài{" "}
              <strong>{deleteTarget.code} — {deleteTarget.title}</strong>?
              <br />
              Tất cả submissions liên quan cũng sẽ bị xóa. Hành động này không thể hoàn tác.
            </p>
            <div className="admin-problems__delete-actions">
              <button
                className="admin-problems__delete-btn admin-problems__delete-btn--cancel"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Hủy
              </button>
              <button
                className="admin-problems__delete-btn admin-problems__delete-btn--confirm"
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
