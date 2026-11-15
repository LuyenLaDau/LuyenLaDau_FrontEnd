import { useState, useEffect, useRef } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiCode,
  FiAlertTriangle,
  FiEye, FiEyeOff,
} from "react-icons/fi";
import adminService from "../../services/adminService";
import ContentStatusActions from "./ContentStatusActions";
import AdminProblemFormModal from "./AdminProblemFormModal";
import Pagination from "../../components/ui/Pagination";
import type { PaginatedResponse } from "../../types";
import "./AdminContent.css";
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
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [maxTimeLimitSeconds, setMaxTimeLimitSeconds] = useState<number | null>(null);
  const [limitsError, setLimitsError] = useState<string | null>(null);
  const [limitsRefreshKey, setLimitsRefreshKey] = useState(0);
  const editRequest = useRef<AbortController | null>(null);
  const saving = useRef(false);
  const deleting = useRef(false);

  const [filters, setFilters] = useState<AdminProblemFilters>({
    keyword: "",
    difficulty: "",
    category: "",
    page: 0,
    size: 12,
  });
  const queryKey = JSON.stringify([filters, refreshKey]);
  const [result, setResult] = useState<{ key: string; data?: PaginatedResponse<AdminProblemResponse>; error?: string }>();
  const current = result?.key === queryKey ? result : undefined;
  const problems = current?.data?.content ?? [];
  const totalElements = current?.data?.totalElements ?? 0;
  const totalPages = current?.data?.totalPages ?? 0;
  const isLoading = !current;
  const listError = current?.error;

  // Modal state
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminProblemResponse | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminProblemResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Fetch problems ──
  const refreshProblems = () => {
    setError(null);
    setRefreshKey((previous) => previous + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    adminService.getProblems(filters, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(0, data.totalPages - 1);
        if (filters.page > lastPage) {
          setFilters((previous) => ({ ...previous, page: lastPage }));
          return;
        }
        setResult({ key: queryKey, data });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setResult({ key: queryKey, error: getApiErrorMessage(err, "Không thể tải danh sách bài") });
      });
    return () => controller.abort();
  }, [filters, queryKey]);

  useEffect(() => {
    const controller = new AbortController();
    adminService.getProblemLimits(controller.signal)
      .then((limits) => {
        if (!controller.signal.aborted) {
          setMaxTimeLimitSeconds(limits.maxTimeLimitSeconds);
          setLimitsError(null);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setLimitsError(getApiErrorMessage(err, "Không thể tải giới hạn thực thi"));
      });
    return () => {
      controller.abort();
    };
  }, [limitsRefreshKey]);

  useEffect(() => () => { editRequest.current?.abort(); }, []);

  // ── Handlers ──
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({ ...prev, keyword: e.target.value, page: 0 }));
  };

  const handleDifficultyFilter = (diff: "" | "EASY" | "MEDIUM" | "HARD") => {
    if (filters.difficulty === diff) return;
    setFilters((prev) => ({ ...prev, difficulty: diff, page: 0 }));
  };

  const handlePageChange = (newPage: number) => {
    if (filters.page === newPage) return;
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  // Open create form
  const handleCreate = () => {
    editRequest.current?.abort();
    setEditTarget(null);
    setShowForm(true);
  };

  // Open edit form — fetch full detail first
  const handleEdit = async (problem: AdminProblemResponse) => {
    editRequest.current?.abort();
    const controller = new AbortController();
    editRequest.current = controller;
    try {
      const detail = await adminService.getProblemById(problem.id, controller.signal);
      if (controller.signal.aborted) return;
      setEditTarget(detail);
      setShowForm(true);
    } catch (err: unknown) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Không thể tải chi tiết bài"));
    }
  };

  // Save (create or update)
  const handleSave = async (data: CreateProblemRequest) => {
    if (saving.current) return;
    saving.current = true;
    setIsSaving(true);
    try {
      if (editTarget) {
        await adminService.updateProblem(editTarget.id, data);
      } else {
        await adminService.createProblem(data);
      }
      setShowForm(false);
      setEditTarget(null);
      refreshProblems();
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting.current) return;
    deleting.current = true;
    setIsDeleting(true);
    try {
      await adminService.deleteProblem(deleteTarget.id);
      setDeleteTarget(null);
      refreshProblems();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Không thể xóa bài"));
    } finally {
      deleting.current = false;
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
          <h1 className="admin-problems__title">Quản Lý Bài Code</h1>
          <span className="admin-problems__meta">
            {totalElements} bài khớp bộ lọc
          </span>
        </div>
        <button className="admin-problems__create-btn" onClick={handleCreate} disabled={maxTimeLimitSeconds === null}>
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
            <span className="admin-problems__stat-label">Bài khớp bộ lọc</span>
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
      {limitsError && (
        <div className="admin-problems__error" role="alert">
          <span>{limitsError}</span>
          <button onClick={() => setLimitsRefreshKey((previous) => previous + 1)}>Thử lại</button>
        </div>
      )}
      {(listError || error) && (
        <div className="admin-problems__error" role="alert">
          <FiAlertTriangle size={16} />
          <span>{listError || error}</span>
          {listError ? <button onClick={refreshProblems}>Thử lại</button> : <button aria-label="Đóng thông báo lỗi" onClick={() => setError(null)}>✕</button>}
        </div>
      )}

      {/* ── Table ── */}
      <div className="admin-problems__table-wrapper">
        {isLoading ? (
          <div className="admin-problems__loading">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải danh sách...</p>
          </div>
        ) : listError ? (
          <div className="admin-problems__empty"><p>Chưa tải được danh sách bài. Vui lòng thử lại.</p></div>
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
                    <div className="admin-console__actions"><ContentStatusActions kind="problems" id={p.id} title={p.title} status={p.status} version={p.version} onChanged={refreshProblems} /></div>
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
                        disabled={maxTimeLimitSeconds === null}
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        className="admin-problems__action-btn admin-problems__action-btn--delete"
                        onClick={() => setDeleteTarget(p)}
                        title="Lưu trữ bài"
                        disabled={p.status === "ARCHIVED"}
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
      {!isLoading && !listError && <Pagination page={filters.page} pageSize={filters.size} totalElements={totalElements} totalPages={totalPages}
        onPageChange={handlePageChange} onPageSizeChange={size => setFilters(previous => ({ ...previous, size, page: 0 }))} />}

      {/* ── Create/Edit Form Modal ── */}
      {showForm && (
        <AdminProblemFormModal
          problem={editTarget}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          isSaving={isSaving}
          maxTimeLimitSeconds={maxTimeLimitSeconds ?? 60}
        />
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div className="admin-problems__delete-overlay" onClick={() => !isDeleting && setDeleteTarget(null)}>
          <div className="admin-problems__delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-problems__delete-icon">
              <FiAlertTriangle size={32} />
            </div>
            <h3 className="admin-problems__delete-title">Xác nhận lưu trữ</h3>
            <p className="admin-problems__delete-desc">
              Bạn có chắc chắn muốn lưu trữ bài{" "}
              <strong>{deleteTarget.code} — {deleteTarget.title}</strong>?
              <br />
              Bài được ẩn khỏi danh sách luyện tập. Lịch sử bài làm và kết quả của người dùng được giữ nguyên, bạn có thể khôi phục bản nháp sau.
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
                {isDeleting ? "Đang lưu trữ..." : "Lưu trữ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
