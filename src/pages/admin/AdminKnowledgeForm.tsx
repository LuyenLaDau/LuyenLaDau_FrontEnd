import { useEffect, useRef, useState } from "react";
import { FiX, FiSave, FiRefreshCw } from "react-icons/fi";
import adminService from "../../services/adminService";
import type { KnowledgeDocument } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";
import { useAdminDialog } from "./useAdminDialog";

interface Props { document: KnowledgeDocument | null; onClose: () => void; onSaved: () => void }
export default function AdminKnowledgeForm({ document: target, onClose, onSaved }: Props) {
  const request = useRef<AbortController | null>(null);
  const [content, setContent] = useState(target?.content || "");
  const [metadata, setMetadata] = useState<Record<string, unknown>>(target?.metadata || { doc_type: "knowledge" });
  const [error, setError] = useState(""), [saving, setSaving] = useState(false);
  const { titleId, ...dialog } = useAdminDialog(onClose, saving);
  const contentId = titleId + "-content";
  useEffect(() => () => request.current?.abort(), []);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (request.current) return;
    if (!content.trim() || content.length > 4000) { setError("Nội dung tài liệu phải từ 1 đến 4.000 ký tự."); return; }
    const controller = new AbortController(); request.current = controller; setSaving(true); setError("");
    try {
      const input = { content: content.trim(), metadata };
      if (target) await adminService.updateKnowledge(target, input, controller.signal);
      else await adminService.createKnowledge(input, controller.signal);
      if (!controller.signal.aborted) onSaved();
    } catch (failure) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(failure, "Chưa lưu được tài liệu. Vui lòng thử lại."));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  };
  return <div className="admin-confirm-overlay"><div className="admin-confirm admin-ai-console__editor" {...dialog}>
    <header className="admin-ai-console__editor-header"><h2 id={titleId}>{target ? `Sửa tài liệu #${target.id}` : "Thêm tài liệu tri thức"}</h2><button type="button" className="admin-ai-console__icon-button" aria-label="Đóng form tài liệu" disabled={saving} onClick={onClose}><FiX size={19} /></button></header>
    <form onSubmit={event => { void save(event); }} className="admin-ai-console__editor-form">
      <div className="admin-ai-console__editor-body">
      <label htmlFor={contentId}>Nội dung tài liệu<textarea id={contentId} value={content} onChange={event => setContent(event.target.value)} rows={8} maxLength={4000} disabled={saving} required /></label>
      <span className="admin-ai-console__hint">{content.length}/4.000 ký tự</span>
      <div className="admin-ai-console__metadata">{[["doc_type", "Loại tài liệu"], ["role", "Vị trí"], ["level", "Cấp độ"], ["source_file", "Nguồn"]].map(([field, label]) =>
        <label key={field}>{label}<input value={typeof metadata[field] === "string" ? metadata[field] : ""} maxLength={300} disabled={saving}
          onChange={event => setMetadata(previous => ({ ...previous, [field]: event.target.value }))} /></label>)}</div>
      {error && <p role="alert" className="admin-ai-console__notice admin-ai-console__notice--error">{error}</p>}
      </div>
      <div className="admin-confirm__footer"><button type="button" className="admin-ai-console__button" disabled={saving} onClick={onClose}>Hủy</button>
        <button className="admin-ai-console__button admin-ai-console__button--primary" disabled={saving || !content.trim()}>{saving ? <FiRefreshCw size={14} className="admin-ai-console__spin" /> : <FiSave size={14} />}{saving ? "Đang tạo embedding và lưu…" : "Lưu tài liệu"}</button></div>
    </form>
  </div></div>;
}
