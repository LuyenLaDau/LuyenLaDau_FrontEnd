/**
 * Custom Monaco Editor theme — academic cream aesthetic.
 * Kept as a constant so it's not re-created on every render.
 */
export const ACADEMIC_CREAM_THEME = {
  base: "vs" as const,
  inherit: true,
  rules: [
    { token: "comment", foreground: "747876", fontStyle: "italic" },
    { token: "keyword", foreground: "805600", fontStyle: "bold" },
    { token: "string", foreground: "2E7D32" },
    { token: "number", foreground: "C98A2E" },
    { token: "type", foreground: "0a2812", fontStyle: "bold" },
    { token: "identifier", foreground: "1C1C1C" },
  ],
  colors: {
    "editor.background": "#fcf9f7",
    "editor.foreground": "#1c1b1b",
    "editorLineNumber.foreground": "#747876",
    "editorLineNumber.activeForeground": "#1c1b1b",
    "editor.lineHighlightBackground": "#f0edec",
    "editorCursor.foreground": "#1c1b1b",
    "editor.selectionBackground": "#ffddb0",
    "editorWidget.background": "#f0edec",
    "editorWidget.border": "#747876",
  },
};

export const THEME_NAME = "academic-cream";

/** Frontend language key → backend SupportedLanguage name */
export const LANGUAGE_MAP: Record<string, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
  cpp: "cpp",
  go: "go",
};

/** Default Monaco editor options */
export const EDITOR_OPTIONS = {
  fontSize: 14,
  lineHeight: 21,
  automaticLayout: true,
  fontFamily: "JetBrains Mono, monospace",
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  lineNumbers: "on" as const,
  renderLineHighlight: "all" as const,
  padding: { top: 12, bottom: 12 },
  tabSize: 4,
  smoothScrolling: true,
};
