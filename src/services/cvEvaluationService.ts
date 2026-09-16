import apiClient from "../api/apiClient";
import type { ApiResponse } from "../types";

export interface RubricCategoryScore {
  name: string;
  score: number;
  maxScore: number;
  badgeClass?: string;
  feedback: string;
}

export interface RatingHistoryItem {
  id: string;
  candidateName: string;
  fileName: string;
  fileSize: string;
  date: string;
  totalScore: number;
  maxScore: number;
  atsScore: number;
  verdict: string;
  verdictType?: "success" | "warning" | "error" | "info";
  targetRole: string;
  categories?: RubricCategoryScore[];
}

export interface CvAnnotation {
  targetBulletId: string;
  targetPhrase: string;
  annotationType: "strikethrough" | "circle" | "wavy_underline" | "checkmark";
  replacementText?: string;
  comment?: string;
}

export interface CvStructuredData {
  candidate: {
    name: string;
    email: string;
    phone: string;
    location: string;
  };
  summary_text?: string;
  experience: Array<{
    title: string;
    company: string;
    period: string;
    bullets: Array<{
      id: string;
      text: string;
    }>;
  }>;
  projects: Array<{
    title: string;
    description: string;
    stack: string;
  }>;
  education: {
    degree: string;
    school: string;
    period: string;
  };
  extracted_skills?: string[];
}

export interface CvEvaluationDetailResponse {
  id: string;
  fileName: string;
  candidateName: string;
  targetRole: string;
  jobDescription?: string;
  totalScore: number;
  hardSkillScore: number;
  experienceScore: number;
  atsScore: number;
  verdict: string;
  verdictNote: string;
  rubrics: RubricCategoryScore[];
  cvStructured: CvStructuredData;
  annotations: CvAnnotation[];
  createdAt: string;
}

export const cvEvaluationService = {
  /**
   * Upload and evaluate CV against target role and optional JD text.
   */
  async rateCv(
    file: File,
    targetRole: string = "Software Engineer",
    jobDescription: string = ""
  ): Promise<CvEvaluationDetailResponse> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_role", targetRole);
    if (jobDescription) {
      formData.append("job_description", jobDescription);
    }

    const res = await apiClient.post<ApiResponse<CvEvaluationDetailResponse>>(
      "/evaluations/cv/rate",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return res.data.result;
  },

  /**
   * Get user evaluation history.
   */
  async getHistory(): Promise<RatingHistoryItem[]> {
    const res = await apiClient.get<ApiResponse<RatingHistoryItem[]>>(
      "/evaluations/cv/history"
    );
    return res.data.result || [];
  },

  /**
   * Get full evaluation details by ID.
   */
  async getDetail(id: string): Promise<CvEvaluationDetailResponse> {
    const res = await apiClient.get<ApiResponse<CvEvaluationDetailResponse>>(
      `/evaluations/cv/${id}`
    );
    return res.data.result;
  },
};
