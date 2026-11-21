import { useEffect, useState } from "react";
import { FiDatabase, FiSearch, FiPlus, FiRefreshCw, FiEdit2, FiTrash2, FiFileText, FiAlertTriangle, FiCheck, FiX, FiLink } from "react-icons/fi";
import Pagination from "../../components/ui/Pagination";
import adminService from "../../services/adminService";
import type { PaginatedResponse } from "../../types";
import type { KnowledgeDocument } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";
import AdminActionModal from "./AdminActionModal";
import AdminKnowledgeForm from "./AdminKnowledgeForm";

export default function AdminKnowledgeManager() {
  const [page, setPage] = useState(0), [size, setSize] = useState(12), [revision, setRevision] = useState(0);
  const [search, setSearch] = useState(""), [keyword, setKeyword] = useState("");
  const [editing, setEditing] = useState<KnowledgeDocument | "new" | null>(null);
  const [deleting, setDeleting] = useState<KnowledgeDocument | null>(null);
  const [notice, setNotice] = useState("");
  const key = JSON.stringify([page, size, keyword, revision]);
  const [loaded, setLoaded] = useState<{ key: string; data?: PaginatedResponse<KnowledgeDocument>; error?: string }>();
  const current = loaded?.key === key ? loaded : undefined;
  useEffect(() => {
    const controller = new AbortController();
    void adminService.getKnowledge(page, size, keyword, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(0, data.totalPages - 1);
      if (page > lastPage) { setPage(lastPage); return; }
      setLoaded({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ key, error: getApiErrorMessage(error, "Không tải được kho tri thức AI.") });
    });
    return () => controller.abort();
  }, [key, page, size, keyword]);
  const refresh = () => setRevision(value => value + 1);
  const data = current?.data;
  const clearSearch = () => { setSearch(""); setKeyword(""); setPage(0); refresh(); };
  const metadataText = (document: KnowledgeDocument, field: string) => typeof document.metadata[field] === "string" ? String(document.metadata[field]) : "";
  return <section className="admin-ai-console__panel admin-ai-console__knowledge" aria-labelledby="ai-knowledge-title">
    <header className="admin-ai-console__panel-heading"><h2 id="ai-knowledge-title"><FiDatabase size={18} />Kho tri thức AI (RAG)</h2>
      <div className="admin-ai-console__actions"><button className="admin-ai-console__button" disabled={!current} onClick={refresh}><FiRefreshCw size={13} />Tải lại kho tri thức</button>
        <button className="admin-ai-console__button admin-ai-console__button--primary" onClick={() => setEditing("new")}><FiPlus size={14} />Thêm tài liệu</button></div>
    </header>
    <form className="admin-ai-console__filters" onSubmit={event => { event.preventDefault(); setKeyword(search.trim()); setPage(0); refresh(); }}>
      <label className="admin-ai-console__search" htmlFor="knowledge-search"><span className="admin-ai-console__sr-only">Tìm tài liệu</span><FiSearch size={16} aria-hidden="true" /><input id="knowledge-search" value={search} maxLength={200} placeholder="Nội dung, loại tài liệu hoặc nguồn" onChange={event => setSearch(event.target.value)} /></label>
      <button className="admin-ai-console__button" type="submit">Tìm kiếm</button>
      {(search || keyword) && <button type="button" className="admin-ai-console__text-button" onClick={clearSearch}><FiX size={13} />Xóa tìm kiếm</button>}
      <span className="admin-ai-console__total">{data ? data.totalElements.toLocaleString("vi-VN") + (keyword ? " tài liệu khớp tìm kiếm" : " tài liệu trong kho") : current?.error ? "Chưa tải được dữ liệu" : "Đang tải dữ liệu…"}</span>
    </form>
    {notice && <div role="status" className="admin-ai-console__notice"><FiCheck size={16} /><span>{notice}</span><button className="admin-ai-console__icon-button" aria-label="Đóng thông báo" onClick={() => setNotice("")}><FiX size={14} /></button></div>}
    {!current && <div className="admin-ai-console__state" role="status"><FiRefreshCw className="admin-ai-console__spin" size={24} /><p>Đang tải kho tri thức…</p></div>}
    {current?.error && <div role="alert" className="admin-ai-console__state admin-ai-console__state--error"><FiAlertTriangle size={28} /><h3>Chưa tải được kho tri thức</h3><p>{current.error}</p><button className="admin-ai-console__button" onClick={refresh}><FiRefreshCw size={14} />Thử lại tải tài liệu</button></div>}
    {data && <>{data.content.length === 0 ? <div className="admin-ai-console__state"><FiFileText size={28} /><h3>{keyword ? "Không tìm thấy tài liệu phù hợp." : "Kho tri thức chưa có tài liệu."}</h3><p>{keyword ? "Thử một từ khóa khác hoặc xóa tìm kiếm để xem lại kho tri thức." : "Thêm tài liệu tham khảo đầu tiên để AI sử dụng khi tìm kiếm."}</p>{keyword && <button className="admin-ai-console__button" onClick={clearSearch}>Xem tất cả tài liệu</button>}</div> :
      <div className="admin-ai-console__table-wrap" role="region" aria-label="Bảng tài liệu tri thức" tabIndex={0}><table><thead><tr><th scope="col">Tài liệu</th><th scope="col">Phân loại</th><th scope="col">Nguồn tài liệu</th><th scope="col">Thao tác</th></tr></thead><tbody>{data.content.map(document => <tr key={document.id}>
        <td><span className="admin-ai-console__document-id"><FiFileText size={12} />#{document.id}</span><p className="admin-ai-console__preview">{document.content}</p><details><summary>Xem toàn bộ tài liệu</summary><pre>{document.content}</pre><strong>Thông tin phân loại</strong><pre>{JSON.stringify(document.metadata, null, 2)}</pre></details></td>
        <td>{metadataText(document, "doc_type") && <span className="admin-ai-console__type">{metadataText(document, "doc_type")}</span>}{["role", "level"].map(field => metadataText(document, field) ? <small key={field}>{metadataText(document, field)}</small> : null)}{!["doc_type", "role", "level"].some(field => metadataText(document, field)) && <span className="admin-ai-console__muted">Chưa phân loại</span>}</td>
        <td><span className="admin-ai-console__source"><FiLink size={12} />{metadataText(document, "source_file") || "Chưa có nguồn"}</span></td>
        <td><div className="admin-ai-console__row-actions"><button className="admin-ai-console__icon-button" title="Sửa" aria-label="Sửa" onClick={() => setEditing(document)}><FiEdit2 size={14} /></button><button className="admin-ai-console__icon-button admin-ai-console__icon-button--danger" title="Xóa" aria-label="Xóa" onClick={() => setDeleting(document)}><FiTrash2 size={14} /></button></div></td>
      </tr>)}</tbody></table></div>}
      <div className="admin-ai-console__pagination"><Pagination page={page} pageSize={size} totalElements={data.totalElements} totalPages={data.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} /></div>
    </>}
    {editing && <AdminKnowledgeForm document={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => {
      setNotice(editing === "new" ? "Đã thêm tài liệu và tạo embedding." : "Đã lưu tài liệu và cập nhật embedding."); setEditing(null); refresh();
    }} />}
    {deleting && <AdminActionModal title="Xóa tài liệu tri thức" description={`Xóa tài liệu #${deleting.id} khỏi kho tri thức? AI sẽ không còn tìm kiếm được tài liệu này.`}
      confirmLabel="Xóa tài liệu" requireIdentity={false} onClose={() => setDeleting(null)} onConfirm={async () => {
        await adminService.deleteKnowledge(deleting); setDeleting(null); setNotice("Đã xóa tài liệu khỏi kho tri thức."); refresh();
      }} />}
  </section>;
}
