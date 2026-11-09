/**
 * Question Bank types matching the Spring Boot backend DTOs
 */

export interface QuestionBankItem {
  id: string;
  category: string;
  domain: string;
  targetRoles: string[];
  level: string;
  skills: string[];
  question: string;
  answer: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionBankFilters {
  categories: string[];
  levels: string[];
  domains: string[];
}

export interface QuestionBankPageResponse {
  content: QuestionBankItem[];
  totalElements: number;
  totalPages: number;
  number: number;        // current page (0-based)
  size: number;          // page size
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface CreateQuestionBankRequest {
  category: string;
  domain?: string;
  level: string;
  question: string;
  answer: string;
  targetRoles?: string[];
  skills?: string[];
}

export interface UpdateQuestionBankRequest {
  category?: string;
  domain?: string;
  level?: string;
  question?: string;
  answer?: string;
  targetRoles?: string[];
  skills?: string[];
}

export type QuestionStudyStatus = "TO_REVIEW" | "REVIEWING" | "MASTERED";
export interface SavedQuestion {
  id: string;
  question: QuestionBankItem;
  notes: string;
  studyStatus: QuestionStudyStatus;
  version: number;
  savedAt: string;
  updatedAt: string;
}
export interface SavedQuestionPage {
  content: SavedQuestion[];
  totalElements: number;
  totalPages: number;
}
export interface SavedQuestionSummary {
  total: number;
  toReview: number;
  reviewing: number;
  mastered: number;
}
