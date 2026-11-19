import { useEffect, useState } from "react";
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
  return <section aria-labelledby="ai-knowledge-title">
    <header className="admin-console__header"><div><h2 id="ai-knowledge-title">Kho tri thức AI (RAG)</h2>
      <p>Tài liệu tham khảo giúp AI trả lời và đặt câu hỏi. Nội dung này được quản lý riêng với Ngân hàng câu hỏi.</p></div>
      <div className="admin-console__actions"><button className="admin-button" disabled={!current} onClick={refresh}>Tải lại kho tri thức</button>
        <button className="admin-button admin-button--gold" onClick={() => setEditing("new")}>Thêm tài liệu</button></div>
    </header>
    <form className="admin-console__filters" onSubmit={event => { event.preventDefault(); setKeyword(search.trim()); setPage(0); }}>
      <label htmlFor="knowledge-search">Tìm tài liệu<input id="knowledge-search" value={search} maxLength={200} placeholder="Nội dung, loại tài liệu hoặc nguồn" onChange={event => setSearch(event.target.value)} /></label>
      <button className="admin-button" type="submit">Tìm kiếm</button>
    </form>
    {notice && <p role="status" className="admin-console__notice">{notice}</p>}
    {!current && <p role="status">Đang tải kho tri thức…</p>}
    {current?.error && <p role="alert" className="admin-console__notice admin-console__notice--error">{current.error}</p>}
    {data && <>{data.content.length === 0 ? <p className="admin-console__notice">{keyword ? "Không tìm thấy tài liệu phù hợp." : "Kho tri thức chưa có tài liệu."}</p> :
      <div className="admin-console__table"><table><thead><tr><th>Tài liệu</th><th>Phân loại</th><th>Thao tác</th></tr></thead><tbody>{data.content.map(document => <tr key={document.id}>
        <td><strong>#{document.id}</strong><p className="admin-ai__preview">{document.content}</p><details><summary>Xem toàn bộ tài liệu</summary><pre>{document.content}</pre><strong>Thông tin phân loại</strong><pre>{JSON.stringify(document.metadata, null, 2)}</pre></details></td>
        <td>{["doc_type", "role", "level", "source_file"].map(field => typeof document.metadata[field] === "string" && document.metadata[field] ? <small key={field}>{String(document.metadata[field])}</small> : null)}</td>
        <td><div className="admin-console__actions"><button className="admin-button" onClick={() => setEditing(document)}>Sửa</button><button className="admin-button" onClick={() => setDeleting(document)}>Xóa</button></div></td>
      </tr>)}</tbody></table></div>}
      <Pagination page={page} pageSize={size} totalElements={data.totalElements} totalPages={data.totalPages} onPageChange={setPage} onPageSizeChange={value => { setSize(value); setPage(0); }} />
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
