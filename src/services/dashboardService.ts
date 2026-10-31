import apiClient from "../api/apiClient";
import type { ApiResponse } from "../types";

export interface DashboardOverview {
  interviewSessions: number; completedInterviews: number; cvEvaluations: number;
  codeSubmissions: number; acceptedSubmissions: number; interviewMinutes: number;
  averageInterviewScore: number | null; averageCvScore: number | null; activeSessionId: string | null;
  recentSessions: Array<{ sessionId: string; targetRole: string; personaName: string; status: string;
    startedAt: string; score: number | null; durationSeconds: number }>;
  weeklyProgress: Array<{ date: string; sessions: number; averageScore: number | null }>;
  skills: Array<{ name: string; score: number | null }>;
}
export async function getDashboardOverview(signal?: AbortSignal) {
  const { data } = await apiClient.get<ApiResponse<DashboardOverview>>("/dashboard/overview", { signal });
  return data.result;
}
