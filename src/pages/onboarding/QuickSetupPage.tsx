import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "../../components";
import { FiFileText } from "react-icons/fi";

const roles = [
  "Frontend Engineer",
  "Backend Engineer",
  "Fullstack Engineer",
  "DevOps Engineer",
  "Data Engineer",
  "Mobile Developer",
  "QA Engineer",
];

const levels = [
  { label: "Junior (0-2 YOE)", value: "junior" },
  { label: "Mid-Level (3-5 YOE)", value: "mid" },
  { label: "Senior (5+ YOE)", value: "senior" },
];

const languages = [
  { label: "Vietnamese", value: "vi" },
  { label: "English", value: "en" },
];

/**
 * QuickSetupPage - Configure Examination Parameters (Onboarding Step 3/3)
 */
export default function QuickSetupPage() {
  const [selectedRole, setSelectedRole] = useState("Frontend Engineer");
  const [selectedLevel, setSelectedLevel] = useState("mid");
  const [selectedLang, setSelectedLang] = useState("vi");
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleStart = () => {
    const cvMarkdown = (location.state as { cvMarkdown?: string } | null)?.cvMarkdown;
    navigate("/interviews", { state: { targetRole: selectedRole,
      seniorityLevel: selectedLevel === "mid" ? "Mid" : selectedLevel === "senior" ? "Senior" : "Junior",
      language: selectedLang, cvMarkdown } });
  };

  return (
    <div className="quick-setup">
      <div className="quick-setup__card">
        {/* ── Header ── */}
        <div className="quick-setup__header">
          <h1 className="quick-setup__title">Luyện Là Đậu</h1>
          <div className="quick-setup__init">
            <FiFileText size={16} />
            <span className="font-label text-base uppercase tracking-widest">
              Initialization
            </span>
          </div>
        </div>

        {/* ── Step indicator ── */}
        <div className="quick-setup__step">
          <span className="font-label text-base font-semibold uppercase tracking-widest text-secondary">
            Step 3 of 3
          </span>
          <span className="font-label text-base uppercase tracking-widest text-neutral-400">
            Preferences
          </span>
        </div>

        {/* ── Form ── */}
        <h2 className="font-headline text-xl font-bold text-primary mt-6 mb-6">
          Configure Examination Parameters
        </h2>

        {/* Target Role */}
        <div className="quick-setup__field">
          <label className="font-label text-base font-semibold uppercase tracking-widest text-primary">
            Target Role
          </label>
          <div className="relative mt-2">
            <button
              className="quick-setup__select"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              <span className="font-body text-base">{selectedRole}</span>
              <span className="text-neutral-400">▾</span>
            </button>
            {showDropdown && (
              <div className="quick-setup__dropdown">
                {roles.map((role) => (
                  <button
                    key={role}
                    className={`quick-setup__dropdown-item ${role === selectedRole ? "quick-setup__dropdown-item--active" : ""}`}
                    onClick={() => {
                      setSelectedRole(role);
                      setShowDropdown(false);
                    }}
                  >
                    {role}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Candidate Classification */}
        <div className="quick-setup__field mt-6">
          <label className="font-label text-base font-semibold uppercase tracking-widest text-primary">
            Candidate Classification
          </label>
          <div className="flex gap-2 mt-2">
            {levels.map((level) => (
              <button
                key={level.value}
                className={`quick-setup__chip ${selectedLevel === level.value ? "quick-setup__chip--active" : ""}`}
                onClick={() => setSelectedLevel(level.value)}
              >
                {level.label}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Interview Language */}
        <div className="quick-setup__field mt-6">
          <label className="font-label text-base font-semibold uppercase tracking-widest text-primary">
            Primary Interview Language
          </label>
          <div className="flex gap-2 mt-2">
            {languages.map((lang) => (
              <button
                key={lang.value}
                className={`quick-setup__chip ${selectedLang === lang.value ? "quick-setup__chip--active" : ""}`}
                onClick={() => setSelectedLang(lang.value)}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <div className="flex justify-end mt-8">
          <Button
            id="btn-start-session"
            variant="primary"
            size="lg"
            onClick={handleStart}
          >
            Start My First Session →
          </Button>
        </div>
      </div>
    </div>
  );
}
