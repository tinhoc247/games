# Kế hoạch tích hợp chạy đua 3D nhiều người

## Trạng thái cập nhật
- `3d-preview.html`: nguyên mẫu lái xe cục bộ.
- `3d-multiplayer.html`: nguyên mẫu online riêng, có đăng nhập giáo viên, tạo phòng bằng JSON câu hỏi, học sinh vào mã phòng, đồng bộ trạng thái xe, điểm cá nhân/đội và bộ đếm thời gian.
- `functions/race3d/`: Cloud Functions riêng để tạo phòng, gán đội, điều khiển trạng thái và chấm điểm phía máy chủ.
- `RACE3D-RULES-SNIPPET.jsonc`: nhánh Rules mẫu cần được gộp cẩn thận vào Rules đang chạy.
- **Chưa triển khai lên Firebase và chưa kiểm thử thực tế nhiều thiết bị.** Không có thay đổi nào được áp dụng lên Firebase Rules; game `race/` cũ vẫn được giữ nguyên.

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

## Trình tự triển khai tiếp theo
1. Kiểm tra và triển khai Functions riêng theo `functions/race3d/README.md` (có thể cần gói Firebase Blaze).
2. Gộp nhánh Rules mẫu từ `RACE3D-RULES-SNIPPET.jsonc` vào Rules hiện có; không thay toàn bộ Rules. Chạy Rules Simulator trước khi lưu.
3. Mở `3d-multiplayer.html` trên hai thiết bị, tạo phòng bằng tài khoản giáo viên và cho học sinh tham gia. Bộ câu hỏi hiện nhập bằng JSON; chưa lấy trực tiếp từ thư viện câu hỏi của hub.
4. Sửa lỗi dựa trên kiểm thử 2 thiết bị, rồi thử 10 → 25 → 50 thiết bị; theo dõi lỗi quyền, độ trễ và số lần ghi.
5. Chỉ sau khi thử nghiệm đạt yêu cầu mới nối vào dashboard chính và thay bộ câu hỏi JSON bằng thư viện câu hỏi chung.

## Kiểm tra thủ công bản xem trước
Mở `3d-preview.html` bằng trình duyệt có Internet. Nó tải Three.js từ CDN. Bản này chưa đọc/ghi Firebase, chưa có đồng bộ nhiều người và kết quả chỉ nằm trong phiên trình duyệt.


## Liên kết thử nghiệm mới
- [Mở mã nguồn màn hình online 3D](3d-multiplayer.html)
- [Hướng dẫn triển khai backend](../../functions/race3d/README.md)
- [Rules mẫu riêng cho race3d](RACE3D-RULES-SNIPPET.jsonc)
