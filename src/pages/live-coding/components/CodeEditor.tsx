import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import { FiGlobe } from "react-icons/fi";
import type { LanguageBoilerplate } from "../../../types";
import {
  ACADEMIC_CREAM_THEME,
  THEME_NAME,
  EDITOR_OPTIONS,
} from "../constants/monacoTheme";

interface CodeEditorProps {
  languages: Record<string, LanguageBoilerplate>;
  selectedLangKey: string;
  activeTab: "solution" | "tests";
  editorValue: string;
  currentLangFilename: string;
  monacoLanguage: string;
  onTabChange: (tab: "solution" | "tests") => void;
  onLanguageChange: (langKey: string) => void;
  onEditorChange: (value: string | undefined) => void;
}

export default function CodeEditor({
  languages,
  selectedLangKey,
  activeTab,
  editorValue,
  currentLangFilename,
  monacoLanguage,
  onTabChange,
  onLanguageChange,
  onEditorChange,
}: CodeEditorProps) {
  const handleEditorWillMount: BeforeMount = (monaco) => {
    monaco.editor.defineTheme(THEME_NAME, ACADEMIC_CREAM_THEME);
  };

  const handleEditorDidMount: OnMount = (_editor, monaco) => {
    monaco.editor.setTheme(THEME_NAME);
  };

  return (
    <>
      {/* Toolbar: tabs + language selector */}
      <div className="live-coding-session__editor-toolbar">
        <div className="live-coding-session__tabs">
          <button
            onClick={() => onTabChange("solution")}
            className={`live-coding-session__tab ${
              activeTab === "solution" ? "live-coding-session__tab--active" : ""
            }`}
          >
            {currentLangFilename}
          </button>
        </div>

        <div className="live-coding-session__lang-selector">
          <FiGlobe size={14} />
          <select
            aria-label="Ngôn ngữ lập trình"
            value={selectedLangKey}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="live-coding-session__lang-select"
          >
            {Object.entries(languages).map(([key, lang]) => (
              <option key={key} value={key}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="live-coding-session__editor-container">
        <Editor
          loading="Đang tải trình soạn thảo..."
          height="100%"
          language={monacoLanguage}
          theme={THEME_NAME}
          value={editorValue}
          onChange={onEditorChange}
          beforeMount={handleEditorWillMount}
          onMount={handleEditorDidMount}
          options={EDITOR_OPTIONS}
        />
      </div>
    </>
  );
}
