import { useState, useEffect } from "react";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiArchive,
  FiEye,
  FiAlertTriangle,
  FiBookOpen,
  FiUploadCloud,
  FiLayers,
  FiRefreshCw,
  FiX,
  FiCheck,
} from "react-icons/fi";
import adminService from "../../services/adminService";
import ContentStatusActions from "./ContentStatusActions";
import AdminActionModal from "./AdminActionModal";
import AdminQuestionBankFormModal from "./AdminQuestionBankFormModal";
import AdminQuestionBankBatchModal from "./AdminQuestionBankBatchModal";
import AdminQuestionBankDetailModal from "./AdminQuestionBankDetailModal";
import Pagination from "../../components/ui/Pagination";
import "./AdminContent.css";
import "./AdminQuestionBankManagementPage.css";
import type {
  AdminQuestionBankResponse,
  AdminQuestionBankFilters,
  CreateAdminQuestionRequest,
  UpdateAdminQuestionRequest,
} from "../../types/admin.types";
import type { QuestionBankFilters, PaginatedResponse } from "../../types";

const count = (value: number) => value.toLocaleString("vi-VN");
function Tags({ values, skills = false }: { values: string[]; skills?: boolean }) {
  return <div className={"admin-question-console__tags" + (skills ? " admin-question-console__tags--skills" : "")}>
    {values.slice(0, 2).map((value, index) => <span key={index}>{value}</span>)}
    {values.length > 2 && <span title={values.slice(2).join(", ")}>+{values.length - 2}</span>}
  </div>;
}

export default function AdminQuestionBankManagementPage() {
  // ── State ──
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
    size: 12,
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
    await adminService.deleteQuestion(deleteTarget.id);
    setSuccessMessage("Đã lưu trữ câu hỏi. Bạn có thể khôi phục bản nháp sau.");
    setDeleteTarget(null);
    refreshMetadata();
    refreshQuestions();
  };

  const refreshAll = () => { refreshQuestions(); refreshMetadata(); };
  const hasFilters = !!(filters.keyword || filters.category || filters.level || filters.domain);
  const clearFilters = () => setFilters(previous => ({ ...previous, keyword: "", category: "", level: "", domain: "", page: 0 }));
  const metrics = [
    { label: "Câu hỏi khớp bộ lọc", value: totalElements, note: "", icon: FiBookOpen },
    { label: "Đã xuất bản", value: questions.filter(question => !question.status || question.status === "PUBLISHED").length, note: "Trong trang hiện tại", icon: FiCheck },
    { label: "Bản nháp", value: questions.filter(question => question.status === "DRAFT").length, note: "Trong trang hiện tại", icon: FiEdit2 },
    { label: "Đã lưu trữ", value: questions.filter(question => question.status === "ARCHIVED").length, note: "Trong trang hiện tại", icon: FiArchive },
  ];
  const categories = Array.from(new Set([...filterOptions.categories, filters.category || ""])).filter(Boolean);
  const domains = Array.from(new Set([...filterOptions.domains, filters.domain || ""])).filter(Boolean);
  return <div className="admin-question-console">
    <header className="admin-question-console__header"><h1>Quản lý câu hỏi</h1><div className="admin-question-console__header-actions">
      <button className="admin-question-console__button" disabled={isLoading} onClick={refreshAll}><FiRefreshCw size={14} />Làm mới dữ liệu</button>
      <button className="admin-question-console__button" onClick={() => setShowBatchModal(true)}><FiUploadCloud size={15} />Import JSON</button>
      <button className="admin-question-console__button admin-question-console__button--primary" onClick={handleOpenCreate}><FiPlus size={15} />Thêm câu hỏi</button>
    </div></header>
    <section className="admin-question-console__metrics" aria-label="Thống kê câu hỏi" aria-busy={isLoading}>{metrics.map(({ label, value, note, icon: Icon }) => <article key={label}>
      <div><span>{label}</span><Icon size={18} aria-hidden="true" /></div><strong>{currentResult?.data ? count(value) : "—"}</strong>{note && <p>{note}</p>}
    </article>)}</section>
    {successMessage && <div className="admin-question-console__notice" role="status"><FiCheck size={17} /><span>{successMessage}</span><button className="admin-question-console__icon-button" aria-label="Đóng thông báo" onClick={() => setSuccessMessage(null)}><FiX size={16} /></button></div>}
    {metadataError && <div className="admin-question-console__notice admin-question-console__notice--error" role="alert"><FiAlertTriangle size={17} /><span>{metadataError}</span><button className="admin-question-console__text-button" onClick={refreshMetadata}>Tải lại bộ lọc</button></div>}
    <section className="admin-question-console__panel" aria-labelledby="admin-question-list-title">
      <div className="admin-question-console__panel-header"><div><h2 id="admin-question-list-title">Ngân hàng câu hỏi</h2><p>{currentResult?.data ? count(totalElements) + " câu hỏi khớp bộ lọc" : listError ? "Chưa tải được danh sách câu hỏi" : "Đang cập nhật danh sách…"}</p></div>
        <label className="admin-question-console__search"><span className="admin-question-console__sr-only">Tìm câu hỏi</span><FiSearch size={17} aria-hidden="true" /><input maxLength={200} placeholder="Tìm theo nội dung câu hỏi hoặc đáp án..." value={filters.keyword} onChange={handleSearch} />{filters.keyword && <button className="admin-question-console__icon-button" aria-label="Xóa từ khóa tìm kiếm" onClick={() => setFilters(previous => ({ ...previous, keyword: "", page: 0 }))}><FiX size={14} /></button>}</label>
      </div>
      <div className="admin-question-console__filters"><label>Danh mục<select aria-label="Danh mục" value={filters.category} onChange={event => handleCategoryFilter(event.target.value)}><option value="">Tất cả danh mục</option>{categories.map(category => <option key={category} value={category}>{category}</option>)}</select></label>
        <label>Lĩnh vực<select aria-label="Lĩnh vực" value={filters.domain} onChange={event => setFilters(previous => ({ ...previous, domain: event.target.value, page: 0 }))}><option value="">Tất cả lĩnh vực</option>{domains.map(domain => <option key={domain} value={domain}>{domain}</option>)}</select></label>
        {hasFilters && <button className="admin-question-console__text-button" onClick={clearFilters}><FiX size={13} />Xóa bộ lọc</button>}
      </div>
      <div className="admin-question-console__levels"><span>Cấp độ</span><div role="group" aria-label="Lọc theo cấp độ">{Array.from(new Set(["", ...filterOptions.levels, filters.level || ""])).map(level => <button key={level} aria-pressed={filters.level === level} onClick={() => handleLevelFilter(level)}>{level || "Tất cả"}</button>)}</div></div>
      {isLoading ? <div className="admin-question-console__state" role="status"><FiRefreshCw className="admin-question-console__spin" size={24} /><p>Đang tải danh sách câu hỏi...</p></div> : listError ?
        <div className="admin-question-console__state admin-question-console__state--error" role="alert"><FiAlertTriangle size={30} /><h3>Chưa tải được câu hỏi</h3><p>{listError}</p><button className="admin-question-console__button" onClick={refreshQuestions}><FiRefreshCw size={14} />Thử lại</button></div> : questions.length === 0 ?
        <div className="admin-question-console__state"><FiBookOpen size={30} /><h3>Không tìm thấy câu hỏi nào</h3><p>{hasFilters ? "Thử thay đổi từ khóa hoặc xóa bộ lọc để xem lại danh sách." : "Thêm câu hỏi đầu tiên hoặc nhập nội dung từ JSON."}</p><button className="admin-question-console__button" onClick={hasFilters ? clearFilters : handleOpenCreate}>{hasFilters ? "Xem tất cả câu hỏi" : "Thêm câu hỏi"}</button></div> :
        <div className="admin-question-console__table-wrap" role="region" aria-label="Bảng câu hỏi" tabIndex={0}><table><thead><tr><th scope="col">Nội dung câu hỏi</th><th scope="col">Phân loại</th><th scope="col">Vị trí & kỹ năng</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead><tbody>{questions.map((question, index) => <tr key={question.id}>
          <td><div className="admin-question-console__question-cell"><span className="admin-question-console__number">{String(filters.page * filters.size + index + 1).padStart(2, "0")}</span><div><button className="admin-question-console__question-title" onClick={() => setDetailTarget(question)} title={question.question}>{question.question}</button><p className="admin-question-console__answer">{question.answer}</p></div></div></td>
          <td><strong className="admin-question-console__category"><FiLayers size={12} />{question.category}</strong>{question.domain && <small className="admin-question-console__domain">{question.domain}</small>}<span className="admin-question-console__level-badge">{question.level}</span></td>
          <td><Tags values={question.targetRoles || []} /><Tags values={question.skills || []} skills />{!question.targetRoles?.length && !question.skills?.length && <span className="admin-question-console__muted">Chưa gắn vị trí / kỹ năng</span>}</td>
          <td><div className="admin-question-console__publication"><ContentStatusActions kind="question-bank" id={question.id} title={question.question} status={question.status} version={question.version} onChanged={refreshQuestions} /></div></td>
          <td><div className="admin-question-console__actions"><button className="admin-question-console__icon-button" title="Xem chi tiết câu hỏi" aria-label="Xem chi tiết câu hỏi" onClick={() => setDetailTarget(question)}><FiEye size={15} /></button><button className="admin-question-console__icon-button" title="Sửa câu hỏi" aria-label="Sửa câu hỏi" onClick={() => handleOpenEdit(question)}><FiEdit2 size={14} /></button><button className="admin-question-console__icon-button" title="Lưu trữ câu hỏi" aria-label="Lưu trữ câu hỏi" disabled={question.status === "ARCHIVED"} onClick={() => setDeleteTarget(question)}><FiArchive size={14} /></button></div></td>
        </tr>)}</tbody></table></div>}
      {!isLoading && !listError && <div className="admin-question-console__pagination"><Pagination page={filters.page} pageSize={filters.size} totalElements={totalElements} totalPages={totalPages} onPageChange={handlePageChange} onPageSizeChange={size => setFilters(previous => ({ ...previous, size, page: 0 }))} /></div>}
    </section>
    {showFormModal && <AdminQuestionBankFormModal key={editTarget?.id || "create"} question={editTarget} categories={filterOptions.categories} levels={filterOptions.levels} domains={filterOptions.domains} onSave={handleSaveQuestion} onClose={() => { setShowFormModal(false); setEditTarget(null); }} isSaving={isSaving} />}
    {showBatchModal && <AdminQuestionBankBatchModal onImport={handleBatchImport} onClose={() => setShowBatchModal(false)} isImporting={isImporting} />}
    {detailTarget && <AdminQuestionBankDetailModal question={detailTarget} onClose={() => setDetailTarget(null)} onEdit={() => handleOpenEdit(detailTarget)} />}
    {deleteTarget && <AdminActionModal title="Xác nhận lưu trữ câu hỏi" description={deleteTarget.question + ". Câu hỏi sẽ được ẩn khỏi ngân hàng câu hỏi của người dùng. Bạn có thể khôi phục bản nháp và xuất bản lại sau."} confirmLabel="Lưu trữ câu hỏi" requireIdentity={false} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteConfirm} />}
  </div>;
}
