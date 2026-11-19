import { useEffect, useId, useRef, useState } from "react";
import adminService from "../../services/adminService";
import type { KnowledgeDocument } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";

interface Props { document: KnowledgeDocument | null; onClose: () => void; onSaved: () => void }
export default function AdminKnowledgeForm({ document: target, onClose, onSaved }: Props) {
  const titleId = useId(), contentId = useId();
  const panel = useRef<HTMLDivElement>(null), request = useRef<AbortController | null>(null);
  const [content, setContent] = useState(target?.content || "");
  const [metadata, setMetadata] = useState<Record<string, unknown>>(target?.metadata || { doc_type: "knowledge" });
  const [error, setError] = useState(""), [saving, setSaving] = useState(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null; panel.current?.focus();
    return () => { request.current?.abort(); previous?.focus(); };
  }, []);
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
  return <div className="admin-confirm-overlay"><div className="admin-confirm admin-ai__editor" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
    onKeyDown={event => {
      if (event.key === "Escape" && !saving) onClose();
      if (event.key === "Tab") {
        const nodes = [...(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), textarea:not(:disabled)") || [])];
        const first = nodes[0], last = nodes.at(-1);
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first?.focus(); }
      }
    }}>
    <h2 id={titleId}>{target ? `Sửa tài liệu #${target.id}` : "Thêm tài liệu tri thức"}</h2>
    <p>Viết nội dung tập trung vào một chủ đề. Embedding được tạo khi lưu thành công.</p>
    <form onSubmit={event => { void save(event); }}>
      <label htmlFor={contentId}>Nội dung tài liệu<textarea id={contentId} value={content} onChange={event => setContent(event.target.value)} rows={8} maxLength={4000} disabled={saving} required /></label>
      <span className="admin-ai__hint">{content.length}/4.000 ký tự</span>
      <div className="admin-ai__metadata">{[["doc_type", "Loại tài liệu"], ["role", "Vị trí"], ["level", "Cấp độ"], ["source_file", "Nguồn"]].map(([field, label]) =>
        <label key={field}>{label}<input value={typeof metadata[field] === "string" ? metadata[field] : ""} maxLength={300} disabled={saving}
          onChange={event => setMetadata(previous => ({ ...previous, [field]: event.target.value }))} /></label>)}</div>
      {error && <p role="alert" className="admin-console__notice admin-console__notice--error">{error}</p>}
      <div className="admin-confirm__footer"><button type="button" className="admin-button" disabled={saving} onClick={onClose}>Hủy</button>
        <button className="admin-button admin-button--gold" disabled={saving || !content.trim()}>{saving ? "Đang tạo embedding và lưu…" : "Lưu tài liệu"}</button></div>
    </form>
  </div></div>;
}
