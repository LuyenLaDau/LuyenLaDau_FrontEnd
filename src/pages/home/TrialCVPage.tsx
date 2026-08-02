import { useState, useRef, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components";
import { ROUTES } from "../../constants";
import {
  FiUpload,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowRight,
  FiLock,
} from "react-icons/fi";

/**
 * TrialCVPage — Public CV Scanner trial (no auth required)
 * Guest users get 1 free scan. Results are shown inline with a CTA to register.
 * Uses localStorage to track whether the trial has been used.
 */

interface ScanCategory {
  name: string;
  score: number;
  maxScore: number;
  status: "good" | "warning" | "bad";
}

interface ScanResult {
  totalScore: number;
  verdict: string;
  categories: ScanCategory[];
  suggestions: string[];
}

const TRIAL_KEY = "lld_trial_used";

export default function TrialCVPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const trialUsed = localStorage.getItem(TRIAL_KEY) === "true";

  const isValidFile = (f: File) => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(f.type)) {
      setError("Chỉ hỗ trợ file PDF hoặc DOCX");
      return false;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError("File không được vượt quá 10MB");
      return false;
    }
    setError("");
    return true;
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (!trialUsed) setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (trialUsed) return;
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && isValidFile(droppedFile)) {
      setFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (trialUsed) return;
    const selected = e.target.files?.[0];
    if (selected && isValidFile(selected)) {
      setFile(selected);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleScan = async () => {
    if (!file || trialUsed) return;

    setIsScanning(true);

    // TODO: Replace with actual API call
    await new Promise((r) => setTimeout(r, 2500));

    // Mock result
    const mockResult: ScanResult = {
      totalScore: 72,
      verdict: "CẦN CẢI THIỆN",
      categories: [
        { name: "Nội dung & Kinh nghiệm", score: 14, maxScore: 20, status: "warning" },
        { name: "Tương thích ATS", score: 16, maxScore: 20, status: "warning" },
        { name: "Trình bày & Định dạng", score: 17, maxScore: 20, status: "good" },
        { name: "Từ khóa ngành nghề", score: 13, maxScore: 20, status: "bad" },
        { name: "Tác động dữ liệu", score: 12, maxScore: 20, status: "bad" },
      ],
      suggestions: [
        "Thêm metrics/số liệu cụ thể cho từng dự án (VD: tăng 30% performance)",
        "Bổ sung từ khóa: Docker, CI/CD, Microservices để tăng điểm ATS",
        "Sử dụng action verbs mạnh: Architected, Optimized, Implemented",
        "Giảm bớt khoảng trắng ở phần header, tối ưu không gian",
      ],
    };

    setScanResult(mockResult);
    localStorage.setItem(TRIAL_KEY, "true");
    setIsScanning(false);
  };

  const getScoreColor = (score: number, max: number) => {
    const pct = (score / max) * 100;
    if (pct >= 80) return "tertiary";
    if (pct >= 60) return "secondary";
    return "error";
  };

  return (
    <div className="trial">
      <div className="trial__container">
        {/* ── Header ── */}
        <div className="trial__header">
          <span className="trial__tag">
            <FiFileText size={14} />
            Free Trial — Không cần đăng nhập
          </span>
          <h1 className="trial__title">Quét CV miễn phí</h1>
          <p className="trial__subtitle">
            Upload CV của bạn để nhận đánh giá AI tức thì. Xem điểm ATS, phân tích từ khóa
            và gợi ý cải thiện — hoàn toàn miễn phí cho lần đầu.
          </p>
        </div>

        {!scanResult ? (
          /* ══════════════════════════════════════
             UPLOAD STATE
             ══════════════════════════════════════ */
          <div className="trial__upload-area">
            {trialUsed ? (
              /* Trial already used */
              <div className="trial__locked">
                <div className="trial__locked-icon">
                  <FiLock size={32} />
                </div>
                <h3 className="trial__locked-title">Bạn đã sử dụng lượt dùng thử</h3>
                <p className="trial__locked-desc">
                  Đăng ký tài khoản miễn phí để quét CV không giới hạn và truy cập
                  Mock Interview & Live Coding.
                </p>
                <Link to={ROUTES.REGISTER} className="home__hero-btn home__hero-btn--primary">
                  Đăng ký miễn phí
                  <FiArrowRight size={18} />
                </Link>
              </div>
            ) : (
              <>
                {/* Dropzone */}
                <div
                  className={`trial__dropzone ${isDragging ? "trial__dropzone--active" : ""} ${file ? "trial__dropzone--has-file" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !file && fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {file ? (
                    <div className="trial__file-info">
                      <FiFileText size={28} className="text-tertiary" />
                      <div className="trial__file-details">
                        <span className="trial__file-name">{file.name}</span>
                        <span className="trial__file-size">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRemoveFile(); }}
                        className="trial__file-remove"
                        aria-label="Remove file"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="trial__placeholder">
                      <FiUpload size={32} className="text-neutral-400" />
                      <p className="trial__placeholder-main">
                        Kéo thả CV vào đây · PDF/DOCX · Tối đa 10MB
                      </p>
                      <p className="trial__placeholder-sub">hoặc click để chọn file</p>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="trial__error">
                    <FiAlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {/* Scan Button */}
                <Button
                  id="btn-trial-scan"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  isLoading={isScanning}
                  disabled={!file}
                  onClick={handleScan}
                  className="mt-6"
                >
                  {isScanning ? "Đang phân tích..." : "Quét CV ngay"}
                </Button>

                <p className="trial__disclaimer">
                  <FiLock size={12} />
                  File của bạn được mã hóa và tự động xóa sau khi phân tích.
                </p>
              </>
            )}
          </div>
        ) : (
          /* ══════════════════════════════════════
             RESULTS STATE
             ══════════════════════════════════════ */
          <div className="trial__results">
            {/* Score Overview */}
            <div className="trial__score-card">
              <div className="trial__score-circle">
                <span className={`trial__score-value text-${getScoreColor(scanResult.totalScore, 100)}`}>
                  {scanResult.totalScore}
                </span>
                <span className="trial__score-max">/100</span>
              </div>
              <div className="trial__score-meta">
                <span className="trial__score-verdict">{scanResult.verdict}</span>
                <span className="trial__score-file">{file?.name}</span>
              </div>
            </div>

            {/* Categories */}
            <div className="trial__categories">
              <h3 className="trial__section-title">Phân tích chi tiết</h3>
              {scanResult.categories.map((cat) => (
                <div key={cat.name} className="trial__category">
                  <div className="trial__category-header">
                    <span className="trial__category-name">{cat.name}</span>
                    <span className={`trial__category-score trial__category-score--${cat.status}`}>
                      {cat.score}/{cat.maxScore}
                    </span>
                  </div>
                  <div className="trial__progress">
                    <div
                      className={`trial__progress-bar trial__progress-bar--${cat.status}`}
                      style={{ width: `${(cat.score / cat.maxScore) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Suggestions */}
            <div className="trial__suggestions">
              <h3 className="trial__section-title">Gợi ý cải thiện</h3>
              {scanResult.suggestions.map((s, i) => (
                <div key={i} className="trial__suggestion">
                  <FiCheckCircle size={16} className="text-secondary flex-shrink-0" />
                  <span>{s}</span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="trial__results-cta">
              <div className="trial__results-cta-text">
                <h3>Muốn phân tích sâu hơn?</h3>
                <p>Đăng ký để nhận báo cáo đầy đủ, Mock Interview AI và Live Coding sandbox.</p>
              </div>
              <div className="trial__results-cta-actions">
                <Link to={ROUTES.REGISTER} className="home__hero-btn home__hero-btn--primary">
                  Đăng ký miễn phí
                  <FiArrowRight size={18} />
                </Link>
                <Link to={ROUTES.LOGIN} className="home__hero-btn home__hero-btn--outlined">
                  Đăng nhập
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
