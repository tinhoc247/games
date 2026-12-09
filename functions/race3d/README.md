# Chạy đua 3D — chấm điểm phía máy chủ

Phần này **tách biệt** với game hiện tại dùng nhánh `race/`. Không sửa `race.js`, `index.html` hay dữ liệu trò chơi cũ.

## Điều kiện dữ liệu

- `race3d/sessions/<code>`: phiên có `status: "waiting" | "running" | "finished"`; chứa `questions`, `teamNames` và `teams: { "<uid>": "blue" | "red" }`. Client không được gửi đáp án đúng trong `questions`.
- `race3d/privateAnswers/<code>/<questionIndex>`: chỉ máy chủ/giáo viên đáng tin cậy được đọc/ghi; giá trị là chỉ số đáp án đúng (số nguyên bắt đầu từ 0).
- Callable `joinRace3dRoom` xác thực người chơi đã đăng nhập, kiểm tra mã phòng/tên/đội và gán đội ở máy chủ.
- `race3d/answers/<code>/<uid>/<answerId>`: sự kiện do client tạo mới, ví dụ `{ "questionIndex": 0, "choiceIndex": 2 }`.
- `race3d/scores/<code>/<uid>`: chỉ máy chủ ghi; kết quả cá nhân.
- `race3d/teamScores/<code>/<teamId>`: chỉ máy chủ ghi; kết quả đội.
- `race3d/results/<code>/<answerId>`: sự kiện kết quả công khai cho bảng điểm; chỉ máy chủ ghi.

Không đặt đáp án đúng trong `sessions` hoặc bất kỳ nhánh client có thể đọc.

## Cài đặt

1. Thư mục này có `package.json` và `firebase.json` riêng để thử nghiệm theo codebase `race3d`, không đụng vào các file game hiện tại.
2. Cài Firebase CLI và đăng nhập bằng tài khoản có quyền triển khai Functions.
3. Chạy từ thư mục gốc repository: `firebase deploy --config functions/race3d/firebase.json --project minigame-70bef --only functions`.
4. Lệnh trên chỉ triển khai codebase Functions `race3d`; vẫn cần xem lại quyền IAM, chi phí/billing và bảo đảm tài khoản giáo viên dùng đúng email đã cấu hình.
5. Nếu dự án đang có Cloud Functions được cấu hình theo cách khác, hãy kiểm tra danh sách codebase trước khi triển khai; không ghi đè cấu hình triển khai đang dùng.

## Bảo mật và giới hạn cần hoàn thiện trước khi dùng thật

- Chỉ tài khoản giáo viên được phép tạo phiên, nạp câu hỏi và đáp án riêng; cần xác minh quyền giáo viên ở backend.
- Rules phải bắt buộc `auth != null`, chỉ cho phép client tạo answer event mới cho UID của mình, giới hạn kiểu/số trường, và cấm client ghi `scores`, `teamScores`, `results`, `privateAnswers`.
- Cần chống spam bằng giới hạn số lần trả lời/câu, kiểm tra câu hỏi thuộc phiên và thời gian phiên. Nên bổ sung sau khi thống nhất luật “mỗi câu trả lời một lần” hay “sai được trả lời lại”.
- Trigger hiện cộng 100 điểm cho câu đúng và đếm mọi sự kiện hợp lệ là một lần trả lời. Nếu muốn sai được làm lại nhưng chỉ tính đúng lần đầu, hãy dùng chính sách đó trong cả client lẫn backend.
- Đây là module backend, chưa phải bằng chứng game đã kết nối hoặc đã triển khai lên Firebase. Không thay đổi Rules đang chạy bằng cách dán đè toàn bộ file.
