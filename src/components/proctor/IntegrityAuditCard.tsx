import { FiShield } from "react-icons/fi";
import type { ProctorAuditReport } from "../../services/proctorService";

interface Props { auditReport?: Partial<ProctorAuditReport> | null }
const RULE_LABELS: Record<string, string> = {
  no_face: "Không thấy khuôn mặt", multiple_faces: "Có thêm người trong khung hình",
  out_of_bounds: "Ra khỏi khung hình", occlusion: "Che khuất khuôn mặt",
  head_pose: "Hướng nhìn", blur: "Ảnh mờ", underexposure: "Thiếu sáng",
  backlight: "Ngược sáng", overexposure: "Ánh sáng chói",
};
export default function IntegrityAuditCard({ auditReport }: Props) {
  const available = auditReport?.monitoring_available === true;
  const complete = available && auditReport?.monitoring_complete === true;
  const score = available && typeof auditReport?.final_integrity_score === "number" ? auditReport.final_integrity_score : null;
  const incidents = auditReport?.incidents || auditReport?.recent_incidents || [];
  const deductions = auditReport?.deductions_breakdown || {};
  const totalDeduction = Object.values(deductions).reduce((sum, value) => sum + value, 0);
  return <section className="proctor-audit-card">
    <div className="proctor-audit-card__header"><FiShield size={18} /><h3>Biên bản giám sát phiên phỏng vấn</h3></div>
    <p className="proctor-audit-card__score-num">{score === null ? "—" : `${score}%`}</p>
    <p>{score === null ? "Không đủ dữ liệu giám sát liên tục để kết luận điểm tác phong." : "Điểm tác phong từ các quy tắc camera đã theo dõi trong phiên."}</p>
    <p className="mt-4">Lần nhắc nhở: {auditReport?.total_warnings ?? "—"} · Lần trừ điểm: {auditReport?.total_penalties ?? "—"}</p>
    {!complete && <p role="status" className="mt-4">Camera hoặc kết nối giám sát chưa sẵn sàng, hoặc đã có khoảng gián đoạn.</p>}
    {Object.keys(deductions).length > 0 && <div className="proctor-audit-card__ledger">
      <h4>Điểm trừ theo quy tắc · tổng {totalDeduction} điểm tác phong</h4>
      {Object.entries(deductions).map(([rule, amount]) => <p key={rule}>{RULE_LABELS[rule] || rule}: −{amount} điểm</p>)}
    </div>}
    <div className="proctor-audit-card__ledger">
      <h4>Nhật ký vi phạm</h4>
      {incidents.length === 0 ? <p>Chưa ghi nhận cảnh báo hoặc trừ điểm.</p> : <ol>
        {incidents.map((incident, index) => <li key={`${incident.timestamp}-${incident.rule}-${index}`}>
          <strong>{Math.floor(incident.timestamp / 60)}:{String(Math.floor(incident.timestamp % 60)).padStart(2, "0")}</strong>
          {" · "}{incident.stage === "penalty" ? `Trừ ${incident.deduction ?? 10} điểm` : "Nhắc nhở"}
          {" · "}{incident.message}
        </li>)}
      </ol>}
    </div>
  </section>;
}
