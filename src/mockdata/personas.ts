import strictLeaderImg from "../assets/Strict-leader.png";
import friendlyHrImg from "../assets/Friendly-HR.png";
import seniorEngineerImg from "../assets/Senior-Engineer.png";
import productManagerImg from "../assets/Product-manager.png";

/**
 * Interviewer personas mock data — expanded with stats
 */

export interface Persona {
  id: string;
  name: string;
  role: string;
  difficulty: "HIGH" | "MED" | "LOW";
  tags: string[];
  description: string;
  avatar: string;
  sessionsCompleted: number;
  avgScore: number;
  focusAreas: string[];
}

export const personas: Persona[] = [
  {
    id: "TL-993",
    name: "Strict Tech Lead",
    role: "Technical Interviewer",
    difficulty: "HIGH",
    tags: ["TECHNICAL", "ALGORITHMS", "DSA"],
    description:
      "Tập trung vào độ phức tạp thuật toán, edge cases, code correctness. Phong cách nghiêm túc, đánh giá khắt khe — giống phỏng vấn tại Google, Meta.",
    avatar: strictLeaderImg,
    sessionsCompleted: 24,
    avgScore: 7.2,
    focusAreas: ["Big-O Analysis", "Data Structures", "Problem Solving"],
  },
  {
    id: "HR-204",
    name: "Friendly HR",
    role: "Behavioral Interviewer",
    difficulty: "LOW",
    tags: ["BEHAVIORAL", "CULTURE FIT", "STAR"],
    description:
      'Ưu tiên culture fit, conflict resolution và teamwork. Câu hỏi dạng "Tell me about a time when..." Phù hợp cho fresher lần đầu phỏng vấn.',
    avatar: friendlyHrImg,
    sessionsCompleted: 18,
    avgScore: 8.5,
    focusAreas: ["Leadership", "Teamwork", "Communication"],
  },
  {
    id: "SE-512",
    name: "Senior Engineer",
    role: "System Design Interviewer",
    difficulty: "MED",
    tags: ["SYSTEM DESIGN", "ARCHITECTURE", "TRADE-OFFS"],
    description:
      "Đánh giá cân bằng lý thuyết & thực hành. Thảo luận về trade-offs, scalability, và kinh nghiệm thực tế — phong cách như phỏng vấn tại Shopee, VNG.",
    avatar: seniorEngineerImg,
    sessionsCompleted: 31,
    avgScore: 7.8,
    focusAreas: ["Scalability", "Databases", "Microservices"],
  },
  {
    id: "PM-881",
    name: "Product Manager",
    role: "Product Sense Interviewer",
    difficulty: "MED",
    tags: ["PRODUCT SENSE", "STRATEGY", "UX"],
    description:
      "Đánh giá product intuition, user empathy, và prioritization. Thiết kế features cho người dùng cụ thể — phong cách như Meta, Grab.",
    avatar: productManagerImg,
    sessionsCompleted: 12,
    avgScore: 8.1,
    focusAreas: ["User Research", "Metrics", "Prioritization"],
  },
];

export const difficultyColors: Record<string, string> = {
  HIGH: "#C0392B",
  MED: "#C98A2E",
  LOW: "#46884F",
};

export const interviewStats = {
  totalSessions: 85,
  avgScore: 7.9,
  personas: 4,
  bestStreak: 12,
};
