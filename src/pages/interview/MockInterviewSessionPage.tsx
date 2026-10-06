import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { interviewService, proctorService } from "../../services";
import { Skeleton, ProctorCameraBox } from "../../components";
import type { SessionMessageResponse } from "../../types";
import {
  FiLogOut,
  FiMic,
  FiSend,
  FiCheckCircle,
  FiLoader,
  FiAlertCircle,
  FiStopCircle,
} from "react-icons/fi";

interface MessageItem {
  id: string | number;
  sender: "interviewer" | "candidate";
  time: string;
  text: string;
  isStreaming?: boolean;
}

export default function MockInterviewSessionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const setupData = location.state || {};

  const isStrictMode = Boolean(
    setupData.isStrictMode ||
    sessionStorage.getItem("active_interview_strict_mode") === "true"
  );
  const [integrityScore, setIntegrityScore] = useState<number>(100);
  const [totalPenalties, setTotalPenalties] = useState<number>(0);

  const urlSessionId = searchParams.get("id");
  const storedSessionId = sessionStorage.getItem("active_interview_session_id");
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>(
    setupData.sessionId || urlSessionId || storedSessionId || undefined
  );
  const sessionId = currentSessionId;

  const [targetRole, setTargetRole] = useState(
    setupData.targetRole || sessionStorage.getItem("active_interview_role") || "Backend Software Engineer"
  );
  const [personaName, setPersonaName] = useState(
    setupData.personaName || sessionStorage.getItem("active_interview_persona") || "Strict Tech Lead"
  );
  const [personaCode, setPersonaCode] = useState<string>(
    setupData.personaCode || setupData.startPayload?.personaCode || sessionStorage.getItem("active_interview_persona_code") || "strict_tech_lead"
  );

  // Duration & Countdown timer state
  const initialDurationMinutes = Number(
    setupData.durationMinutes ||
    sessionStorage.getItem("active_interview_duration_minutes") ||
    15
  );
  const [durationMinutes] = useState<number>(initialDurationMinutes);

  // Session state
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isInitializing, setIsInitializing] = useState<boolean>(Boolean(setupData.isInitializing));
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isFinishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const abortStreamRef = useRef<(() => void) | null>(null);

  // Exit Modal State
  const [showExitModal, setShowExitModal] = useState(false);

  // Timer State
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const isRecording = true;

  const totalDurationSeconds = durationMinutes * 60;
  const isTimeUp = secondsElapsed >= totalDurationSeconds;
  const remainingSeconds = totalDurationSeconds - secondsElapsed;
  const progressPercent = totalDurationSeconds > 0 ? Math.min((secondsElapsed / totalDurationSeconds) * 100, 100) : 0;

  const [inputResponse, setInputResponse] = useState("");
  const [isMicActive, setIsMicActive] = useState(false);
  const rollEndRef = useRef<HTMLDivElement>(null);
  const hasStartedInitRef = useRef(false);
  const hasLoadedSessionRef = useRef(false);

  const clearSessionStorage = () => {
    sessionStorage.removeItem("active_interview_session_id");
    sessionStorage.removeItem("active_interview_role");
    sessionStorage.removeItem("active_interview_persona");
    sessionStorage.removeItem("active_interview_persona_code");
    sessionStorage.removeItem("active_interview_duration_minutes");
    sessionStorage.removeItem("active_interview_strict_mode");
  };

  // 1A. FAST LAUNCH PIPELINE: If navigated with isInitializing, call /start API in the background while showing Skeleton
  useEffect(() => {
    if (!isInitializing || !setupData.startPayload) return;
    if (hasStartedInitRef.current) return;
    hasStartedInitRef.current = true;

    async function initSessionFromStartPayload() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const payload = { ...setupData.startPayload };

        // If CV file was passed and markdown not ready yet, parse first
        if (setupData.cvFile && !payload.cvMarkdown) {
          try {
            const parseRes = await interviewService.parseCv(setupData.cvFile);
            if (parseRes.status === "success" && parseRes.markdown_text) {
              payload.cvMarkdown = parseRes.markdown_text;
            }
          } catch (cvErr) {
            console.warn("[Session Init] CV Parse warning:", cvErr);
          }
        }

        const sessionDetail = await interviewService.startSession(payload);

        sessionStorage.setItem("active_interview_session_id", sessionDetail.sessionId);
        if (sessionDetail.targetRole) {
          sessionStorage.setItem("active_interview_role", sessionDetail.targetRole);
          setTargetRole(sessionDetail.targetRole);
        }
        if (sessionDetail.personaName) {
          sessionStorage.setItem("active_interview_persona", sessionDetail.personaName);
          setPersonaName(sessionDetail.personaName);
        }
        if (sessionDetail.personaCode) {
          sessionStorage.setItem("active_interview_persona_code", sessionDetail.personaCode);
          setPersonaCode(sessionDetail.personaCode);
        }

        setCurrentSessionId(sessionDetail.sessionId);
        if (isStrictMode) {
          proctorService.resetProctorSession(sessionDetail.sessionId);
        }

        // Update URL to match session ID without reloading
        window.history.replaceState(null, "", `/interviews/session?id=${sessionDetail.sessionId}`);

        if (sessionDetail.messages && sessionDetail.messages.length > 0) {
          const mapped: MessageItem[] = sessionDetail.messages.map((m: SessionMessageResponse) => ({
            id: m.id,
            sender: m.sender.toUpperCase() === "PERSONA" ? "interviewer" : "candidate",
            time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            text: m.content,
          }));
          setMessages(mapped);
        }

        setIsInitializing(false);
      } catch (err: any) {
        hasStartedInitRef.current = false;
        console.error("Failed to initialize interview session:", err);
        setErrorMessage(
          err.response?.data?.message ||
          "Không thể kết nối và khởi tạo phiên phỏng vấn với AI Coach. Vui lòng kiểm tra lại kết nối!"
        );
        setIsInitializing(false);
      } finally {
        setIsLoading(false);
      }
    }

    initSessionFromStartPayload();
  }, [isInitializing, setupData.startPayload, setupData.cvFile]);

  // 1B. Fetch existing session detail or initialize messages on mount (for direct URL or restored session)
  useEffect(() => {
    if (isInitializing || setupData.startPayload) return;
    if (hasLoadedSessionRef.current) return;
    hasLoadedSessionRef.current = true;

    async function loadSession() {
      // If passed from Setup page state with starting AI greeting & question, use immediately
      if (setupData.sessionDetail?.messages && setupData.sessionDetail.messages.length > 0) {
        if (setupData.sessionId) {
          sessionStorage.setItem("active_interview_session_id", setupData.sessionId);
        }
        const mapped: MessageItem[] = setupData.sessionDetail.messages.map((m: SessionMessageResponse) => ({
          id: m.id,
          sender: m.sender.toUpperCase() === "PERSONA" ? "interviewer" : "candidate",
          time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          text: m.content,
        }));
        setMessages(mapped);
        return;
      }

      if (!sessionId) {
        // Fallback sample messages if accessed directly without session ID
        setMessages([
          {
            id: "m1",
            sender: "interviewer",
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            text: "Chào bạn! Chào mừng bạn đến với buổi phỏng vấn giả định. Bạn hãy giới thiệu bản thân?",
          },
        ]);
        return;
      }

      // Persist active session ID in storage
      sessionStorage.setItem("active_interview_session_id", sessionId);

      setIsLoading(true);
      try {
        const detail = await interviewService.getSessionDetail(sessionId);
        if (detail.targetRole) {
          setTargetRole(detail.targetRole);
          sessionStorage.setItem("active_interview_role", detail.targetRole);
        }
        if (detail.personaName) {
          setPersonaName(detail.personaName);
          sessionStorage.setItem("active_interview_persona", detail.personaName);
        }
        if (detail.personaCode) {
          setPersonaCode(detail.personaCode);
          sessionStorage.setItem("active_interview_persona_code", detail.personaCode);
        }

        if (detail.messages && detail.messages.length > 0) {
          const mapped: MessageItem[] = detail.messages.map((m: SessionMessageResponse) => ({
            id: m.id,
            sender: m.sender.toUpperCase() === "PERSONA" ? "interviewer" : "candidate",
            time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            text: m.content,
          }));
          setMessages(mapped);
        }
      } catch (err: any) {
        console.error("Failed to load session detail:", err);
        setErrorMessage("Không thể kết nối đến phiên phỏng vấn trên server. Bạn vẫn có thể thử nghiệm ở chế độ offline.");
      } finally {
        setIsLoading(false);
      }
    }

    loadSession();
  }, [sessionId, setupData.sessionDetail, isInitializing, setupData.startPayload]);

  // Auto timer - only tick after initialization is completed
  useEffect(() => {
    if (isInitializing) return;
    const interval = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isInitializing]);

  // Format time MM:SS
  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Scroll transcript to bottom
  useEffect(() => {
    rollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSubmitting, isStreaming, isInitializing]);

  // 2. Submit Turn Candidate Answer with WebSocket AI Streaming
  const handleSubmitResponse = async () => {
    if (!inputResponse.trim() || isSubmitting || isStreaming || isInitializing) return;

    const userText = inputResponse.trim();
    setInputResponse("");
    setErrorMessage("");

    const localUserMsgId = `user-${Date.now()}`;
    const localUserMsg: MessageItem = {
      id: localUserMsgId,
      sender: "candidate",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: userText,
    };

    const streamingMsgId = `persona-stream-${Date.now()}`;
    const streamingMsg: MessageItem = {
      id: streamingMsgId,
      sender: "interviewer",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: "",
      isStreaming: true,
    };

    // Immediately append user message and streaming placeholder bubble
    setMessages((prev) => [...prev, localUserMsg, streamingMsg]);
    setIsSubmitting(true);
    setIsStreaming(true);

    // Prepare history payload for AI
    const historyPayload = messages.map((m) => ({
      sender: m.sender === "candidate" ? "candidate" : "interviewer",
      content: m.text,
    }));
    historyPayload.push({
      sender: "candidate",
      content: userText,
    });

    let accumulatedText = "";
    let hasReceivedTokens = false;

    // Helper to persist finalized turn to backend
    const persistTurnToBackend = async (finalText: string) => {
      if (sessionId) {
        try {
          await interviewService.submitTurn(sessionId, {
            candidateAnswer: userText,
            personaReply: finalText,
          });
        } catch (saveErr) {
          console.warn("[Session Sync Warning] Failed to persist streamed turn to backend:", saveErr);
        }
      }
    };

    // Helper for graceful fallback to standard REST submitTurn
    const executeRestFallback = async () => {
      try {
        if (sessionId) {
          const personaReply = await interviewService.submitTurn(sessionId, {
            candidateAnswer: userText,
          });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamingMsgId
                ? { ...m, text: personaReply.content, isStreaming: false }
                : m
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamingMsgId
                ? {
                    ...m,
                    text: "Cảm ơn câu trả lời của bạn. Bạn có thể giải thích chi tiết hơn về trải nghiệm của bạn không?",
                    isStreaming: false,
                  }
                : m
            )
          );
        }
      } catch (err: any) {
        console.error("Fallback turn submission failed:", err);
        setInputResponse(userText);
        setMessages((prev) => prev.filter((m) => m.id !== localUserMsgId && m.id !== streamingMsgId));
        setErrorMessage("Không thể kết nối đến AI Coach. Vui lòng kiểm tra lại kết nối và nhấn SUBMIT để thử lại.");
      } finally {
        setIsStreaming(false);
        setIsSubmitting(false);
        abortStreamRef.current = null;
      }
    };

    // Start WebSocket Stream
    try {
      const cancelWs = interviewService.streamTurnWebSocket(
        {
          persona: personaCode.toLowerCase(),
          targetRole: targetRole,
          seniorityLevel: setupData.seniorityLevel || "junior",
          candidateAnswer: userText,
          history: historyPayload,
          jobDescription: setupData.startPayload?.jobDescription,
        },
        {
          onToken: (token: string) => {
            hasReceivedTokens = true;
            accumulatedText += token;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingMsgId ? { ...m, text: accumulatedText } : m
              )
            );
          },
          onDone: async (fullText: string) => {
            const finalText = fullText || accumulatedText;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingMsgId
                  ? { ...m, text: finalText, isStreaming: false }
                  : m
              )
            );
            setIsStreaming(false);
            setIsSubmitting(false);
            abortStreamRef.current = null;
            await persistTurnToBackend(finalText);
          },
          onError: async (err: any) => {
            console.warn("[WebSocket Stream Error, attempting REST fallback]", err);
            if (!hasReceivedTokens) {
              await executeRestFallback();
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamingMsgId
                    ? { ...m, isStreaming: false }
                    : m
                )
              );
              setIsStreaming(false);
              setIsSubmitting(false);
              abortStreamRef.current = null;
              await persistTurnToBackend(accumulatedText);
            }
          },
        }
      );

      abortStreamRef.current = cancelWs;
    } catch (wsInitErr) {
      console.warn("[WS Init failed, falling back to REST]", wsInitErr);
      await executeRestFallback();
    }
  };

  // Stop Generation on demand
  const handleStopGenerating = () => {
    if (!isStreaming) return;
    if (abortStreamRef.current) {
      abortStreamRef.current();
      abortStreamRef.current = null;
    }
    setIsStreaming(false);
    setIsSubmitting(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  // 3. Finish Session & Finalize Feedback - Direct fast routing to evaluation page with skeleton loading
  const handleFinishInterview = async () => {
    const activeId = currentSessionId || sessionId;

    let auditReport = null;
    if (isStrictMode) {
      try {
        auditReport = await proctorService.getAuditReport(activeId);
      } catch (err) {
        console.warn("Could not fetch final proctor audit report:", err);
      }
    }

    clearSessionStorage();
    navigate("/interviews/evaluation", {
      state: {
        sessionId: activeId,
        isEvaluating: true, // triggers instant evaluation page with skeleton loading while AI evaluates
        targetRole: targetRole || "Backend Software Engineer",
        personaName: personaName || "Strict Tech Lead",
        duration: formatTimer(secondsElapsed),
        totalAnswers: messages.filter((m) => m.sender === "candidate").length,
        isStrictMode,
        integrityScore,
        totalPenalties,
        auditReport,
      },
    });
  };

  const handleExitToNewSession = () => {
    clearSessionStorage();
    navigate("/interviews");
  };

  return (
    <div className="live-session">
      {/* MAIN CANVAS */}
      <div className="live-session__canvas">
        {/* Left Transcript Area */}
        <div className="live-session__transcript-area">
          {/* Document Header Info */}
          <div className="live-session__doc-header">
            <div>
              <h1 className="live-session__doc-title">
                Session: {targetRole}
              </h1>
              <div className="live-session__doc-sub">
                <span>Interviewer: {personaName}</span>
                <span>•</span>
                <span>
                  Status:{" "}
                  {isInitializing ? (
                    <span className="live-session__status-tag animate-pulse text-[#8A6D1F]">
                      CONNECTING...
                    </span>
                  ) : (
                    <span className="live-session__status-tag">IN_PROGRESS</span>
                  )}
                </span>
                {isStrictMode && (
                  <>
                    <span>•</span>
                    <span className="font-label text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-secondary/15 text-secondary border border-secondary/40">
                      CHẾ ĐỘ NGHIÊM NGẶT
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Header Right: Flat timer + Exit / Finish buttons */}
            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 sm:gap-4">
              {/* Flat Timer (No box) */}
              <div className="live-session__timer-flat">
                <span className={`live-session__rec-dot ${isRecording && !isInitializing ? "" : "opacity-30"}`} />
                <span className="live-session__rec-text">{isInitializing ? "READY" : "REC"}</span>
                <span className={`live-session__timer-text ${isTimeUp ? "text-error font-bold" : ""}`}>
                  {isInitializing ? (
                    "Đang kết nối AI Coach..."
                  ) : (
                    `Đã phỏng vấn: ${formatTimer(secondsElapsed)} / ${durationMinutes}:00`
                  )}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExitModal(true)}
                  className="live-session__header-exit-btn"
                  title="Thoát phiên phỏng vấn"
                >
                  <FiLogOut size={13} />
                  <span>EXIT</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinishInterview}
                  disabled={isInitializing || isFinishing}
                  className={`live-session__header-finish-btn disabled:opacity-50 ${
                    isTimeUp ? "live-session__header-finish-btn--highlight" : ""
                  }`}
                  title="Hoàn tất và nộp bài chấm điểm"
                >
                  {isFinishing ? (
                    <span>ĐANG ĐÁNH GIÁ...</span>
                  ) : (
                    <>
                      <FiCheckCircle size={14} />
                      <span>FINISH & GRADE</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Time Progress Bar */}
          <div
            className="live-session__time-track"
            title={`Tiến độ thời gian: ${Math.round(progressPercent)}% (${formatTimer(secondsElapsed)} / ${durationMinutes}:00)`}
          >
            <div
              className={`live-session__time-fill ${
                isTimeUp
                  ? "live-session__time-fill--timeup"
                  : remainingSeconds <= 30
                  ? "live-session__time-fill--critical"
                  : remainingSeconds <= 120
                  ? "live-session__time-fill--warning"
                  : ""
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Time Up Alert Banner */}
          {isTimeUp && (
            <div className="live-session__timeup-banner">
              <div className="flex items-center gap-2.5">
                <FiAlertCircle size={20} className="text-error shrink-0 animate-bounce" />
                <div>
                  <span className="font-bold text-error text-xs block uppercase tracking-wider">
                    ĐÃ HẾT THỜI LƯỢNG PHỎNG VẤN ({durationMinutes} PHÚT)
                  </span>
                  <span className="text-xs text-primary/80">
                    Bạn có thể gửi nốt câu trả lời hiện tại hoặc nhấn nút <strong>FINISH & GRADE</strong> ở góc phải để kết thúc và nhận đánh giá từ AI.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFinishInterview}
                disabled={isFinishing}
                className="live-session__timeup-btn"
              >
                Hoàn Tất & Chấm Điểm →
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="bg-error/10 border border-error text-error text-xs p-3 mx-4 mt-2 flex items-center justify-between font-mono">
              <div className="flex items-center gap-2">
                <FiAlertCircle size={16} className="shrink-0" />
                <span>⚠️ {errorMessage}</span>
              </div>
              {messages.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/interviews")}
                  className="px-2 py-1 bg-error text-white font-label font-bold text-[10px] hover:bg-black uppercase ml-3 shrink-0"
                >
                  Quay lại cấu hình
                </button>
              )}
            </div>
          )}

          {/* The Roll (Messages) with Shimmer Skeleton */}
          <div className="live-session__roll">
            {isInitializing || (isLoading && messages.length === 0) ? (
              <div className="space-y-6">
                {/* Status notification banner */}
                <div className="mis-skeleton-status-banner">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-secondary/15 flex items-center justify-center text-secondary shrink-0 border border-secondary/30">
                      <FiLoader className="animate-spin text-secondary" size={16} />
                    </div>
                    <div>
                      <div className="font-label text-xs font-bold text-primary flex items-center gap-2">
                        <span>AI COACH ĐANG KẾT NỐI</span>
                        <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-ping" />
                      </div>
                      <p className="font-body text-xs text-primary/70 mt-0.5">
                        Đang nạp bối cảnh vị trí <strong>{targetRole}</strong> và soạn thảo câu hỏi mở đầu thực chiến...
                      </p>
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <span className="font-label text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-secondary/10 text-secondary border border-secondary/30">
                      INITIALIZING // 01
                    </span>
                  </div>
                </div>

                {/* AI Interviewer Greeting & Question Skeleton with Shimmer */}
                <div className="mis-skeleton-msg">
                  <div className="live-session__msg-time">
                    <Skeleton width={45} height={14} className="ml-auto" />
                  </div>
                  <div className="mis-skeleton-bubble">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Skeleton variant="circular" width={22} height={22} />
                      <Skeleton width={140} height={15} />
                      <Skeleton width={65} height={13} />
                    </div>
                    <Skeleton width="92%" height={18} />
                    <Skeleton width="98%" height={18} />
                    <Skeleton width="85%" height={18} />
                    <div className="pt-2">
                      <Skeleton width="65%" height={18} />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="live-session__msg-row">
                  <div className="live-session__msg-time">{msg.time}</div>
                  <div
                    className={`live-session__msg-bubble ${
                      msg.sender === "candidate"
                        ? "live-session__msg-bubble--user"
                        : msg.isStreaming
                        ? "live-session__msg-bubble--streaming"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div
                        className={`live-session__msg-sender ${
                          msg.sender === "candidate" ? "live-session__msg-sender--user" : ""
                        }`}
                      >
                        {msg.sender === "interviewer" ? "INTERVIEWER (AI)" : "CANDIDATE"}
                      </div>

                      {msg.isStreaming && (
                        <button
                          type="button"
                          onClick={handleStopGenerating}
                          className="live-session__stop-btn"
                          title="Dừng sinh câu trả lời"
                        >
                          <FiStopCircle size={13} className="text-[#BA1A1A]" />
                          <span>Dừng nói</span>
                        </button>
                      )}
                    </div>

                    {msg.isStreaming && !msg.text ? (
                      <div className="py-1">
                        <div className="live-session__typing-indicator">
                          <span className="live-session__typing-dots">
                            <span className="live-session__typing-dot" />
                            <span className="live-session__typing-dot" />
                            <span className="live-session__typing-dot" />
                          </span>
                          <span className="live-session__typing-text">AI Coach đang soạn câu hỏi...</span>
                        </div>
                      </div>
                    ) : (
                      <p
                        className={`live-session__msg-text whitespace-pre-wrap ${
                          msg.sender === "interviewer" ? "live-session__msg-text--bold" : ""
                        }`}
                      >
                        {msg.text}
                        {msg.isStreaming && <span className="live-session__stream-cursor" />}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}

            {isSubmitting && !isStreaming && (
              <div className="live-session__msg-row">
                <div className="live-session__msg-time">--:--</div>
                <div className="live-session__msg-bubble live-session__msg-bubble--thinking">
                  <div className="live-session__msg-sender">INTERVIEWER (AI)</div>
                  <div className="space-y-2 mt-1">
                    <div className="live-session__typing-indicator">
                      <span className="live-session__typing-dots">
                        <span className="live-session__typing-dot" />
                        <span className="live-session__typing-dot" />
                        <span className="live-session__typing-dot" />
                      </span>
                      <span className="live-session__typing-text">AI Coach đang lắng nghe & suy nghĩ...</span>
                    </div>
                    <Skeleton width="88%" height={16} />
                    <Skeleton width="70%" height={16} />
                  </div>
                </div>
              </div>
            )}
            <div ref={rollEndRef} />
          </div>

          {/* Input Area */}
          <div className="live-session__input-area">
            <div className="live-session__input-wrapper">
              <label htmlFor="response-input" className="sr-only">
                Your Response
              </label>
              <div className="live-session__input-card">
                <textarea
                  id="response-input"
                  rows={3}
                  className="live-session__textarea"
                  placeholder={
                    isInitializing
                      ? "AI Coach đang chuẩn bị câu hỏi mở đầu... Vui lòng đợi trong giây lát."
                      : "Nhập câu trả lời phỏng vấn của bạn (Hỗ trợ Markdown)..."
                  }
                  value={inputResponse}
                  disabled={isInitializing || isSubmitting || isFinishing}
                  onChange={(e) => setInputResponse(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitResponse();
                    }
                  }}
                />
                <div className="live-session__input-toolbar">
                  <div className="live-session__toolbar-left">
                    <button
                      type="button"
                      onClick={() => setIsMicActive(!isMicActive)}
                      disabled={isInitializing || isSubmitting || isFinishing}
                      className={`live-session__mic-btn ${isMicActive ? "live-session__mic-btn--active" : ""}`}
                      title={isMicActive ? "Tắt micro" : "Bật micro (Voice input)"}
                    >
                      <FiMic size={14} />
                      <span className="live-session__mic-text">
                        {isMicActive ? "REC ON" : "VOICE"}
                      </span>
                    </button>
                    <span className="live-session__hint-tag">Markdown supported</span>
                  </div>
                  <div className="live-session__toolbar-right">
                    <span className="live-session__key-hint">Enter to send · Shift+Enter for new line</span>
                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={handleStopGenerating}
                        className="live-session__stop-btn"
                        title="Dừng sinh phản hồi AI"
                      >
                        <FiStopCircle size={14} className="text-[#BA1A1A]" />
                        <span>DỪNG NÓI</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSubmitResponse}
                        disabled={isInitializing || isSubmitting || isFinishing || !inputResponse.trim()}
                        className="live-session__submit-btn disabled:opacity-50"
                      >
                        {isInitializing ? (
                          <>
                            <span className="live-session__btn-dots">
                              <span className="live-session__btn-dot" />
                              <span className="live-session__btn-dot" />
                              <span className="live-session__btn-dot" />
                            </span>
                            <span>ĐANG KẾT NỐI...</span>
                          </>
                        ) : isSubmitting ? (
                          <>
                            <span className="live-session__btn-dots">
                              <span className="live-session__btn-dot" />
                              <span className="live-session__btn-dot" />
                              <span className="live-session__btn-dot" />
                            </span>
                            <span>ĐANG GỬI...</span>
                          </>
                        ) : (
                          <>
                            <FiSend size={13} />
                            <span>SUBMIT</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* EXIT CONFIRMATION MODAL */}
      {showExitModal && (
        <div className="live-session__modal-overlay">
          <div className="live-session__modal">
            <h3 className="live-session__modal-title">Xác Nhận Thoát Phiên Phỏng Vấn</h3>
            <p className="live-session__modal-desc">
              Bạn muốn tiếp tục phỏng vấn, kết thúc để xem điểm đánh giá ngay hay hủy phiên này để tạo phiên mới?
            </p>
            <div className="live-session__modal-actions">
              <button
                onClick={() => setShowExitModal(false)}
                className="live-session__modal-btn live-session__modal-btn--ghost"
              >
                Tiếp Tục Phỏng Vấn
              </button>
              <button
                onClick={handleFinishInterview}
                className="live-session__modal-btn live-session__modal-btn--gold"
              >
                Kết Thúc & Xem Đánh Giá
              </button>
              <button
                onClick={handleExitToNewSession}
                className="live-session__modal-btn live-session__modal-btn--danger"
              >
                Hủy & Tạo Phiên Mới
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Left Camera PiP for Strict Proctoring Mode */}
      {isStrictMode && (
        <ProctorCameraBox
          sessionId={currentSessionId || sessionId}
          onIntegrityUpdate={(score, penalties) => {
            setIntegrityScore(score);
            setTotalPenalties(penalties);
          }}
        />
      )}
    </div>
  );
}
