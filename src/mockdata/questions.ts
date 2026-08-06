/**
 * Question bank mock data — academic transcript style
 */

export type QuestionCategory = "All" | "Behavioral" | "Technical" | "System Design" | "SQL";
export type QuestionStatus = "cần ôn" | "sắp tới" | "đã thuộc";

export interface Question {
  id: string;
  category: QuestionCategory;
  level: string;
  title: string;
  learnedDate?: string;
  dueDate?: string;
  status: QuestionStatus;
  transcriptSnippet?: string;
  confidence?: number;
  attempts?: number;
}

export const questions: Question[] = [
  {
    id: "Q-001",
    category: "Technical",
    level: "LVL 2",
    title: "Giải thích cơ chế Event Loop trong JavaScript? Nó hoạt động như thế nào với Call Stack và Callback Queue?",
    learnedDate: "18 OCT 24",
    dueDate: "14 OCT",
    status: "cần ôn",
    confidence: 45,
    attempts: 3,
  },
  {
    id: "Q-002",
    category: "Behavioral",
    level: "MED",
    title: "Kể về một lần bạn phải đối mặt với một deadline cực kỳ gấp rút và cách bạn xử lý nó.",
    learnedDate: "05 OCT 24",
    dueDate: "TODAY",
    status: "cần ôn",
    confidence: 60,
    attempts: 2,
  },
  {
    id: "Q-003",
    category: "System Design",
    level: "HARD",
    title: "Thiết kế hệ thống Rate Limiter phân tán.",
    status: "cần ôn",
    confidence: 30,
    attempts: 1,
    transcriptSnippet:
      '"Cần đề cập đến các thuật toán: Token Bucket, Leaky Bucket. Đối với phân tán, sử dụng Redis + Lua Scripting để đảm bảo tính atomicity."',
  },
  {
    id: "Q-004",
    category: "SQL",
    level: "LVL 1",
    title: "Sự khác biệt giữa INNER JOIN và LEFT JOIN? Cho ví dụ cụ thể.",
    learnedDate: "12 OCT 24",
    dueDate: "14 OCT",
    status: "cần ôn",
    confidence: 55,
    attempts: 4,
    
  },
  {
    id: "Q-005",
    category: "Technical",
    level: "LVL 3",
    title: "So sánh Virtual DOM và Real DOM. Tại sao React sử dụng Virtual DOM?",
    status: "cần ôn",
    confidence: 40,
    attempts: 2,
    transcriptSnippet:
      '"Reconciliation algorithm, diffing strategy, batch updates — cần giải thích rõ từng bước."',
  },
  {
    id: "Q-006",
    category: "Behavioral",
    level: "LVL 1",
    title: "Điểm mạnh và điểm yếu lớn nhất của bạn là gì?",
    status: "đã thuộc",
    confidence: 95,
    attempts: 6,
    learnedDate: "10 OCT 24",
  },
  {
    id: "Q-007",
    category: "Technical",
    level: "LVL 2",
    title: "RESTful API là gì? Các HTTP methods phổ biến và khi nào dùng?",
    status: "đã thuộc",
    confidence: 90,
    attempts: 5,
    learnedDate: "08 OCT 24",
  },
  {
    id: "Q-008",
    category: "Technical",
    level: "LVL 3",
    title: "So sánh SQL và NoSQL. Khi nào nên dùng loại nào?",
    learnedDate: "20 OCT 24",
    dueDate: "25 OCT",
    status: "sắp tới",
    confidence: 70,
    attempts: 3,
  },
  {
    id: "Q-009",
    category: "System Design",
    level: "MED",
    title: "Thiết kế URL Shortener như bit.ly. Xử lý scale 100M URLs/tháng.",
    learnedDate: "19 OCT 24",
    dueDate: "23 OCT",
    status: "sắp tới",
    confidence: 65,
    attempts: 2,
  },
  {
    id: "Q-010",
    category: "SQL",
    level: "LVL 2",
    title: "Window Functions trong SQL: ROW_NUMBER, RANK, DENSE_RANK — khác nhau thế nào?",
    learnedDate: "21 OCT 24",
    dueDate: "28 OCT",
    status: "sắp tới",
    confidence: 50,
    attempts: 1,
  },
  {
    id: "Q-011",
    category: "Behavioral",
    level: "MED",
    title: "Mô tả tình huống bạn phải giải quyết conflict trong team.",
    status: "đã thuộc",
    confidence: 88,
    attempts: 4,
    learnedDate: "05 OCT 24",
  },
  {
    id: "Q-012",
    category: "System Design",
    level: "HARD",
    title: "Thiết kế hệ thống Chat real-time hỗ trợ 10M concurrent users.",
    status: "đã thuộc",
    confidence: 82,
    attempts: 5,
    learnedDate: "15 OCT 24",
  },
];

export const questionStats = {
  totalSaved: 48,
  needReview: 6,
  mastered: 12,
  upcoming: 8,
  avgConfidence: 67,
};
