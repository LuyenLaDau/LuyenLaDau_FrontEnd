import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { interviewService } from "../../services";
import type { InterviewSessionDetailResponse, SessionMessageResponse, StartInterviewSessionPayload, InterviewMemoryStatus } from "../../types";
import { WebAudioQueueManager } from "../../utils/audioQueue";
import { createSpeechInput } from "../../utils/speechInput";
import { getApiErrorMessage } from "../../utils/apiError";
import type { VoiceTurnController } from "../../utils/voiceConversation";
import { useAiAccess } from "../../hooks/aiAccessContext";

interface SetupData { isInitializing?: boolean; startPayload?: StartInterviewSessionPayload; cvFile?: File;
  retrySourceId?: string; retryRequestId?: string;
  sessionId?: string; targetRole?: string; personaName?: string; interviewMode?: "chat" | "voice" }
interface Bubble { id: string | number; sender: "interviewer" | "candidate"; text: string; time: string; isStreaming?: boolean; clientTurnId?: string }
const mapMessage = (m: SessionMessageResponse): Bubble => ({ id: m.id, clientTurnId: m.clientTurnId,
  sender: m.sender.toUpperCase() === "PERSONA" ? "interviewer" : "candidate", text: m.content,
  time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });

export default function useInterviewRoom() {
  const { allowed: aiAllowed, message: aiMessage } = useAiAccess();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [setup] = useState<SetupData>(() => location.state || {});
  const [detail, setDetail] = useState<InterviewSessionDetailResponse | null>(null);
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const finishing = useRef(false);
  const sessionClosed = useRef(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [hybridMemoryInfo, setHybridMemoryInfo] = useState<InterviewMemoryStatus | null>(null);
  const [inputResponse, setInputResponseState] = useState("");
  const draft = useRef("");
  const setInputResponse = useCallback((value: SetStateAction<string>) => {
    const next = typeof value === "function" ? value(draft.current) : value;
    draft.current = next; setInputResponseState(next);
  }, []);
  const [showExitModal, setShowExitModal] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isTtsMuted, setIsTtsMuted] = useState(false);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [integrityScore, setIntegrityScore] = useState<number | null>(null);
  const [totalPenalties, setTotalPenalties] = useState(0);
  const [monitoringAvailable, setMonitoringAvailable] = useState(false);
  const [redirectAt, setRedirectAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const initialization = useRef<Promise<InterviewSessionDetailResponse> | null>(null);
  const pending = useRef<{ id: string; controller: AbortController; promise: Promise<void> } | null>(null);
  const retry = useRef<{ id: string; text: string } | null>(null);
  const speech = useRef<ReturnType<typeof createSpeechInput> | null>(null);
  const audioQueueRef = useRef<WebAudioQueueManager | null>(null);
  const voiceController = useRef<VoiceTurnController | null>(null);
  const activeTtsAbortRef = useRef<(() => void) | null>(null);
  const ttsRequest = useRef<AbortController | null>(null);
  const rollEndRef = useRef<HTMLDivElement>(null);
  const muted = useRef(false);
  const id = detail?.sessionId;
  const durationMinutes = detail?.durationMinutes || 15;
  const totalDurationSeconds = durationMinutes * 60;
  const deadline = detail ? Date.parse(detail.deadline) : null;
  const remainingSeconds = deadline === null ? totalDurationSeconds : Math.max(0, Math.ceil((deadline - now) / 1000));
  const secondsElapsed = detail ? Math.max(0, Math.min(totalDurationSeconds, Math.floor((now - Date.parse(detail.startedAt)) / 1000))) : 0;
  const isTimeUp = !!detail && remainingSeconds === 0;
  const isInterviewCompleted = detail?.status === "COMPLETED" || redirectAt !== null;
  const isStrictMode = detail?.strictMode || false;

  useEffect(() => {
    const queue = new WebAudioQueueManager({ onPlaybackStateChange: setIsTtsSpeaking });
    audioQueueRef.current = queue;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(timer); pending.current?.controller.abort(); ttsRequest.current?.abort();
      activeTtsAbortRef.current?.(); speech.current?.abort(); queue.close(); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!initialization.current) {
      initialization.current = (async () => {
        if (setup.isInitializing && setup.retrySourceId && setup.retryRequestId) {
          return interviewService.retrySession(setup.retrySourceId, setup.retryRequestId);
        }
        if (setup.isInitializing && setup.startPayload) {
          const payload = { ...setup.startPayload };
          if (setup.cvFile && !payload.cvMarkdown) {
            const parsed = await interviewService.parseCv(setup.cvFile);
            if (parsed.status !== "success" || !parsed.markdown_text) throw new Error("Không thể đọc CV. Vui lòng thử lại ở trang cấu hình.");
            payload.cvMarkdown = parsed.markdown_text;
          }
          return interviewService.startSession(payload);
        }
        const existing = setup.sessionId || params.get("id") || sessionStorage.getItem("active_interview_session_id");
        if (!existing) throw new Error("Chưa có phiên phỏng vấn. Vui lòng quay lại trang cấu hình.");
        return interviewService.getSessionDetail(existing);
      })();
    }
    void initialization.current.then(session => {
      if (!active || sessionClosed.current) return;
      setDetail(session);
      setMessages(session.messages.filter(m => m.content.trim()).map(mapMessage));
      sessionStorage.setItem("active_interview_session_id", session.sessionId);
      sessionStorage.setItem("active_interview_role", session.targetRole);
      sessionStorage.setItem("active_interview_persona", session.personaName);
      if (session.status === "COMPLETED") {
        navigate(`/interviews/evaluation?id=${session.sessionId}`, { replace: true, state: { sessionId: session.sessionId } });
      } else {
        navigate(`/interviews/session?id=${session.sessionId}`, { replace: true, state: { sessionId: session.sessionId } });
      }
    }).catch(error => { if (active) setErrorMessage(getApiErrorMessage(error, "Không thể mở phiên phỏng vấn. Vui lòng thử lại.")); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [navigate, params, setup]);

  // A reload during a running turn watches the canonical server state instead of starting another turn.
  useEffect(() => {
    if (!id || !detail?.pendingTurnId || pending.current) return;
    const timer = setInterval(() => {
      void interviewService.getSessionDetail(id).then(session => { setDetail(session); setMessages(session.messages.filter(m => m.content.trim()).map(mapMessage)); })
        .catch(() => setErrorMessage("Kết nối đang gián đoạn; lượt trả lời vẫn đang được xử lý trên máy chủ."));
    }, 2000);
    return () => clearInterval(timer);
  }, [id, detail?.pendingTurnId]);

  useEffect(() => { rollEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const stopSpeech = useCallback(() => {
    ttsRequest.current?.abort(); activeTtsAbortRef.current?.(); activeTtsAbortRef.current = null;
    audioQueueRef.current?.stopAll();
  }, []);

  const speak = useCallback(async (text: string) => {
    if (muted.current || !text.trim()) return;
    stopSpeech();
    const controller = new AbortController();
    ttsRequest.current = controller;
    try {
      await audioQueueRef.current?.resume();
      const cancel = await interviewService.streamTts(text, (detail?.personaCode || "strict_tech_lead").toLowerCase(),
        chunk => { if (!muted.current && !controller.signal.aborted) void audioQueueRef.current?.enqueueBase64Audio(chunk.audio_base64, chunk.text); }, controller.signal,
        () => setErrorMessage("Giọng đọc đang không khả dụng. Bạn vẫn có thể đọc và trả lời bằng văn bản."));
      if (controller.signal.aborted) cancel(); else activeTtsAbortRef.current = cancel;
    } catch (error) {
      if (!controller.signal.aborted) setErrorMessage(getApiErrorMessage(error, "Giọng đọc chưa sẵn sàng. Bạn vẫn có thể đọc câu hỏi và trả lời."));
    }
  }, [detail, stopSpeech]);

  const runTurn = useCallback(async (text: string) => {
    if (!aiAllowed) { setErrorMessage(aiMessage); return false; }
    if (!detail || pending.current || !text.trim()) return false;
    stopSpeech();
    const turnId = retry.current?.text === text ? retry.current.id : crypto.randomUUID();
    retry.current = { id: turnId, text };
    const controller = new AbortController();
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages(previous => [...previous.filter(m => m.clientTurnId !== turnId),
      { id: `user-${turnId}`, clientTurnId: turnId, sender: "candidate", text, time },
      { id: `ai-${turnId}`, clientTurnId: turnId, sender: "interviewer", text: "", time, isStreaming: true }]);
    setInputResponse(""); setErrorMessage(""); setIsSubmitting(true);
    let fullText = "";
    let candidateSaved = false;
    let replyCommitted = false;
    const voice = detail.interviewMode === "voice";
    if (voice) voiceController.current?.begin?.();
    const operation = (async () => {
      try {
        await interviewService.streamTurn(detail.sessionId, { candidateAnswer: text, clientTurnId: turnId }, event => {
          if (event.hybrid_memory_status) setHybridMemoryInfo(event.hybrid_memory_status);
          if (event.type === "token") {
            fullText += event.content || "";
            if (voice) voiceController.current?.push?.(event.content || "");
            setMessages(previous => previous.map(m => m.id === `ai-${turnId}` ? { ...m, text: fullText } : m));
          }
          if (event.type === "done") {
            candidateSaved = true;
            replyCommitted = true;
            if (voice && !fullText) voiceController.current?.push?.(event.full_text || "");
            fullText = event.full_text || fullText;
            retry.current = null;
            if (event.phase === "wrap_up") setRedirectAt(Date.now() + 5000);
          }
        }, controller.signal);
        if (fullText && !voice) void speak(fullText);
      } catch (error) {
        if (!controller.signal.aborted) {
          if (!draft.current.trim()) setInputResponse(text);
          setErrorMessage(getApiErrorMessage(error, "Không thể hoàn tất phản hồi. Nhấn gửi lại để thử tiếp; câu trả lời đã lưu không bị tạo trùng."));
        }
      } finally {
        if (controller.signal.aborted) await interviewService.cancelTurn(detail.sessionId, turnId).catch(() => undefined);
        const latest = await interviewService.getSessionDetail(detail.sessionId).catch(() => null);
        if (latest) {
          setDetail(latest); setMessages(latest.messages.filter(m => m.content.trim()).map(mapMessage));
          const saved = latest.messages.find(m => m.clientTurnId === turnId && m.sender.toUpperCase() === "USER");
          if (saved?.content === text) candidateSaved = true;
          if (!saved?.content.trim()) {
            retry.current = null;
            if (controller.signal.aborted && !draft.current.trim()) setInputResponse(text);
          }
        }
        pending.current = null;
        setIsSubmitting(false);
        if (voice) voiceController.current?.settled?.(replyCommitted);
      }
    })();
    pending.current = { id: turnId, controller, promise: operation };
    await operation;
    return candidateSaved;
  }, [detail, speak, stopSpeech, setInputResponse, aiAllowed, aiMessage]);

  const handleStopGenerating = useCallback(async () => {
    stopSpeech();
    const active = pending.current;
    if (!active || !id) return;
    active.controller.abort();
    await interviewService.cancelTurn(id, active.id);
    await active.promise;
  }, [id, stopSpeech]);

  const handleFinishInterview = useCallback(async () => {
    if (!detail || finishing.current || sessionClosed.current) return;
    finishing.current = true;
    setIsFinishing(true); setErrorMessage(""); stopSpeech();
    try {
      await voiceController.current?.stop();
      await speech.current?.stopAndWait();
      if (pending.current) await handleStopGenerating();
      if (Date.now() >= Date.parse(detail.deadline)) {
        // Reconcile with the server: a voice turn may have saved an answer while stopping.
        const latest = await interviewService.getSessionDetail(detail.sessionId);
        if (latest.status === "IN_PROGRESS" && !latest.pendingTurnId && !latest.messages.some(
          message => message.sender.toUpperCase() === "USER" && message.content.trim().length >= 5,
        )) {
          await interviewService.abandonSession(detail.sessionId);
          sessionClosed.current = true;
          setRedirectAt(null);
          sessionStorage.removeItem("active_interview_session_id");
          navigate("/interviews", { replace: true, state: {
            interviewNotice: "Đã hết thời gian. Phiên phỏng vấn đã đóng; chưa có đủ câu trả lời để tạo đánh giá. Bạn có thể bắt đầu phiên mới.",
          } });
          return;
        }
      }
      if (!aiAllowed) { setRedirectAt(null); setErrorMessage(aiMessage); return; }
      if (draft.current.trim() && Date.now() < Date.parse(detail.deadline)) {
        const saved = await runTurn(draft.current.trim());
        if (!saved) throw new Error("Câu trả lời cuối chưa được lưu. Chưa chấm điểm; vui lòng gửi lại câu trả lời.");
      }
      const feedback = await interviewService.finishSession(detail.sessionId);
      sessionClosed.current = true;
      sessionStorage.removeItem("active_interview_session_id");
      navigate(`/interviews/evaluation?id=${detail.sessionId}`, { state: { feedback, sessionId: detail.sessionId,
        targetRole: detail.targetRole, personaName: detail.personaName, secondsElapsed, duration: `${Math.floor(secondsElapsed / 60)}:${String(secondsElapsed % 60).padStart(2, "0")}`,
        isStrictMode: detail.strictMode, integrityScore: monitoringAvailable ? integrityScore : null,
        totalPenalties } });
    } catch (error) {
      setRedirectAt(null);
      setErrorMessage(getApiErrorMessage(error, "Chưa thể chấm điểm. Phiên và các câu trả lời đã được giữ lại để thử lại."));
    } finally { finishing.current = false; setIsFinishing(false); }
  }, [detail, stopSpeech, handleStopGenerating, runTurn, navigate, secondsElapsed,
      monitoringAvailable, integrityScore, totalPenalties, aiAllowed, aiMessage]);

  useEffect(() => {
    if (!deadline || detail?.status !== "IN_PROGRESS") return;
    const timer = setTimeout(() => setRedirectAt(Date.now() + 5000), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, detail?.status]);
  useEffect(() => {
    if (!redirectAt) return;
    const timer = setTimeout(() => { void handleFinishInterview(); }, Math.max(0, redirectAt - Date.now()));
    return () => clearTimeout(timer);
  }, [redirectAt, handleFinishInterview]);

  const handleToggleMic = () => {
    if (!aiAllowed) { setErrorMessage(aiMessage); return; }
    if (isTranscribing && !isMicActive) return;
    if (isMicActive) { speech.current?.stop(); return; }
    stopSpeech();
    try {
      if (!id) return;
      speech.current?.abort();
      speech.current = createSpeechInput(detail?.language || "vi", text => setInputResponse(previous => `${previous} ${text}`.trim()), setIsMicActive,
        message => { speech.current = null; setErrorMessage(message); },
        { transcribe: (audio, signal) => interviewService.transcribeAudio(id, audio, signal), onTranscribing: setIsTranscribing });
      speech.current.start();
    } catch (error) { setErrorMessage(getApiErrorMessage(error, "Nhập giọng nói chưa được hỗ trợ.")); }
  };
  const onIntegrityUpdate = useCallback((score: number, penalties: number) => {
    setIntegrityScore(score); setTotalPenalties(penalties);
  }, []);

  return { navigate, messages, inputResponse, setInputResponse, errorMessage, isLoading, hybridMemoryInfo,
    transcribeAudio: (audio: Blob, signal: AbortSignal) => {
      if (!id) return Promise.reject(new Error("Chưa có phiên phỏng vấn."));
      return interviewService.transcribeAudio(id, audio, signal);
    },
    interviewMode: detail?.interviewMode || setup.interviewMode || "chat", voiceController,
    language: detail?.language || "vi", getResponseDraft: () => draft.current, handleVoiceAnswer: runTurn,
    isInitializing: isLoading, isSubmitting: isSubmitting || !!detail?.pendingTurnId,
    isStreaming: isSubmitting, isFinishing, isInterviewCompleted, isStrictMode,
    currentSessionId: id, sessionId: id, targetRole: detail?.targetRole || setup.targetRole || "Phỏng vấn",
    personaName: detail?.personaName || setup.personaName || "AI Coach", personaCode: detail?.personaCode || "STRICT_TECH_LEAD", durationMinutes, secondsElapsed,
    remainingSeconds, isTimeUp, isCriticalTime: remainingSeconds > 0 && remainingSeconds <= 60,
    isWarningTime: remainingSeconds > 60 && remainingSeconds <= 180,
    progressPercent: Math.min(100, secondsElapsed / totalDurationSeconds * 100), isRecording: isMicActive, isTranscribing,
    hasAskedLastQuestion: detail?.lastQuestionAsked || false,
    redirectCountdown: redirectAt ? Math.max(0, Math.ceil((redirectAt - now) / 1000)) : null,
    showExitModal, setShowExitModal, isMicActive, handleToggleMic, isTtsMuted, isTtsSpeaking,
    activeTtsAbortRef, audioQueueRef, rollEndRef, setIntegrityScore, setTotalPenalties, setMonitoringAvailable, onIntegrityUpdate,
    toggleTtsMute: () => { muted.current = !muted.current; setIsTtsMuted(muted.current); audioQueueRef.current?.setMuted(muted.current); if (muted.current) stopSpeech(); },
    handleReplayMessage: (text: string) => { muted.current = false; setIsTtsMuted(false); audioQueueRef.current?.setMuted(false); void speak(text); },
    handleSubmitResponse: async () => {
      try { await speech.current?.stopAndWait(); await runTurn(draft.current.trim()); }
      catch (error) { setErrorMessage(getApiErrorMessage(error, "Vui lòng kiểm tra văn bản nhận dạng trước khi gửi.")); }
    }, handleStopGenerating, handleFinishInterview,
    handleExitToNewSession: async () => {
      try {
        await voiceController.current?.stop();
        await handleStopGenerating(); stopSpeech();
        if (id) await interviewService.abandonSession(id);
        sessionStorage.removeItem("active_interview_session_id");
        navigate("/interviews");
      } catch (error) { setErrorMessage(getApiErrorMessage(error, "Chưa thể đóng phiên. Vui lòng thử lại.")); }
    },
    formatTimer: (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
  };
}
