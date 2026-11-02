import type { CreateAdminQuestionRequest } from "../types/admin.types";

export function parseQuestionImport(text: string): CreateAdminQuestionRequest[] {
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { throw new Error("Định dạng JSON không hợp lệ"); }
  const items: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  if (!items.length || items.length > 100) throw new Error("Mỗi lần import cần từ 1 đến 100 câu hỏi");
  const seen = new Set<string>();
  return items.map((item, index) => {
    const fail = (message: string): never => { throw new Error(`Mục thứ ${index + 1}: ${message}`); };
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("cần là một đối tượng câu hỏi");
    const row = item as Record<string, unknown>;
    const field = (name: string, max?: number, fallback?: string): string => {
      const value = row[name] === undefined ? fallback : row[name];
      if (typeof value !== "string" || !value.trim()) return fail(`trường "${name}" cần là chuỗi không rỗng`);
      if (max && value.length > max) return fail(`trường "${name}" tối đa ${max} ký tự`);
      return value.trim();
    };
    const tags = (value: unknown, name: string): string[] => {
      if (value === undefined || value === null) return [];
      if (!Array.isArray(value) || value.some(tag => typeof tag !== "string" || !tag.trim())) {
        return fail(`trường "${name}" cần là mảng các chuỗi không rỗng`);
      }
      return (value as string[]).map(tag => tag.trim());
    };
    if (row.domain !== undefined && row.domain !== null && (typeof row.domain !== "string" || row.domain.length > 100)) {
      return fail('trường "domain" cần là chuỗi tối đa 100 ký tự');
    }
    const question = field("question", 12000);
    const normalized = question.replace(/\s+/g, " ").toLowerCase();
    if (seen.has(normalized)) return fail("câu hỏi bị trùng với một mục trước đó");
    seen.add(normalized);
    return {
      category: field("category", 100, "General Tech"),
      level: field("level", 30, "Junior"),
      domain: typeof row.domain === "string" ? row.domain.trim() : undefined,
      question, answer: field("answer", 50000),
      targetRoles: tags(row.targetRoles ?? row.target_roles, "targetRoles"),
      skills: tags(row.skills, "skills"),
    };
  });
}
