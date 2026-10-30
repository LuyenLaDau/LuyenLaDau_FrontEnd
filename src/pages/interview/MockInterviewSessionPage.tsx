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
  FiVolume2,
  FiVolumeX,
} from "react-icons/fi";
import { WebAudioQueueManager } from "../../utils/audioQueue";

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
  const [isFinishing, setIsFinishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const abortStreamRef = useRef<(() => void) | null>(null);
  const audioQueueRef = useRef<WebAudioQueueManager | null>(null);
  const activeTtsAbortRef = useRef<(() => void) | null>(null);
  const hasSpokenOpeningRef = useRef(false);
  const [isTtsMuted, setIsTtsMuted] = useState(false);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [hybridMemoryInfo, setHybridMemoryInfo] = useState<any>(null);

  // Initialize WebAudioQueueManager on mount & listen for first user interaction to resume audio
  useEffect(() => {
    const queue = new WebAudioQueueManager({
      onPlaybackStateChange: (playing) => setIsTtsSpeaking(playing),
    });
    audioQueueRef.current = queue;

    const handleFirstUserInteraction = () => {
      queue.resume();
    };
    window.addEventListener("pointerdown", handleFirstUserInteraction, { once: true });
    window.addEventListener("keydown", handleFirstUserInteraction, { once: true });

    return () => {
      window.removeEventListener("pointerdown", handleFirstUserInteraction);
      window.removeEventListener("keydown", handleFirstUserInteraction);
      if (activeTtsAbortRef.current) {
        activeTtsAbortRef.current();
        activeTtsAbortRef.current = null;
      }
      queue.close();
    };
  }, []);

  const toggleTtsMute = () => {
    setIsTtsMuted((prev) => {
      const nextVal = !prev;
      audioQueueRef.current?.setMuted(nextVal);
      if (nextVal) {
        if (activeTtsAbortRef.current) {
          activeTtsAbortRef.current();
          activeTtsAbortRef.current = null;
        }
        audioQueueRef.current?.stopAll();
      }
      return nextVal;
    });
  };

  /**
   * Synthesizes and plays speech for a given text snippet via streamed TTS
   */
  const speakText = async (text: string, personaKey?: string) => {
    if (isTtsMuted) return;
    const cleanText = text.trim();
    if (!cleanText) return;

    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current();
      activeTtsAbortRef.current = null;
    }
    audioQueueRef.current?.stopAll();

    const pCode = (personaKey || personaCode || "strict_tech_lead").toLowerCase();
    await audioQueueRef.current?.resume();

    const cancel = await interviewService.streamTts(
      cleanText,
      pCode,
      (chunk) => {
        if (!isTtsMuted) {
          audioQueueRef.current?.enqueueBase64Audio(chunk.audio_base64, chunk.text);
        }
      }
    );
    activeTtsAbortRef.current = cancel;
  };

  /**
   * Automatically speaks the initial greeting & question once upon session load
   */
  const speakOpeningQuestion = (openingText: string, personaKey?: string) => {
    if (hasSpokenOpeningRef.current) return;
    hasSpokenOpeningRef.current = true;
    speakText(openingText, personaKey);
  };

  /**
   * Replays any past interviewer question when candidate clicks "Nghe lại"
   */
  const handleReplayMessage = (text: string) => {
    if (isTtsMuted) {
      setIsTtsMuted(false);
      audioQueueRef.current?.setMuted(false);
    }
    speakText(text, personaCode);
  };

  // End of Interview state
  const [hasAskedLastQuestion, setHasAskedLastQuestion] = useState(false);
  const [isInterviewCompleted, setIsInterviewCompleted] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const hasTriggeredTimeoutRef = useRef(false);
  const hasTriggered3MinAutoRef = useRef(false);

  // Exit Modal State
  const [showExitModal, setShowExitModal] = useState(false);

  // Timer State
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const isRecording = true;

  const totalDurationSeconds = durationMinutes * 60;
  const remainingSeconds = Math.max(0, totalDurationSeconds - secondsElapsed);
  const isTimeUp = remainingSeconds <= 0 && !isInitializing;
  const isCriticalTime = remainingSeconds <= 60 && remainingSeconds > 0 && !isInitializing;
  const isWarningTime = remainingSeconds <= 180 && remainingSeconds > 60 && !isInitializing;
  const progressPercent = totalDurationSeconds > 0 ? Math.min((secondsElapsed / totalDurationSeconds) * 100, 100) : 0;

  const [inputResponse, setInputResponse] = useState("");
  const messagesRef = useRef<MessageItem[]>([]);
  messagesRef.current = messages;
  const inputResponseRef = useRef(inputResponse);
  inputResponseRef.current = inputResponse;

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

          // Synthesize speech for opening interviewer question
          const firstInterviewerMsg = mapped.find((m) => m.sender === "interviewer");
          if (firstInterviewerMsg && mapped.length === 1) {
            speakOpeningQuestion(firstInterviewerMsg.text, sessionDetail.personaCode || payload.personaCode);
          }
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

        // Synthesize speech for opening question if this is a fresh start
        const firstInterviewerMsg = mapped.find((m) => m.sender === "interviewer");
        if (firstInterviewerMsg && mapped.length === 1) {
          speakOpeningQuestion(
            firstInterviewerMsg.text,
            setupData.personaCode || setupData.sessionDetail?.personaCode || personaCode
          );
        }
        return;
      }

      if (!sessionId) {
        // Fallback sample messages if accessed directly without session ID
        const initialFallback: MessageItem[] = [
          {
            id: "m1",
            sender: "interviewer",
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            text: "Chào bạn! Chào mừng bạn đến với buổi phỏng vấn giả định. Bạn hãy giới thiệu bản thân?",
          },
        ];
        setMessages(initialFallback);
        speakOpeningQuestion(initialFallback[0].text, personaCode);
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

          // If interview is just starting (only 1 opening question)
          const firstInterviewerMsg = mapped.find((m) => m.sender === "interviewer");
          if (firstInterviewerMsg && mapped.length === 1) {
            speakOpeningQuestion(firstInterviewerMsg.text, detail.personaCode || personaCode);
          }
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

  // Auto timer - only tick after initialization is completed and session is active
  useEffect(() => {
    if (isInitializing || isInterviewCompleted) return;
    const interval = setInterval(() => {
      setSecondsElapsed((prev) => {
        if (totalDurationSeconds > 0 && prev + 1 >= totalDurationSeconds) {
          clearInterval(interval);
          return totalDurationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isInitializing, isInterviewCompleted, totalDurationSeconds]);

  // Auto-handle timeout when clock hits 00:00
  useEffect(() => {
    if (isInitializing || isInterviewCompleted || hasTriggeredTimeoutRef.current) return;
    if (secondsElapsed >= totalDurationSeconds && totalDurationSeconds > 0) {
      hasTriggeredTimeoutRef.current = true;
      setIsInterviewCompleted(true);

      const timeoutMsg: MessageItem = {
        id: `interviewer-timeout-${Date.now()}`,
        sender: "interviewer",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: "Thời gian dành cho buổi phỏng vấn đã kết thúc! Cảm ơn bạn đã nỗ lực hoàn thành buổi phỏng vấn hôm nay. Hệ thống đang tổng hợp và chuyển sang trang đánh giá kết quả...",
      };
      setMessages((prev) => [...prev, timeoutMsg]);
      setRedirectCountdown(5);
    }
  }, [secondsElapsed, totalDurationSeconds, isInitializing, isInterviewCompleted]);

  // Auto redirect countdown to evaluation page
  useEffect(() => {
    if (redirectCountdown === null) return;
    if (redirectCountdown <= 0) {
      handleFinishInterview();
      return;
    }
    const timer = setTimeout(() => {
      setRedirectCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [redirectCountdown]);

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

  // 1C. Trigger automatic final question when reaching <= 3 minutes left without waiting for candidate answer
  const triggerAutoFinalQuestion = () => {
    if (
      isInitializing ||
      isInterviewCompleted ||
      hasAskedLastQuestion ||
      hasTriggered3MinAutoRef.current ||
      isStreaming ||
      isSubmitting
    ) {
      return;
    }

    hasTriggered3MinAutoRef.current = true;

    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current();
      activeTtsAbortRef.current = null;
    }
    audioQueueRef.current?.stopAll();

    const candidateDraft = inputResponseRef.current.trim();
    setInputResponse("");
    setErrorMessage("");

    const newBubbles: MessageItem[] = [];

    // If candidate had drafted a response, include it in the transcript
    if (candidateDraft.length > 5) {
      const localUserMsg: MessageItem = {
        id: `user-${Date.now()}`,
        sender: "candidate",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: candidateDraft,
      };
      newBubbles.push(localUserMsg);
    }

    const streamingMsgId = `persona-stream-${Date.now()}`;
    const streamingMsg: MessageItem = {
      id: streamingMsgId,
      sender: "interviewer",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: "",
      isStreaming: true,
    };
    newBubbles.push(streamingMsg);

    setMessages((prev) => [...prev, ...newBubbles]);
    setIsSubmitting(true);
    setIsStreaming(true);

    const historyPayload = messagesRef.current.map((m) => ({
      sender: m.sender === "candidate" ? "candidate" : "interviewer",
      content: m.text,
    }));
    if (candidateDraft.length > 5) {
      historyPayload.push({
        sender: "candidate",
        content: candidateDraft,
      });
    }

    let accumulatedText = "";
    let hasReceivedTokens = false;

    const persistTurnToBackend = async (finalText: string) => {
      if (sessionId) {
        try {
          await interviewService.submitTurn(sessionId, {
            candidateAnswer: candidateDraft || "(Tự động kích hoạt câu hỏi chốt ở mốc 3 phút cuối)",
            personaReply: finalText,
          });
        } catch (saveErr) {
          console.warn("[Session Sync Warning] Failed to persist auto final turn to backend:", saveErr);
        }
      }
    };

    const executeRestFallback = async () => {
      try {
        if (sessionId) {
          const personaReply = await interviewService.submitTurn(sessionId, {
            candidateAnswer: candidateDraft || "(Tự động kích hoạt câu hỏi chốt ở mốc 3 phút cuối)",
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
                    text: `Chỉ còn khoảng 3 phút nữa thôi, tôi sẽ đưa ra câu hỏi cuối cùng để kết thúc buổi phỏng vấn hôm nay: Bạn có thể tóm lược điểm mạnh nổi bật nhất và đóng góp giá trị nhất của bạn cho vị trí ${targetRole} không?`,
                    isStreaming: false,
                  }
                : m
            )
          );
        }
        setHasAskedLastQuestion(true);
      } catch (err: any) {
        console.error("Fallback auto final question failed:", err);
      } finally {
        setIsStreaming(false);
        setIsSubmitting(false);
        abortStreamRef.current = null;
      }
    };

    try {
      const cancelWs = interviewService.streamTurnWebSocket(
        {
          sessionId: sessionId || "session_default",
          persona: personaCode.toLowerCase(),
          targetRole: targetRole,
          seniorityLevel: setupData.seniorityLevel || "junior",
          candidateAnswer: candidateDraft || "(Thời gian chỉ còn khoảng 3 phút, bắt đầu câu hỏi cuối cùng)",
          history: historyPayload,
          jobDescription: setupData.startPayload?.jobDescription,
          phase: "last_question",
          remainingSeconds: remainingSeconds,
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
          onAudio: (chunk) => {
            if (!isTtsMuted) {
              audioQueueRef.current?.enqueueBase64Audio(chunk.audio_base64, chunk.text);
            }
          },
          onDone: async (fullText: string, hybridStatus?: any) => {
            if (hybridStatus) setHybridMemoryInfo(hybridStatus);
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
            setHasAskedLastQuestion(true);
            await persistTurnToBackend(finalText);
          },
          onError: async (err: any) => {
            console.warn("[WebSocket Stream Error on auto final question]", err);
            if (!hasReceivedTokens) {
              await executeRestFallback();
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamingMsgId ? { ...m, isStreaming: false } : m
                )
              );
              setIsStreaming(false);
              setIsSubmitting(false);
              abortStreamRef.current = null;
              setHasAskedLastQuestion(true);
              await persistTurnToBackend(accumulatedText);
            }
          },
        }
      );
      abortStreamRef.current = () => {
        cancelWs();
        audioQueueRef.current?.stopAll();
      };
    } catch (wsErr) {
      console.warn("[WS Init failed on auto final question, falling back to REST]", wsErr);
      executeRestFallback();
    }
  };

  // Auto trigger final question when reaching 3 minutes remaining without waiting for candidate answer
  useEffect(() => {
    if (
      isInitializing ||
      isInterviewCompleted ||
      hasAskedLastQuestion ||
      hasTriggered3MinAutoRef.current ||
      isStreaming ||
      isSubmitting ||
      secondsElapsed <= 10
    ) {
      return;
    }

    const shouldTrigger =
      totalDurationSeconds > 180
        ? remainingSeconds <= 180 && remainingSeconds > 0
        : secondsElapsed >= Math.floor(totalDurationSeconds * 0.5) && remainingSeconds <= 60;

    if (shouldTrigger) {
      triggerAutoFinalQuestion();
    }
  }, [
    remainingSeconds,
    secondsElapsed,
    totalDurationSeconds,
    isInitializing,
    isInterviewCompleted,
    hasAskedLastQuestion,
    isStreaming,
    isSubmitting,
  ]);

  // 2. Submit Turn Candidate Answer with WebSocket AI Streaming
  const handleSubmitResponse = async () => {
    if (!inputResponse.trim() || isSubmitting || isStreaming || isInitializing || isInterviewCompleted || isTimeUp) return;

    const userText = inputResponse.trim();
    setInputResponse("");
    setErrorMessage("");

    // Barge-in: stop any playing AI audio immediately upon candidate response
    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current();
      activeTtsAbortRef.current = null;
    }
    audioQueueRef.current?.stopAll();

    // Determine interview turn phase
    let turnPhase: "normal" | "last_question" | "wrap_up" = "normal";
    if (hasAskedLastQuestion) {
      turnPhase = "wrap_up";
    } else if (remainingSeconds <= 180) {
      turnPhase = "last_question";
    }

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
                    text:
                      turnPhase === "wrap_up"
                        ? "Cảm ơn câu trả lời của bạn. Buổi phỏng vấn hôm nay đến đây là kết thúc. Hẹn gặp lại bạn!"
                        : turnPhase === "last_question"
                        ? "Chỉ còn khoảng 3 phút nữa thôi, tôi sẽ đưa ra câu hỏi cuối cùng: Bạn có thể tóm lược thế mạnh nổi bật nhất của bạn cho vị trí này không?"
                        : "Cảm ơn câu trả lời của bạn. Bạn có thể giải thích chi tiết hơn về trải nghiệm của bạn không?",
                    isStreaming: false,
                  }
                : m
            )
          );
        }

        if (turnPhase === "last_question") {
          setHasAskedLastQuestion(true);
        } else if (turnPhase === "wrap_up") {
          setIsInterviewCompleted(true);
          setRedirectCountdown(5);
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
          sessionId: sessionId || "session_default",
          persona: personaCode.toLowerCase(),
          targetRole: targetRole,
          seniorityLevel: setupData.seniorityLevel || "junior",
          candidateAnswer: userText,
          history: historyPayload,
          jobDescription: setupData.startPayload?.jobDescription,
          phase: turnPhase,
          remainingSeconds: remainingSeconds,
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
          onAudio: (chunk) => {
            if (!isTtsMuted) {
              audioQueueRef.current?.enqueueBase64Audio(chunk.audio_base64, chunk.text);
            }
          },
          onDone: async (fullText: string, hybridStatus?: any) => {
            if (hybridStatus) setHybridMemoryInfo(hybridStatus);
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

            if (turnPhase === "last_question") {
              setHasAskedLastQuestion(true);
            } else if (turnPhase === "wrap_up") {
              setIsInterviewCompleted(true);
              setRedirectCountdown(5);
            }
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

      abortStreamRef.current = () => {
        cancelWs();
        audioQueueRef.current?.stopAll();
      };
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
    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current();
      activeTtsAbortRef.current = null;
    }
    audioQueueRef.current?.stopAll();
    setIsStreaming(false);
    setIsSubmitting(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  // 3. Finish Session & Finalize Feedback - Direct fast routing to evaluation page with skeleton loading
  const handleFinishInterview = async () => {
    setIsFinishing(true);
    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current();
      activeTtsAbortRef.current = null;
    }
    audioQueueRef.current?.stopAll();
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
        secondsElapsed,
        totalAnswers: messages.filter((m) => m.sender === "candidate").length,
        isStrictMode,
        integrityScore,
        totalPenalties,
        auditReport,
      },
    });
  };

  const handleExitToNewSession = () => {
    audioQueueRef.current?.stopAll();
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
                {hybridMemoryInfo && (
                  <>
                    <span>•</span>
                    <span
                      className={`font-label text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 border ${
                        hybridMemoryInfo.provider === "cloud"
                          ? "bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-700"
                          : hybridMemoryInfo.compression_active || hybridMemoryInfo.status === "hybrid_active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-700"
                          : "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-700"
                      }`}
                      title={
                        hybridMemoryInfo.status_description ||
                        (hybridMemoryInfo.provider === "cloud"
                          ? `Full Cloud AI: ${hybridMemoryInfo.model || "Groq Qwen 27B"} (128k context)`
                          : `Edge Memory: Lượt ${hybridMemoryInfo.recent_turns_retained || hybridMemoryInfo.turn_count || 1}/4`)
                      }
                    >
                      {hybridMemoryInfo.provider === "cloud"
                        ? `☁️ CLOUD AI (${hybridMemoryInfo.model ? hybridMemoryInfo.model.split("/").pop() : "GROQ"})`
                        : hybridMemoryInfo.compression_active || hybridMemoryInfo.status === "hybrid_active"
                        ? "⚡ HYBRID MEMORY"
                        : `🧠 EDGE MEMORY (${hybridMemoryInfo.recent_turns_retained || hybridMemoryInfo.turn_count || 1}/4)`}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Header Right: Flat timer + Exit / Finish buttons */}
            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3 sm:gap-4">
              {/* Flat Timer (No box) */}
              <div
                className={`live-session__timer-flat ${
                  isCriticalTime
                    ? "live-session__timer-flat--critical"
                    : isWarningTime
                    ? "live-session__timer-flat--warning"
                    : ""
                }`}
              >
                <span
                  className={`live-session__rec-dot ${
                    isCriticalTime
                      ? "live-session__rec-dot--critical"
                      : isRecording && !isInitializing
                      ? ""
                      : "opacity-30"
                  }`}
                />
                <span
                  className={`live-session__rec-text ${
                    isCriticalTime
                      ? "live-session__rec-text--critical"
                      : isWarningTime
                      ? "live-session__rec-text--warning"
                      : ""
                  }`}
                >
                  {isInitializing
                    ? "READY"
                    : isCriticalTime
                    ? "1 MIN"
                    : isWarningTime
                    ? "3 MIN"
                    : "REC"}
                </span>
                <span
                  className={`live-session__timer-text ${
                    isCriticalTime
                      ? "live-session__timer-text--critical"
                      : isWarningTime
                      ? "live-session__timer-text--warning"
                      : isTimeUp
                      ? "live-session__timer-text--timeup"
                      : ""
                  }`}
                >
                  {isInitializing ? (
                    "Đang kết nối AI Coach..."
                  ) : (
                    `Còn lại: ${formatTimer(remainingSeconds)} / ${durationMinutes}:00`
                  )}
                </span>
                {isCriticalTime && (
                  <span className="live-session__timer-tag live-session__timer-tag--critical">
                    Sắp hết giờ
                  </span>
                )}
                {isWarningTime && !hasAskedLastQuestion && (
                  <span className="live-session__timer-tag live-session__timer-tag--warning">
                    Câu hỏi cuối
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleTtsMute}
                  title={isTtsMuted ? "Bật giọng đọc AI" : "Tắt giọng đọc AI"}
                  className={`live-session__tts-toggle ${
                    isTtsMuted
                      ? "live-session__tts-toggle--muted"
                      : isTtsSpeaking
                      ? "live-session__tts-toggle--speaking"
                      : ""
                  }`}
                >
                  {isTtsMuted ? (
                    <>
                      <FiVolumeX size={13} />
                      <span className="hidden sm:inline">VOICE: OFF</span>
                    </>
                  ) : (
                    <>
                      <FiVolume2 size={13} className={isTtsSpeaking ? "animate-bounce" : ""} />
                      <span className="hidden sm:inline">{isTtsSpeaking ? "AI ĐANG NÓI..." : "VOICE: ON"}</span>
                    </>
                  )}
                </button>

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
                    isTimeUp || isInterviewCompleted ? "live-session__header-finish-btn--highlight" : ""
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

                      {msg.sender === "interviewer" && !msg.isStreaming && msg.text && (
                        <button
                          type="button"
                          onClick={() => handleReplayMessage(msg.text)}
                          className="live-session__replay-btn"
                          title="Nghe lại lời thoại của AI"
                        >
                          <FiVolume2 size={13} />
                          <span>Nghe lại</span>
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
            {/* Completion / Timeout Notification Banner */}
            {(redirectCountdown !== null || isInterviewCompleted) && (
              <div className="live-session__completion-banner">
                <div className="live-session__completion-info">
                  <FiAlertCircle className="live-session__completion-icon" size={16} />
                  <span className="live-session__completion-text">
                    Buổi phỏng vấn đã kết thúc! Đang chuyển đến trang đánh giá sau{" "}
                    <strong className="live-session__completion-countdown">
                      {redirectCountdown !== null ? `${redirectCountdown}s` : "giây lát"}
                    </strong>
                    ...
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleFinishInterview}
                  disabled={isFinishing}
                  className="live-session__completion-btn"
                >
                  <FiCheckCircle size={13} />
                  <span>Xem kết quả ngay</span>
                </button>
              </div>
            )}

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
                      : isInterviewCompleted || isTimeUp
                      ? "Buổi phỏng vấn đã hoàn tất. Đang chuyển sang bảng đánh giá kết quả..."
                      : hasAskedLastQuestion
                      ? "Nhập câu trả lời cho câu hỏi cuối cùng của bạn (Hỗ trợ Markdown)..."
                      : "Nhập câu trả lời phỏng vấn của bạn (Hỗ trợ Markdown)..."
                  }
                  value={inputResponse}
                  disabled={isInitializing || isSubmitting || isFinishing || isInterviewCompleted || isTimeUp}
                  onChange={(e) => {
                    setInputResponse(e.target.value);
                    if (e.target.value.length > 5 && isTtsSpeaking) {
                      if (activeTtsAbortRef.current) {
                        activeTtsAbortRef.current();
                        activeTtsAbortRef.current = null;
                      }
                      audioQueueRef.current?.stopAll();
                    }
                  }}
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
                      onClick={() => {
                        const nextMic = !isMicActive;
                        setIsMicActive(nextMic);
                        if (nextMic) {
                          if (activeTtsAbortRef.current) {
                            activeTtsAbortRef.current();
                            activeTtsAbortRef.current = null;
                          }
                          audioQueueRef.current?.stopAll();
                        }
                      }}
                      disabled={isInitializing || isSubmitting || isFinishing || isInterviewCompleted || isTimeUp}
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
                        disabled={
                          isInitializing ||
                          isSubmitting ||
                          isFinishing ||
                          isInterviewCompleted ||
                          isTimeUp ||
                          !inputResponse.trim()
                        }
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
