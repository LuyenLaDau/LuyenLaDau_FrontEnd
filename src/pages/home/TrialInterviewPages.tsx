import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { interviewService } from "../../services";
import { trialService } from "../../services/trialService";
import type { InterviewSessionDetailResponse, PersonaResponse } from "../../types";
import TrialUpgradeModal from "../../components/trial/TrialUpgradeModal";
import TrialInterviewReport from "../../components/trial/TrialInterviewReport";
import type { InterviewFeedbackResponse } from "../../types";
import { getApiErrorMessage } from "../../utils/apiError";
import axios from "axios";
import "./TrialInterviewPages.css";

export function TrialInterviewSetupPage() {
  const navigate = useNavigate();
  const [personas, setPersonas] = useState<PersonaResponse[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [cvMarkdown, setCvMarkdown] = useState("");
  const [role, setRole] = useState("Software Engineer");
  const [persona, setPersona] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { void trialService.bootstrap(true).then(() => Promise.all([trialService.status(), interviewService.getPersonas()]))
    .then(async ([status, list]) => {
      const trial = status.mockInterview;
      if (trial.resultId && trial.status === "SUCCEEDED") {
        const session = await trialService.getInterview(trial.resultId);
        navigate(session.status === "COMPLETED"
          ? `/try-interview/result/${trial.resultId}`
          : `/try-interview/session/${trial.resultId}`, { replace: true });
        return;
      }
      if (trial.status !== "AVAILABLE") {
        setAuthRequired(true);
        setError("Lượt phỏng vấn đã được giữ lại nhưng trạng thái chưa thể tiếp tục an toàn. Đăng ký hoặc đăng nhập để tiếp tục sử dụng sản phẩm.");
      }
      setPersonas(list); setPersona(list[0]?.code || "");
    }).catch(() => setError("Chưa tải được cấu hình dùng thử. Vui lòng tải lại trang để thử kết nối lại."))
    .finally(() => setLoading(false)); }, [navigate]);
  const chooseFile = (candidate: File | undefined) => {
    if (!candidate) return;
    const extensionAllowed = /\.(pdf|docx)$/i.test(candidate.name);
    if (!extensionAllowed) { setError("Chỉ hỗ trợ CV định dạng PDF hoặc DOCX."); return; }
    if (candidate.size > 10 * 1024 * 1024) { setError("CV cần có dung lượng không quá 10 MB."); return; }
    setError(""); setFile(candidate); setCvMarkdown("");
  };
  const parse = async () => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const result = await trialService.parseInterviewCv(file);
      if (result.status !== "success" || !result.markdown_text) throw new Error(result.message || "Không đọc được CV.");
      setCvMarkdown(result.markdown_text); setStep(2);
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa đọc được CV."); }
    finally { setBusy(false); }
  };
  const start = async () => {
    if (!cvMarkdown || !persona || busy) return;
    setBusy(true); setError("");
    try {
      const session = await trialService.startInterview({ startRequestId: crypto.randomUUID(), interviewMode: "chat", durationMinutes: 10,
        language: "vi", strictMode: false, personaCode: persona, targetRole: role, cvMarkdown });
      navigate(`/try-interview/session/${session.sessionId}`);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa thể bắt đầu buổi phỏng vấn."); }
    finally { setBusy(false); }
  };
  return <main className="practice-workspace trial-interview">
    <header className="trial-interview__header"><p className="trial-interview__eyebrow">DÙNG THỬ · 1 BUỔI PHỎNG VẤN</p><h1>Phỏng vấn thử với AI</h1><p>Bắt đầu không cần tài khoản. Sau lượt thử, đăng ký hoặc đăng nhập để tiếp tục luyện tập.</p></header>
    <nav className="trial-interview__stepper" aria-label="Các bước thiết lập phỏng vấn">
      <div className={`trial-interview__step ${step === 1 ? "is-active" : "is-complete"}`} aria-current={step === 1 ? "step" : undefined}><span>1</span><div><strong>Nhập CV</strong><small>Tải lên và đọc nội dung</small></div></div>
      <div className={`trial-interview__step ${step === 2 ? "is-active" : ""}`} aria-current={step === 2 ? "step" : undefined}><span>2</span><div><strong>Chọn người phỏng vấn</strong><small>Cài đặt buổi luyện tập</small></div></div>
    </nav>
    <section className="trial-interview__card" aria-busy={loading || busy}>
      {loading ? <div className="trial-interview__loading" role="status">Đang chuẩn bị lượt dùng thử…</div> : <>
        {step === 1 ? <div className="trial-interview__step-content">
          <div className="trial-interview__card-heading"><p className="trial-interview__eyebrow">BƯỚC 1 / 2</p><h2>Thêm CV để bắt đầu</h2><p>AI sẽ dựa vào kinh nghiệm trong CV để đặt câu hỏi phù hợp hơn. Hỗ trợ PDF hoặc DOCX, tối đa 10 MB.</p></div>
          <input ref={fileInputRef} className="trial-interview__file-input" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => chooseFile(event.target.files?.[0])} />
          <button type="button" className={`trial-interview__dropzone ${dragging ? "is-dragging" : ""} ${file ? "has-file" : ""}`} onClick={() => fileInputRef.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files?.[0]); }}>
            <span className="trial-interview__upload-icon" aria-hidden="true">↑</span>
            <strong>{file ? file.name : "Kéo thả CV vào đây"}</strong>
            <span>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Chọn file khác` : "hoặc nhấn để chọn file từ thiết bị"}</span>
          </button>
          {error && <p className="trial-interview__error" role="alert">{error}</p>}
          {authRequired && <div className="trial-interview__auth"><Link to="/register" state={{ from: "/interviews" }}>Đăng ký để tiếp tục</Link><Link to="/login" state={{ from: "/interviews" }}>Đăng nhập</Link></div>}
          <div className="trial-interview__footer"><span className="trial-interview__hint">Bạn có 1 lượt phỏng vấn thử miễn phí.</span><button type="button" className="trial-interview__button" disabled={!file || busy || authRequired} onClick={() => void parse()}>{busy ? "Đang đọc CV…" : "Đọc CV và tiếp tục"}</button></div>
        </div> : <div className="trial-interview__step-content">
          <div className="trial-interview__card-heading"><p className="trial-interview__eyebrow">BƯỚC 2 / 2</p><h2>Chọn người phỏng vấn</h2><p>Chọn phong cách phù hợp. Lượt dùng thử sử dụng phỏng vấn bằng chat, tối đa 10 phút.</p></div>
          <div className="trial-interview__file-summary"><span aria-hidden="true">✓</span><div><strong>{file?.name || "CV đã được đọc"}</strong><small>Nội dung CV đã sẵn sàng cho buổi phỏng vấn</small></div><button type="button" onClick={() => setStep(1)} disabled={busy}>Thay đổi</button></div>
          <label className="trial-interview__field">Vị trí ứng tuyển<input value={role} maxLength={100} onChange={event => setRole(event.target.value)} placeholder="Ví dụ: Backend Developer" /></label>
          <div className="trial-interview__persona-section"><div className="trial-interview__section-heading"><strong>Người phỏng vấn</strong><span>Chọn một persona</span></div>
            {personas.length ? <div className="trial-interview__personas">{personas.map(item => <button key={item.code} type="button" className={`trial-interview__persona ${persona === item.code ? "is-selected" : ""}`} aria-pressed={persona === item.code} onClick={() => setPersona(item.code)}>
              <span className="trial-interview__persona-avatar">{item.avatarUrl ? <img src={item.avatarUrl} alt="" /> : item.name.slice(0, 1)}</span><span className="trial-interview__persona-copy"><strong>{item.name}</strong><small>{item.role || item.difficulty || "AI Interviewer"}</small><span>{item.description || (item.focusAreas || item.tags || []).join(" · ")}</span></span><span className="trial-interview__persona-check" aria-hidden="true">{persona === item.code ? "✓" : ""}</span>
            </button>)}</div> : <p className="trial-interview__error" role="status">Chưa tải được danh sách người phỏng vấn. Vui lòng tải lại trang để thử lại.</p>}
          </div>
          {error && <p className="trial-interview__error" role="alert">{error}</p>}
          {authRequired && <div className="trial-interview__auth"><Link to="/register" state={{ from: "/interviews" }}>Đăng ký để tiếp tục</Link><Link to="/login" state={{ from: "/interviews" }}>Đăng nhập</Link></div>}
          <div className="trial-interview__footer"><button type="button" className="trial-interview__button trial-interview__button--secondary" onClick={() => setStep(1)} disabled={busy}>Quay lại</button><button type="button" className="trial-interview__button" disabled={!cvMarkdown || !persona || busy || authRequired} onClick={() => void start()}>{busy ? "Đang khởi tạo…" : "Bắt đầu phỏng vấn"}</button></div>
        </div>}
      </>}
    </section>
  </main>;
}

export function TrialInterviewRoomPage() {
  const navigate = useNavigate();
  const [testMode, setTestMode] = useState(false);
  const { id = "" } = useParams();
  const [session, setSession] = useState<InterviewSessionDetailResponse | null>(null);
  const [answer, setAnswer] = useState("");
  const [pendingAnswer, setPendingAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const transcriptRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now);
  const [serverClosed, setServerClosed] = useState(false);
  const expiryLogged = useRef("");
  const deadline = session?.deadline ? Date.parse(session.deadline) : NaN;
  const remainingSeconds = Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
  const completed = session?.status === "COMPLETED";
  const expired = remainingSeconds === 0 && !completed;
  const closed = expired || serverClosed || (!!session?.status && session.status !== "IN_PROGRESS");
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(interval); window.removeEventListener("focus", tick); document.removeEventListener("visibilitychange", tick); };
  }, []);
  useEffect(() => {
    if (!expired || !session || expiryLogged.current === id) return;
    expiryLogged.current = id;
    console.info("[trial-interview] time_limit_reached", { sessionId: id, deadline: session.deadline });
  }, [expired, id, session]);
  const refresh = () => trialService.getInterview(id).then(value => {
    setSession(value);
    if (value.messages.some(message => message.deliveryStatus === "UNKNOWN"))
      setError("Câu trả lời trước chưa xác định được kết quả. Để tránh gửi lại yêu cầu AI, phiên này đã dừng tại đây.");
  }).catch(() => setError("Không tải được phiên dùng thử trên trình duyệt này."))
    .finally(() => setLoading(false));
  useEffect(() => { void trialService.bootstrap().then(async () => {
    const status = await trialService.status();
    setTestMode(!!status.testMode);
    await refresh();
  }).catch(() => { setError("Không tải được cấu hình phiên dùng thử."); setLoading(false); }); }, [id]);
  useEffect(() => { transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" }); }, [session?.messages.length, pendingAnswer, busy, expired]);
  const answerCount = session?.messages.filter(message => message.sender === "USER" && message.content.trim()).length || 0;
  const hasUnknownTurn = !!session?.messages.some(message => message.deliveryStatus === "UNKNOWN");
  const limitReached = !testMode && answerCount >= 5;
  const canSend = !!session && !loading && !busy && !closed && !hasUnknownTurn && !limitReached && !!answer.trim();
  const send = async () => {
    const submittedAnswer = answer.trim();
    if (!session || closed || hasUnknownTurn || limitReached || !submittedAnswer || busy) return;
    if (Number.isFinite(deadline) && Date.now() >= deadline) { setNow(Date.now()); return; }
    setBusy(true); setPendingAnswer(submittedAnswer); setAnswer(""); setError("");
    try {
      await trialService.submitInterviewTurn(id, { candidateAnswer: submittedAnswer, clientTurnId: crypto.randomUUID() });
      await refresh();
    } catch (failure) {
      if (axios.isAxiosError<{ code?: number }>(failure) && failure.response?.data.code === 3003) {
        setServerClosed(true); setAnswer(submittedAnswer);
        setError("Phiên phỏng vấn đã kết thúc hoặc hết giờ. Bạn có thể xem đánh giá các câu đã trả lời.");
      } else setError(getApiErrorMessage(failure, "Chưa gửi được câu trả lời."));
      await refresh();
    } finally { setBusy(false); setPendingAnswer(""); }
  };
  const finish = async () => {
    if (completed) { navigate(`/try-interview/result/${id}`, { replace: true }); return; }
    if (!session || busy || hasUnknownTurn || !answerCount) return; setBusy(true); setFinishing(true); setError("");
    try { await trialService.finishInterview(id); navigate(`/try-interview/result/${id}`, { replace: true }); }
    catch (failure) { setError(getApiErrorMessage(failure, "Chưa thể chấm buổi phỏng vấn.")); }
    finally { setBusy(false); setFinishing(false); } };
  const formatTime = (value: string) => new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  return <main className="practice-workspace trial-interview trial-chat-page">
    <header className="trial-interview__header trial-chat-page__header">
      <p className="trial-interview__eyebrow">{testMode ? "CHẾ ĐỘ TEST · KHÔNG GIỚI HẠN LƯỢT" : "BUỔI DÙNG THỬ · TỐI ĐA 5 CÂU TRẢ LỜI"}</p>
      <h1>{session?.targetRole || "Phỏng vấn thử"}</h1>
      <p>Trao đổi trực tiếp với {session?.personaName || "AI Interviewer"}. {testMode ? "Bạn có thể tiếp tục trả lời trong thời gian của phiên." : "Lượt dùng thử giới hạn tối đa 5 câu trả lời."}</p>
    </header>
    <section className="trial-chat" aria-label="Phòng phỏng vấn chat">
      <div className="trial-chat__topbar">
        <div className="trial-chat__identity"><span className="trial-chat__identity-avatar" aria-hidden="true">AI</span><div><strong>{session?.personaName || "AI Interviewer"}</strong><small><span className="trial-chat__online-dot" /> {closed ? "Đã dừng nhận câu trả lời" : "Đang phỏng vấn · Chat"}</small></div></div>
        <div className="trial-chat__session-controls"><div className={`trial-chat__timer${remainingSeconds !== null && remainingSeconds <= 120 ? " is-urgent" : ""}`} role="timer" aria-label="Thời gian phỏng vấn còn lại"><span>Còn lại</span><strong>{remainingSeconds === null ? "—:—" : `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`}</strong></div>
        <div className="trial-chat__counter"><strong>{answerCount}</strong><span>{testMode ? " lượt" : "/ 5 lượt"}</span></div></div>
      </div>
      <div className="trial-chat__transcript" ref={transcriptRef} role="log" aria-live="polite" aria-relevant="additions text">
        {loading && <p className="trial-chat__loading" role="status">Đang kết nối phòng phỏng vấn…</p>}
        {!loading && !session && !error && <p className="trial-chat__loading" role="status">Chưa tải được nội dung buổi phỏng vấn.</p>}
        {session?.messages.map(message => {
          const interviewer = message.sender === "PERSONA";
          return <article key={message.id} className={`trial-chat__message-row ${interviewer ? "is-interviewer" : "is-candidate"}`}>
            <span className="trial-chat__avatar" aria-hidden="true">{interviewer ? "AI" : "Bạn"}</span>
            <div className="trial-chat__message-content">
              <div className="trial-chat__message-meta"><strong>{interviewer ? session.personaName : "Bạn"}</strong><time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time></div>
              <p className="trial-chat__bubble">{message.content}</p>
              {message.deliveryStatus === "UNKNOWN" && <small className="trial-chat__delivery-status">Chưa xác định trạng thái gửi</small>}
            </div>
          </article>;
        })}
        {pendingAnswer && <article className="trial-chat__message-row is-candidate is-pending"><span className="trial-chat__avatar" aria-hidden="true">Bạn</span><div className="trial-chat__message-content"><div className="trial-chat__message-meta"><strong>Bạn</strong><time>{formatTime(new Date().toISOString())}</time></div><p className="trial-chat__bubble">{pendingAnswer}</p><small className="trial-chat__delivery-status">Đang gửi…</small></div></article>}
        {busy && !finishing && <div className="trial-chat__typing" role="status"><span className="trial-chat__avatar" aria-hidden="true">AI</span><span><strong>{session?.personaName || "AI Interviewer"}</strong><i /><i /><i /></span></div>}
        {finishing && <p className="trial-chat__working" role="status">Đang tổng hợp đánh giá buổi phỏng vấn…</p>}
        {expired ? <div className="trial-chat__notice trial-chat__notice--expired" role="status"><strong>Đã hết thời gian phỏng vấn.</strong><p>Hệ thống đã dừng nhận câu trả lời mới. Phần đang nhập được giữ lại; bấm “Xem đánh giá” để chấm các câu đã gửi.</p>{!answerCount && <p>Phiên chưa có câu trả lời để đánh giá. <Link to="/try-interview">Bắt đầu phiên mới</Link>.</p>}</div>
          : remainingSeconds !== null && remainingSeconds <= 120 && !closed && <div className="trial-chat__notice" role="status">Buổi phỏng vấn còn dưới 2 phút. Hãy hoàn tất và gửi câu trả lời trước khi hết giờ.</div>}
        {completed && <div className="trial-chat__notice" role="status">Buổi phỏng vấn đã kết thúc. Bạn có thể mở lại kết quả đánh giá.</div>}
        {error && <p className="trial-chat__error" role="alert">{error}</p>}
      </div>
      <form className="trial-chat__composer" onSubmit={event => { event.preventDefault(); if (canSend) void send(); }}>
        <label className="trial-chat__composer-label" htmlFor="trial-answer">Câu trả lời của bạn</label>
        <textarea id="trial-answer" maxLength={4000} rows={3} value={answer} disabled={loading || busy || closed || hasUnknownTurn || limitReached || !session} placeholder={closed ? "Phiên đã kết thúc hoặc hết giờ." : limitReached ? "Bạn đã dùng hết 5 lượt trả lời." : "Nhập câu trả lời… (Enter để gửi, Shift + Enter để xuống dòng)"} onChange={event => setAnswer(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) void send(); } }} />
        <div className="trial-chat__composer-footer"><span>{answer.length}/4000 ký tự</span><div className="trial-chat__composer-actions"><button type="button" className="trial-interview__button trial-interview__button--secondary" disabled={busy || (!completed && (!answerCount || hasUnknownTurn))} onClick={() => void finish()}>{finishing ? "Đang chấm…" : closed ? "Xem đánh giá" : "Kết thúc buổi"}</button><button type="submit" className="trial-interview__button" disabled={!canSend}><span aria-hidden="true">➤</span> Gửi câu trả lời</button></div></div>
      </form>
    </section>
  </main>;
}

export function TrialInterviewResultPage() {
  const { id = "" } = useParams();
  const [feedback, setFeedback] = useState<InterviewFeedbackResponse | null>(null);
  const [session, setSession] = useState<InterviewSessionDetailResponse | null>(null);
  const [error, setError] = useState(""); const [show, setShow] = useState(false);
  useEffect(() => { let active = true; void trialService.bootstrap().then(() => Promise.all([trialService.getInterviewFeedback(id), trialService.getInterview(id).catch(() => null)])).then(([value, detail]) => { if (!active) return;
    setFeedback(value); setSession(detail); const key = `trial-interview-upgrade-shown:${id}`; if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); setShow(true); } })
    .catch(() => { if (active) setError("Chưa tải được kết quả của buổi phỏng vấn thử."); }); return () => { active = false; }; }, [id]);
  return <main className="practice-workspace trial-interview trial-report">
    {error ? <section className="trial-interview__card"><h1>Đánh giá phỏng vấn</h1><p role="alert">{error}</p><Link to="/try-interview">Quay lại phỏng vấn thử</Link></section> : feedback ? <TrialInterviewReport feedback={feedback} session={session} /> : <p role="status">Đang tải kết quả…</p>}
    <TrialUpgradeModal isOpen={show} onClose={() => setShow(false)} feature="interview" />
  </main>;
}
