import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FiAlertCircle, FiArrowLeft, FiArrowRight, FiCheck, FiFileText, FiLoader, FiLock, FiUpload, FiX } from "react-icons/fi";
import { useAuth } from "../../hooks/useAuth";
import { cvEvaluationService } from "../../services/cvEvaluationService";
import { deleteCvDraft, loadCvDraft, saveCvDraft } from "../../utils/cvDraftStore";
import { getApiErrorMessage } from "../../utils/apiError";
import "./TrialCVPage.css";
import "../../styles/workspaces.css";

export default function TrialCVPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const draftId = params.get("draft");
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [restoredDraft, setRestoredDraft] = useState<string | null>(null);
  const isRestoring = !!draftId && restoredDraft !== draftId;
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  const dragDepth = useRef(0);
  const scanRequest = useRef<{ file: File; role: string; jd: string; id: string } | null>(null);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!draftId) return;
    let active = true;
    void loadCvDraft(draftId).then(draft => {
      if (!active) return;
      if (draft) { setFile(draft.file); setTargetRole(draft.targetRole); setJobDescription(draft.jobDescription); }
      else setError("Tệp lưu tạm đã hết hạn hoặc không còn trên trình duyệt này. Vui lòng chọn CV lại.");
    }).catch(() => { if (active) setError("Chưa khôi phục được tệp CV. Vui lòng chọn tệp lại."); })
      .finally(() => { if (active) setRestoredDraft(draftId); });
    return () => { active = false; };
  }, [draftId]);

  const chooseFile = (candidate: File) => {
    if (busy.current || isRestoring) return;
    if (!/\.(pdf|docx)$/i.test(candidate.name) || candidate.size === 0 || candidate.size > 10 * 1024 * 1024) {
      setFile(null);
      setError(candidate.size > 10 * 1024 * 1024 ? "File không được vượt quá 10 MB." : "Vui lòng chọn file PDF hoặc DOCX có nội dung.");
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setFile(candidate); setError(""); scanRequest.current = null;
  };

  const continueWithAuth = async (path: "/login" | "/register") => {
    if (busy.current || isAuthLoading || isRestoring) return;
    busy.current = true; setIsSubmitting(true); setError("");
    try {
      const id = file ? await saveCvDraft({ file, targetRole, jobDescription }, draftId || undefined) : null;
      if (mounted.current) navigate(path, { state: { from: id ? `/try-cv?draft=${encodeURIComponent(id)}` : "/try-cv" } });
    } catch {
      if (mounted.current) setError("Không thể giữ tạm file. Bạn có thể đăng nhập bằng liên kết bên dưới rồi chọn CV lại.");
    } finally { busy.current = false; if (mounted.current) setIsSubmitting(false); }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current || isAuthLoading || isRestoring) return;
    if (!file) { setError("Vui lòng chọn CV trước khi tiếp tục."); return; }
    if (!targetRole.trim()) { setError("Vui lòng nhập vị trí ứng tuyển để đánh giá CV."); return; }
    if (!isAuthenticated) { await continueWithAuth("/login"); return; }
    busy.current = true; setIsSubmitting(true); setError("");
    const role = targetRole.trim(), jd = jobDescription.trim();
    if (scanRequest.current?.file !== file || scanRequest.current.role !== role || scanRequest.current.jd !== jd) {
      scanRequest.current = { file, role, jd, id: crypto.randomUUID() };
    }
    try {
      const result = await cvEvaluationService.rateCv(file, role, jd, scanRequest.current.id);
      if (draftId) await deleteCvDraft(draftId).catch(() => undefined);
      if (mounted.current) navigate(`/rubrics/review/${result.id}`);
    } catch (failure) {
      if (mounted.current) setError(getApiErrorMessage(failure, "Chưa thể đánh giá CV. Vui lòng thử lại; tệp bạn chọn vẫn được giữ ở đây."));
    } finally { busy.current = false; if (mounted.current) setIsSubmitting(false); }
  };

  const drop = (event: DragEvent) => {
    event.preventDefault(); dragDepth.current = 0; setIsDragging(false);
    const candidate = event.dataTransfer.files[0];
    if (candidate) chooseFile(candidate);
  };
  const disabled = isSubmitting || isAuthLoading || isRestoring;
  const authState = { from: "/try-cv" };

  return <section className="trial trial--scanner practice-workspace" aria-labelledby="trial-title">
    <Link to="/" className="trial__back"><FiArrowLeft size={15} /> Về trang chủ</Link>
    <header className="trial__header">
      <h1 className="trial__title" id="trial-title">Đánh giá CV với AI</h1>
      <p className="trial__subtitle">Nhận phản hồi về nội dung hồ sơ và mức độ phù hợp với vị trí ứng tuyển. Bắt đầu bằng CV của bạn.</p>
    </header>

    <div className="trial__workspace">
      <form className="trial__form-card" onSubmit={submit} noValidate aria-busy={disabled}>
        <div className="trial__section-heading"><span>01</span><h2>Hồ sơ của bạn</h2></div>
        <div className={`trial__dropzone ${isDragging ? "trial__dropzone--active" : ""} ${file ? "trial__dropzone--has-file" : ""}`}
          onDragEnter={event => { event.preventDefault(); dragDepth.current++; if (!disabled) setIsDragging(true); }}
          onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = disabled ? "none" : "copy"; }}
          onDragLeave={() => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setIsDragging(false); }} onDrop={drop}>
          <input className="trial__native-file" id="trial-cv-file" aria-label="Tệp CV" ref={fileInput} type="file" accept=".pdf,.docx" disabled={disabled}
            onChange={event => { const candidate = event.target.files?.[0]; if (candidate) chooseFile(candidate); }} />
          {file ? <div className="trial__file-info" role="status">
            <span className="trial__file-icon"><FiFileText size={26} /></span>
            <div className="trial__file-details"><span className="trial__file-name" title={file.name}>{file.name}</span>
              <span className="trial__file-size">{(file.size / 1024 / 1024).toFixed(2)} MB · Sẵn sàng đánh giá</span></div>
            <button type="button" className="trial__file-remove" aria-label="Bỏ tệp CV" disabled={disabled}
              onClick={() => { setFile(null); setError(""); scanRequest.current = null; if (fileInput.current) fileInput.current.value = "";
                if (draftId) void deleteCvDraft(draftId).catch(() => undefined); }}><FiX size={20} /></button>
          </div> : <div className="trial__placeholder"><span className="trial__upload-icon"><FiUpload size={26} /></span>
            <p className="trial__placeholder-main">{isRestoring ? "Đang khôi phục CV..." : "Kéo thả CV của bạn vào đây"}</p>
            <p className="trial__placeholder-sub">PDF hoặc DOCX · Tối đa 10 MB</p></div>}
          <button type="button" className="trial__choose-file" disabled={disabled} onClick={() => fileInput.current?.click()}>
            <FiUpload size={15} /> {file ? "Đổi file" : "Chọn file CV"}</button>
        </div>
        <div className="trial__section-heading trial__section-heading--context"><span>02</span><h2>Vị trí ứng tuyển</h2></div>
        <div className="trial__field"><label htmlFor="trial-role">Vị trí ứng tuyển <span aria-hidden="true">*</span></label>
          <input id="trial-role" value={targetRole} maxLength={100} required disabled={disabled} placeholder="Ví dụ: Backend Developer"
            onChange={event => setTargetRole(event.target.value)} /></div>
        <div className="trial__field"><label htmlFor="trial-jd">Mô tả công việc <span className="trial__optional">Không bắt buộc</span></label>
          <textarea id="trial-jd" value={jobDescription} maxLength={12000} rows={4} disabled={disabled}
            placeholder="Dán yêu cầu tuyển dụng để đối chiếu CV sát với công việc hơn."
            onChange={event => setJobDescription(event.target.value)} /></div>
        {error && <p className="trial__error" role="alert"><FiAlertCircle size={17} /><span>{error}</span></p>}
        {isSubmitting && <p className="trial__progress-status" role="status"><FiLoader size={17} className="trial__spinner" />
          {isAuthenticated ? "Đang phân tích CV. Bạn có thể giữ trang này mở để nhận báo cáo." : "Đang chuẩn bị hồ sơ để tiếp tục sau đăng nhập..."}</p>}
        <button className="trial__submit" type="submit" disabled={disabled || !file}>
          {isSubmitting ? <FiLoader size={18} className="trial__spinner" /> : isAuthenticated ? <FiFileText size={18} /> : <FiLock size={17} />}
          {isSubmitting ? "Đang xử lý..." : isAuthenticated ? "Đánh giá CV" : "Đăng nhập để đánh giá CV"}
          {!isSubmitting && <FiArrowRight size={18} />}
        </button>
        <p className="trial__privacy-note"><FiLock size={14} /> Kết quả được lưu riêng trong tài khoản của bạn.</p>
        {!isAuthenticated && <p className="trial__auth-note">Bạn có thể khôi phục tệp trên trình duyệt này trong 30 phút để tiếp tục sau đăng nhập.</p>}
      </form>

      <aside className="trial__guide" aria-label="Quy trình đánh giá CV">
        <span className="trial__guide-label">TỪ CV ĐẾN BÁO CÁO</span><h2>Biết cần cải thiện ở đâu.</h2>
        <ol className="trial__steps">
          <li><span>1</span><div><h3>Chọn hồ sơ</h3><p>Tải CV và thêm vị trí bạn muốn ứng tuyển.</p></div></li>
          <li><span>2</span><div><h3>{isAuthenticated ? "Gửi đánh giá" : "Đăng nhập"}</h3><p>{isAuthenticated ? "Gửi hồ sơ để AI phân tích nội dung." : "Quay lại với file đã chọn, sẵn sàng gửi đánh giá."}</p></div></li>
          <li><span>3</span><div><h3>Xem phản hồi</h3><p>Đọc điểm đánh giá, nhận xét và gợi ý chỉnh sửa CV.</p></div></li>
        </ol>
        <div className="trial__guide-footer"><FiCheck size={17} /><p>Dùng CV và mô tả công việc của chính bạn để nhận phản hồi phù hợp.</p></div>
        {isAuthenticated ? <Link className="trial__history-link" to="/rubrics">Xem lịch sử đánh giá <FiArrowRight size={15} /></Link> :
          <div className="trial__auth-links"><p>Chưa có tài khoản?</p><button type="button" disabled={disabled} onClick={() => { void continueWithAuth("/register"); }}>Tạo tài khoản <FiArrowRight size={15} /></button>
            <Link to="/login" state={authState}>Đăng nhập trước, chọn CV sau</Link></div>}
      </aside>
    </div>
  </section>;
}
