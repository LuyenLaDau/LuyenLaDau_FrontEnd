import { useState, useRef, type DragEvent } from "react";
import { Badge } from "../../components";
import { activateOnKeyboard } from "../../utils/keyboard";
import {
  FiUpload,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiDownload,
  FiTrendingUp,
} from "react-icons/fi";

/**
 * CVScannerPage — Authenticated CV Scanner (unlimited scans)
 * Users can upload CV, see detailed analysis, re-upload anytime
 */

interface ScanCategory {
  name: string;
  score: number;
  maxScore: number;
  status: "good" | "warning" | "bad";
  detail: string;
}

interface ScanResult {
  totalScore: number;
  atsScore: number;
  verdict: string;
  categories: ScanCategory[];
  suggestions: string[];
  keywords: { found: string[]; missing: string[] };
}

export default function CVScannerPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [scanCount, setScanCount] = useState(3); // mock: user has done 3 scans before
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && isValidFile(droppedFile)) setFile(droppedFile);
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && isValidFile(selected)) setFile(selected);
  };
  const handleRemoveFile = () => {
    setFile(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleScan = async () => {
    if (!file) return;
    setIsScanning(true);

    // TODO: Replace with actual API call
    await new Promise((r) => setTimeout(r, 2500));

    const mockResult: ScanResult = {
      totalScore: 78,
      atsScore: 85,
      verdict: "KHÁ TỐT",
      categories: [
        { name: "Nội dung & Kinh nghiệm", score: 16, maxScore: 20, status: "good", detail: "Kinh nghiệm rõ ràng, có metrics cụ thể" },
        { name: "Tương thích ATS", score: 17, maxScore: 20, status: "good", detail: "Format tương thích tốt với hệ thống ATS" },
        { name: "Trình bày & Định dạng", score: 18, maxScore: 20, status: "good", detail: "Layout gọn, hierarchy rõ ràng" },
        { name: "Từ khóa ngành nghề", score: 14, maxScore: 20, status: "warning", detail: "Thiếu một số từ khóa quan trọng" },
        { name: "Tác động dữ liệu", score: 13, maxScore: 20, status: "bad", detail: "Cần thêm số liệu định lượng" },
      ],
      suggestions: [
        "Thêm metrics cụ thể cho từng dự án (VD: tăng 30% performance, giảm 50% load time)",
        "Bổ sung từ khóa: Docker, CI/CD, Microservices, AWS để tăng điểm ATS",
        "Sử dụng action verbs mạnh hơn: Architected, Optimized, Implemented, Spearheaded",
        "Giảm bớt khoảng trắng ở header, tối ưu không gian cho nội dung",
        "Thêm phần Technical Skills riêng biệt với danh sách công nghệ rõ ràng",
      ],
      keywords: {
        found: ["React", "JavaScript", "TypeScript", "Node.js", "PostgreSQL", "Git"],
        missing: ["Docker", "CI/CD", "AWS", "Microservices", "Redis", "Kubernetes"],
      },
    };

    setScanResult(mockResult);
    setScanCount((c) => c + 1);
    setIsScanning(false);
  };

  const handleRescan = () => {
    setScanResult(null);
    setFile(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };



  return (
    <div className="cvs">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="cvs__header">
        <div>
          <span className="cvs__label">HỆ THỐNG PHÂN TÍCH HỒ SƠ</span>
          <h1 className="cvs__title">CV Scanner</h1>
          <span className="cvs__label cvs__label--block">
            Upload CV để nhận đánh giá AI chi tiết. Không giới hạn lượt quét.
          </span>
        </div>
        <div className="cvs__header-stats">
          <div className="cvs__header-stat">
            <FiTrendingUp size={16} className="text-secondary" />
            <span className="cvs__header-stat-value">{scanCount}</span>
            <span className="cvs__label">Lần quét</span>
          </div>
        </div>
      </div>

      <div className="cvs__body">
        {/* ══════════════════════════════════════
           LEFT: UPLOAD / RESULTS
           ══════════════════════════════════════ */}
        <div className="cvs__main">
          {!scanResult ? (
            <>
              {/* Dropzone */}
              <div
                className={`cvs__dropzone ${isDragging ? "cvs__dropzone--active" : ""} ${file ? "cvs__dropzone--has-file" : ""}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !file && fileInputRef.current?.click()}
                role={file ? undefined : "button"}
                tabIndex={file ? undefined : 0}
                aria-label={file ? undefined : "Chọn CV để đánh giá"}
                onKeyDown={event => activateOnKeyboard(event, () => { if (!file) fileInputRef.current?.click(); })}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {file ? (
                  <div className="cvs__file-info">
                    <FiFileText size={24} className="text-tertiary" />
                    <div className="cvs__file-details">
                      <span className="cvs__file-name">{file.name}</span>
                      <span className="cvs__file-size">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleRemoveFile(); }}
                      className="cvs__file-remove"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="cvs__placeholder">
                    <FiUpload size={28} />
                    <p className="cvs__placeholder-main">
                      Kéo thả CV vào đây · PDF/DOCX · Tối đa 10MB
                    </p>
                    <p className="cvs__placeholder-sub">hoặc click để chọn file</p>
                  </div>
                )}
              </div>

              {error && (
                <div className="cvs__error">
                  <FiAlertCircle size={14} />
                  <span>{error}</span>
                </div>
              )}

              <button
                className="cvs__scan-btn"
                disabled={!file || isScanning}
                onClick={handleScan}
              >
                {isScanning ? "Đang phân tích..." : "Quét CV"}
              </button>
            </>
          ) : (
            <>
              {/* Score Overview */}
              <div className="cvs__score-card">
                <div className="cvs__score-left">
                  <div className="cvs__score-circle">
                    <span className="cvs__score-number">{scanResult.totalScore}</span>
                    <span className="cvs__score-max">/100</span>
                  </div>
                  <div className="cvs__score-meta">
                    <Badge variant="custom" color="#C98A2E">{scanResult.verdict}</Badge>
                    <span className="cvs__label">{file?.name}</span>
                  </div>
                </div>
                <div className="cvs__score-right">
                  <span className="cvs__label">ATS COMPATIBILITY</span>
                  <span className="cvs__ats-score">{scanResult.atsScore}%</span>
                </div>
              </div>

              {/* Categories */}
              <div className="cvs__categories">
                <span className="cvs__label">PHÂN TÍCH CHI TIẾT</span>
                {scanResult.categories.map((cat) => (
                  <div key={cat.name} className="cvs__category">
                    <div className="cvs__category-header">
                      <span className="cvs__category-name">{cat.name}</span>
                      <span className={`cvs__category-score cvs__category-score--${cat.status}`}>
                        {cat.score}/{cat.maxScore}
                      </span>
                    </div>
                    <div className="cvs__progress">
                      <div
                        className={`cvs__progress-bar cvs__progress-bar--${cat.status}`}
                        style={{ "--value": Math.min(Math.max(cat.score / cat.maxScore, 0), 1) } as React.CSSProperties}
                      />
                    </div>
                    <span className="cvs__category-detail">{cat.detail}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="cvs__result-actions">
                <button className="cvs__btn cvs__btn--primary" onClick={handleRescan}>
                  <FiRefreshCw size={14} />
                  Quét CV khác
                </button>
                <button className="cvs__btn cvs__btn--ghost">
                  <FiDownload size={14} />
                  Tải báo cáo
                </button>
              </div>
            </>
          )}
        </div>

        {/* ══════════════════════════════════════
           RIGHT: SUGGESTIONS + KEYWORDS
           ══════════════════════════════════════ */}
        {scanResult && (
          <div className="cvs__sidebar">
            {/* Suggestions */}
            <div className="cvs__suggestions">
              <span className="cvs__label">GỢI Ý CẢI THIỆN</span>
              {scanResult.suggestions.map((s, i) => (
                <div key={i} className="cvs__suggestion">
                  <FiCheckCircle size={14} className="text-secondary flex-shrink-0" />
                  <span>{s}</span>
                </div>
              ))}
            </div>

            {/* Keywords */}
            <div className="cvs__keywords">
              <span className="cvs__label">TỪ KHÓA ĐÃ TÌM THẤY</span>
              <div className="cvs__keyword-list">
                {scanResult.keywords.found.map((k) => (
                  <span key={k} className="cvs__keyword cvs__keyword--found">{k}</span>
                ))}
              </div>

              <span className="cvs__label cvs__label--section">
                TỪ KHÓA CẦN BỔ SUNG
              </span>
              <div className="cvs__keyword-list">
                {scanResult.keywords.missing.map((k) => (
                  <span key={k} className="cvs__keyword cvs__keyword--missing">{k}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
