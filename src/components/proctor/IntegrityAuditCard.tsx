import { FiShield } from "react-icons/fi";
import type { ProctorAuditReport } from "../../services/proctorService";

interface Props { auditReport?: Partial<ProctorAuditReport> | null; finalIntegrityScore?: number | null; totalPenalties?: number }
export default function IntegrityAuditCard({ auditReport }: Props) {
  const complete = auditReport?.monitoring_available === true && auditReport.monitoring_complete === true;
  const score = complete && typeof auditReport.final_integrity_score === "number" ? auditReport.final_integrity_score : null;
  return <section className="proctor-audit-card">
    <div className="proctor-audit-card__header"><FiShield size={18} /><h3>Biên bản giám sát phiên phỏng vấn</h3></div>
    <p className="proctor-audit-card__score-num">{score === null ? "—" : `${score}%`}</p>
    <p>{score === null ? "Không đủ dữ liệu giám sát liên tục để kết luận điểm tác phong." : "Điểm phản ánh các quy tắc camera đã theo dõi trong phiên."}</p>
    <p className="mt-4">Lần nhắc nhở: {auditReport?.total_warnings ?? "—"} · Lần trừ điểm: {auditReport?.total_penalties ?? "—"}</p>
    {!complete && <p role="status" className="mt-4">Camera hoặc kết nối giám sát chưa sẵn sàng, hoặc đã có khoảng gián đoạn.</p>}
  </section>;
}
