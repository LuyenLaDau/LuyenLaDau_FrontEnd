import { useState, useEffect, useRef } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiCode, FiCheck,
  FiAlertTriangle, FiRefreshCw, FiX, FiClock, FiLayers, FiZap,
} from "react-icons/fi";
import adminService from "../../services/adminService";
import ContentStatusActions from "./ContentStatusActions";
import AdminActionModal from "./AdminActionModal";
import AdminProblemFormModal from "./AdminProblemFormModal";
import Pagination from "../../components/ui/Pagination";
import type { PaginatedResponse } from "../../types";
import "./AdminContent.css";
import "./AdminProblemManagementPage.css";
import type {
  AdminProblemResponse, AdminProblemFilters, CreateProblemRequest,
} from "../../types/admin.types";

const difficultyLabels = { EASY: "Dễ", MEDIUM: "Trung bình", HARD: "Khó" };

/**
 * AdminProblemManagementPage — Quản lý bài Code (Problems)
 * CRUD problems + test cases, search/filter, phân trang.
 * 100% real API — no mock data.
 */
export default function AdminProblemManagementPage() {
  // ── State ──
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [maxTimeLimitSeconds, setMaxTimeLimitSeconds] = useState<number | null>(null);
  const [limitsError, setLimitsError] = useState<string | null>(null);
  const [limitsRefreshKey, setLimitsRefreshKey] = useState(0);
  const editRequest = useRef<AbortController | null>(null);
  const [formTrigger, setFormTrigger] = useState<HTMLElement | null>(null);
  const saving = useRef(false);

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
    setFormTrigger(document.activeElement as HTMLElement | null);
    editRequest.current?.abort();
    setOpeningId(null);
    setEditTarget(null);
    setShowForm(true);
  };

  // Open edit form — fetch full detail first
  const handleEdit = async (problem: AdminProblemResponse) => {
    setFormTrigger(document.activeElement as HTMLElement | null);
    editRequest.current?.abort();
    const controller = new AbortController();
    editRequest.current = controller;
    setOpeningId(problem.id);
    try {
      const detail = await adminService.getProblemById(problem.id, controller.signal);
      if (controller.signal.aborted) return;
      setEditTarget(detail);
      setShowForm(true);
    } catch (err: unknown) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err, "Không thể tải chi tiết bài"));
    } finally {
      if (editRequest.current === controller) {
        editRequest.current = null;
        if (!controller.signal.aborted) setOpeningId(null);
      }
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
      setNotice(editTarget ? "Đã cập nhật bài tập." : "Đã tạo bài tập ở trạng thái bản nháp.");
      setEditTarget(null);
      refreshProblems();
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await adminService.deleteProblem(deleteTarget.id);
    setDeleteTarget(null);
    setNotice("Đã xóa bài tập và giữ nguyên lịch sử bài làm.");
    refreshProblems();
  };

  const hasFilters = !!(filters.keyword || filters.difficulty || filters.category);
  const clearFilters = () => setFilters(previous => ({ ...previous, keyword: "", difficulty: "", category: "", page: 0 }));
  const refreshAll = () => { refreshProblems(); setMaxTimeLimitSeconds(null); setLimitsError(null); setLimitsRefreshKey(previous => previous + 1); };
  const metrics = [
    { label: "Bài tập khớp bộ lọc", value: totalElements, note: "", icon: FiCode },
    { label: "Dễ", value: problems.filter(problem => problem.difficulty === "EASY").length, note: "Trong trang hiện tại", icon: FiZap },
    { label: "Trung bình", value: problems.filter(problem => problem.difficulty === "MEDIUM").length, note: "Trong trang hiện tại", icon: FiLayers },
    { label: "Khó", value: problems.filter(problem => problem.difficulty === "HARD").length, note: "Trong trang hiện tại", icon: FiCode },
  ];
  const count = (value: number) => value.toLocaleString("vi-VN");
  const date = (value: string) => value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString("vi-VN") : "—";
  return <div className="admin-problem-console">
    <header className="admin-problem-console__header"><h1>Quản lý bài tập</h1><div className="admin-problem-console__header-actions">
      <button className="admin-problem-console__button" disabled={isLoading} onClick={refreshAll}><FiRefreshCw size={14} />Làm mới dữ liệu</button>
      <button className="admin-problem-console__button admin-problem-console__button--primary" disabled={maxTimeLimitSeconds === null} onClick={handleCreate}><FiPlus size={15} />Thêm bài tập</button>
    </div></header>
    <section className="admin-problem-console__metrics" aria-label="Thống kê bài tập" aria-busy={isLoading}>{metrics.map(({ label, value, note, icon: Icon }) => <article key={label}><div><span>{label}</span><Icon size={18} aria-hidden="true" /></div><strong>{current?.data ? count(value) : "—"}</strong>{note && <p>{note}</p>}</article>)}</section>
    {notice && <div className="admin-problem-console__notice" role="status"><FiCheck size={17} /><span>{notice}</span><button className="admin-problem-console__icon-button" aria-label="Đóng thông báo" onClick={() => setNotice("")}><FiX size={15} /></button></div>}
    {limitsError && <div className="admin-problem-console__notice admin-problem-console__notice--error" role="alert"><FiAlertTriangle size={17} /><span>{limitsError}</span><button className="admin-problem-console__text-button" onClick={() => setLimitsRefreshKey(previous => previous + 1)}>Thử lại</button></div>}
    {error && <div className="admin-problem-console__notice admin-problem-console__notice--error" role="alert"><FiAlertTriangle size={17} /><span>{error}</span><button className="admin-problem-console__icon-button" aria-label="Đóng thông báo lỗi" onClick={() => setError(null)}><FiX size={15} /></button></div>}
    <section className="admin-problem-console__panel" aria-labelledby="admin-problem-list-title">
      <div className="admin-problem-console__panel-header"><div><h2 id="admin-problem-list-title">Danh sách bài tập</h2><p>{current?.data ? count(totalElements) + " bài khớp bộ lọc" : listError ? "Chưa tải được danh sách bài tập" : "Đang cập nhật danh sách…"}</p></div>
        <label className="admin-problem-console__search"><span className="admin-problem-console__sr-only">Tìm bài tập</span><FiSearch size={17} aria-hidden="true" /><input maxLength={200} placeholder="Tìm kiếm theo tiêu đề..." value={filters.keyword} onChange={handleSearch} />{filters.keyword && <button className="admin-problem-console__icon-button" aria-label="Xóa từ khóa tìm kiếm" onClick={() => setFilters(previous => ({ ...previous, keyword: "", page: 0 }))}><FiX size={14} /></button>}</label>
      </div>
      <div className="admin-problem-console__toolbar"><div className="admin-problem-console__difficulty" role="group" aria-label="Lọc theo độ khó">{(["", "EASY", "MEDIUM", "HARD"] as const).map(difficulty => <button key={difficulty} aria-pressed={filters.difficulty === difficulty} onClick={() => handleDifficultyFilter(difficulty)}>{difficulty ? difficultyLabels[difficulty] : "Tất cả"}</button>)}</div>
        {hasFilters && <button className="admin-problem-console__text-button" onClick={clearFilters}><FiX size={13} />Xóa bộ lọc</button>}
      </div>
      {isLoading ? <div className="admin-problem-console__state" role="status"><FiRefreshCw className="admin-problem-console__spin" size={24} /><p>Đang tải danh sách...</p></div> : listError ?
        <div className="admin-problem-console__state admin-problem-console__state--error" role="alert"><FiAlertTriangle size={30} /><h3>Chưa tải được bài tập</h3><p>{listError}</p><button className="admin-problem-console__button" onClick={refreshProblems}><FiRefreshCw size={14} />Thử lại</button></div> : problems.length === 0 ?
        <div className="admin-problem-console__state"><FiCode size={30} /><h3>Không tìm thấy bài nào</h3><p>{hasFilters ? "Thử một từ khóa khác hoặc xóa bộ lọc để xem lại danh sách." : "Thêm bài tập đầu tiên cho buổi luyện lập trình."}</p><button className="admin-problem-console__button" disabled={!hasFilters && maxTimeLimitSeconds === null} onClick={hasFilters ? clearFilters : handleCreate}>{hasFilters ? "Xem tất cả bài tập" : "Thêm bài tập"}</button></div> :
        <div className="admin-problem-console__table-wrap" role="region" aria-label="Bảng bài tập" tabIndex={0}><table><thead><tr><th scope="col">Bài tập</th><th scope="col">Phân loại</th><th scope="col">Kiểm thử</th><th scope="col">Trạng thái</th><th scope="col">Ngày tạo</th><th scope="col">Thao tác</th></tr></thead><tbody>{problems.map(problem => <tr key={problem.id}>
          <td><span className="admin-problem-console__code">{problem.code}</span><button className="admin-problem-console__title" disabled={maxTimeLimitSeconds === null || openingId === problem.id} onClick={() => { void handleEdit(problem); }}>{problem.title}</button>{problem.description && <p className="admin-problem-console__description">{problem.description}</p>}</td>
          <td><span className={"admin-problem-console__badge admin-problem-console__badge--" + problem.difficulty.toLowerCase()}>{difficultyLabels[problem.difficulty]}</span><small className="admin-problem-console__category"><FiLayers size={11} />{problem.category}</small></td>
          <td><span className="admin-problem-console__test-count"><b>{count(problem.testCaseCount)}</b> ca kiểm thử</span><small className="admin-problem-console__accepted">Tỷ lệ đạt: {problem.acceptedRate || "Chưa có bài nộp"}</small>{problem.timeLimitSeconds != null && <small className="admin-problem-console__time-limit"><FiClock size={10} />{problem.timeLimitSeconds} giây / lượt</small>}</td>
          <td><div className="admin-problem-console__publication"><ContentStatusActions kind="problems" id={problem.id} title={problem.title} status={problem.status} version={problem.version} onChanged={refreshProblems} /></div></td>
          <td><time dateTime={problem.createdAt}>{date(problem.createdAt)}</time></td>
          <td><div className="admin-problem-console__actions"><button className="admin-problem-console__icon-button" title="Sửa bài" aria-label="Sửa bài" disabled={maxTimeLimitSeconds === null || openingId === problem.id} onClick={() => { void handleEdit(problem); }}>{openingId === problem.id ? <FiRefreshCw className="admin-problem-console__spin" size={14} /> : <FiEdit2 size={14} />}</button><button className="admin-problem-console__icon-button" title="Xóa bài tập" aria-label="Xóa bài tập" onClick={() => setDeleteTarget(problem)}><FiTrash2 size={14} /></button></div></td>
        </tr>)}</tbody></table></div>}
      {!isLoading && !listError && <div className="admin-problem-console__pagination"><Pagination page={filters.page} pageSize={filters.size} totalElements={totalElements} totalPages={totalPages} onPageChange={handlePageChange} onPageSizeChange={size => setFilters(previous => ({ ...previous, size, page: 0 }))} /></div>}
    </section>
    {showForm && <AdminProblemFormModal problem={editTarget} onSave={handleSave} onClose={() => { setShowForm(false); setEditTarget(null); }} isSaving={isSaving} maxTimeLimitSeconds={maxTimeLimitSeconds ?? 60} returnFocusTo={formTrigger} />}
    {deleteTarget && <AdminActionModal title="Xác nhận xóa bài tập" description={deleteTarget.code + " — " + deleteTarget.title + ". Bài sẽ bị xóa khỏi danh sách quản lý và luyện tập, không thể khôi phục từ giao diện. Lịch sử bài làm và kết quả của người dùng được giữ nguyên."} confirmLabel="Xóa bài tập" requireIdentity={false} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteConfirm} />}
  </div>;
}
