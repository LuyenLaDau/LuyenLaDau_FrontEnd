export type SeniorityLevel = "FRESHER" | "JUNIOR" | "MID" | "SENIOR" | "LEAD";

export interface StartInterviewSessionPayload {
  userId?: string;
  personaCode: string;
  targetRole?: string;
  seniorityLevel?: string;
  jobDescription?: string;
  plainTextNotes?: string;
  cvMarkdown?: string;
  cvId?: string | null;
  jdId?: string | null;
}

export interface SubmitTurnPayload {
  candidateAnswer: string;
  personaReply?: string;
}

export interface StreamTurnMessageItem {
  sender: string;
  content: string;
}

export interface StreamTurnPayload {
  sessionId?: string;
  persona: string;
  targetRole: string;
  seniorityLevel: string;
  candidateAnswer: string;
  history: StreamTurnMessageItem[];
  jobDescription?: string;
  contextDocuments?: string[];
  phase?: "normal" | "last_question" | "wrap_up" | "timeout";
  remainingSeconds?: number;
}

export interface SessionMessageResponse {
  id: number | string;
  sender: "PERSONA" | "USER" | "persona" | "user";
  content: string;
  turnIndex: number;
  createdAt: string;
}

export interface InterviewSessionDetailResponse {
  sessionId: string;
  userId: string;
  personaCode: string;
  personaName: string;
  targetRole: string;
  seniorityLevel: string;
  status: string;
  startedAt: string;
  endedAt?: string | null;
  messages: SessionMessageResponse[];
}

export interface RubricItem {
  name: string;
  score: number;
  maxScore: number;
  status?: "good" | "warning" | "error";
  feedback: string;
}

export interface PersonaResponse {
  /** UPPER_SNAKE_CASE code — primary key, used in all API calls */
  code: string;
  name: string;
  description: string;
  /** Display role label e.g. "Technical Interviewer" */
  role: string;
  /** Difficulty level served from DB */
  difficulty: "HIGH" | "MED" | "LOW";
  tags: string[];
  focusAreas: string[];
  /** Public URL path to avatar image e.g. "/avatars/strict-tech-lead.png" */
  avatarUrl: string | null;
}

export interface InterviewFeedbackResponse {
  feedbackId: string;
  sessionId: string;
  overallScore: number;
  overallRating: string;
  technicalScore?: number;
  communicationScore?: number;
  problemSolvingScore?: number;
  systemDesignScore?: number;
  confidenceScore?: number;
  cultureFitScore?: number;
  rubricsJson?: string;
  strengths: string;
  weaknesses: string;
  recommendations: string;
  summaryComment: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result: T;
}