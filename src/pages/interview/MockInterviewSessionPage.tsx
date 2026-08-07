import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  FiLogOut,
  FiMic,
  FiSend,
  FiAlertTriangle,
  FiCheckCircle,
  FiBell,
  FiSettings,
  FiMapPin,
} from "react-icons/fi";

interface Message {
  id: string;
  sender: "interviewer" | "candidate";
  time: string;
  text: string;
}

export default function MockInterviewSessionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setupData = location.state || {
    targetRole: "Systems Design & Architecture",
    personaId: "Strict Tech Lead (Minh Triết)",
    language: "vi",
  };

  // Exit Modal State
  const [showExitModal, setShowExitModal] = useState(false);

  // Timer State
  const [secondsElapsed, setSecondsElapsed] = useState(842); // 14:02 initial sample
  const [isRecording, setIsRecording] = useState(true);

  // Transcript state
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "m1",
      sender: "interviewer",
      time: "10:04",
      text: "Welcome. Let's discuss a scenario where you need to design a scalable URL shortener, similar to bit.ly. What are the primary functional requirements you would establish before discussing the architecture?",
    },
    {
      id: "m2",
      sender: "candidate",
      time: "10:05",
      text: "Okay, first I'd clarify the scope. The main functional requirements would be: given a long URL, the system returns a short, unique alias. And when a user clicks the short link, they are redirected to the original long URL. We might also want to support custom aliases and specify expiration times for the links.",
    },
    {
      id: "m3",
      sender: "interviewer",
      time: "10:06",
      text: "That's a solid start on functional requirements. What about non-functional requirements? Consider the scale: let's assume 100 million new URLs generated per month and a 10:1 read-to-write ratio.",
    },
    {
      id: "m4",
      sender: "candidate",
      time: "10:07",
      text: "For non-functional, high availability is crucial. If the redirect fails, the service is useless. URL redirection should happen with minimal latency. Also, the short links shouldn't be guessable to prevent scraping.",
    },
    {
      id: "m5",
      sender: "interviewer",
      time: "10:08",
      text: "Agreed. Let's move to capacity planning based on those numbers. Can you walk me through your estimates for storage and bandwidth?",
    },
  ]);

  const [inputResponse, setInputResponse] = useState("");
  const [isMicActive, setIsMicActive] = useState(false);
  const rollEndRef = useRef<HTMLDivElement>(null);

  // Auto timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Format time MM:SS
  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Scroll transcript to bottom
  useEffect(() => {
    rollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmitResponse = () => {
    if (!inputResponse.trim()) return;

    const newMsg: Message = {
      id: Date.now().toString(),
      sender: "candidate",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text: inputResponse.trim(),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputResponse("");

    // Simulate AI response after 1.5s
    setTimeout(() => {
      const aiReply: Message = {
        id: (Date.now() + 1).toString(),
        sender: "interviewer",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: "That's a very clear estimation! I appreciate how you broke down 100M writes/month into ~44 TPS write and ~440 TPS read capacity. Now, how would you design the database schema and caching layer to achieve sub-10ms redirect latency?",
      };
      setMessages((prev) => [...prev, aiReply]);
    }, 1500);
  };

  const handleFinishInterview = () => {
    navigate("/interviews/evaluation", {
      state: {
        targetRole: setupData.targetRole,
        personaId: setupData.personaId,
        duration: formatTimer(secondsElapsed),
        totalAnswers: messages.filter((m) => m.sender === "candidate").length,
      },
    });
  };

  return (
    <div className="live-session">
      {/* ══════════════════════════════════════
         TOP BAR (Header) - Fullscreen, No Sidebar
         ══════════════════════════════════════ */}
      <header className="live-session__topbar">
        <div className="live-session__topbar-inner">
          {/* Brand & Nav links */}
          <div className="flex items-center">
            <Link to="/dashboard" className="live-session__brand">
              Luyện Là Đậu
            </Link>
            <nav className="live-session__nav hidden md:flex">
              <Link to="/dashboard" className="live-session__nav-link">
                Dashboard
              </Link>
              <Link to="/interviews" className="live-session__nav-link live-session__nav-link--active">
                Practice
              </Link>
              <Link to="/library" className="live-session__nav-link">
                Resources
              </Link>
              <Link to="/rubrics" className="live-session__nav-link">
                History
              </Link>
            </nav>
          </div>

          {/* Controls: Notifications, Exit Button, End CTA, User Avatar */}
          <div className="live-session__topbar-right">
            <button className="live-session__icon-btn" title="Notifications">
              <FiBell size={18} />
            </button>
            <button className="live-session__icon-btn" title="Settings">
              <FiSettings size={18} />
            </button>

            {/* Exit Button */}
            <button
              onClick={() => setShowExitModal(true)}
              className="live-session__exit-btn"
              title="Thoát phiên phỏng vấn"
            >
              <FiLogOut size={15} />
              <span>EXIT</span>
            </button>

            {/* Complete & Grade CTA */}
            <button
              onClick={handleFinishInterview}
              className="live-session__finish-btn"
            >
              <FiCheckCircle size={15} />
              <span>FINISH & GRADE</span>
            </button>

            <div className="live-session__avatar">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                alt="Academic Profile Portrait"
                className="live-session__avatar-img"
              />
            </div>
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════
         MAIN CANVAS (Transcript + Live Analysis)
         ══════════════════════════════════════ */}
      <div className="live-session__canvas">
        {/* Left Transcript Canvas */}
        <div className="live-session__transcript-area">
          {/* Document Header Info */}
          <div className="live-session__doc-header">
            <div>
              <h1 className="live-session__doc-title">
                Session #402: {setupData.targetRole || "Systems Design"}
              </h1>
              <div className="live-session__doc-sub">
                <span>ID: SD-992-A</span>
                <span>•</span>
                <span>
                  Status: <span className="live-session__status-tag">IN_PROGRESS</span>
                </span>
              </div>
            </div>

            <div className="live-session__rec-box">
              <div className="live-session__rec-indicator">
                <span className={`live-session__rec-dot ${isRecording ? "" : "opacity-30"}`} />
                REC
              </div>
              <div className="live-session__timer-text">{formatTimer(secondsElapsed)} elapsed</div>
            </div>
          </div>

          {/* The Roll (Scrollable Transcript Messages) */}
          <div className="live-session__roll">
            {messages.map((msg) => (
              <div key={msg.id} className="live-session__msg-row">
                <div className="live-session__msg-time">{msg.time}</div>
                <div
                  className={`live-session__msg-bubble ${
                    msg.sender === "candidate" ? "live-session__msg-bubble--user" : ""
                  }`}
                >
                  <div
                    className={`live-session__msg-sender ${
                      msg.sender === "candidate" ? "live-session__msg-sender--user" : ""
                    }`}
                  >
                    {msg.sender === "interviewer" ? "INTERVIEWER (AI)" : "CANDIDATE"}
                  </div>
                  <p
                    className={`live-session__msg-text ${
                      msg.sender === "interviewer" ? "live-session__msg-text--bold" : ""
                    }`}
                  >
                    {msg.text}
                  </p>
                </div>
              </div>
            ))}
            <div ref={rollEndRef} />
          </div>

          {/* Input Area at Bottom */}
          <div className="live-session__input-area">
            <div className="live-session__input-wrapper">
              <label htmlFor="response-input" className="sr-only">
                Your Response
              </label>
              <div className="live-session__textarea-box">
                <textarea
                  id="response-input"
                  rows={3}
                  className="live-session__textarea"
                  placeholder="Your Response..."
                  value={inputResponse}
                  onChange={(e) => setInputResponse(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitResponse();
                    }
                  }}
                />
                <div className="live-session__input-actions">
                  <button
                    type="button"
                    onClick={() => setIsMicActive(!isMicActive)}
                    className={`live-session__mic-btn ${isMicActive ? "live-session__mic-btn--active" : ""}`}
                    title="Toggle Voice Input"
                  >
                    <FiMic size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitResponse}
                    className="live-session__submit-btn"
                  >
                    SUBMIT
                  </button>
                </div>
              </div>
              <div className="live-session__input-footer">
                <span>Markdown supported</span>
                <span>Enter to send, Shift+Enter for new line</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Margin Notes / Live Analysis Sidebar */}
        <aside className="live-session__analysis-sidebar hidden lg:block">
          <div className="live-session__analysis-header">
            <h3 className="live-session__analysis-title">LIVE ANALYSIS</h3>
          </div>

          <div className="live-session__analysis-content">
            {/* Metric Slip 1 */}
            <div className="live-session__slip">
              <div className="live-session__pin-badge">
                <FiMapPin size={14} className="text-secondary" />
              </div>
              <div className="live-session__slip-header">
                <span className="live-session__slip-label">REQUIREMENTS</span>
                <span className="live-session__slip-score">A-</span>
              </div>
              <hr className="live-session__slip-divider" />
              <p className="live-session__slip-text">
                Strong identification of functional vs non-functional. Caught the read-heavy nature of the system.
              </p>
            </div>

            {/* Flag Alert */}
            <div className="live-session__flag-card">
              <div className="live-session__flag-header">
                <FiAlertTriangle size={14} />
                FLAG
              </div>
              <p className="live-session__flag-text">
                Missed mentioning custom alias length constraints initially. Might be probed later.
              </p>
            </div>

            {/* Metric Slip 2 (Capacity Estimation) */}
            <div className="live-session__slip live-session__slip--active">
              <div className="live-session__slip-header">
                <span className="live-session__slip-label">CAPACITY ESTIMATION</span>
                <span className="live-session__slip-score animate-pulse">EVALUATING</span>
              </div>
              <hr className="live-session__slip-divider" />
              <p className="live-session__slip-text italic">
                Waiting for bandwidth and storage calculations based on 100M/month constraint.
              </p>
              <div className="mt-4 pt-3 border-t border-primary/20">
                <span className="font-mono text-[10px] text-neutral-500 uppercase block mb-1">
                  EXPECTED METRICS
                </span>
                <ul className="font-mono text-xs text-primary space-y-1">
                  <li>• ~3.8M writes/day</li>
                  <li>• ~44 writes/sec</li>
                  <li>• ~440 reads/sec</li>
                </ul>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ══════════════════════════════════════
         EXIT CONFIRMATION MODAL
         ══════════════════════════════════════ */}
      {showExitModal && (
        <div className="live-session__modal-overlay">
          <div className="live-session__modal">
            <h3 className="live-session__modal-title">Xác Nhận Thoát Phiên Phỏng Vấn</h3>
            <p className="live-session__modal-desc">
              Bạn có chắc chắn muốn rời khỏi phiên phỏng vấn mock? Tiến trình hiện tại sẽ được lưu lại.
            </p>
            <div className="live-session__modal-actions">
              <button
                onClick={() => setShowExitModal(false)}
                className="live-session__modal-btn live-session__modal-btn--ghost"
              >
                Tiếp tục phỏng vấn
              </button>
              <button
                onClick={handleFinishInterview}
                className="live-session__modal-btn live-session__modal-btn--gold"
              >
                Kết thúc & Đánh giá ngay
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="live-session__modal-btn live-session__modal-btn--danger"
              >
                Thoát về Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
