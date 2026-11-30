export type SeniorityLevel = "FRESHER" | "JUNIOR" | "MID" | "SENIOR" | "LEAD";

/** Optional diagnostics reported by the server for this interview's actual model/memory. */
export interface InterviewMemoryStatus {
  provider?: string;
  model?: string;
  status?: string;
  status_description?: string;
  compression_active?: boolean;
  recent_turns_retained?: number;
  turn_count?: number;
}

export interface StartInterviewSessionPayload {
  interviewMode?: "chat" | "voice";
  startRequestId?: string;
  durationMinutes?: number;
  language?: "vi" | "en";
  strictMode?: boolean;
  focusAreas?: string[];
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
  clientTurnId: string;
}

export interface StreamTurnMessageItem {
  sender: string;
  content: string;
}

export interface StreamTurnPayload {
  sessionId: string;
  clientTurnId: string;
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
  clientTurnId?: string;
  deliveryStatus?: "COMPLETE" | "PENDING" | "INTERRUPTED" | "UNKNOWN";
  phase?: "normal" | "last_question" | "wrap_up" | "timeout";
}

export interface InterviewSessionDetailResponse {
  interviewMode?: "chat" | "voice";
  sessionId: string;
  retryOfSessionId?: string | null;
  userId: number;
  durationMinutes: number;
  deadline: string;
  language: "vi" | "en";
  strictMode: boolean;
  lastQuestionAsked: boolean;
  jobDescription?: string;
  pendingTurnId?: string | null;
  personaCode: string;
  personaName: string;
  targetRole: string;
  seniorityLevel: string;
  status: string;
  startedAt: string;
  endedAt?: string | null;
  messages: SessionMessageResponse[];
}

export interface InterviewAttempt extends Omit<InterviewSessionDetailResponse, "messages" | "userId" | "deadline" | "lastQuestionAsked" | "personaCode"> {
  overallScore: number | null;
}
export interface InterviewAttemptPage {
  content: InterviewAttempt[];
  totalElements: number;
  totalPages: number;
}

export interface InterviewAttemptGroup {
  original: InterviewAttempt;
  retries: InterviewAttempt[];
  lastPracticedAt: string | null;
}
export interface InterviewAttemptGroupPage {
  content: InterviewAttemptGroup[];
  totalElements: number;
  totalPages: number;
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
  integrityReportJson?: string;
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
