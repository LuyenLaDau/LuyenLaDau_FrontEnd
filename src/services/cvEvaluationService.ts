import apiClient from "../api/apiClient";
import type { ApiResponse } from "../types";

export interface RubricCategoryScore {
  name: string;
  score: number;
  maxScore?: number;
  max_score?: number;
  status?: string;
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
  targetBulletId?: string;
  target_bullet_id?: string;
  targetPhrase?: string;
  target_phrase?: string;
  annotationType?: "strikethrough" | "circle" | "wavy_underline" | "underline" | "checkmark";
  annotation_type?: "strikethrough" | "circle" | "wavy_underline" | "underline" | "checkmark";
  sentiment?: "good" | "bad" | "warning";
  replacementText?: string;
  replacement_text?: string;
  comment?: string;
}

export interface CvProjectItemData {
  title: string;
  description: string;
  stack: string;
  bullets?: Array<{
    id: string;
    text: string;
  }>;
}

export interface CvEducationItemData {
  degree: string;
  school: string;
  period: string;
  details?: string;
}

export interface CvCertificationItemData {
  name: string;
  issuer?: string;
  period?: string;
}

export interface CvStructuredData {
  candidate: {
    name: string;
    email: string;
    phone: string;
    location: string;
  };
  summary_text?: string;
  skills?: string[];
  skills_categories?: Record<string, string[]>;
  extracted_skills?: string[];
  experience: Array<{
    title: string;
    company: string;
    period: string;
    bullets: Array<{
      id: string;
      text: string;
    }>;
  }>;
  projects: CvProjectItemData[];
  education: CvEducationItemData;
  education_list?: CvEducationItemData[];
  certifications?: CvCertificationItemData[];
}

export interface CvPresignUploadResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  uploadUrl: string;
  configured: boolean;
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
  fileUrl?: string;
  createdAt: string;
}

export const cvEvaluationService = {
  /**
   * Get direct upload parameters from backend.
   */
  async getPresignUpload(): Promise<CvPresignUploadResponse> {
    const res = await apiClient.get<ApiResponse<CvPresignUploadResponse>>(
      "/evaluations/cv/presign-upload"
    );
    return res.data.result;
  },

  /**
   * Upload and evaluate CV against target role and optional JD text.
   */
  async rateCv(
    file: File,
    targetRole: string = "Software Engineer",
    jobDescription: string = "",
    requestId?: string
  ): Promise<CvEvaluationDetailResponse> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_role", targetRole);
    if (jobDescription) {
      formData.append("job_description", jobDescription);
    }
    if (requestId) {
      formData.append("request_id", requestId);
    }

    const res = await apiClient.post<ApiResponse<CvEvaluationDetailResponse>>(
      "/evaluations/cv/rate",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 330000,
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
  async downloadOriginal(id: string): Promise<Blob> {
    return (await apiClient.get<Blob>(`/evaluations/cv/${id}/document`, { responseType: "blob" })).data;
  },
  async getDetail(id: string, signal?: AbortSignal): Promise<CvEvaluationDetailResponse> {
    const res = await apiClient.get<ApiResponse<CvEvaluationDetailResponse>>(
      `/evaluations/cv/${id}`, { signal }
    );
    return res.data.result;
  },
};
