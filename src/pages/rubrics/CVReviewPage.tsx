import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { trialService } from "../../services/trialService";
import TrialUpgradeModal from "../../components/trial/TrialUpgradeModal";
import {
  cvEvaluationService,
  type CvEvaluationDetailResponse,
} from "../../services/cvEvaluationService";
import {
  RoughScoreCircle,
} from "../../components/rubrics/RoughAnnotations";
import StructuredCvPreview from "../../components/rubrics/StructuredCvPreview";
import { getApiErrorMessage } from "../../utils/apiError";
import { AuthenticCvDocumentViewer } from "../../components/rubrics/AuthenticCvDocumentViewer";
import { downloadEvaluatedCvPdf } from "../../components/rubrics/cvEvaluationPdfExport";
import "./CVReviewPage.css";
import {
  FiArrowLeft,
  FiFileText,
  FiDownload,
  FiUpload,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

export default function CVReviewPage({ trial = false }: { trial?: boolean }) {
  const navigate = useNavigate();
  const backPath = trial ? "/try-cv" : "/rubrics";
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudSaved, setCloudSaved] = useState(false);
  const saveTrialCv = async () => {
    if (!id || cloudSaving || cloudSaved) return;
    setCloudSaving(true); setDownloadError("");
    try {
      const stored = await trialService.storeCv(id);
      if (!stored) throw new Error("Chưa thể lưu CV lên đám mây. Kết quả đánh giá vẫn được giữ lại.");
      setCloudSaved(true);
    } catch (error) { setDownloadError(getApiErrorMessage(error, "Chưa thể lưu CV lên đám mây.")); }
    finally { setCloudSaving(false); }
  };
  const { id } = useParams<{ id: string }>();
  const [downloadError, setDownloadError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [isExportingReport, setIsExportingReport] = useState(false);
  const downloadEvaluation = async (includeReport = false) => {
    if (!id || !data) return;
    if (includeReport) setIsExportingReport(true);
    else setIsDownloading(true);
    setDownloadError("");
    try {
      await downloadEvaluatedCvPdf(id, data.fileName || "cv.pdf", data.annotations || [], data.cvStructured, includeReport ? data : undefined, trial ? "trial" : "account");
    } catch (error) { setDownloadError(getApiErrorMessage(error, "Không thể tạo CV đánh giá. Vui lòng thử lại.")); }
    finally {
      if (includeReport) setIsExportingReport(false);
      else setIsDownloading(false);
    }
  };

  const [loaded, setLoaded] = useState<{ id: string; data?: CvEvaluationDetailResponse; error?: string }>();
  const data = loaded && loaded.id === id ? loaded.data : undefined;
  const isLoading = !!id && loaded?.id !== id;
  const error = !id ? "Không tìm thấy ID bản đánh giá." : loaded?.id === id ? loaded.error : undefined;
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const load = trial
      ? trialService.bootstrap().then(() => trialService.cvResult(id, controller.signal))
      : cvEvaluationService.getDetail(id, controller.signal);
    void load.then(data => {
      if (!controller.signal.aborted) {
        setLoaded({ id, data });
        if (trial) {
          const key = `trial-cv-upgrade-shown:${id}`;
          if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); setShowUpgrade(true); }
        }
      }
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ id, error: getApiErrorMessage(error, "Không thể tải đánh giá CV. Vui lòng thử lại.") });
    });
    return () => controller.abort();
  }, [id, trial]);

  const formatRubricFeedback = (feedback: unknown): string => {
    const comment = (value: unknown): string => typeof value === "string" ? value :
      value && typeof value === "object" && "comment" in value ? String(value.comment || "") : "";
    let value = feedback;
    if (typeof value === "string" && (value.trim().startsWith("[") || value.trim().startsWith("{"))) {
      try { value = JSON.parse(value); } catch { /* Keep non-JSON text unchanged. */ }
    }
    return (Array.isArray(value) ? value.map(comment).filter(Boolean).join(" — ") : comment(value)).replace(/<[^>]+>/g, "").trim();
  };

  if (isLoading) {
    return (
      <div className="cvr-loading-container">
        <FiRefreshCw className="animate-spin text-secondary" size={32} />
        <p className="cvr-loading-text">
          Đang tải dữ liệu đánh giá CV và chú thích giáo viên...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="cvr-error-container">
        <div className="cvr-error-card">
          <FiAlertCircle className="text-secondary" style={{ margin: "0 auto 0.75rem auto", display: "block" }} size={36} />
          <h2 className="cvr-error-card__title">Không thể hiển thị CV</h2>
          <p className="cvr-error-card__message">{error || "Bản ghi không tồn tại."}</p>
          <button
            onClick={() => navigate(backPath)}
            className="cvr-btn cvr-btn--primary"
            style={{ margin: "0 auto" }}
          >
            <FiArrowLeft style={{ marginRight: "0.5rem" }} /> {trial ? "Quay lại dùng thử" : "Quay lại Lịch sử"}
          </button>
        </div>
      </div>
    );
  }

  const annotations = data.annotations || [];
  const rubrics = data.rubrics || [];

  return (
    <div className={`cvr-page cvr-page--report${trial ? " cvr-page--trial" : ""}`}>
      {/* ══════════════════════════════════════
         TOP BAR / HEADER
         ══════════════════════════════════════ */}
      <header className="cvr-header">
        <div className="cvr-header__left">
          <button
            onClick={() => navigate(backPath)}
            className="cvr-header__back-btn"
            title={trial ? "Quay lại dùng thử" : "Quay lại Lịch sử"}
          >
            <FiArrowLeft size={18} />
          </button>
          <div className="cvr-header__info">
            <h1 className="cvr-header__title">
              Đánh giá CV · {data.targetRole}
            </h1>
            <div className="cvr-header__meta">
              <span className="cvr-header__meta-file">
                <FiFileText size={14} style={{ marginRight: "0.25rem" }} /> {data.fileName}
              </span>
              <span className="cvr-header__meta-divider"></span>
              <span>{data.createdAt}</span>
              <span className="cvr-header__meta-divider"></span>
              <span className="cvr-header__meta-code">Mã: #{data.id ? data.id.substring(0, 8) : "---"}</span>
            </div>
          </div>
        </div>


        {/* Handwritten Score Badge with Rough.js */}
        <div className="cvr-header__score-box">
          <div className="cvr-header__score-number cvr-score-number-inner">
            {Math.round(data.totalScore)}
            <span className="cvr-header__score-max">/100</span>
          </div>
          {/* Rough.js authentic red-pen double circle */}
          <RoughScoreCircle />
          <span className="annotation annotation--badge">
            {data.verdict}
          </span>
        </div>
      </header>

      {/* ══════════════════════════════════════
         DOCUMENT VIEWER AREA
         ══════════════════════════════════════ */}
      <div className="cvr-body">
        {/* CV Document Canvas with Academic Paper Background */}
        <div className="cvr-canvas">
          {data.fileUrl && /\.pdf$/i.test(data.fileName) ? <AuthenticCvDocumentViewer
            fileUrl={data.fileUrl} fileName={data.fileName} annotations={annotations} evaluationId={data.id}
          /> : <StructuredCvPreview cv={data.cvStructured} annotations={annotations} />}
        </div>

        {/* ══════════════════════════════════════
           RIGHT SIDEBAR: GRADING RUBRIC
           ══════════════════════════════════════ */}
        <aside className="cvr-sidebar">
          <div className="cvr-sidebar__header">
            <h3 className="cvr-sidebar__title">
              <span className="material-symbols-outlined" style={{ fontSize: "16px", marginRight: "0.5rem" }}>analytics</span> Tiêu Chuẩn Đánh Giá (Rubric)
            </h3>
          </div>

          {rubrics.map((rubric, idx) => {
            const maxScore = rubric.maxScore ?? rubric.max_score ?? 20;
            const displayScore = rubric.score % 1 === 0 ? rubric.score : Number(rubric.score.toFixed(1));
            const feedbackText = formatRubricFeedback(rubric.feedback);
            const isGood = maxScore > 0 && displayScore / maxScore >= 0.7;

            return (
              <div key={idx} className="rubric-slip">
                <div className="rubric-slip__header">
                  <h4 className="rubric-slip__name">
                    {rubric.name}
                  </h4>
                  <span className={`rubric-slip__score-badge ${isGood ? "rubric-slip__score-badge--good" : "rubric-slip__score-badge--warn"}`}>
                    {displayScore}/{maxScore}
                  </span>
                </div>
                <p className="rubric-slip__feedback">{feedbackText}</p>
              </div>
            );
          })}

          <div className="cvr-verdict-card">
            <span className="cvr-verdict-card__label">
              Kết Luận Chung
            </span>
            <span className="cvr-verdict-card__value">
              {data.verdict} ({Math.round(data.totalScore)}/100)
            </span>
            {data.verdictNote && (
              <p className="cvr-verdict-note-text">
                {data.verdictNote}
              </p>
            )}
            <p className="cvr-sub-score-info">
              Hard Skill: {Math.round(data.hardSkillScore)}% · Experience Depth: {Math.round(data.experienceScore)}%
            </p>
          </div>
        </aside>
      </div>

      {/* ══════════════════════════════════════
         BOTTOM ACTION BAR
         ══════════════════════════════════════ */}
      {trial && <div className="cvr-trial-notice" role="status">
        <p>Bạn đã dùng lượt đánh giá CV thử. Đăng ký hoặc đăng nhập để tiếp tục sử dụng.</p>
        <div className="cvr-btn-group">
          <Link className="cvr-btn cvr-btn--primary" to="/register" state={{ from: "/rubrics" }}>Đăng ký để tiếp tục</Link>
          <Link className="cvr-btn cvr-btn--ghost" to="/login" state={{ from: "/rubrics" }}>Đăng nhập</Link>
        </div>
      </div>}
      <div className="cvr-bottom-bar">
        <button
          onClick={() => navigate(backPath)}
          className="cvr-btn cvr-btn--ghost"
        >
          <FiArrowLeft style={{ marginRight: "0.5rem" }} size={16} />
          {trial ? "Quay lại dùng thử" : "Quay lại Lịch sử Đánh giá"}
        </button>
        <div className="cvr-btn-group">
          {downloadError && <p role="alert">{downloadError}</p>}
          {trial && <button className="cvr-btn cvr-btn--ghost" disabled={cloudSaving || cloudSaved} onClick={() => void saveTrialCv()}>
            {cloudSaved ? "Đã lưu CV lên đám mây" : cloudSaving ? "Đang lưu CV…" : "Lưu CV lên đám mây"}
          </button>}
          {(data.fileUrl || data.cvStructured) && <button onClick={() => void downloadEvaluation()} disabled={isDownloading || isExportingReport} className="cvr-btn cvr-btn--ghost">
            {isDownloading ? "Đang tạo PDF..." : "Tải CV đánh giá"}
          </button>}
          {!trial && <button
            onClick={() => navigate("/rubrics")}
            className="cvr-btn cvr-btn--ghost"
          >
            <FiUpload style={{ marginRight: "0.5rem" }} size={14} />
            Quét CV khác
          </button>}
          <button
            onClick={() => void downloadEvaluation(true)}
            disabled={isDownloading || isExportingReport}
            className="cvr-btn cvr-btn--primary"
          >
            <FiDownload style={{ marginRight: "0.5rem" }} size={16} />
            {isExportingReport ? "Đang tạo báo cáo PDF..." : "Xuất bản đánh giá (PDF)"}
          </button>
        </div>
      </div>
      {trial && <TrialUpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} feature="CV" />}
    </div>
  );
}
