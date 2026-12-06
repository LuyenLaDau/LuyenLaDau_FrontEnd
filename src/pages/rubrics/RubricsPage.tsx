import { useState, useRef, useEffect, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAiAccess } from "../../hooks/aiAccessContext";
import { activateOnKeyboard } from "../../utils/keyboard";
import { Badge } from "../../components";
import Pagination from "../../components/ui/Pagination";
import {
  cvEvaluationService,
  type RatingHistoryItem,
} from "../../services/cvEvaluationService";
import { getApiErrorMessage } from "../../utils/apiError";
import {
  FiUpload,
  FiFileText,
  FiAlertCircle,
  FiRefreshCw,
  FiArrowRight,
  FiBriefcase,
  FiAlignLeft,
} from "react-icons/fi";
import "./RubricsPage.css";
import "../../styles/workspaces.css";

const HISTORY_PAGE_SIZE = 5;

const SCAN_STAGES = [
  "Đang tiếp nhận và đồng bộ tệp hồ sơ...",
  "Đang phân tích cấu trúc văn bản và nội dung chuyên môn...",
  "Đang đối chiếu năng lực ứng viên với yêu cầu vị trí...",
  "Đang tổng hợp nhận xét chi tiết và hoàn thiện báo cáo đánh giá...",
];

export default function RubricsPage() {
  const { allowed: aiAllowed } = useAiAccess();
  const navigate = useNavigate();
  const [history, setHistory] = useState<RatingHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyPage, setHistoryPage] = useState(0);
  const historyTotalPages = Math.ceil(history.length / HISTORY_PAGE_SIZE);
  const currentHistoryPage = Math.min(historyPage, Math.max(0, historyTotalPages - 1));
  const visibleHistory = history.slice(
    currentHistoryPage * HISTORY_PAGE_SIZE,
    (currentHistoryPage + 1) * HISTORY_PAGE_SIZE,
  );

  // Inputs
  const [targetRole, setTargetRole] = useState("Backend Developer");
  const [jobDescription, setJobDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // State
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStageIndex, setScanStageIndex] = useState(0);
  const [scanResult, setScanResult] = useState<{
    id: string;
    totalScore: number;
    atsScore: number;
    verdict: string;
    hardSkillScore: number;
    experienceScore: number;
  } | null>(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scanRequest = useRef<{ key: string; id: string } | null>(null);

  useEffect(() => {
    let active = true;
    void cvEvaluationService.getHistory().then(data => { if (active) setHistory(data); })
      .catch(error => { if (active) setError(getApiErrorMessage(error, "Không thể tải lịch sử CV. Vui lòng tải lại trang.")); })
      .finally(() => { if (active) setIsLoadingHistory(false); });
    return () => { active = false; };
  }, []);

  const isValidFile = (f: File) => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(f.type) && !f.name.endsWith(".pdf") && !f.name.endsWith(".docx")) {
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
    setError("");
    setScanStageIndex(0);

    // Multi-stage progress ticker
    const stageTimer = setInterval(() => {
      setScanStageIndex((prev) => (prev < SCAN_STAGES.length - 1 ? prev + 1 : prev));
    }, 2400);

    try {
      const key = JSON.stringify([file.name, file.size, file.lastModified, targetRole.trim(), jobDescription.trim()]);
      if (scanRequest.current?.key !== key) scanRequest.current = { key, id: crypto.randomUUID() };
      const result = await cvEvaluationService.rateCv(
        file,
        targetRole.trim() || "Software Engineer",
        jobDescription.trim(),
        scanRequest.current.id
      );

      clearInterval(stageTimer);

      // Direct immediately to CV Review page
      navigate(`/rubrics/review/${result.id}`);
    } catch (error) {
      clearInterval(stageTimer);
      setError(getApiErrorMessage(error, "Quá trình phân tích CV gặp sự cố. Vui lòng thử lại."));
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescan = () => {
    setScanResult(null);
    setFile(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const getVerdictBadge = (verdict: string) => {
    switch (verdict) {
      case "Xuất sắc":
        return <Badge variant="custom" color="#2E7D32">Xuất sắc</Badge>;
      case "Khá tốt":
        return <Badge variant="custom" color="#8A6D1F">Khá tốt</Badge>;
      case "Requires Revision":
      case "Cần cải thiện":
      default:
        return <Badge variant="custom" color="#D32F2F">{verdict || "Cần cải thiện"}</Badge>;
    }
  };

  return (
    <div className="rubrics-page practice-workspace">
      {/* ══════════════════════════════════════
         PAGE HEADER
         ══════════════════════════════════════ */}
      <div className="rubrics-header">
        <div className="rubrics-header__info">
          <h1 className="rubrics-header__title">
            ĐÁNH GIÁ & QUÉT CV TỰ ĐỘNG
          </h1>
        </div>
        <div className="rubrics-header__stats">
          <div className="rubrics-header__stat-badge">
            <span className="rubrics-header__stat-val">{history.length}</span>
            <span className="rubrics-header__stat-label">Bản đánh giá</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         SECTION 1: EMBEDDED CV SCANNER
         ══════════════════════════════════════ */}
      <section className="rubrics-section rubrics-section--scanner">
        <div className="rubrics-section__header">
          <div>
            <h2 className="rubrics-section__title">
              Đánh giá CV theo vị trí ứng tuyển
            </h2>
            <p className="rubrics-scanner__intro">Cho chúng tôi biết bạn muốn ứng tuyển vị trí nào, sau đó tải CV lên để nhận đánh giá chi tiết.</p>
          </div>
        </div>

        {!scanResult ? (
          <div>
            <div className="rubrics-scanner__setup">
              <div className="rubrics-scanner__role-row">
                <div className="rubrics-scanner__field-copy">
                  <label htmlFor="rubrics-target-role" className="rubrics-scanner__label"><FiBriefcase /> Vị trí mục tiêu</label>
                  <p>Vị trí bạn muốn dùng để đối chiếu kỹ năng và kinh nghiệm trong CV.</p>
                </div>
                <input
                  id="rubrics-target-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Ví dụ: Backend Developer"
                  className="rubrics-scanner__input"
                />
              </div>
              <div className="rubrics-scanner__jd-field">
                <div className="rubrics-scanner__field-copy">
                  <label htmlFor="rubrics-job-description" className="rubrics-scanner__label"><FiAlignLeft /> Mô tả công việc <span className="rubrics-scanner__optional">Không bắt buộc</span></label>
                  <p>Dán JD hoặc vài yêu cầu quan trọng để nhận xét sát với công việc bạn đang nhắm tới.</p>
                </div>
                <textarea
                  id="rubrics-job-description"
                  rows={5}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Ví dụ: Thành thạo Java, Spring Boot, PostgreSQL; có kinh nghiệm thiết kế REST API và làm việc với Docker..."
                  className="rubrics-scanner__textarea"
                />
                <p className="rubrics-scanner__field-hint">Để trống nếu bạn muốn đánh giá dựa trên vị trí mục tiêu.</p>
              </div>
            </div>

            {/* Dropzone */}
            <div className="rubrics-scanner__step rubrics-scanner__step--upload"> Tải CV của bạn</div>
            <div
              className={`cvs__dropzone rubrics-scanner__dropzone ${isDragging ? "cvs__dropzone--active" : ""} ${file ? "cvs__dropzone--has-file" : ""}`}
                role={file ? undefined : "button"}
                tabIndex={file ? undefined : 0}
                aria-label={file ? undefined : "Chọn CV để đánh giá"}
                onKeyDown={event => activateOnKeyboard(event, () => { if (!file) fileInputRef.current?.click(); })}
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
                style={{ display: "none" }}
              />
              {file ? (
                <div className="cvs__file-info">
                  <span className="rubrics-scanner__file-icon"><FiFileText size={22} /></span>
                  <div className="cvs__file-details">
                    <span className="cvs__file-name">{file.name}</span>
                    <span className="cvs__file-size">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                  <div className="rubrics-scanner__file-actions">
                    <button type="button" className="rubrics-scanner__file-action" onClick={(event) => {
                      event.stopPropagation();
                      if (fileInputRef.current) fileInputRef.current.value = "";
                      fileInputRef.current?.click();
                    }}>Thay tệp</button>
                    <button type="button" className="rubrics-scanner__file-action rubrics-scanner__file-action--remove" onClick={(event) => {
                      event.stopPropagation();
                      handleRemoveFile();
                    }}>Xóa tệp</button>
                  </div>
                </div>
              ) : (
                <div className="cvs__placeholder">
                  <FiUpload size={32} className="text-secondary" style={{ marginBottom: "0.25rem" }} />
                  <p className="cvs__placeholder-main">
                    Kéo thả CV vào đây hoặc chọn tệp
                  </p>
                  <p className="cvs__placeholder-sub">PDF hoặc DOCX · Tối đa 10 MB</p>
                </div>
              )}
            </div>

            {error && (
              <div className="rubrics-error-box" style={{ marginBottom: "1rem" }}>
                <FiAlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {isScanning && (
              <div className="rubrics-progress-card" style={{ marginBottom: "1rem" }}>
                <div className="rubrics-progress-header">
                  <FiRefreshCw className="animate-spin text-secondary" size={20} />
                  <span className="rubrics-progress-text">
                    {SCAN_STAGES[scanStageIndex]}
                  </span>
                </div>
                <div className="rubrics-progress-bar-bg">
                  <div
                    className="rubrics-progress-bar-fill"
                    style={{ "--value": Math.min(Math.max((scanStageIndex + 1) / SCAN_STAGES.length, 0), 1) } as React.CSSProperties}
                  />
                </div>
              </div>
            )}

            <div className="rubrics-scanner-actions">
              <button
                className="rubrics-scan-btn"
                disabled={!file || isScanning || !aiAllowed}
                onClick={handleScan}
              >
                {isScanning ? (
                  <>
                    Đang chấm điểm CV...
                  </>
                ) : (
                  <>
                    Bắt đầu Quét & Chấm Điểm CV
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="rubrics-result-card">
            <div className="rubrics-result-card__info">
              <div className="rubrics-result-card__circle">
                <span className="rubrics-result-card__score-val">{Math.round(scanResult.totalScore)}</span>
                <span className="rubrics-result-card__score-max">/100</span>
              </div>
              <div>
                <div className="rubrics-result-badges">
                  {getVerdictBadge(scanResult.verdict)}
                  <span className="rubrics-result-stat">
                    ATS Match: {scanResult.atsScore}%
                  </span>
                  <span className="rubrics-result-stat">•</span>
                  <span className="rubrics-result-stat">
                    Hard Skill (40%): {scanResult.hardSkillScore}%
                  </span>
                  <span className="rubrics-result-stat">•</span>
                  <span className="rubrics-result-stat">
                    Experience (60%): {scanResult.experienceScore}%
                  </span>
                </div>
                <h3 className="cvr-paper__exp-role" style={{ fontSize: "1.125rem", margin: "0.25rem 0" }}>
                  {file?.name}
                </h3>
                <p className="rubrics-section__sub" style={{ margin: 0 }}>
                  Vị trí: <strong>{targetRole}</strong> · Đã chấm điểm xong và lưu vào Lịch sử Đánh giá phía dưới.
                </p>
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
                Xem Review Chi Tiết & Chú Thích <FiArrowRight className="ml-2" size={14} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ══════════════════════════════════════
         SECTION 2: RATING HISTORY
         ══════════════════════════════════════ */}
      <section className="rubrics-section" aria-labelledby="rubrics-history-title">
        <div className="rubrics-section__header">
          <div>
            <h2 className="rubrics-section__title" id="rubrics-history-title">
              Lịch Sử Đánh Giá CV
            </h2>
            <p className="rubrics-section__sub">
              Click vào từng dòng để xem tài liệu CV trên nền giấy kèm chú thích bút đỏ của giáo viên và bảng điểm rubric.
            </p>
          </div>
          <span className="rubrics-header__stat-label">
            Tổng cộng: {history.length} bản ghi
          </span>
        </div>

        <div className="rubrics-table-wrapper">
          {isLoadingHistory ? (
            <div className="rubrics-table-loading">
              <FiRefreshCw className="animate-spin text-secondary" style={{ marginRight: "0.5rem" }} /> Đang tải lịch sử đánh giá...
            </div>
          ) : history.length === 0 ? (
            <div className="rubrics-table-empty">
              Chưa có bản ghi đánh giá nào. Hãy tải lên CV ở trên để bắt đầu!
            </div>
          ) : (
            <table className="rating-history__table">
              <thead>
                <tr>
                  <th>Vị trí mục tiêu</th>
                  <th>Tên tệp</th>
                  <th>Ngày quét</th>
                  <th>Điểm tổng quan</th>
                  <th>ATS Match</th>
                  <th>Đánh giá (Verdict)</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleHistory.map((item) => (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    aria-label={`Xem đánh giá ${item.fileName}`}
                    onKeyDown={event => activateOnKeyboard(event, () => navigate(`/rubrics/review/${item.id}`))}
                    onClick={() => navigate(`/rubrics/review/${item.id}`)}
                    className="rating-history__row"
                  >
                    <td>
                      <span className="rubric-slip__name" style={{ textTransform: "none", fontSize: "1rem" }}>
                        {item.targetRole}
                      </span>
                    </td>
                    <td>
                      <span className="rubrics-filename-cell">
                        {item.fileName}
                      </span>
                    </td>
                    <td>
                      <span className="rubrics-result-stat">
                        {item.date}
                      </span>
                    </td>
                    <td>
                      <div className="cvr-header__score-number" style={{ fontSize: "1.125rem" }}>
                        {Math.round(item.totalScore)}<span className="cvr-header__score-max">/100</span>
                      </div>
                    </td>
                    <td>
                      <span className="rubric-slip__score">
                        {item.atsScore}%
                      </span>
                    </td>
                    <td>{getVerdictBadge(item.verdict)}</td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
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
          )}
        </div>
        {!isLoadingHistory && history.length > 0 && <Pagination
          page={currentHistoryPage}
          pageSize={HISTORY_PAGE_SIZE}
          totalElements={history.length}
          totalPages={historyTotalPages}
          onPageChange={setHistoryPage}
        />}
      </section>
    </div>
  );
}
