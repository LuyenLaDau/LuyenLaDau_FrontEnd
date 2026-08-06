/**
 * Rubrics & CV Rating History Mock Data
 */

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
  verdict: "Cần cải thiện" | "Khá tốt" | "Xuất sắc" | "Requires Revision";
  verdictType: "warning" | "success" | "info" | "error";
  targetRole: string;
  categories: RubricCategoryScore[];
}

export interface CVReviewData {
  id: string;
  refCode: string;
  candidate: {
    name: string;
    email: string;
    phone: string;
    location: string;
  };
  fileName: string;
  scanDate: string;
  totalScore: number;
  maxScore: number;
  verdict: string;
  verdictNote: string;
  summary: {
    text: string;
    annotationText: string;
  };
  experience: Array<{
    title: string;
    company: string;
    period: string;
    bullets: Array<{
      id: string;
      originalText?: string;
      replacementText?: string;
      annotation?: string;
      text?: string;
      highlightedText?: string;
      checkMark?: boolean;
      circleText?: string;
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
  rubrics: RubricCategoryScore[];
  finalVerdictText: string;
}

export const ratingHistoryList: RatingHistoryItem[] = [
  {
    id: "2024-INTERVIEW-01",
    candidateName: "Le Minh",
    fileName: "le_minh_cv_2024.pdf",
    fileSize: "1.2 MB",
    date: "18 OCT 2024",
    totalScore: 72,
    maxScore: 100,
    atsScore: 85,
    verdict: "Requires Revision",
    verdictType: "error",
    targetRole: "Backend Developer",
    categories: [
      { name: "Nội dung", score: 12, maxScore: 20, feedback: "Mô tả còn mơ hồ. Cần dùng động từ hành động cụ thể hơn." },
      { name: "Tương thích ATS", score: 18, maxScore: 20, feedback: "Format chuẩn. Dễ phân tích bởi hệ thống ATS." },
      { name: "Trình bày", score: 15, maxScore: 20, feedback: "Bố cục sạch đẹp, khoảng trắng cần cân đối hơn." },
      { name: "Từ khóa", score: 14, maxScore: 20, feedback: "Thiếu một số từ khóa công nghệ hiện đại." },
      { name: "Tác động dữ liệu", score: 13, maxScore: 20, feedback: "Mới chỉ có 1 chỉ số cụ thể. Cần bổ sung số liệu." },
    ],
  },
  {
    id: "2024-INTERVIEW-02",
    candidateName: "Nguyen Tran Anh",
    fileName: "nguyen_anh_frontend_cv.pdf",
    fileSize: "2.4 MB",
    date: "15 OCT 2024",
    totalScore: 88,
    maxScore: 100,
    atsScore: 92,
    verdict: "Khá tốt",
    verdictType: "success",
    targetRole: "Senior Frontend Engineer",
    categories: [
      { name: "Nội dung", score: 18, maxScore: 20, feedback: "Nội dung phong phú, thể hiện rõ kinh nghiệm dự án lớn." },
      { name: "Tương thích ATS", score: 19, maxScore: 20, feedback: "Cấu trúc tiêu chuẩn, không sử dụng bảng phức tạp." },
      { name: "Trình bày", score: 17, maxScore: 20, feedback: "Typography rõ ràng, thứ tự ưu tiên hợp lý." },
      { name: "Từ khóa", score: 18, maxScore: 20, feedback: "Đầy đủ từ khóa React, TypeScript, Next.js, Redux." },
      { name: "Tác động dữ liệu", score: 16, maxScore: 20, feedback: "Số liệu đo lường cụ thể cho từng dự án." },
    ],
  },
  {
    id: "2024-INTERVIEW-03",
    candidateName: "Pham Quoc Huy",
    fileName: "pham_huy_fullstack_2024.pdf",
    fileSize: "1.8 MB",
    date: "10 OCT 2024",
    totalScore: 95,
    maxScore: 100,
    atsScore: 96,
    verdict: "Xuất sắc",
    verdictType: "success",
    targetRole: "Lead Fullstack Engineer",
    categories: [
      { name: "Nội dung", score: 20, maxScore: 20, feedback: "Kinh nghiệm ấn tượng, dẫn dắt đội ngũ 10+ lập trình viên." },
      { name: "Tương thích ATS", score: 19, maxScore: 20, feedback: "Tương thích tuyệt đối với Greenhouse, Lever, Workday." },
      { name: "Trình bày", score: 19, maxScore: 20, feedback: "Thiết kế tối giản chuẩn mực quốc tế." },
      { name: "Từ khóa", score: 19, maxScore: 20, feedback: "Tối ưu từ khóa kiến trúc microservices và AWS Cloud." },
      { name: "Tác động dữ liệu", score: 18, maxScore: 20, feedback: "Rõ ràng hiệu năng tối ưu và tiết kiệm chi phí." },
    ],
  },
];

export const sampleCVReviewData: CVReviewData = {
  id: "2024-INTERVIEW-01",
  refCode: "#2024-INTERVIEW",
  candidate: {
    name: "Le Minh",
    email: "minh.le@email.com",
    phone: "+84 90 123 4567",
    location: "Ho Chi Minh City",
  },
  fileName: "le_minh_cv_2024.pdf",
  scanDate: "18 OCT 2024",
  totalScore: 72,
  maxScore: 100,
  verdict: "Needs Work!",
  verdictNote: "Cần cải thiện nội dung & chỉ số tác động",
  summary: {
    text: "Highly motivated software engineer with 3+ years of experience. Passionate about tech and building scalable web applications. Proven ability to work in agile teams and deliver quality code on time.",
    annotationText: "vague - use active verbs!",
  },
  experience: [
    {
      title: "Backend Developer",
      company: "TechCorp Inc.",
      period: "2021 - Present",
      bullets: [
        {
          id: "b1",
          originalText: "Worked on various tasks",
          replacementText: "Led feature development",
          text: "for the main product dashboard.",
        },
        {
          id: "b2",
          text: "Optimized database queries, ",
          highlightedText: "increased speed by 40%",
          checkMark: true,
          replacementText: "across critical endpoints.",
        },
        {
          id: "b3",
          circleText: "Managed team",
          text: "of junior developers for Q3 deliverables.",
          annotation: "How many people? Be specific.",
        },
      ],
    },
  ],
  projects: [
    {
      title: "E-commerce API Refactor",
      description:
        "Migrated legacy REST architecture to GraphQL, reducing payload size and improving client rendering times. Stack: Node.js, Apollo, PostgreSQL.",
      stack: "Node.js, Apollo, PostgreSQL",
    },
  ],
  education: {
    degree: "B.S. Computer Science",
    school: "HCMC University of Technology",
    period: "2017 - 2021",
  },
  rubrics: [
    {
      name: "Nội dung",
      score: 12,
      maxScore: 20,
      badgeClass: "text-secondary-fixed-dim bg-secondary/10",
      feedback: "Vague descriptions. Needs more action-oriented bullet points outlining specific achievements.",
    },
    {
      name: "Tương thích ATS",
      score: 18,
      maxScore: 20,
      badgeClass: "text-tertiary-fixed-dim bg-tertiary-container",
      feedback: "Standard formatting utilized. Easily parsable by major tracking systems.",
    },
    {
      name: "Trình bày",
      score: 15,
      maxScore: 20,
      badgeClass: "text-on-surface bg-surface-container-highest",
      feedback: "Clean layout, but whitespace could be better balanced in the experience section.",
    },
    {
      name: "Từ khóa",
      score: 14,
      maxScore: 20,
      badgeClass: "text-secondary-fixed-dim bg-secondary/10",
      feedback: "Missing some key modern tech stack terms relevant to target roles.",
    },
    {
      name: "Tác động dữ liệu",
      score: 13,
      maxScore: 20,
      badgeClass: "text-error bg-error-container",
      feedback: "Only one solid metric provided. Need quantifiable results for management claim.",
    },
  ],
  finalVerdictText: "Requires Revision",
};
