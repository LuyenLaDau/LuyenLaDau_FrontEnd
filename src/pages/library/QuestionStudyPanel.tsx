import { useEffect, useState } from "react";
import { FiCheck, FiEdit3, FiX } from "react-icons/fi";
import { questionBankService } from "../../services";
import type { SavedQuestion, QuestionStudyStatus } from "../../types/questionBank.types";
import { getApiErrorMessage } from "../../utils/apiError";

import { studyLabels } from "./studyStatus";

export default function QuestionStudyPanel({ questionId, onSaved, onClose }: {
  questionId: string; onSaved: (record: SavedQuestion) => void; onClose: () => void;
}) {
  const [record, setRecord] = useState<SavedQuestion | null>(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<QuestionStudyStatus>("TO_REVIEW");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    questionBankService.getSavedQuestion(questionId, controller.signal).then(value => {
      if (!controller.signal.aborted) {
        setRecord(value); setNotes(value.notes); setStatus(value.studyStatus); setError(null);
      }
    }).catch(error => { if (!controller.signal.aborted) setError(getApiErrorMessage(error, "Không thể tải ghi chú.")); });
    return () => controller.abort();
  }, [questionId, retry]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!record || busy) return;
    setBusy(true); setError(null);
    try {
      const updated = await questionBankService.saveQuestion(questionId, { notes, studyStatus: status, version: record.version });
      setRecord(updated); onSaved(updated);
    } catch (error) { setError(getApiErrorMessage(error, "Chưa lưu được ghi chú. Nội dung của bạn vẫn được giữ ở đây.")); }
    finally { setBusy(false); }
  };
  return <form className="question-study" onSubmit={save}>
    <div className="question-study__heading"><h4><FiEdit3 size={16} /> Góc ghi nhớ của bạn</h4>
      <button type="button" onClick={onClose} aria-label="Đóng ghi chú"><FiX size={16} /></button></div>
    {!record ? error ? <div role="alert"><p>{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Tải lại ghi chú</button></div> : <p role="status">Đang tải ghi chú...</p> : <>
      <label htmlFor={`study-status-${questionId}`}>Mức độ ghi nhớ</label>
      <select id={`study-status-${questionId}`} value={status} onChange={event => setStatus(event.target.value as QuestionStudyStatus)} disabled={busy}>
        {Object.entries(studyLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <label htmlFor={`study-notes-${questionId}`}>Ghi chú riêng</label>
      <textarea id={`study-notes-${questionId}`} value={notes} onChange={event => setNotes(event.target.value)} maxLength={4000} rows={5} disabled={busy}
        placeholder="Viết lại theo cách hiểu của bạn, thêm ví dụ hoặc điều muốn tìm hiểu tiếp..." />
      {error && <p role="alert">{error}</p>}
      <div className="question-study__footer"><span>{notes.length}/4000 · Chỉ bạn xem được</span>
        <button type="submit" className="question-library__primary" disabled={busy}><FiCheck size={15} />{busy ? "Đang lưu..." : "Lưu ghi chú"}</button></div>
    </>}
  </form>;
}
