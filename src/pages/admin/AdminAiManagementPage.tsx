import { useEffect, useRef, useState } from "react";
import adminService from "../../services/adminService";
import type { AdminAiStatus, AdminAiTestResult } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";
import AdminKnowledgeManager from "./AdminKnowledgeManager";
import "./AdminConsole.css";
import "./AdminAi.css";

const providerName = (provider: string | null) => provider === "local" ? "Chạy local (Ollama)" : provider === "cloud" ? "Dịch vụ cloud" : "Chưa xác định";

export default function AdminAiManagementPage() {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; data?: AdminAiStatus; error?: string }>();
  const current = loaded?.revision === revision ? loaded : undefined;
  const [prompt, setPrompt] = useState("Giải thích ngắn gọn vai trò của chỉ mục trong cơ sở dữ liệu.");
  const [result, setResult] = useState<AdminAiTestResult>();
  const [testError, setTestError] = useState("");
  const [testing, setTesting] = useState(false);
  const testRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void adminService.getAiStatus(controller.signal).then(data => {
      if (!controller.signal.aborted) setLoaded({ revision, data });
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error, "Không tải được trạng thái AI.") });
    });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => () => testRequest.current?.abort(), []);

  const runTest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (testRequest.current) return;
    setResult(undefined); setTestError("");
    if (!prompt.trim()) { setTestError("Vui lòng nhập nội dung chạy thử."); return; }
    const controller = new AbortController(); testRequest.current = controller; setTesting(true);
    try {
      const data = await adminService.testAi(prompt.trim(), controller.signal);
      if (!controller.signal.aborted) setResult(data);
    } catch (error) {
      if (!controller.signal.aborted) setTestError(getApiErrorMessage(error, "Chưa chạy thử AI được. Vui lòng thử lại."));
    } finally {
      testRequest.current = null;
      if (!controller.signal.aborted) setTesting(false);
    }
  };

  const status = current?.data;
  return <div className="admin-console admin-ai">
    <header className="admin-console__header"><div><h1>Quản lý AI</h1><p>Theo dõi model, kiểm tra phản hồi và quản lý kho tri thức.</p></div>
      <button className="admin-button" disabled={!current} onClick={() => setRevision(value => value + 1)}>Kiểm tra kết nối</button>
    </header>
    {!current && <p role="status">Đang kiểm tra trạng thái AI…</p>}
    {current?.error && <p role="alert" className="admin-console__notice admin-console__notice--error">{current.error}</p>}
    {status && <section className="admin-console__notice" aria-labelledby="ai-status-title">
      <h2 id="ai-status-title">Trạng thái AI</h2>
      <p><span className={`admin-tag ${status.reachable ? "admin-tag--good" : "admin-tag--warning"}`}>{status.reachable ? "Đã kết nối dịch vụ AI" : "Không kết nối được dịch vụ AI"}</span></p>
      {status.reachable ? <dl className="admin-ai__details">
        <div><dt>Chế độ chạy</dt><dd>{providerName(status.provider)}</dd></div>
        <div><dt>Model hiện tại</dt><dd>{status.model || "Chưa xác định"}</dd></div>
        <div><dt>Giới hạn ngữ cảnh</dt><dd>{status.contextWindow == null ? "Chưa xác định" : `${status.contextWindow.toLocaleString("vi-VN")} token`}</dd></div>
        <div><dt>Model embedding</dt><dd>{status.embeddingModel || "Chưa xác định"}</dd></div>
        <div><dt>Trạng thái embedding</dt><dd>{status.embeddingLoaded == null ? "Chưa xác định" : status.embeddingLoaded ? "Đã nạp" : "Chưa nạp — được nạp khi sử dụng"}</dd></div>
        <div><dt>Bộ nhớ hội thoại</dt><dd>{status.hybridMemoryEnabled == null ? "Chưa xác định" : status.hybridMemoryEnabled ? `Đang bật${status.recentTurns == null ? "" : ` · Giữ ${status.recentTurns} lượt gần nhất`}` : "Đang tắt"}</dd></div>
      </dl> : <p>Kiểm tra dịch vụ AI rồi bấm Kiểm tra kết nối để thử lại.</p>}
    </section>}
    <AdminKnowledgeManager />
    <section className="admin-console__notice" aria-labelledby="ai-test-title"><h2 id="ai-test-title">Chạy thử AI</h2>
      <p>Gửi một câu hỏi ngắn để kiểm tra model trả lời. Kết quả thử không được lưu vào lịch sử phỏng vấn hoặc kho tri thức.</p>
      <form onSubmit={event => { void runTest(event); }} className="admin-ai__form">
        <label htmlFor="ai-test-prompt">Nội dung chạy thử<textarea id="ai-test-prompt" value={prompt} maxLength={1000} rows={3} disabled={testing}
          onChange={event => { setPrompt(event.target.value); setResult(undefined); setTestError(""); }} /></label>
        <span className="admin-ai__hint">{prompt.length}/1.000 ký tự · Phản hồi tối đa 192 token</span>
        <div><button className="admin-button admin-button--gold" disabled={testing || !prompt.trim()}>{testing ? "Đang chạy thử…" : "Chạy thử AI"}</button></div>
      </form>
      {testError && <p role="alert" className="admin-console__notice admin-console__notice--error">{testError}</p>}
      {result && <div role="status"><p>Đã nhận phản hồi · {result.model} · {result.durationMs.toLocaleString("vi-VN")} ms</p><pre>{result.response}</pre></div>}
    </section>
  </div>;
}
