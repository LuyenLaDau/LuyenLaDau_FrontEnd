import type { QuestionStudyStatus } from "../../types/questionBank.types";

export const studyLabels: Record<QuestionStudyStatus, string> = {
  TO_REVIEW: "Muốn ôn tập", REVIEWING: "Đang ôn tập", MASTERED: "Đã nắm vững",
};
