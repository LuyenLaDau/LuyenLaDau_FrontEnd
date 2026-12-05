import { useCallback, useEffect, useRef, useState } from "react";
import { FiMic, FiMicOff, FiPhone, FiPhoneOff, FiVolume2, FiSend } from "react-icons/fi";
import { ProctorCameraBox } from "../../components";
import { VoiceConversation } from "../../utils/voiceConversation";
import { PersonaSpeech } from "../../utils/personaSpeech";
import type useInterviewRoom from "./useInterviewRoom";
import "./LiveVoiceSession.css";
import { AiAccessNotice } from "../../hooks/AiAccessProvider";
import { useAiAccess } from "../../hooks/aiAccessContext";
import StrictInterviewFocus from "../../components/proctor/StrictInterviewFocus";

type Props = { room: ReturnType<typeof useInterviewRoom> };

export default function LiveVoiceSession({ room }: Props) {
  const { allowed: aiAllowed } = useAiAccess();
  const { sessionId, voiceController: voiceControllerRef, targetRole, personaName, remainingSeconds, formatTimer, isLoading, isFinishing,
    isSubmitting, isInterviewCompleted, isTimeUp, handleFinishInterview, handleExitToNewSession, isStrictMode, onIntegrityUpdate, setMonitoringAvailable } = room;
  const [active, setActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [interim, setInterim] = useState("");
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [inputActivity, setInputActivity] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showText, setShowText] = useState(false);
  const [notice, setNotice] = useState("");
  const driverRef = useRef<VoiceConversation | null>(null);
  const roomRef = useRef(room);
  const end = useRef<HTMLDivElement>(null);
  const liveText = useRef<HTMLParagraphElement>(null);
  useEffect(() => { roomRef.current = room; }, [room]);

  const stop = useCallback(async () => { await driverRef.current?.stop(); }, []);
  useEffect(() => {
    voiceControllerRef.current = {
      stop, begin: () => driverRef.current?.begin(), push: token => driverRef.current?.push(token),
      settled: committed => driverRef.current?.settled(committed),
    };
    return () => { driverRef.current?.dispose(); driverRef.current = null; voiceControllerRef.current = null; };
  }, [voiceControllerRef, stop]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [room.messages, interim]);
  useEffect(() => { if (liveText.current) liveText.current.scrollTop = liveText.current.scrollHeight; }, [room.inputResponse, interim]);

  const start = () => {
    if (!sessionId || isSubmitting) return;
    setError(""); setNotice(""); setMuted(false);
    driverRef.current?.dispose();
    try {
      const driver = new VoiceConversation({
        language: room.language,
        transcribe: (audio, signal) => roomRef.current.transcribeAudio(audio, signal),
        onTranscribing: setTranscribing,
        getDraft: () => roomRef.current.getResponseDraft(),
        setDraft: text => roomRef.current.setInputResponse(text),
        submit: text => roomRef.current.handleVoiceAnswer(text),
        onListening: setListening, onPlaying: setPlaying, onActive: setActive, onInterim: setInterim, onError: setError,
        onUserSpeaking: setUserSpeaking, onNotice: setNotice,
        onInputLevel: setInputLevel, onInputActivity: setInputActivity,
        createOutput: callbacks => new PersonaSpeech(room.language, room.personaCode, callbacks),
      });
      driverRef.current = driver;
      const last = [...room.messages].reverse().find(message => message.sender === "interviewer");
      // Read only the server's saved question. Do not create another opening or interviewer.
      driver.start(room.getResponseDraft().trim() ? "" : last?.text || "");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa mở được giọng nói."); setActive(false); }
  };
  const busy = isLoading || isFinishing;
  const hasQuestion = room.messages.some(message => message.sender === "interviewer" && message.text.trim());
  const micOpen = active && listening && !muted;
  const speaking = micOpen && (inputActivity || userSpeaking);
  const lastAnswer = [...room.messages].reverse().find(message => message.sender === "candidate")?.text || "";
  const hasDraft = !!(room.inputResponse.trim() || interim);
  const currentQuestion = [...room.messages].reverse().find(message => message.sender === "interviewer")?.text;
  return <main className="voice-room practice-workspace">
    <AiAccessNotice />
    <StrictInterviewFocus enabled={isStrictMode && !isLoading && !isFinishing && !isInterviewCompleted && !isTimeUp} />
    {isTimeUp && <p className="voice-call__notice" role="status">Đã hết thời gian phỏng vấn. Bạn vẫn có thể kết thúc phiên. Nếu chưa có đủ câu trả lời đã gửi, phiên sẽ đóng mà không tạo đánh giá.</p>}
    <header className="voice-room__header"><div><span className="voice-room__eyebrow">Phỏng vấn bằng giọng nói</span><h1>{targetRole}</h1><p>{personaName} · Hội thoại 1–1{isStrictMode ? " · Có giám sát camera" : ""}</p></div><div className="voice-room__timer" role="timer" aria-label="Thời gian còn lại">{formatTimer(remainingSeconds)}</div></header>
    <div className={`voice-room__layout ${showTranscript ? "" : "voice-room__layout--focused"}`}><section className="voice-call" aria-label="Cuộc phỏng vấn">
      <div className="voice-call__stage">
      <div className={`voice-call__avatar ${playing ? "voice-call__avatar--speaking" : ""}`}><FiVolume2 size={28} /></div>
      <div className="voice-call__identity"><span className="voice-room__eyebrow">Người phỏng vấn</span>
      <h2>{personaName}</h2>
      {transcribing && <p role="status">Đang chuyển giọng nói thành văn bản…</p>}
      <p className="voice-call__status" role="status">{isFinishing ? "Đang lưu câu trả lời và chấm điểm…" : speaking ? "Đang nghe bạn nói…" : playing ? "Người phỏng vấn đang nói" : isSubmitting ? "Đang suy nghĩ…" : active ? muted ? "Micro đang tắt" : listening ? "Bạn có thể trả lời" : "Đang mở micro…" : "Sẵn sàng trò chuyện"}</p>
      </div></div>
      <section className="voice-question" aria-label="Câu hỏi hiện tại">
        <span className="voice-input__label">Câu hỏi hiện tại</span>
        <p>{currentQuestion || (isLoading ? "Đang chuẩn bị câu hỏi…" : "Chưa có câu hỏi.")}</p>
      </section>
      <div className="voice-participants"><div className={`voice-participant ${playing ? "voice-participant--speaking" : ""}`}><FiVolume2 /><strong>{personaName}</strong><span>{playing ? "Đang nói" : "Người phỏng vấn"}</span></div><div className={`voice-participant ${speaking ? "voice-participant--speaking" : ""}`}><span className={`voice-mic-icon ${micOpen ? "voice-mic-icon--open" : ""}`} aria-hidden="true">{muted ? <FiMicOff /> : <FiMic />}</span><strong>Bạn</strong><span>{speaking ? "Đang nhận giọng nói" : micOpen ? "Mic đang bật" : active && !muted ? "Mic tự mở sau khi AI nói" : "Mic đang tắt"}</span></div></div>
      <div className={`voice-input ${micOpen ? "voice-input--open" : ""} ${speaking ? "voice-input--speaking" : ""}`}>
        <div className="voice-input__heading"><span className="voice-input__dot" aria-hidden="true" /><strong>{speaking ? "Bạn đang nói" : micOpen ? "Đang lắng nghe" : playing ? "Đang nghe người phỏng vấn" : muted ? "Micro đang tắt" : "Micro đang nghỉ"}</strong>
          <div className="voice-input__levels" role="meter" aria-label="Âm lượng micro" aria-valuemin={0} aria-valuemax={100} aria-valuenow={micOpen ? Math.round(inputLevel * 100) : 0}>{Array.from({ length: 16 }, (_, index) => <i key={index} className={micOpen && inputLevel * 16 > index ? "is-lit" : ""} />)}</div>
        </div>
        <section className="voice-input__transcript" aria-label="Lời nói chuyển thành văn bản" aria-live="polite" aria-atomic="true">
          <span className="voice-input__label">{hasDraft ? "Câu trả lời của bạn" : lastAnswer ? "Câu trả lời vừa gửi" : "Bản chép lời"}</span>
          {hasDraft ? <p ref={liveText}><span>{room.inputResponse}</span>{room.inputResponse && interim ? " " : ""}<span className="voice-input__interim">{interim}</span>{micOpen && <span className="voice-input__cursor" aria-hidden="true" />}</p>
            : lastAnswer ? <p>{lastAnswer}</p> : <p className="voice-input__placeholder">{micOpen ? "Bạn cứ nói, bản chép lời sẽ hiện sau khi nhận dạng…" : "Bản chép lời sẽ hiện ở đây khi bạn trả lời."}</p>}
        </section>
        {micOpen && <p className="voice-input__hint">{speaking && !hasDraft ? "Đã nhận âm thanh, đang chuyển thành chữ…" : "Câu trả lời được chép và tự gửi sau khi bạn ngừng nói."}</p>}
        {isSubmitting && !playing && <p className="voice-input__pending"><span aria-hidden="true" />Đã gửi câu trả lời · AI đang chuẩn bị phản hồi…</p>}
      </div>
      <p className="voice-call__hint">Mic tự mở khi người phỏng vấn nói xong. Bạn có thể ngắt lời để trả lời sớm.</p>
      <div className="voice-call__controls">{active ? <>
        <button className="voice-button" onClick={() => { const value = !muted; void driverRef.current?.setMuted(value).then(() => setMuted(value)).catch(() => setError("Chưa nhận đủ lời nói cuối. Hãy kiểm tra văn bản trước khi gửi.")); }} disabled={busy}>{muted ? <FiMicOff /> : <FiMic />}{muted ? "Bật micro" : "Tắt micro"}</button>
        {(playing || isSubmitting) && <button className="voice-button" onClick={() => driverRef.current?.interrupt()} disabled={busy}>Ngắt lời & trả lời</button>}
        <button className="voice-button" onClick={() => { void stop().catch(() => setError("Chưa nhận đủ lời nói cuối. Hãy kiểm tra văn bản trước khi tiếp tục.")); }} disabled={busy}><FiPhoneOff />Tạm dừng giọng nói</button>
      </> : <button className="voice-button voice-button--gold" onClick={start} disabled={!aiAllowed || busy || isSubmitting || isInterviewCompleted || isTimeUp || !hasQuestion}><FiPhone />Bắt đầu / tiếp tục trò chuyện</button>}</div>
      {!isLoading && !hasQuestion && <p className="voice-call__error" role="status">Phiên này chưa có câu hỏi được lưu. Hãy dừng phiên và tạo phiên mới để bắt đầu phỏng vấn.</p>}
      {(error || room.errorMessage) && <div className="voice-call__error" role="alert">{error || room.errorMessage}</div>}
      {notice && <p className="voice-call__notice" role="status">{notice}</p>}
      <div className="voice-call__secondary"><button className="voice-button" aria-expanded={showTranscript} onClick={() => setShowTranscript(value => !value)}>{showTranscript ? "Ẩn hội thoại" : "Xem hội thoại"}</button><button className="voice-button" aria-expanded={showText} onClick={() => setShowText(value => !value)}>{showText ? "Ẩn bàn phím" : "Nhập bằng bàn phím"}</button></div>
      {showText && <div className="voice-answer"><label htmlFor="voice-answer">Câu trả lời của bạn</label><textarea id="voice-answer" rows={4} value={room.inputResponse} onChange={event => room.setInputResponse(event.target.value)} disabled={busy || isSubmitting || isInterviewCompleted || isTimeUp} placeholder="Lời nói đã nhận sẽ hiện ở đây. Bạn cũng có thể nhập câu trả lời." />
        {interim && <p className="voice-answer__interim">Đang nhận: {interim}</p>}
        <button className="voice-button" disabled={!aiAllowed || busy || isSubmitting || isInterviewCompleted || isTimeUp || !hasQuestion || (!room.inputResponse.trim() && !interim)} onClick={() => {
          if (driverRef.current) void driverRef.current.submit(); else void room.handleSubmitResponse();
        }}><FiSend />Gửi câu trả lời</button>
      </div>}
      {isStrictMode && sessionId && <ProctorCameraBox sessionId={sessionId} onIntegrityUpdate={onIntegrityUpdate} onAvailabilityChange={setMonitoringAvailable} />}
    </section>{showTranscript && <section className="voice-captions" aria-label="Hội thoại phỏng vấn"><header><h2>Hội thoại</h2><p>Câu hỏi và kết quả được lưu như khi phỏng vấn bằng chat.</p></header><div className="voice-captions__body">
      {room.messages.map(item => <article key={item.id} className={`voice-caption ${item.sender === "candidate" ? "voice-caption--user" : ""}`}><strong>{item.sender === "candidate" ? "Bạn" : personaName}</strong><p>{item.text || (item.isStreaming ? "Đang chuẩn bị câu hỏi…" : "")}</p></article>)}
      {room.messages.length === 0 && <p className="voice-captions__empty">{isLoading ? "Đang chuẩn bị câu hỏi mở đầu…" : "Chưa có hội thoại được lưu."}</p>}
      <div ref={end} />
    </div></section>}</div>
    <footer className="voice-room__footer"><button className="voice-button" disabled={busy} onClick={() => { void handleExitToNewSession(); }}>Dừng phiên & về cấu hình</button><button className="voice-button voice-button--gold" disabled={busy} onClick={() => { void handleFinishInterview(); }}>{isFinishing ? "Đang chấm điểm…" : "Kết thúc & xem đánh giá"}</button></footer>
  </main>;
}
