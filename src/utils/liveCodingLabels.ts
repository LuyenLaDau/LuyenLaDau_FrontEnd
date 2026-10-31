const categories: Record<string, string> = {
  ALL: "Tất cả", Array: "Mảng", String: "Chuỗi", Math: "Toán học",
  "Dynamic Programming": "Quy hoạch động", "Hash Table": "Bảng băm",
  "Linked List": "Danh sách liên kết", Stack: "Ngăn xếp", Queue: "Hàng đợi",
  Tree: "Cây", Graph: "Đồ thị", Sorting: "Sắp xếp", Searching: "Tìm kiếm",
  "Binary Search": "Tìm kiếm nhị phân", "Two Pointers": "Hai con trỏ",
  "Sliding Window": "Cửa sổ trượt", Greedy: "Tham lam", Backtracking: "Quay lui",
};
const difficulties: Record<string, string> = { ALL: "Tất cả", EASY: "Dễ", MEDIUM: "Trung bình", HARD: "Khó" };
const verdicts: Record<string, string> = {
  ACCEPTED: "Đạt", WRONG_ANSWER: "Sai kết quả", TIME_LIMIT_EXCEEDED: "Quá thời gian",
  RUNTIME_ERROR: "Lỗi khi chạy", COMPILE_ERROR: "Lỗi biên dịch", SYSTEM_ERROR: "Lỗi hệ thống",
  PENDING: "Đang chờ", QUEUED: "Đang chờ", RUNNING: "Đang chạy", PROCESSING: "Đang xử lý",
  COMPLETED: "Đã hoàn tất", CANCELLED: "Đã hủy",
};
export const getCategoryLabel = (value: string) => categories[value] || value;
export const getDifficultyLabel = (value: string) => difficulties[value] || value;
export const getVerdictLabel = (value?: string | null) => value ? verdicts[value] || value : "Đang chờ";
