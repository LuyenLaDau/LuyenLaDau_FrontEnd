export const interviewLevels: Record<string, string> = {
  FRESHER: "Mới bắt đầu", JUNIOR: "Cơ bản", MID: "Trung cấp", SENIOR: "Nâng cao", LEAD: "Trưởng nhóm",
};
export const interviewDate = (value: string) => new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
