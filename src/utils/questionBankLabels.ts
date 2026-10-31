const categories: Record<string, string> = {
  All: "Tất cả", Technical: "Kỹ thuật", Behavioral: "Hành vi và tình huống",
  "DevOps, Cloud & Security": "DevOps, đám mây và bảo mật",
  "Backend & System Design": "Máy chủ và thiết kế hệ thống",
  "Frontend & Mobile": "Giao diện và ứng dụng di động",
  "Data & AI/ML": "Dữ liệu và trí tuệ nhân tạo",
  "General Tech": "Kỹ thuật tổng hợp", "System Design": "Thiết kế hệ thống",
};
const levels: Record<string, string> = {
  All: "Tất cả cấp độ", Intern: "Thực tập", Fresher: "Mới tốt nghiệp",
  Junior: "Cơ bản", Mid: "Trung cấp", Middle: "Trung cấp", Senior: "Nâng cao",
  Lead: "Trưởng nhóm", Expert: "Chuyên gia", Beginner: "Cơ bản", Intermediate: "Trung cấp", Advanced: "Nâng cao",
};
const roles: Record<string, string> = {
  "Software Engineer": "Kỹ sư phần mềm", "Software Developer": "Lập trình viên phần mềm",
  "Backend Engineer": "Kỹ sư máy chủ", "Backend Developer": "Lập trình viên máy chủ",
  "Frontend Engineer": "Kỹ sư giao diện", "Frontend Developer": "Lập trình viên giao diện",
  "Full Stack Developer": "Lập trình viên giao diện và máy chủ",
  "Full Stack Engineer": "Kỹ sư giao diện và máy chủ", "Database Administrator": "Quản trị cơ sở dữ liệu",
  "Data Engineer": "Kỹ sư dữ liệu", "Data Scientist": "Nhà khoa học dữ liệu", "Data Analyst": "Chuyên viên phân tích dữ liệu",
  "ML Engineer": "Kỹ sư học máy", "AI Engineer": "Kỹ sư trí tuệ nhân tạo",
  "Security Engineer": "Kỹ sư bảo mật", "System Architect": "Kiến trúc sư hệ thống",
  "DevOps Engineer": "Kỹ sư DevOps", "Cloud Engineer": "Kỹ sư điện toán đám mây",
  "Platform Engineer": "Kỹ sư nền tảng", SRE: "Kỹ sư độ tin cậy hệ thống",
  "Project Manager": "Quản lý dự án", "Product Manager": "Quản lý sản phẩm",
  "Team Lead": "Trưởng nhóm", "Engineering Manager": "Quản lý kỹ thuật",
  "Mobile Developer": "Lập trình viên ứng dụng di động", "QA Engineer": "Kỹ sư đảm bảo chất lượng",
};
const domains: Record<string, string> = {
  "General Tech": "Kỹ thuật tổng hợp", "General Technology": "Công nghệ tổng hợp",
  Finance: "Tài chính", Banking: "Ngân hàng", Fintech: "Công nghệ tài chính",
  Healthcare: "Y tế", Education: "Giáo dục", "E-commerce": "Thương mại điện tử",
};
export const getQuestionCategoryLabel = (value: string) => categories[value] || value;
export const getQuestionLevelLabel = (value: string) => levels[value] || value;
export const getQuestionRoleLabel = (value: string) => roles[value] || value;
export const getQuestionDomainLabel = (value: string) => domains[value] || value;
