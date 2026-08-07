import { useState, useRef, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../../components";
import { personas, difficultyColors } from "../../mockdata";
import {
  FiFileText,
  FiUpload,
  FiCheckCircle,
  FiArrowRight,
  FiArrowLeft,
  FiUserCheck,
  FiZap,
  FiSliders,
} from "react-icons/fi";

type ContextType = "jd" | "cv" | "text";

const sampleJD = `Vị trí: Senior Frontend Engineer (React/TypeScript)
Yêu cầu:
- 3+ năm kinh nghiệm phát triển Web Application với React, TypeScript, Redux/Zustand.
- Thành thạo HTML5, CSS3, TailwindCSS, RESTful API & WebSocket integration.
- Có tư duy tốt về System Design frontend, Performance Optimization, và Code Cleanliness.
- Khả năng giao tiếp tốt, giải quyết vấn đề linh hoạt và làm việc nhóm hiệu quả.`;

export default function MockInterviewSetupPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);

  // Step 1 State: Context
  const [contextType, setContextType] = useState<ContextType>("jd");
  const [jdText, setJdText] = useState("");
  const [plainText, setPlainText] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 2 State: Personalization
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(personas[0]?.id || "p1");
  const [targetRole, setTargetRole] = useState("Frontend Developer");
  const [experienceLevel, setExperienceLevel] = useState("Senior");
  const [interviewLanguage, setInterviewLanguage] = useState("vi");
  const [selectedFocus, setSelectedFocus] = useState<string[]>([
    "Technical Depth",
    "System Design",
  ]);

  // File dropzone handlers
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) validateAndSetFile(droppedFile);
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSetFile(file);
  };
  const validateAndSetFile = (f: File) => {
    const valid = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!valid.includes(f.type)) {
      setFileError("Chỉ chấp nhận định dạng .PDF hoặc .DOCX");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFileError("Kích thước file không được vượt quá 10MB");
      return;
    }
    setFileError("");
    setCvFile(f);
  };

  const handleToggleFocus = (item: string) => {
    setSelectedFocus((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleStartSession = () => {
    const setupData = {
      contextType,
      contextData:
        contextType === "jd"
          ? jdText
          : contextType === "text"
          ? plainText
          : cvFile?.name || "CV_Uploaded.pdf",
      personaId: selectedPersonaId,
      targetRole,
      experienceLevel,
      language: interviewLanguage,
      focusAreas: selectedFocus,
    };
    // Navigate to standalone full-screen session without sidebar
    navigate("/interviews/session", { state: setupData });
  };

  return (
    <div className="mis-setup">
      {/* Header */}
      <div className="mis-setup__header">
        <div>
          <span className="mis-setup__ref">DOC.REF: MOCK-SETUP-01 // FLOW_CONFIG</span>
          <h1 className="mis-setup__title">Phòng Thiết Lập Mock Interview</h1>
          <span className="mis-setup__subtitle">
            Cung cấp bối cảnh & cá nhân hóa buổi phỏng vấn giả định cùng AI Coach.
          </span>
        </div>
        <div className="mis-setup__steps">
          <button
            onClick={() => setCurrentStep(1)}
            className={`mis-setup__step-badge ${currentStep === 1 ? "mis-setup__step-badge--active" : ""}`}
          >
            01. NGUỒN BỐI CẢNH
          </button>
          <span className="mis-setup__step-arrow">→</span>
          <button
            onClick={() => setCurrentStep(2)}
            className={`mis-setup__step-badge ${currentStep === 2 ? "mis-setup__step-badge--active" : ""}`}
          >
            02. CÁ NHÂN HÓA
          </button>
        </div>
      </div>

      <div className="mis-setup__content">
        {/* STEP 1: CONTEXT INPUT */}
        {currentStep === 1 && (
          <div className="mis-setup__card">
            <div className="mis-setup__card-header">
              <h2 className="mis-setup__card-title">
                <FiFileText className="mr-2 inline-block text-secondary" />
                Bước 1: Chọn Nguồn Bối Cảnh (Context)
              </h2>
              <span className="mis-setup__card-sub">
                AI sẽ phân tích tài liệu này để đưa ra các câu hỏi phỏng vấn thực tế & phù hợp nhất.
              </span>
            </div>

            {/* Context Type Tabs */}
            <div className="mis-setup__tabs">
              <button
                className={`mis-setup__tab ${contextType === "jd" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("jd")}
              >
                Mô Tả Công Việc (JD)
              </button>
              <button
                className={`mis-setup__tab ${contextType === "cv" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("cv")}
              >
                Tải Lên CV (PDF/DOCX)
              </button>
              <button
                className={`mis-setup__tab ${contextType === "text" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("text")}
              >
                Ghi Chú Văn Bản Thường
              </button>
            </div>

            {/* Tab 1: JD Input */}
            {contextType === "jd" && (
              <div className="mis-setup__body">
                <div className="flex justify-between items-center mb-2">
                  <label className="mis-setup__label">NỘI DUNG MÔ TẢ CÔNG VIỆC (JD)</label>
                  <button
                    onClick={() => setJdText(sampleJD)}
                    className="mis-setup__sample-btn"
                  >
                    + Dùng JD Mẫu (Senior React)
                  </button>
                </div>
                <textarea
                  className="mis-setup__textarea"
                  rows={8}
                  placeholder="Dán nội dung JD, yêu cầu kỹ năng, mô tả dự án tại đây..."
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                />
              </div>
            )}

            {/* Tab 2: CV File Upload */}
            {contextType === "cv" && (
              <div className="mis-setup__body">
                <div
                  className={`mis-setup__dropzone ${isDragging ? "mis-setup__dropzone--active" : ""} ${cvFile ? "mis-setup__dropzone--has-file" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !cvFile && fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {cvFile ? (
                    <div className="mis-setup__file-info">
                      <FiCheckCircle size={32} className="text-success mb-2" />
                      <span className="mis-setup__file-name">{cvFile.name}</span>
                      <span className="mis-setup__file-size">
                        {(cvFile.size / 1024 / 1024).toFixed(2)} MB · Sẵn sàng phân tích
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setCvFile(null);
                        }}
                        className="mis-setup__file-remove"
                      >
                        Đổi file khác
                      </button>
                    </div>
                  ) : (
                    <div className="mis-setup__placeholder">
                      <FiUpload size={32} className="text-secondary mb-2" />
                      <p className="font-bold text-primary">Kéo thả file CV của bạn vào đây</p>
                      <p className="text-xs text-neutral-400 mt-1">Hỗ trợ .PDF, .DOCX (Tối đa 10MB)</p>
                    </div>
                  )}
                </div>
                {fileError && <p className="text-error text-xs mt-2 font-mono">{fileError}</p>}
              </div>
            )}

            {/* Tab 3: Plain Text Input */}
            {contextType === "text" && (
              <div className="mis-setup__body">
                <label className="mis-setup__label">GHÍ CHÚ BỐI CẢNH HOẶC YÊU CẦU ĐẶC BIỆT</label>
                <textarea
                  className="mis-setup__textarea"
                  rows={8}
                  placeholder="Nhập thông tin về dự án cá nhân, chủ đề bạn muốn rèn luyện, hoặc câu hỏi bạn hay gặp..."
                  value={plainText}
                  onChange={(e) => setPlainText(e.target.value)}
                />
              </div>
            )}

            {/* Step 1 Actions */}
            <div className="mis-setup__card-footer">
              <span className="mis-setup__hint">
                * Có thể bổ sung hoặc cập nhật lại bối cảnh bất cứ lúc nào.
              </span>
              <button
                className="mis-setup__btn mis-setup__btn--primary"
                onClick={() => setCurrentStep(2)}
              >
                <span>Tiếp Theo: Cá Nhân Hóa</span>
                <FiArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONALIZATION */}
        {currentStep === 2 && (
          <div className="mis-setup__card">
            <div className="mis-setup__card-header">
              <h2 className="mis-setup__card-title">
                <FiSliders className="mr-2 inline-block text-secondary" />
                Bước 2: Thiết Lập Cá Nhân Hóa (Personalization)
              </h2>
              <span className="mis-setup__card-sub">
                Chọn người phỏng vấn, cấp độ độ khó, ngôn ngữ & các khía cạnh trọng tâm.
              </span>
            </div>

            <div className="mis-setup__body space-y-6">
              {/* Persona Selection Grid */}
              <div>
                <label className="mis-setup__label mb-3 block">01. CHỌN AI INTERVIEWER PERSONA</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {personas.map((persona) => {
                    const isSelected = selectedPersonaId === persona.id;
                    return (
                      <div
                        key={persona.id}
                        onClick={() => setSelectedPersonaId(persona.id)}
                        className={`mis-setup__persona-card ${isSelected ? "mis-setup__persona-card--selected" : ""}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mis-setup__persona-avatar">
                            {persona.avatar.length > 5 ? (
                              <img src={persona.avatar} alt={persona.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{persona.avatar}</span>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center">
                              <h4 className="font-bold text-primary">{persona.name}</h4>
                              <Badge variant="custom" color={difficultyColors[persona.difficulty]}>
                                {persona.difficulty}
                              </Badge>
                            </div>
                            <span className="text-xs text-secondary font-mono block mt-0.5">{persona.role}</span>
                            <p className="text-xs text-primary/80 mt-2 line-clamp-2">{persona.description}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Target Position & Level */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="mis-setup__label mb-2 block">02. VỊ TRÍ ỨNG TUYỂN</label>
                  <input
                    type="text"
                    className="mis-setup__input"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="VD: Frontend Engineer"
                  />
                </div>
                <div>
                  <label className="mis-setup__label mb-2 block">03. CẤP ĐỘ (LEVEL)</label>
                  <select
                    className="mis-setup__select"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="Intern/Fresher">Intern / Fresher</option>
                    <option value="Junior">Junior (1 - 2 năm)</option>
                    <option value="Senior">Senior (3 - 5+ năm)</option>
                    <option value="Tech Lead">Tech Lead / Architect</option>
                  </select>
                </div>
                <div>
                  <label className="mis-setup__label mb-2 block">04. NGÔN NGỮ PHỎNG VẤN</label>
                  <select
                    className="mis-setup__select"
                    value={interviewLanguage}
                    onChange={(e) => setInterviewLanguage(e.target.value)}
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English (Bilingual)</option>
                  </select>
                </div>
              </div>

              {/* Focus Topics */}
              <div>
                <label className="mis-setup__label mb-2 block">05. KHÍA CẠNH TRỌNG TÂM (FOCUS AREAS)</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Technical Depth",
                    "System Design",
                    "Problem Solving",
                    "Behavioral & STAR",
                    "Live Coding Logic",
                    "Communication & Soft Skills",
                  ].map((topic) => {
                    const active = selectedFocus.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleToggleFocus(topic)}
                        className={`mis-setup__chip ${active ? "mis-setup__chip--active" : ""}`}
                      >
                        <FiZap size={12} className="mr-1 inline-block" />
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 2 Actions */}
            <div className="mis-setup__card-footer">
              <button
                className="mis-setup__btn mis-setup__btn--ghost"
                onClick={() => setCurrentStep(1)}
              >
                <FiArrowLeft size={16} />
                <span>Quay lại Bước 1</span>
              </button>
              <button
                className="mis-setup__btn mis-setup__btn--gold"
                onClick={handleStartSession}
              >
                <FiUserCheck size={16} />
                <span>Bắt Đầu Phiên Phỏng Vấn Mock</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
