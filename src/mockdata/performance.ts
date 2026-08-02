/**
 * Performance analytics mock data
 */

export interface WeeklyData {
  week: string;
  sessions: number;
  avgScore: number;
}

export interface SkillProgress {
  name: string;
  current: number;
  previous: number;
  maxScore: number;
}

export interface RecentSession {
  id: string;
  date: string;
  type: string;
  persona: string;
  score: number;
  maxScore: number;
  duration: string;
  status: "improved" | "stable" | "declined";
}

export const performanceData = {
  overview: {
    totalSessions: 85,
    totalHours: 42.5,
    avgScore: 7.9,
    improvement: 23,
    currentStreak: 7,
    bestStreak: 12,
  },

  weeklyProgress: [
    { week: "W1", sessions: 5, avgScore: 6.2 },
    { week: "W2", sessions: 8, avgScore: 6.8 },
    { week: "W3", sessions: 6, avgScore: 7.1 },
    { week: "W4", sessions: 10, avgScore: 7.5 },
    { week: "W5", sessions: 7, avgScore: 7.3 },
    { week: "W6", sessions: 12, avgScore: 7.9 },
    { week: "W7", sessions: 9, avgScore: 8.2 },
    { week: "W8", sessions: 11, avgScore: 7.8 },
  ] as WeeklyData[],

  skillProgress: [
    { name: "Algorithms & DSA", current: 78, previous: 62, maxScore: 100 },
    { name: "System Design", current: 65, previous: 50, maxScore: 100 },
    { name: "Behavioral", current: 85, previous: 75, maxScore: 100 },
    { name: "SQL & Databases", current: 72, previous: 60, maxScore: 100 },
    { name: "Communication", current: 80, previous: 70, maxScore: 100 },
    { name: "Problem Solving", current: 74, previous: 58, maxScore: 100 },
  ] as SkillProgress[],

  recentSessions: [
    { id: "S-042", date: "18 OCT", type: "Technical", persona: "Strict Tech Lead", score: 8.2, maxScore: 10, duration: "45m", status: "improved" as const },
    { id: "S-041", date: "17 OCT", type: "Behavioral", persona: "Friendly HR", score: 8.8, maxScore: 10, duration: "32m", status: "improved" as const },
    { id: "S-040", date: "16 OCT", type: "System Design", persona: "Senior Engineer", score: 7.1, maxScore: 10, duration: "55m", status: "stable" as const },
    { id: "S-039", date: "15 OCT", type: "Technical", persona: "Strict Tech Lead", score: 7.5, maxScore: 10, duration: "48m", status: "declined" as const },
    { id: "S-038", date: "14 OCT", type: "SQL", persona: "Senior Engineer", score: 6.8, maxScore: 10, duration: "38m", status: "stable" as const },
    { id: "S-037", date: "13 OCT", type: "Behavioral", persona: "Friendly HR", score: 9.0, maxScore: 10, duration: "28m", status: "improved" as const },
  ] as RecentSession[],

  insights: [
    "Kỹ năng Behavioral đã cải thiện đáng kể (+13%) — tiếp tục duy trì.",
    "System Design cần thêm luyện tập — tập trung vào scalability patterns.",
    "Điểm trung bình tuần qua tăng 0.3 so với tuần trước. Xu hướng tốt!",
    "Nên duy trì ít nhất 3 phiên/tuần để giữ momentum.",
  ],
};
