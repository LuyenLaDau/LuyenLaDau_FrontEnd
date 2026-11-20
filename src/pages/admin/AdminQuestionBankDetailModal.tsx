import { FiX, FiBookOpen, FiCalendar, FiTag, FiAward, FiLayers } from "react-icons/fi";
import type { AdminQuestionBankResponse } from "../../types/admin.types";
import { useAdminDialog } from "./useAdminDialog";

interface Props {
  question: AdminQuestionBankResponse;
  onClose: () => void;
  onEdit: () => void;
}

export default function AdminQuestionBankDetailModal({
  question,
  onClose,
  onEdit,
}: Props) {
  const { titleId, ...dialog } = useAdminDialog(onClose);
  return <div className="admin-problem-modal__overlay" onClick={onClose}><div {...dialog} className="admin-problem-modal admin-question-console__detail" onClick={event => event.stopPropagation()}>
    <header className="admin-problem-modal__header"><h2 className="admin-problem-modal__title" id={titleId}>Chi tiết câu hỏi</h2><button className="admin-problem-modal__close" aria-label="Đóng chi tiết" onClick={onClose}><FiX size={20} /></button></header>
    <div className="admin-problem-modal__body">
      <div className="admin-question-console__detail-meta"><span><FiLayers size={13} />{question.category}</span>{question.domain && <span>{question.domain}</span>}<span><FiAward size={13} />{question.level}</span><span><FiCalendar size={13} />{question.createdAt && !Number.isNaN(Date.parse(question.createdAt)) ? new Date(question.createdAt).toLocaleDateString("vi-VN") : "Chưa ghi nhận"}</span></div>
      <section className="admin-question-console__detail-question"><h3><FiBookOpen size={15} />Câu hỏi</h3><p>{question.question}</p></section>
      <section className="admin-question-console__detail-answer"><h3>Câu trả lời mẫu</h3><p>{question.answer}</p></section>
      {!!question.targetRoles?.length && <section className="admin-question-console__detail-tags"><h3><FiTag size={14} />Vị trí phù hợp</h3><div>{question.targetRoles.map((role, index) => <span key={index}>{role}</span>)}</div></section>}
      {!!question.skills?.length && <section className="admin-question-console__detail-tags"><h3><FiTag size={14} />Kỹ năng liên quan</h3><div>{question.skills.map((skill, index) => <span key={index}>{skill}</span>)}</div></section>}
    </div>
    <footer className="admin-problem-modal__footer"><button className="admin-problem-modal__btn admin-problem-modal__btn--cancel" onClick={onClose}>Đóng</button><button className="admin-problem-modal__btn admin-problem-modal__btn--save" onClick={() => { onClose(); onEdit(); }}>Sửa câu hỏi</button></footer>
  </div></div>;
}
