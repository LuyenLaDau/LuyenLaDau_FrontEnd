import { useState, useEffect } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiAlertTriangle,
  FiBookOpen,
  FiUploadCloud,
  FiLayers,
  FiAward,
  FiHelpCircle,
  FiCheck,
} from "react-icons/fi";
import adminService from "../../services/adminService";
import ContentStatusActions from "./ContentStatusActions";
import AdminQuestionBankFormModal from "./AdminQuestionBankFormModal";
import AdminQuestionBankBatchModal from "./AdminQuestionBankBatchModal";
import AdminQuestionBankDetailModal from "./AdminQuestionBankDetailModal";
import type {
  AdminQuestionBankResponse,
  AdminQuestionBankFilters,
  CreateAdminQuestionRequest,
  UpdateAdminQuestionRequest,
} from "../../types/admin.types";
import type { QuestionBankFilters, PaginatedResponse } from "../../types";

export default function AdminQuestionBankManagementPage() {
  // ── State ──
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [metadataRevision, setMetadataRevision] = useState(0);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    key: string; data?: PaginatedResponse<AdminQuestionBankResponse>; error?: string;
  } | null>(null);

  const [filterOptions, setFilterOptions] = useState<QuestionBankFilters>({
    categories: [],
    levels: [],
    domains: [],
  });

  const [filters, setFilters] = useState<AdminQuestionBankFilters>({
    keyword: "",
    category: "",
    level: "",
    domain: "",
    page: 0,
    size: 10,
  });
  const queryKey = JSON.stringify([filters, revision]);
  const currentResult = result?.key === queryKey ? result : null;
  const questions = currentResult?.data?.content || [];
  const totalElements = currentResult?.data?.totalElements || 0;
  const totalPages = currentResult?.data?.totalPages || 0;
  const isLoading = !currentResult;
  const listError = currentResult?.error;
  const refreshQuestions = () => setRevision(value => value + 1);
  const refreshMetadata = () => setMetadataRevision(value => value + 1);

  // ── Modals state ──
  const [showFormModal, setShowFormModal] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminQuestionBankResponse | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [showBatchModal, setShowBatchModal] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [detailTarget, setDetailTarget] = useState<AdminQuestionBankResponse | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestionBankResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Fetch filters metadata on mount ──
  useEffect(() => {
    const controller = new AbortController();
    adminService
      .getQuestionFilters(controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        setFilterOptions(data);
        setMetadataError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setMetadataError(getApiErrorMessage(error, "Không thể tải bộ lọc câu hỏi"));
      });
    return () => controller.abort();
  }, [metadataRevision]);

  // ── Fetch questions ──
  useEffect(() => {
    const controller = new AbortController();
    adminService.getQuestionBank(filters, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(0, data.totalPages - 1);
      if (filters.page > lastPage) {
        setFilters(previous => ({ ...previous, page: lastPage }));
        return;
      }
      setResult({ key: queryKey, data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ key: queryKey, error: getApiErrorMessage(error, "Không thể tải danh sách câu hỏi") });
    });
    return () => controller.abort();
  }, [filters, queryKey]);

  // Auto-dismiss success notification
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // ── Search & Filter handlers ──
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({ ...prev, keyword: e.target.value, page: 0 }));
  };

  const handleCategoryFilter = (cat: string) => {
    setFilters((prev) => ({ ...prev, category: cat, page: 0 }));
  };

  const handleLevelFilter = (lvl: string) => {
    setFilters((prev) => ({ ...prev, level: lvl, page: 0 }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  // ── CRUD handlers ──
  const handleOpenCreate = () => {
    setEditTarget(null);
    setShowFormModal(true);
  };

  const handleOpenEdit = (q: AdminQuestionBankResponse) => {
    setEditTarget(q);
    setShowFormModal(true);
  };

  const handleSaveQuestion = async (
    data: CreateAdminQuestionRequest | UpdateAdminQuestionRequest
  ) => {
    setIsSaving(true);
    try {
      if (editTarget) {
        await adminService.updateQuestion(editTarget.id, data);
        setSuccessMessage("Cập nhật câu hỏi thành công!");
      } else {
        await adminService.createQuestion(data as CreateAdminQuestionRequest);
        setSuccessMessage("Tạo câu hỏi mới thành công!");
      }
      setShowFormModal(false);
      setEditTarget(null);
      refreshMetadata();
      refreshQuestions();
    } finally {
      setIsSaving(false);
    }
  };

  const handleBatchImport = async (items: CreateAdminQuestionRequest[]) => {
    setIsImporting(true);
    try {
      const result = await adminService.batchCreateQuestions(items);
      setSuccessMessage(`Đã import thành công ${result.length} câu hỏi vào hệ thống!`);
      setShowBatchModal(false);
      refreshMetadata();
      refreshQuestions();
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminService.deleteQuestion(deleteTarget.id);
      setSuccessMessage("Đã lưu trữ câu hỏi. Bạn có thể khôi phục bản nháp sau.");
      setDeleteTarget(null);
      refreshMetadata();
      refreshQuestions();
    } catch (error: unknown) {
      setError(getApiErrorMessage(error, "Không thể xóa câu hỏi"));
    } finally {
      setIsDeleting(false);
    }
  };

  // Level badge styling helper — strictly matches brutalist theme
  const getLevelClass = (level: string) => {
    const l = (level || "").toLowerCase();
    if (l.includes("junior") || l.includes("intern") || l.includes("fresher")) {
      return "admin-problems__diff--easy";
    }
    if (l.includes("mid")) {
      return "admin-problems__diff--medium";
    }
    if (l.includes("senior") || l.includes("lead") || l.includes("expert")) {
      return "admin-problems__diff--hard";
    }
    return "admin-problems__diff--easy";
  };

  return (
    <div className="admin-problems">
      {/* ── Header ── */}
      <div className="admin-problems__header">
        <div>
          <h1 className="admin-problems__title">Ngân Hàng Câu Hỏi</h1>
          <span className="admin-problems__meta">
            Tổng cộng {totalElements} câu hỏi trong cơ sở dữ liệu
          </span>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button
            onClick={() => setShowBatchModal(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.6rem 1.2rem",
              backgroundColor: "#FFFFFF",
              color: "#1C1C1C",
              border: "1px solid #1C1C1C",
              borderRadius: 0,
              fontFamily: "var(--font-label)",
              fontSize: "0.6875rem",
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.15s",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              boxShadow: "3px 3px 0px #1C1C1C",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translate(-1px, -1px)";
              e.currentTarget.style.boxShadow = "5px 5px 0px #1C1C1C";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "3px 3px 0px #1C1C1C";
            }}
          >
            <FiUploadCloud size={15} />
            Import JSON
          </button>
          <button className="admin-problems__create-btn" onClick={handleOpenCreate}>
            <FiPlus size={15} />
            Tạo Câu Hỏi Mới
          </button>
        </div>
      </div>

      {/* ── Stats Cards ── */}
      <div className="admin-problems__stats">
        <div className="admin-problems__stat-card">
          <FiBookOpen size={20} />
          <div>
            <span className="admin-problems__stat-value">{totalElements}</span>
            <span className="admin-problems__stat-label">Tổng Số Câu</span>
          </div>
        </div>

        <div className="admin-problems__stat-card admin-problems__stat-card--easy">
          <FiAward size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {questions.filter((q) => (q.level || "").toLowerCase().includes("junior")).length}
            </span>
            <span className="admin-problems__stat-label">Junior / Entry (trang này)</span>
          </div>
        </div>

        <div className="admin-problems__stat-card admin-problems__stat-card--medium">
          <FiAward size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {questions.filter((q) => (q.level || "").toLowerCase().includes("mid")).length}
            </span>
            <span className="admin-problems__stat-label">Mid-Level (trang này)</span>
          </div>
        </div>

        <div className="admin-problems__stat-card admin-problems__stat-card--hard">
          <FiLayers size={20} />
          <div>
            <span className="admin-problems__stat-value">
              {filterOptions.categories.length}
            </span>
            <span className="admin-problems__stat-label">Danh Mục (Categories)</span>
          </div>
        </div>
      </div>

      {/* ── Success banner ── */}
      {successMessage && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.75rem 1rem",
            backgroundColor: "rgba(46, 125, 50, 0.08)",
            border: "1px solid #2E7D32",
            borderRadius: 0,
            boxShadow: "2px 2px 0px #2E7D32",
            color: "#2E7D32",
            fontFamily: "var(--font-label)",
            fontSize: "0.75rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            marginBottom: "1.5rem",
          }}
        >
          <FiCheck size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* ── Error Banner ── */}
      {(error || listError) && (
        <div className="admin-problems__error" role="alert">
          <FiAlertTriangle size={16} />
          <span>{error || listError}</span>
          <button onClick={() => { setError(null); refreshQuestions(); }}>Thử lại</button>
        </div>
      )}
      {metadataError && (
        <div className="admin-problems__error" role="alert">
          <span>{metadataError}</span>
          <button onClick={refreshMetadata}>Tải lại bộ lọc</button>
        </div>
      )}

      {/* ── Search & Filter Toolbar ── */}
      <div className="admin-problems__toolbar">
        <div className="admin-problems__search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Tìm theo nội dung câu hỏi hoặc đáp án..."
            value={filters.keyword}
            onChange={handleSearch}
            className="admin-problems__search-input"
          />
        </div>

        {/* Category dropdown */}
        <select
          value={filters.category}
          onChange={(e) => handleCategoryFilter(e.target.value)}
          style={{
            height: 38,
            padding: "0 0.85rem",
            border: "1px solid #1C1C1C",
            borderRadius: 0,
            backgroundColor: "#FFFFFF",
            color: "#1C1C1C",
            fontFamily: "var(--font-label)",
            fontSize: "0.6875rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            cursor: "pointer",
            outline: "none",
          }}
        >
          <option value="">TẤT CẢ DANH MỤC</option>
          {filterOptions.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Level filter */}
        <div className="admin-problems__filters">
          {Array.from(new Set(["", ...filterOptions.levels, filters.level || ""])).map((lvl) => (
            <button
              key={lvl}
              className={`admin-problems__filter-btn ${filters.level === lvl ? "admin-problems__filter-btn--active" : ""}`}
              onClick={() => handleLevelFilter(lvl)}
            >
              {lvl || "Tất cả"}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="admin-problems__table-wrapper">
        {isLoading ? (
          <div className="admin-problems__loading">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải danh sách câu hỏi...</p>
          </div>
        ) : listError ? (
          <div className="admin-problems__empty"><p>Không thể tải danh sách câu hỏi</p></div>
        ) : questions.length === 0 ? (
          <div className="admin-problems__empty">
            <FiHelpCircle size={40} />
            <p>Không tìm thấy câu hỏi nào</p>
          </div>
        ) : (
          <table className="admin-problems__table">
            <thead>
              <tr>
                <th style={{ width: 45 }}>#</th>
                <th style={{ width: "32%" }}>Câu Hỏi</th>
                <th style={{ width: "16%" }}>Danh Mục / Lĩnh Vực</th>
                <th style={{ width: "10%" }}>Cấp Độ</th>
                <th style={{ width: "16%" }}>Target Roles</th>
                <th style={{ width: "14%" }}>Skills</th>
                <th style={{ width: "12%", textAlign: "right" }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q, idx) => (
                <tr key={q.id}>
                  {/* Index */}
                  <td style={{ color: "#9CA3AF", fontSize: 12, fontFamily: "var(--font-label)" }}>
                    {filters.page * filters.size + idx + 1}
                  </td>

                  {/* Question text */}
                  <td>
                    <div
                      onClick={() => setDetailTarget(q)}
                      style={{
                        fontWeight: 600,
                        color: "#1C1C1C",
                        cursor: "pointer",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        lineHeight: 1.45,
                      }}
                      title={q.question}
                    >
                      {q.question}
                    </div>
                  </td>

                  {/* Category & Domain */}
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span className="admin-problems__category" style={{ color: "#1C1C1C", fontWeight: 700 }}>
                      {q.category}
                      </span>
                      {q.domain && (
                        <span
                          style={{
                            fontFamily: "var(--font-label)",
                            fontSize: "0.625rem",
                            fontWeight: 600,
                            color: "rgba(28, 28, 28, 0.5)",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          {q.domain}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Level */}
                  <td>
                    <span className={`admin-problems__diff ${getLevelClass(q.level)}`}>
                      {q.level}
                    </span>
                  </td>

                  {/* Target Roles */}
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {(q.targetRoles || []).slice(0, 2).map((role, rIdx) => (
                        <span
                          key={rIdx}
                          style={{
                            display: "inline-block",
                            padding: "0.15rem 0.45rem",
                            border: "1px solid rgba(28, 28, 28, 0.25)",
                            borderRadius: 0,
                            backgroundColor: "#FFFFFF",
                            color: "#1C1C1C",
                            fontFamily: "var(--font-label)",
                            fontSize: "0.625rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          {role}
                        </span>
                      ))}
                      {(q.targetRoles || []).length > 2 && (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "0.15rem 0.35rem",
                            border: "1px solid rgba(28, 28, 28, 0.15)",
                            borderRadius: 0,
                            fontFamily: "var(--font-label)",
                            fontSize: "0.625rem",
                            fontWeight: 700,
                            color: "rgba(28, 28, 28, 0.5)",
                          }}
                        >
                          +{q.targetRoles.length - 2}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Skills */}
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {(q.skills || []).slice(0, 2).map((s, sIdx) => (
                        <span
                          key={sIdx}
                          style={{
                            display: "inline-block",
                            padding: "0.15rem 0.45rem",
                            border: "1px solid rgba(138, 109, 31, 0.35)",
                            borderRadius: 0,
                            backgroundColor: "rgba(138, 109, 31, 0.08)",
                            color: "#8A6D1F",
                            fontFamily: "var(--font-label)",
                            fontSize: "0.625rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          {s}
                        </span>
                      ))}
                      {(q.skills || []).length > 2 && (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "0.15rem 0.35rem",
                            border: "1px solid rgba(138, 109, 31, 0.2)",
                            borderRadius: 0,
                            fontFamily: "var(--font-label)",
                            fontSize: "0.625rem",
                            fontWeight: 700,
                            color: "#8A6D1F",
                          }}
                        >
                          +{q.skills.length - 2}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td style={{ textAlign: "right" }}>
                    <div className="admin-console__actions"><ContentStatusActions kind="question-bank" id={q.id} title={q.question} status={q.status} version={q.version} onChanged={refreshQuestions} /></div>
                    <div className="admin-problems__actions" style={{ justifyContent: "flex-end" }}>
                      <button
                        className="admin-problems__action-btn"
                        title="Xem chi tiết câu hỏi"
                        onClick={() => setDetailTarget(q)}
                      >
                        <FiEye size={14} />
                      </button>
                      <button
                        className="admin-problems__action-btn admin-problems__action-btn--edit"
                        title="Sửa câu hỏi"
                        onClick={() => handleOpenEdit(q)}
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        className="admin-problems__action-btn admin-problems__action-btn--delete"
                        title="Lưu trữ câu hỏi"
                        disabled={q.status === "ARCHIVED"}
                        onClick={() => setDeleteTarget(q)}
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

      {/* ── Pagination (Consistent with Admin Problems & Users) ── */}
      {totalPages > 1 && (
        <div className="admin-problems__pagination" style={{ marginTop: "1.5rem" }}>
          <button
            className="admin-problems__page-btn"
            disabled={filters.page === 0}
            onClick={() => handlePageChange(filters.page - 1)}
            title="Trang trước"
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
            disabled={filters.page >= totalPages - 1}
            onClick={() => handlePageChange(filters.page + 1)}
            title="Trang sau"
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      )}

      {/* ── Summary Counter ── */}
      {totalElements > 0 && (
        <div
          style={{
            textAlign: "center",
            marginTop: "0.75rem",
            fontFamily: "var(--font-label)",
            fontSize: "0.6875rem",
            fontWeight: 700,
            color: "rgba(28, 28, 28, 0.5)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Hiển thị {filters.page * filters.size + 1} –{" "}
          {Math.min((filters.page + 1) * filters.size, totalElements)} trên tổng số{" "}
          {totalElements} câu hỏi
        </div>
      )}

      {/* ── Create / Edit Modal ── */}
      {showFormModal && (
        <AdminQuestionBankFormModal
          key={editTarget?.id || "create"}
          question={editTarget}
          categories={filterOptions.categories}
          levels={filterOptions.levels}
          domains={filterOptions.domains}
          onSave={handleSaveQuestion}
          onClose={() => {
            setShowFormModal(false);
            setEditTarget(null);
          }}
          isSaving={isSaving}
        />
      )}

      {/* ── Batch Import Modal ── */}
      {showBatchModal && (
        <AdminQuestionBankBatchModal
          onImport={handleBatchImport}
          onClose={() => setShowBatchModal(false)}
          isImporting={isImporting}
        />
      )}

      {/* ── Detail Modal ── */}
      {detailTarget && (
        <AdminQuestionBankDetailModal
          question={detailTarget}
          onClose={() => setDetailTarget(null)}
          onEdit={() => handleOpenEdit(detailTarget)}
        />
      )}

      {/* ── Delete Confirmation Dialog ── */}
      {deleteTarget && (
        <div
          className="admin-problems__delete-overlay"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="admin-problems__delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-problems__delete-icon">
              <FiAlertTriangle size={24} />
            </div>
            <h3 className="admin-problems__delete-title">Xác nhận lưu trữ câu hỏi</h3>
            <p className="admin-problems__delete-desc">
              Câu hỏi sẽ được ẩn khỏi ngân hàng câu hỏi của người dùng. Bạn có thể khôi phục bản nháp và xuất bản lại sau.
            </p>
            <p
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#1C1C1C",
                backgroundColor: "#FFFFFF",
                border: "1px solid #1C1C1C",
                borderRadius: 0,
                padding: "8px 12px",
                marginBottom: 16,
              }}
            >
              {deleteTarget.question}
            </p>
            <div className="admin-problems__delete-actions">
              <button
                className="admin-problems__delete-cancel"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Hủy
              </button>
              <button
                className="admin-problems__delete-confirm"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
              >
                {isDeleting ? "Đang lưu trữ..." : "Lưu trữ câu hỏi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
