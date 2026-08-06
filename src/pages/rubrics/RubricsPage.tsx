import { useState, useRef, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ratingHistoryList, type RatingHistoryItem } from "../../mockdata/rubrics";
import { Badge } from "../../components";
import {
  FiUpload,
  FiFileText,
  FiTrendingUp,
  FiCheckCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiArrowRight,
  FiClipboard,
  FiClock,
} from "react-icons/fi";

export default function RubricsPage() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<RatingHistoryItem[]>(ratingHistoryList);

  // CV Scanner State
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    id: string;
    totalScore: number;
    atsScore: number;
    verdict: string;
  } | null>(null);
  const [error, setError] = useState("");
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

    await new Promise((r) => setTimeout(r, 2000));

    const newId = `2024-INTERVIEW-${Date.now().toString().slice(-2)}`;
    const newScan = {
      id: newId,
      totalScore: 82,
      atsScore: 88,
      verdict: "Khá tốt",
    };

    setScanResult(newScan);
    setIsScanning(false);

    // Add to rating history list
    const newItem: RatingHistoryItem = {
      id: newId,
      candidateName: file.name.replace(/\.[^/.]+$/, ""),
      fileName: file.name,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      date: "TODAY",
      totalScore: 82,
      maxScore: 100,
      atsScore: 88,
      verdict: "Khá tốt",
      verdictType: "success",
      targetRole: "Software Engineer",
      categories: [
        { name: "Nội dung", score: 16, maxScore: 20, feedback: "Nội dung khá đầy đủ." },
        { name: "Tương thích ATS", score: 18, maxScore: 20, feedback: "Định dạng tốt." },
        { name: "Trình bày", score: 17, maxScore: 20, feedback: "Bố cục đẹp." },
        { name: "Từ khóa", score: 15, maxScore: 20, feedback: "Từ khóa tốt." },
        { name: "Tác động dữ liệu", score: 16, maxScore: 20, feedback: "Có số liệu đo lường." },
      ],
    };
    setHistory((prev) => [newItem, ...prev]);
  };

  const handleRescan = () => {
    setScanResult(null);
    setFile(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const getVerdictBadge = (verdict: RatingHistoryItem["verdict"]) => {
    switch (verdict) {
      case "Xuất sắc":
        return <Badge variant="custom" color="#2E7D32">Xuất sắc</Badge>;
      case "Khá tốt":
        return <Badge variant="custom" color="#8A6D1F">Khá tốt</Badge>;
      case "Requires Revision":
      case "Cần cải thiện":
      default:
        return <Badge variant="custom" color="#D32F2F">Requires Revision</Badge>;
    }
  };

  return (
    <div className="rubrics-page">
      {/* ══════════════════════════════════════
         PAGE HEADER
         ══════════════════════════════════════ */}
      <div className="rubrics-header">
        <div className="rubrics-header__info">
          <span className="rubrics-header__ref">
            DOC.REF: RUBRIC-SYSTEM // EVALUATION_LOGS
          </span>
          <h1 className="rubrics-header__title">
            <FiClipboard className="mr-3 text-secondary" size={28} />
            Rubrics & CV Scanner
          </h1>
        </div>
        <div className="rubrics-header__stats">
          <div className="rubrics-header__stat-badge">
            <FiTrendingUp size={16} className="text-secondary" />
            <span className="rubrics-header__stat-val">{history.length}</span>
            <span className="rubrics-header__stat-label">Bản đánh giá</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         SECTION 1: EMBEDDED CV SCANNER
         ══════════════════════════════════════ */}
      <section className="rubrics-section">
        <div className="rubrics-section__header">
          <div>
            <h2 className="rubrics-section__title">
              <FiUpload className="mr-2 text-secondary" size={20} />
              Quét & Đánh Giá CV Tự Động
            </h2>
            <p className="rubrics-section__sub">
              Tải lên file PDF hoặc DOCX để nhận phản hồi phân tích trực tiếp.
            </p>
          </div>
          <span className="rubrics-section__tag">
            AI Scanner Engine v2.4
          </span>
        </div>

        {!scanResult ? (
          <div className="space-y-4">
            <div
              className={`cvs__dropzone ${isDragging ? "cvs__dropzone--active" : ""} ${file ? "cvs__dropzone--has-file" : ""}`}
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
                <div className="cvs__file-info">
                  <FiFileText size={28} className="text-secondary shrink-0" />
                  <div className="cvs__file-details">
                    <span className="cvs__file-name">{file.name}</span>
                    <span className="cvs__file-size">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile();
                    }}
                    className="cvs__file-remove text-lg"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="cvs__placeholder">
                  <FiUpload size={32} className="text-secondary mb-1" />
                  <p className="cvs__placeholder-main">
                    Kéo thả CV vào đây · PDF/DOCX · Tối đa 10MB
                  </p>
                  <p className="cvs__placeholder-sub">hoặc click vào đây để chọn file từ máy tính</p>
                </div>
              )}
            </div>

            {error && (
              <div className="cvs__error">
                <FiAlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="rubrics-scanner-actions">
              <button
                className="rubrics-scan-btn"
                disabled={!file || isScanning}
                onClick={handleScan}
              >
                {isScanning ? (
                  <>
                    <FiRefreshCw className="animate-spin mr-2" size={16} />
                    Đang phân tích CV...
                  </>
                ) : (
                  <>
                    <FiCheckCircle className="mr-2" size={16} />
                    Bắt đầu Quét CV
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="rubrics-result-card">
            <div className="rubrics-result-card__info">
              <div className="rubrics-result-card__circle">
                <span className="rubrics-result-card__score-val">{scanResult.totalScore}</span>
                <span className="rubrics-result-card__score-max">/100</span>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="custom" color="#8A6D1F">{scanResult.verdict}</Badge>
                  <span className="font-technical-data text-xs text-neutral-500">ATS: {scanResult.atsScore}%</span>
                </div>
                <h3 className="font-headline text-lg font-bold text-primary">{file?.name}</h3>
                <p className="font-body text-xs text-neutral-500">Đã quét xong! Đã lưu bản ghi vào Lịch sử Đánh giá phía dưới.</p>
              </div>
            </div>

            <div className="rubrics-result-card__actions">
              <button
                onClick={handleRescan}
                className="rubrics-action-btn"
              >
                <FiRefreshCw className="mr-2" size={14} /> Quét CV khác
              </button>
              <button
                onClick={() => navigate(`/rubrics/review/${scanResult.id}`)}
                className="cvr-btn cvr-btn--primary"
              >
                Xem Review Chi Tiết <FiArrowRight className="ml-2" size={14} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ══════════════════════════════════════
         SECTION 2: RATING HISTORY
         ══════════════════════════════════════ */}
      <section className="rubrics-section">
        <div className="rubrics-section__header">
          <div>
            <h2 className="rubrics-section__title">
              <FiClock className="mr-2 text-secondary" size={20} />
                Lịch Sử Đánh Giá CV
            </h2>
            <p className="rubrics-section__sub">
              Click vào từng dòng để xem chi tiết CV kèm chú thích phân tích red pen & rubric.
            </p>
          </div>
          <span className="font-label text-xs text-neutral-400">
            Tổng cộng: {history.length} bản ghi
          </span>
        </div>

        <div className="rubrics-table-wrapper">
          <table className="rating-history__table">
            <thead>
              <tr>
                <th>Vị trí mục tiêu</th>
                <th>Ngày quét</th>
                <th>Điểm tổng quan</th>
                <th>ATS Match</th>
                <th>Đánh giá (Verdict)</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => navigate(`/rubrics/review/${item.id}`)}
                  className="rating-history__row"
                >
                  <td>
                    <span className="font-body text-xs text-primary font-medium">
                      {item.targetRole}
                    </span>
                  </td>
                  <td>
                    <span className="font-technical-data text-xs text-neutral-500">
                      {item.date}
                    </span>
                  </td>
                  <td>
                    <div className="font-headline font-bold text-base text-primary">
                      {item.totalScore}<span className="text-xs font-normal text-neutral-400">/100</span>
                    </div>
                  </td>
                  <td>
                    <span className="font-technical-data font-semibold text-xs text-tertiary">
                      {item.atsScore}%
                    </span>
                  </td>
                  <td>{getVerdictBadge(item.verdict)}</td>
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => navigate(`/rubrics/review/${item.id}`)}
                      className="rubrics-action-btn"
                    >
                      Xem Review <FiArrowRight className="ml-1" size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
