import { useState, useEffect } from "react";
import {
  FiX, FiPlus, FiTrash2, FiEye, FiEyeOff, FiSave,
} from "react-icons/fi";
import type {
  AdminProblemResponse, CreateProblemRequest, AdminProblemTestCaseItem,
  AdminProblemExampleItem,
} from "../../types/admin.types";

interface Props {
  problem: AdminProblemResponse | null; // null = create mode
  onSave: (data: CreateProblemRequest) => Promise<void>;
  onClose: () => void;
  isSaving: boolean;
}

const DIFFICULTY_OPTIONS = ["EASY", "MEDIUM", "HARD"] as const;

const EMPTY_EXAMPLE: AdminProblemExampleItem = { input: "", output: "", explanation: "" };
const EMPTY_TEST_CASE: AdminProblemTestCaseItem = {
  input: "", expectedOutput: "", isHidden: false, orderIndex: 0,
};

export default function AdminProblemFormModal({ problem, onSave, onClose, isSaving }: Props) {
  const isEdit = !!problem;

  // ── Form state ──
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("EASY");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(10);
  const [acceptedRate, setAcceptedRate] = useState("");
  const [timeLimitDisplay, setTimeLimitDisplay] = useState("");
  const [examples, setExamples] = useState<AdminProblemExampleItem[]>([{ ...EMPTY_EXAMPLE }]);
  const [constraints, setConstraints] = useState<string[]>([""]);
  const [testCases, setTestCases] = useState<AdminProblemTestCaseItem[]>([{ ...EMPTY_TEST_CASE }]);
  const [languagesJson, setLanguagesJson] = useState("{}");

  const [activeTab, setActiveTab] = useState<"basic" | "content" | "tests" | "code">("basic");

  // ── Pre-fill for edit mode ──
  useEffect(() => {
    if (problem) {
      setCode(problem.code || "");
      setTitle(problem.title || "");
      setDifficulty(problem.difficulty || "EASY");
      setCategory(problem.category || "");
      setDescription(problem.description || "");
      setTimeLimitSeconds(problem.timeLimitSeconds || 10);
      setAcceptedRate(problem.acceptedRate || "");
      setTimeLimitDisplay(problem.timeLimitDisplay || "");
      setExamples(problem.examples?.length ? problem.examples : [{ ...EMPTY_EXAMPLE }]);
      setConstraints(problem.constraints?.length ? problem.constraints : [""]);
      setTestCases(problem.testCases?.length ? problem.testCases : [{ ...EMPTY_TEST_CASE }]);
      try {
        setLanguagesJson(problem.languages ? JSON.stringify(problem.languages, null, 2) : "{}");
      } catch {
        setLanguagesJson("{}");
      }
    }
  }, [problem]);

  // ── Handlers ──
  const handleSubmit = async () => {
    let parsedLanguages = {};
    try {
      parsedLanguages = JSON.parse(languagesJson);
    } catch {
      // keep empty
    }

    const payload: CreateProblemRequest = {
      code: code.trim(),
      title: title.trim(),
      difficulty,
      category: category.trim(),
      description: description.trim(),
      examples: examples.filter(e => e.input.trim() || e.output.trim()),
      constraints: constraints.filter(c => c.trim()),
      timeLimitSeconds,
      languages: parsedLanguages,
      testCases: testCases.filter(tc => tc.input.trim() || tc.expectedOutput.trim()),
      acceptedRate: acceptedRate.trim() || undefined,
      timeLimitDisplay: timeLimitDisplay.trim() || undefined,
    };

    await onSave(payload);
  };

  // ── Example helpers ──
  const addExample = () => setExamples([...examples, { ...EMPTY_EXAMPLE }]);
  const removeExample = (i: number) => setExamples(examples.filter((_, idx) => idx !== i));
  const updateExample = (i: number, field: keyof AdminProblemExampleItem, value: string) => {
    const updated = [...examples];
    updated[i] = { ...updated[i], [field]: value };
    setExamples(updated);
  };

  // ── Constraint helpers ──
  const addConstraint = () => setConstraints([...constraints, ""]);
  const removeConstraint = (i: number) => setConstraints(constraints.filter((_, idx) => idx !== i));
  const updateConstraint = (i: number, value: string) => {
    const updated = [...constraints];
    updated[i] = value;
    setConstraints(updated);
  };

  // ── Test case helpers ──
  const addTestCase = () => setTestCases([...testCases, { ...EMPTY_TEST_CASE, orderIndex: testCases.length }]);
  const removeTestCase = (i: number) => setTestCases(testCases.filter((_, idx) => idx !== i));
  const updateTestCase = (i: number, field: keyof AdminProblemTestCaseItem, value: string | boolean | number) => {
    const updated = [...testCases];
    updated[i] = { ...updated[i], [field]: value };
    setTestCases(updated);
  };

  const tabs = [
    { key: "basic" as const, label: "Thông tin cơ bản" },
    { key: "content" as const, label: "Nội dung" },
    { key: "tests" as const, label: `Test Cases (${testCases.length})` },
    { key: "code" as const, label: "Boilerplate Code" },
  ];

  return (
    <div className="admin-problem-modal__overlay" onClick={() => !isSaving && onClose()}>
      <div className="admin-problem-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="admin-problem-modal__header">
          <h2 className="admin-problem-modal__title">
            {isEdit ? `Sửa Problem: ${problem.code}` : "Tạo Problem Mới"}
          </h2>
          <button
            className="admin-problem-modal__close"
            onClick={onClose}
            disabled={isSaving}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="admin-problem-modal__tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`admin-problem-modal__tab ${activeTab === tab.key ? "admin-problem-modal__tab--active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="admin-problem-modal__body">
          {/* ── TAB: Basic Info ── */}
          {activeTab === "basic" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Mã bài (Code) *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="#001"
                    maxLength={10}
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Độ khó *</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}>
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-problem-modal__field">
                <label>Tiêu đề *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Two Sum"
                  maxLength={200}
                />
              </div>

              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Category *</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Arrays"
                    maxLength={100}
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Time Limit (seconds)</label>
                  <input
                    type="number"
                    value={timeLimitSeconds}
                    onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                    min={1}
                    max={60}
                  />
                </div>
              </div>

              <div className="admin-problem-modal__row">
                <div className="admin-problem-modal__field">
                  <label>Accepted Rate</label>
                  <input
                    type="text"
                    value={acceptedRate}
                    onChange={(e) => setAcceptedRate(e.target.value)}
                    placeholder="49.8%"
                  />
                </div>
                <div className="admin-problem-modal__field">
                  <label>Time Limit Display</label>
                  <input
                    type="text"
                    value={timeLimitDisplay}
                    onChange={(e) => setTimeLimitDisplay(e.target.value)}
                    placeholder="30 mins"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: Content ── */}
          {activeTab === "content" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field">
                <label>Mô tả (Markdown) *</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả bài toán... (hỗ trợ Markdown)"
                  rows={8}
                />
              </div>

              {/* Examples */}
              <div className="admin-problem-modal__field">
                <div className="admin-problem-modal__field-header">
                  <label>Examples</label>
                  <button type="button" className="admin-problem-modal__add-btn" onClick={addExample}>
                    <FiPlus size={14} /> Thêm
                  </button>
                </div>
                {examples.map((ex, i) => (
                  <div key={i} className="admin-problem-modal__dynamic-item">
                    <div className="admin-problem-modal__dynamic-fields">
                      <input
                        type="text"
                        placeholder="Input"
                        value={ex.input}
                        onChange={(e) => updateExample(i, "input", e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Output"
                        value={ex.output}
                        onChange={(e) => updateExample(i, "output", e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Explanation (tùy chọn)"
                        value={ex.explanation || ""}
                        onChange={(e) => updateExample(i, "explanation", e.target.value)}
                      />
                    </div>
                    {examples.length > 1 && (
                      <button
                        type="button"
                        className="admin-problem-modal__remove-btn"
                        onClick={() => removeExample(i)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div className="admin-problem-modal__field">
                <div className="admin-problem-modal__field-header">
                  <label>Constraints</label>
                  <button type="button" className="admin-problem-modal__add-btn" onClick={addConstraint}>
                    <FiPlus size={14} /> Thêm
                  </button>
                </div>
                {constraints.map((c, i) => (
                  <div key={i} className="admin-problem-modal__dynamic-item">
                    <input
                      type="text"
                      placeholder="2 <= nums.length <= 10^4"
                      value={c}
                      onChange={(e) => updateConstraint(i, e.target.value)}
                    />
                    {constraints.length > 1 && (
                      <button
                        type="button"
                        className="admin-problem-modal__remove-btn"
                        onClick={() => removeConstraint(i)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB: Test Cases ── */}
          {activeTab === "tests" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field-header" style={{ marginBottom: 12 }}>
                <label>Test Cases ({testCases.length})</label>
                <button type="button" className="admin-problem-modal__add-btn" onClick={addTestCase}>
                  <FiPlus size={14} /> Thêm Test Case
                </button>
              </div>

              {testCases.map((tc, i) => (
                <div key={i} className="admin-problem-modal__test-case">
                  <div className="admin-problem-modal__test-case-header">
                    <span className="admin-problem-modal__test-case-label">
                      Test #{i + 1}
                    </span>
                    <div className="admin-problem-modal__test-case-actions">
                      <button
                        type="button"
                        className={`admin-problem-modal__toggle-btn ${tc.isHidden ? "admin-problem-modal__toggle-btn--hidden" : ""}`}
                        onClick={() => updateTestCase(i, "isHidden", !tc.isHidden)}
                        title={tc.isHidden ? "Hidden (chỉ dùng khi Submit)" : "Visible (hiển thị cho user)"}
                      >
                        {tc.isHidden ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                        {tc.isHidden ? "Hidden" : "Visible"}
                      </button>
                      {testCases.length > 1 && (
                        <button
                          type="button"
                          className="admin-problem-modal__remove-btn"
                          onClick={() => removeTestCase(i)}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="admin-problem-modal__test-case-fields">
                    <div className="admin-problem-modal__field">
                      <label>Input</label>
                      <textarea
                        value={tc.input}
                        onChange={(e) => updateTestCase(i, "input", e.target.value)}
                        placeholder="2\n3 7"
                        rows={3}
                      />
                    </div>
                    <div className="admin-problem-modal__field">
                      <label>Expected Output</label>
                      <textarea
                        value={tc.expectedOutput}
                        onChange={(e) => updateTestCase(i, "expectedOutput", e.target.value)}
                        placeholder="[0,1]"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── TAB: Boilerplate Code ── */}
          {activeTab === "code" && (
            <div className="admin-problem-modal__section">
              <div className="admin-problem-modal__field">
                <label>Boilerplate Code (JSON)</label>
                <p className="admin-problem-modal__hint">
                  Format: {`{"python": {"label":"Python 3", "filename":"solution.py", "monacoLanguage":"python", "code":"...", "solutionCode":"...", "ioCode":"..."}, ...}`}
                </p>
                <textarea
                  value={languagesJson}
                  onChange={(e) => setLanguagesJson(e.target.value)}
                  rows={16}
                  className="admin-problem-modal__code-editor"
                  spellCheck={false}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="admin-problem-modal__footer">
          <button
            className="admin-problem-modal__btn admin-problem-modal__btn--cancel"
            onClick={onClose}
            disabled={isSaving}
          >
            Hủy
          </button>
          <button
            className="admin-problem-modal__btn admin-problem-modal__btn--save"
            onClick={handleSubmit}
            disabled={isSaving || !code.trim() || !title.trim() || !category.trim() || !description.trim()}
          >
            {isSaving ? (
              <>
                <div className="admin-users__btn-spinner" />
                Đang lưu...
              </>
            ) : (
              <>
                <FiSave size={14} />
                {isEdit ? "Cập nhật" : "Tạo mới"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
