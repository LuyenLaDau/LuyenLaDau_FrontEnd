import { useEffect, useRef, useState } from "react";
import { FiActivity, FiCheck, FiCpu, FiDatabase, FiLayers, FiMessageSquare, FiPlay, FiRefreshCw, FiAlertTriangle } from "react-icons/fi";
import adminService from "../../services/adminService";
import type { AdminAiStatus, AdminAiTestResult } from "../../types/admin.types";
import { getApiErrorMessage } from "../../utils/apiError";
import AdminKnowledgeManager from "./AdminKnowledgeManager";
import AiSystemControl from "./AiSystemControl";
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
  const refresh = () => setRevision(value => value + 1);
  const metrics = [
    { label: "Kết nối dịch vụ", value: !current ? "Đang kiểm tra" : current.error ? "Chưa xác định" : status?.reachable ? "Đã kết nối" : "Mất kết nối", note: "", icon: FiActivity },
    { label: "Giới hạn ngữ cảnh", value: status?.reachable && status.contextWindow != null ? status.contextWindow.toLocaleString("vi-VN") : "—", note: "Token", icon: FiLayers },
    { label: "Embedding", value: !status?.reachable || status.embeddingLoaded == null ? "Chưa xác định" : status.embeddingLoaded ? "Đã nạp" : "Chưa nạp", note: "", icon: FiDatabase },
    { label: "Bộ nhớ hội thoại", value: !status?.reachable || status.hybridMemoryEnabled == null ? "Chưa xác định" : status.hybridMemoryEnabled ? "Đang bật" : "Đang tắt", note: status?.reachable && status.hybridMemoryEnabled && status.recentTurns != null ? `Giữ ${status.recentTurns} lượt gần nhất` : "", icon: FiMessageSquare },
  ];
  return <div className="admin-ai-console">
    <header className="admin-ai-console__header"><h1>Quản lý AI</h1>
      <button className="admin-ai-console__button" disabled={!current} onClick={refresh}><FiRefreshCw size={14} className={!current ? "admin-ai-console__spin" : undefined} />Kiểm tra kết nối</button>
    </header>
    <AiSystemControl />
    <section className="admin-ai-console__metrics" aria-label="Thông tin dịch vụ AI" aria-busy={!current}>{metrics.map(({ label, value, note, icon: Icon }) => <article key={label}><div><span>{label}</span><Icon size={18} aria-hidden="true" /></div><strong>{value}</strong>{note && <p>{note}</p>}</article>)}</section>
    <div className="admin-ai-console__workspace">
    <section className="admin-ai-console__panel" aria-labelledby="ai-status-title">
      <div className="admin-ai-console__panel-heading"><h2 id="ai-status-title"><FiCpu size={18} />Trạng thái AI</h2></div>
      {!current && <div className="admin-ai-console__state" role="status"><FiRefreshCw size={23} className="admin-ai-console__spin" /><p>Đang kiểm tra trạng thái AI…</p></div>}
      {current?.error && <div role="alert" className="admin-ai-console__state admin-ai-console__state--error"><FiAlertTriangle size={26} /><p>{current.error}</p><button className="admin-ai-console__button" onClick={refresh}>Thử lại kết nối</button></div>}
      {status && <div className="admin-ai-console__status-body">
      <p className={"admin-ai-console__connection" + (status.reachable ? "" : " admin-ai-console__connection--offline")}>{status.reachable ? <FiCheck size={14} /> : <FiAlertTriangle size={14} />}{status.reachable ? "Đã kết nối dịch vụ AI" : "Không kết nối được dịch vụ AI"}</p>
      {status.reachable ? <dl className="admin-ai-console__details">
        <div><dt>Chế độ chạy</dt><dd>{providerName(status.provider)}</dd></div>
        <div><dt>Model hiện tại</dt><dd>{status.model || "Chưa xác định"}</dd></div>
        <div><dt>Giới hạn ngữ cảnh</dt><dd>{status.contextWindow == null ? "Chưa xác định" : `${status.contextWindow.toLocaleString("vi-VN")} token`}</dd></div>
        <div><dt>Model embedding</dt><dd>{status.embeddingModel || "Chưa xác định"}</dd></div>
        <div><dt>Trạng thái embedding</dt><dd>{status.embeddingLoaded == null ? "Chưa xác định" : status.embeddingLoaded ? "Đã nạp" : "Chưa nạp — được nạp khi sử dụng"}</dd></div>
        <div><dt>Bộ nhớ hội thoại</dt><dd>{status.hybridMemoryEnabled == null ? "Chưa xác định" : status.hybridMemoryEnabled ? `Đang bật${status.recentTurns == null ? "" : ` · Giữ ${status.recentTurns} lượt gần nhất`}` : "Đang tắt"}</dd></div>
      </dl> : <p className="admin-ai-console__hint">Kiểm tra dịch vụ AI rồi bấm Kiểm tra kết nối để thử lại.</p>}
      </div>}
    </section>
    <section className="admin-ai-console__panel admin-ai-console__test" aria-labelledby="ai-test-title"><div className="admin-ai-console__panel-heading"><h2 id="ai-test-title"><FiMessageSquare size={18} />Chạy thử AI</h2></div>
      <div className="admin-ai-console__test-body">
      <p>Kết quả chạy thử không được lưu vào lịch sử hoặc kho tri thức.</p>
      <form onSubmit={event => { void runTest(event); }} className="admin-ai-console__form">
        <label htmlFor="ai-test-prompt">Nội dung chạy thử<textarea id="ai-test-prompt" value={prompt} maxLength={1000} rows={3} disabled={testing}
          onChange={event => { setPrompt(event.target.value); setResult(undefined); setTestError(""); }} /></label>
        <span className="admin-ai-console__hint">{prompt.length}/1.000 ký tự · Phản hồi tối đa 192 token</span>
        <div><button className="admin-ai-console__button admin-ai-console__button--primary" disabled={testing || !prompt.trim()}>{testing ? <FiRefreshCw size={14} className="admin-ai-console__spin" /> : <FiPlay size={14} />}{testing ? "Đang chạy thử…" : "Chạy thử AI"}</button></div>
      </form>
      {testing && <p role="status" className="admin-ai-console__hint">Đang chờ model phản hồi…</p>}
      {testError && <p role="alert" className="admin-ai-console__notice admin-ai-console__notice--error">{testError}</p>}
      {result && <div role="status" className="admin-ai-console__response"><p><FiCheck size={14} />Đã nhận phản hồi · {result.model} · {result.durationMs.toLocaleString("vi-VN")} ms</p><pre>{result.response}</pre></div>}
      </div>
    </section>
    </div>
    <AdminKnowledgeManager />
  </div>;
}
