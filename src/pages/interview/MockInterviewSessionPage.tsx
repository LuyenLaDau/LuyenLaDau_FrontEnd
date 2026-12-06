import { Skeleton, ProctorCameraBox } from "../../components";
import { FiLogOut, FiMic, FiSend, FiCheckCircle, FiLoader, FiAlertCircle, FiStopCircle, FiVolume2, FiVolumeX } from "react-icons/fi";
import useInterviewRoom from "./useInterviewRoom";
import LiveVoiceSession from "./LiveVoiceSession";
import StrictInterviewFocus from "../../components/proctor/StrictInterviewFocus";
import { AiAccessNotice } from "../../hooks/AiAccessProvider";
import { useAiAccess } from "../../hooks/aiAccessContext";

export default function MockInterviewSessionPage() {
  const { allowed: aiAllowed } = useAiAccess();
  const room = useInterviewRoom();
  const { navigate, messages, inputResponse, setInputResponse, errorMessage, isLoading, isInitializing,
    isSubmitting, isStreaming, isFinishing, isInterviewCompleted, isStrictMode, currentSessionId, sessionId,
    targetRole, personaName, durationMinutes, remainingSeconds, isTimeUp, isCriticalTime, isWarningTime,
    progressPercent, isRecording, hasAskedLastQuestion, redirectCountdown, showExitModal, setShowExitModal,
    isMicActive, isTranscribing, handleToggleMic, isTtsMuted, isTtsSpeaking, activeTtsAbortRef, audioQueueRef, rollEndRef,
    onIntegrityUpdate, setMonitoringAvailable, toggleTtsMute, handleReplayMessage,
    handleSubmitResponse, handleStopGenerating, handleFinishInterview, handleExitToNewSession, formatTimer,
    secondsElapsed, hybridMemoryInfo } = room;
  if (room.interviewMode === "voice") return <LiveVoiceSession room={room} />;
  return (
    <div className="live-session">
      {/* MAIN CANVAS */}
      <div className="live-session__canvas">
        {/* Left Transcript Area */}
        <div className="live-session__transcript-area">
          <AiAccessNotice />
          <StrictInterviewFocus enabled={isStrictMode && !isLoading && !isFinishing && !isInterviewCompleted && !isTimeUp} />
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
                    <span className="font-label text-base uppercase font-bold tracking-wider px-2 py-0.5 bg-secondary/15 text-secondary border border-secondary/40">
                      CHẾ ĐỘ NGHIÊM NGẶT
                    </span>
                  </>
                )}
                {hybridMemoryInfo && (hybridMemoryInfo.provider || hybridMemoryInfo.model) && <>
                  <span>•</span>
                  <span className="font-label text-base font-bold px-2 py-0.5 bg-secondary/15 text-secondary border border-secondary/40"
                    title={hybridMemoryInfo.status_description || hybridMemoryInfo.model}>
                    {hybridMemoryInfo.provider === "cloud" ? "AI dịch vụ" : ["local", "llama", "ollama"].includes(hybridMemoryInfo.provider || "") ? "AI trên máy" : "AI phỏng vấn"}
                    {hybridMemoryInfo.model && ` · ${hybridMemoryInfo.model}`}
                  </span>
                </>}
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
                      <FiVolume2 size={13} className={isTtsSpeaking ? "motion-speaking" : ""} />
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
                  disabled={!aiAllowed || isInitializing || isSubmitting || isFinishing}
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
              style={{ "--value": Math.min(Math.max(progressPercent, 0), 100) / 100 } as React.CSSProperties}
            />
          </div>

          {/* Time Up Alert Banner */}
          {isTimeUp && (
            <div className="live-session__timeup-banner">
              <div className="flex items-center gap-2.5">
                <FiAlertCircle size={20} className="text-error shrink-0 motion-alert-pulse" />
                <div>
                  <span className="font-bold text-error text-base block uppercase tracking-wider">
                    ĐÃ HẾT THỜI LƯỢNG PHỎNG VẤN ({durationMinutes} PHÚT)
                  </span>
                  <span className="text-base text-primary/80">
                    Những nội dung chưa gửi sẽ không được chấm sau khi hết giờ. Nhấn nút <strong>FINISH & GRADE</strong> ở góc phải để kết thúc và nhận đánh giá từ AI.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFinishInterview}
                disabled={isSubmitting || isFinishing}
                className="live-session__timeup-btn"
              >
                Hoàn Tất & Chấm Điểm →
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="bg-error/10 border border-error text-error text-base p-3 mx-4 mt-2 flex items-center justify-between font-mono">
              <div className="flex items-center gap-2">
                <FiAlertCircle size={16} className="shrink-0" />
                <span>⚠️ {errorMessage}</span>
              </div>
              {messages.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/interviews")}
                  className="px-2 py-1 bg-error text-white font-label font-bold text-base hover:bg-black uppercase ml-3 shrink-0"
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
                      <div className="font-label text-base font-bold text-primary flex items-center gap-2">
                        <span>AI COACH ĐANG KẾT NỐI</span>
                        <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-ping" />
                      </div>
                      <p className="font-body text-base text-primary/70 mt-0.5">
                        Đang nạp bối cảnh vị trí <strong>{targetRole}</strong> và soạn thảo câu hỏi mở đầu thực chiến...
                      </p>
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <span className="font-label text-base uppercase font-bold tracking-wider px-2 py-1 bg-secondary/10 text-secondary border border-secondary/30">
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
                  disabled={isSubmitting || isFinishing}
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
                      onClick={handleToggleMic}
                      disabled={!aiAllowed || isInitializing || isSubmitting || isFinishing || isInterviewCompleted || isTimeUp}
                      className={`live-session__mic-btn ${isMicActive ? "live-session__mic-btn--active" : ""}`}
                      title={isMicActive ? "Tắt micro" : "Bật micro (Voice input)"}
                    >
                      <FiMic size={14} />
                      <span className="live-session__mic-text">
                        {isTranscribing ? "Đang chuyển thành chữ…" : isMicActive ? "REC ON" : "VOICE"}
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
                          !aiAllowed ||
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
      {isStrictMode && sessionId && (
        <ProctorCameraBox
          sessionId={currentSessionId || sessionId}
          onAvailabilityChange={setMonitoringAvailable}
          onIntegrityUpdate={onIntegrityUpdate}
        />
      )}
    </div>
  );
}
