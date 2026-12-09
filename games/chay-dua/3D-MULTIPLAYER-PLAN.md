# Kế hoạch tích hợp chạy đua 3D nhiều người

## Trạng thái
Bản `3d-preview.html` là nguyên mẫu chạy cục bộ. Tài liệu này ghi lại cách tích hợp mà không phá vỡ game Chạy đua đang hoạt động. Chưa có thay đổi nào được áp dụng lên Firebase Rules.

## Những gì đã xác nhận trong mã nguồn hiện tại
- Game hiện tại dùng vùng Realtime Database `race/`, xác thực Firebase REST và mã phòng.
- `race/players/<code>/<uid>` đang dùng `pos` làm số câu/bước tiến độ; Rules giới hạn `pos` theo số câu trong phòng. Không nên tái sử dụng `pos` làm tọa độ xe 3D liên tục.
- Luật chơi hiện tại, báo cáo và bảng xếp hạng được xây dựng quanh `pos`, `ok`, `bad`, `fin` và nhật ký câu trả lời. Không thay đổi các trường này để thử nghiệm vật lý 3D.
- Tệp Rules đầy đủ được cung cấp đã có nhánh `race`; chưa có nhánh `race3d`.

## Kiến trúc đề xuất
Tách dữ liệu thử nghiệm sang `race3d/`, không ghi dữ liệu 3D vào phòng `race/` hiện có:

- `race3d/sessions/<code>`: cấu hình phòng, trạng thái, thời điểm bắt đầu/kết thúc, bộ câu hỏi và cấu hình đội. Chỉ tài khoản giáo viên được phép tạo/sửa.
- `race3d/players/<code>/<uid>/state`: trạng thái hiển thị của xe như làn, hướng, vận tốc giới hạn và thời điểm cập nhật. Học sinh chỉ ghi được trạng thái của chính UID mình.
- `race3d/answers/<code>/<uid>/<answerId>`: sự kiện nộp câu trả lời, chỉ được tạo mới trong lúc phòng đang chạy.
- `race3d/scores/<code>/<uid>` và `race3d/teamScores/<code>/<teamId>`: kết quả do máy chủ cập nhật, không cho trình duyệt học sinh ghi.

## Quy tắc bảo mật cần giữ
1. **Không cho client tự ghi điểm.** Realtime Database Rules không thể tự xác minh câu trả lời đúng nếu đáp án được tải xuống trình duyệt. Dùng Cloud Function (hoặc backend tin cậy) để kiểm tra câu trả lời, chống gửi lặp và cập nhật điểm.
2. **Không đồng bộ từng khung hình.** Xe xử lý chuyển động ở trình duyệt; gửi trạng thái giới hạn tần suất (ví dụ khoảng 5 lần/giây) và chỉ gửi các sự kiện quan trọng. Cần đo tải thực tế với 45–50 thiết bị.
3. **Không mở quyền ghi toàn nhánh.** Tránh đặt `.write` ở `race3d` hoặc `race3d/players/<code>`, vì quyền ở nút cha có thể cho phép ghi cả các trường con.
4. **Không sửa Rules đang chạy trực tiếp khi chưa kiểm thử.** Tệp Rules người dùng cung cấp hiện bao gồm nhiều trò chơi khác nhau; thay thế toàn bộ có thể làm hỏng quyền truy cập các trò chơi khác.
5. **Chưa sẵn sàng cho lớp học.** Cần thêm màn hình tạo phòng, mã tham gia, nhóm, đồng bộ thời gian bắt đầu, câu hỏi cuối trận, bảng xếp hạng và kiểm thử nhiều thiết bị trước khi triển khai.

## Trình tự triển khai
1. Hoàn thiện bản đồ dữ liệu và Cloud Function chấm điểm.
2. Thêm nhánh Rules `race3d` sau khi kiểm tra bằng Rules Simulator; giữ nguyên các nhánh hiện tại.
3. Kết nối màn hình giáo viên và học sinh với cùng mã phòng.
4. Kiểm thử hai máy trước, sau đó tăng dần 10 → 25 → 50 máy; theo dõi lỗi quyền, độ trễ và số lần ghi.
5. Chỉ sau khi kiểm thử đạt yêu cầu mới đưa đường dẫn vào dashboard chính.

## Kiểm tra thủ công bản xem trước
Mở `3d-preview.html` bằng trình duyệt có Internet. Nó tải Three.js từ CDN. Bản này chưa đọc/ghi Firebase, chưa có đồng bộ nhiều người và kết quả chỉ nằm trong phiên trình duyệt.
