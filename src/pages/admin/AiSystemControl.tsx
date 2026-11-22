import { useEffect, useState } from "react";
import { FiCpu, FiPower, FiRefreshCw } from "react-icons/fi";
import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiError";
import AdminActionModal from "./AdminActionModal";
import "./AiSystemControl.css";

export default function AiSystemControl() {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; enabled?: boolean; error?: string }>();
  const [confirm, setConfirm] = useState<boolean | null>(null);
  const current = loaded?.revision === revision ? loaded : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await adminService.getAiSystemAccess(controller.signal);
        if (!controller.signal.aborted) setLoaded({ revision, enabled: data.enabled });
      } catch (error) {
        if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error, "Chưa tải được cấu hình bật/tắt AI.") });
      }
    };
    void load(); return () => controller.abort();
  }, [revision]);
  return <section className="admin-ai-control" aria-label="Điều khiển AI toàn hệ thống">
    <FiCpu size={22} aria-hidden="true" />
    <div><h2>AI toàn hệ thống</h2><p>{!current ? "Đang tải cấu hình…" : current.error ? "Chưa xác định trạng thái" : current.enabled ? "Đang bật cho người dùng" : "Đang tạm tắt cho người dùng"}</p>
      {current?.error && <p role="alert">{current.error}</p>}
      {current?.enabled === false && <p>Chỉ AI bị tạm dừng. Lịch sử, ngân hàng câu hỏi và luyện code vẫn sử dụng được.</p>}
    </div>
    {current?.error ? <button onClick={() => setRevision(value => value + 1)}><FiRefreshCw size={13} />Tải lại cấu hình AI</button> : <button disabled={current?.enabled == null} onClick={() => setConfirm(!current!.enabled)}><FiPower size={13} />{current?.enabled === false ? "Bật AI toàn hệ thống" : "Tắt AI toàn hệ thống"}</button>}
    {confirm !== null && <AdminActionModal title={confirm ? "Xác nhận bật AI toàn hệ thống" : "Xác nhận tắt AI toàn hệ thống"}
      description={confirm ? "Cho phép sử dụng AI trở lại. Các tài khoản bị tắt AI riêng vẫn giữ nguyên trạng thái đó." : "Tạm dừng yêu cầu AI mới của tất cả người dùng khi dịch vụ gặp lỗi. Lịch sử và dữ liệu được giữ nguyên. Quản trị viên vẫn có thể kiểm tra kết nối và chạy thử AI."}
      confirmLabel={confirm ? "Bật AI" : "Tắt AI"} onClose={() => setConfirm(null)} onConfirm={async confirmation => {
        const data = await adminService.setAiSystemAccess(confirm, confirmation);
        setLoaded({ revision, enabled: data.enabled }); setConfirm(null);
        localStorage.setItem("lld_ai_policy_updated", String(Date.now()));
        window.dispatchEvent(new Event("lld-ai-access-changed"));
      }} />}
  </section>;
}
