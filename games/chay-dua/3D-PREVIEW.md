# Bản xem trước chạy đua 3D

Mở `3d-preview.html` bằng trình duyệt có Internet. Trang tải Three.js từ jsDelivr nên cần kết nối mạng.

## Điều khiển
- W hoặc ↑: tăng tốc
- S hoặc ↓: phanh
- A/D hoặc ←/→: chuyển hướng
- Space: nitro
- Điện thoại: dùng các nút cảm ứng phía dưới màn hình

## Nội dung hiện có
- Góc nhìn 3D phía sau xe, đường đua, cây và chướng ngại vật
- Câu hỏi kiến thức khi va chạm chướng ngại vật
- Điểm, nitro, tốc độ và bộ đếm 10 phút
- Màn hình tổng kết cục bộ

## Giới hạn quan trọng
Đây là **bản xem trước độc lập**, chưa thay thế `index.html` hoặc `race.js`. Chưa kết nối Firebase, chưa có mã phòng, chưa đồng bộ 45–50 học sinh, chưa có bảng xếp hạng nhóm/cá nhân dùng chung và chưa ghi báo cáo CSV. Điểm và thời gian chỉ tồn tại trong phiên trình duyệt hiện tại.

Không đưa bản này vào sử dụng kiểm tra chính thức cho đến khi tích hợp xác thực, đồng bộ trạng thái và chấm điểm phía máy chủ, đồng thời thử tải thực tế trên thiết bị học sinh.


## Bản online nhiều người

Đã có thêm nguyên mẫu online riêng tại [`3d-multiplayer.html`](3d-multiplayer.html), kèm backend trong [`functions/race3d/`](../../functions/race3d/README.md) và Rules mẫu [`RACE3D-RULES-SNIPPET.jsonc`](RACE3D-RULES-SNIPPET.jsonc). Bản này chưa chạy được với lớp học thật cho đến khi triển khai Cloud Functions và gộp Rules mẫu an toàn; chưa kết nối thư viện câu hỏi chung của hub.
