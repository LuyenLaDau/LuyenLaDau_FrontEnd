import type { AdminProblemLanguageItem } from "../types/admin.types";

const LANGUAGE_KEYS = new Set(["python", "java", "cpp", "javascript", "go"]);

export function parseProblemLanguages(json: string): Record<string, AdminProblemLanguageItem> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("JSON mã nguồn khởi đầu không hợp lệ. Vui lòng kiểm tra cú pháp.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
    throw new Error("Mã nguồn khởi đầu phải là một đối tượng JSON có ít nhất một ngôn ngữ.");
  }
  for (const [key, value] of Object.entries(parsed)) {
    if (!LANGUAGE_KEYS.has(key)) throw new Error(`Ngôn ngữ không được hỗ trợ: ${key}.`);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Cấu hình ${key} phải là một đối tượng JSON.`);
    }
    const item = value as Record<string, unknown>;
    for (const field of ["label", "filename", "monacoLanguage", "code"]) {
      if (typeof item[field] !== "string" || !item[field].trim()) {
        throw new Error(`${key}.${field} phải là chuỗi không rỗng.`);
      }
    }
    if ((item.code as string).length > 65536) throw new Error(`${key}.code vượt quá 65.536 ký tự.`);
    for (const field of ["solutionCode", "ioCode"]) {
      if (item[field] != null && typeof item[field] !== "string") {
        throw new Error(`${key}.${field} phải là chuỗi.`);
      }
    }
  }
  return parsed as Record<string, AdminProblemLanguageItem>;
}
