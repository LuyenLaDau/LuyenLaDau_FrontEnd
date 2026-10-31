# Frontend: luồng CV và phỏng vấn

- Tài khoản và bảo mật: `/profile`, `/forgot-password`, `/reset-password`, `/verify-email`. [Cấu hình Gmail, Google và hợp đồng API](../../LuyenLaDau_Backend/docs/ACCOUNT_SECURITY.md). Đăng ký/đặt mật khẩu mới dùng cùng quy tắc 8–64 ký tự và giới hạn byte BCrypt.
- Google trùng email yêu cầu mật khẩu hiện tại trước khi liên kết. Token Google chỉ giữ trong state của form xác nhận, không lưu localStorage/URL. Hủy bỏ form sẽ xoá token/mật khẩu đang nhập.
- AuthProvider chỉ nhận kết quả đăng nhập còn hiệu lực; response cũ sau logout không được khôi phục phiên. Thay đổi tài khoản/đăng xuất giữa các tab được đồng bộ qua storage event. Reset/verify đọc token từ fragment; form không dùng lại token của liên kết trước khi mở liên kết mới.

- `VITE_API_URL` trỏ tới Spring Boot; `VITE_AI_URL` trỏ tới FastAPI để phát giọng nói và camera bằng ticket. Không cấu hình internal service key trong frontend.
- Trang `/try-cv` có form PDF/DOCX, vị trí ứng tuyển và JD; đăng nhập trước khi gửi chấm thật. File và thông tin được lưu tạm trong IndexedDB để quay lại đúng form sau đăng nhập/đăng ký, kể cả tải lại trang. Bản tạm có hiệu lực 30 phút, tối đa 3 bản; bản hết hạn bị xoá khi truy cập hoặc lưu bản mới, bản chấm thành công được xoá ngay. Không hiển thị điểm mẫu hay hạn mức giả.
- CV PDF/DOCX tối đa 10 MB đi qua backend. Bản gốc được giữ riêng theo owner; PDF tải bằng authenticated blob, DOCX hiển thị nội dung đã trích xuất và có nút tải bản gốc. Bản ghi cũ không có tài liệu sẽ hiện thông báo hoặc nội dung trích xuất còn lưu.
- Onboarding giữ nội dung CV và chuyển vai trò/cấp độ/ngôn ngữ sang cấu hình phỏng vấn. Focus, thời lượng và strict mode được gửi lên backend.
- Backend tạo và lưu lời giám khảo. Frontend chỉ gửi câu trả lời cùng `clientTurnId`. SSE `done` xác nhận lời giám khảo đã được lưu; EOF/error có thể retry và không tự tạo kết quả.
- URL phiên và báo cáo có `?id=...`, có thể tải lại. Deadline và trạng thái lấy từ server; phiên completed mở báo cáo đã lưu. Trang báo cáo tải cả transcript và báo cáo camera đã lưu.
- Báo cáo CV có CSS riêng cho nội dung trích xuất và bố cục responsive; nội dung/rubric không bị cắt bởi khung cố định. Báo cáo phỏng vấn có CSS riêng cho transcript, trạng thái lỗi và bố cục mobile. Khi in, ẩn sidebar và nút thao tác.
- Bấm gửi/kết thúc sẽ chờ SpeechRecognition trả phần văn bản cuối. Khả năng nhập giọng nói phụ thuộc browser, quyền micro và dịch vụ nhận dạng của browser. Nếu không hỗ trợ hoặc nhận dạng lỗi, giao diện báo lỗi và cho nhập bằng bàn phím.
- Camera lỗi/gián đoạn không được hiểu thành 100% trung thực. TTS không sẵn sàng thì vẫn đọc được câu hỏi dạng văn bản.
- Dashboard/performance lấy `GET /dashboard/overview`; chưa có dữ liệu thì hiển thị trạng thái trống, không dựng lịch sử hoặc điểm số.
- CSS reset chung nằm trong `@layer base` để không ghi đè margin/padding của Tailwind utilities. Dashboard dùng lại bố cục academic với CSS riêng, các thẻ thống kê và lịch sử vẫn lấy từ API thật.
- Main layout giới hạn theo chiều cao viewport (`100dvh`); nội dung và sidebar cuộn độc lập, không kéo giãn menu theo trang dài. Màn hình thấp vẫn cuộn được tới nút Đăng xuất. Khi đổi trang, nội dung cuộn về đầu; chế độ in mở rộng layout để không cắt báo cáo.
- Sidebar hiển thị logo sẵn có, tên/email tài khoản; thứ tự menu chính: Dashboard → Đánh giá CV → Mock Interview → Live Coding → Ngân hàng câu hỏi. Đã bỏ Support/Archive, Việt hoá nút bắt đầu/đăng xuất và các mục quản trị; NavLink giữ trạng thái active ở cả trang con. Nút bắt đầu trỏ tới `/interviews`.
- Trang đăng nhập dùng tiếng Việt, logo dẫn về trang chủ; bỏ khẩu hiệu, thông tin phiên/phiên bản và liên kết Reset chưa có route. Nút hiện/ẩn mật khẩu có nhãn tiếng Việt và thao tác được bằng bàn phím. Google SDK dùng locale `vi`; phần đăng nhập Google chỉ hiện khi có client ID và SDK đã tải thành công, tránh để khung trống. URL quay lại sau đăng nhập/đăng ký vẫn được giữ.
- Trang đăng ký đồng bộ tiếng Việt/logo về trang chủ; bỏ thông tin phiên bản/trang trí, hiển thị hướng dẫn mật khẩu bằng tiếng Việt, giữ validation và URL quay lại. Khối Google chỉ hiện khi đã cấu hình và SDK sẵn sàng như trang đăng nhập.
- Live Coding và ngân hàng câu hỏi phân trang trên server, mặc định 12 mục, có thể chọn 24/48. Đổi bộ lọc/từ khoá/số mục sẽ về trang đầu; tìm kiếm debounce 400ms. Yêu cầu cũ được huỷ và không ghi đè kết quả mới; lỗi hiển thị nút retry cho đúng trang, trang vượt giới hạn sau khi dữ liệu giảm sẽ về trang cuối hợp lệ. Live Coding sắp xếp theo ID ở backend để thứ tự ổn định giữa các trang.

## Kiểm tra

Lịch sử tại `/interviews/history` lấy `GET /interviews/attempt-groups?page=0&size=12`. Mỗi mục là một phiên gốc cùng toàn bộ các lần luyện lại, kể cả luyện lại từ một lần luyện lại trước đó. Phân trang tính theo nhóm; nhóm có lần luyện gần nhất được xếp trước, các lần trong dropdown đi theo thứ tự cũ đến mới. Điểm, hội thoại, trạng thái, luyện tiếp/luyện lại và kết quả so sánh vẫn thuộc từng session riêng. Cập nhật và khởi động lại backend trước khi dùng frontend mới; không cần thay `.env` hoặc chuyển đổi dữ liệu.

Chạy `npm test`, `npm run lint`, `npm run build`. Test bao gồm refresh token đồng thời/401 đến muộn, EOF/SSE lỗi, chunk audio decode sau khi dừng, nhận dạng micro cuối câu, báo cáo deep link và retry.

Cần kiểm tra thêm trên browser thật với backend/AI/database đã cấu hình: camera, quyền micro, SpeechRecognition, VieNeu và nội dung PDF/DOCX thực tế. Build hiện có cảnh báo bundle lớn; cảnh báo này không làm build thất bại.
