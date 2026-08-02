/**
 * Dashboard mock data — matches reference design
 */

export const dashboardData = {
  user: {
    id: "USR-2024-KM",
    refNo: "GRD-2024-KM",
    date: "18 OCT 2024",
    stamped: true,
    daysStreak: 7,
    streakLabel: "STREAK",
  },

  activeRoadmap: {
    figRef: "FIG 1.8",
    status: "IN PROGRESS" as const,
    title: "Advanced Graph Algorithms",
    description:
      "Phân tích sâu về Dijkstra, A*, và luồng cực đại trong các bài toán thực tế của Google & Meta. Module 4/12 hoàn thành.",
    progress: 33,
  },

  rubrics: {
    version: "V2.1",
    score: 85,
    maxScore: 100,
    atsScore: 92,
    label: "KỸ NĂNG CHUYÊN MÔN",
    skills: "Strong matching on React, Node.js. Weakness in Cloud Architecture keywords.",
  },

  radarData: {
    labels: ["Coding", "System\nDesign", "Behavioral", "SQL", "Architecture"],
    values: [0.8, 0.5, 0.7, 0.6, 0.4],
  },

  transcriptLogs: [
    {
      id: "REC-09",
      time: "10:45",
      date: "",
      title: "Mock Interview (Technical Round)",
      score: "8.2/10",
      status: "completed" as const,
    },
    {
      id: "REC-08",
      time: "",
      date: "YESTERDAY",
      title: "CV Scoring & Optimization",
      score: "75/100",
      status: "completed" as const,
    },
    {
      id: "REC-07",
      time: "",
      date: "16 OCT",
      title: "System Design: Scalability Principles",
      score: "COMPLETED",
      status: "completed" as const,
    },
    {
      id: "REC-06",
      time: "",
      date: "15 OCT",
      title: "Behavioral: Leadership Principles",
      score: "9.0/10",
      status: "completed" as const,
    },
  ],

  stats: {
    avgLatency: "120ms",
    totalHours: "42.5h",
    lastLogin: "2024-10-18T09:12:00Z",
  },
};

export const cvScoring = {
  totalScore: 72,
  maxScore: 100,
  verdict: "REQUIRES REVISION",
  candidate: {
    name: "LE MINH",
    email: "minh.le@gmail.com",
    phone: "+84 90 123 4567",
    location: "Ho Chi Minh City",
  },
  categories: [
    { name: "Nội Dung", score: 12, maxScore: 20, color: "#C0392B" },
    { name: "Tương Thích ATS", score: 18, maxScore: 20, color: "#C98A2E" },
    { name: "Trình Bày", score: 15, maxScore: 20, color: "#C98A2E" },
    { name: "Từ Khóa", score: 14, maxScore: 20, color: "#C98A2E" },
    { name: "Tác Động Dữ Liệu", score: 13, maxScore: 20, color: "#C0392B" },
  ],
};
