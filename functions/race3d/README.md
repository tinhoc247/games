# Chạy đua 3D — chấm điểm phía máy chủ

Phần này **tách biệt** với game hiện tại dùng nhánh `race/`. Không sửa `race.js`, `index.html` hay dữ liệu trò chơi cũ.

## Điều kiện dữ liệu

- `race3d/sessions/<code>`: phiên có `status: "running"`; có thể chứa `teams: { "<uid>": "<teamId>" }`.
- `race3d/privateAnswers/<code>/<questionIndex>`: chỉ máy chủ/giáo viên đáng tin cậy được đọc/ghi; giá trị là chỉ số đáp án đúng (số nguyên bắt đầu từ 0).
- `race3d/answers/<code>/<uid>/<answerId>`: sự kiện do client tạo mới, ví dụ `{ "questionIndex": 0, "choiceIndex": 2 }`.
- `race3d/scores/<code>/<uid>`: chỉ máy chủ ghi; kết quả cá nhân.
- `race3d/teamScores/<code>/<teamId>`: chỉ máy chủ ghi; kết quả đội.
- `race3d/results/<code>/<answerId>`: sự kiện kết quả công khai cho bảng điểm; chỉ máy chủ ghi.

Không đặt đáp án đúng trong `sessions` hoặc bất kỳ nhánh client có thể đọc.

## Cài đặt

1. Tạo hoặc dùng thư mục Firebase Functions hiện có trong bản triển khai của dự án. Không ghi đè cấu hình Functions hiện có.
2. Cài các gói tương thích với dự án: `firebase-admin`, `firebase-functions`.
3. Gộp export `scoreRace3dAnswer` từ `index.js` vào entry point Functions hiện có, hoặc cấu hình entry point riêng. Không tạo hai dự án Functions độc lập cùng ghi đè `firebase.json`.
4. Triển khai Functions tới dự án `minigame-70bef` sau khi xem lại quyền và billing. Ví dụ nếu đã có Firebase CLI và entry point đã được hợp nhất: `firebase deploy --only functions:scoreRace3dAnswer`.

## Bảo mật và giới hạn cần hoàn thiện trước khi dùng thật

- Chỉ tài khoản giáo viên được phép tạo phiên, nạp câu hỏi và đáp án riêng; cần xác minh quyền giáo viên ở backend.
- Rules phải bắt buộc `auth != null`, chỉ cho phép client tạo answer event mới cho UID của mình, giới hạn kiểu/số trường, và cấm client ghi `scores`, `teamScores`, `results`, `privateAnswers`.
- Cần chống spam bằng giới hạn số lần trả lời/câu, kiểm tra câu hỏi thuộc phiên và thời gian phiên. Nên bổ sung sau khi thống nhất luật “mỗi câu trả lời một lần” hay “sai được trả lời lại”.
- Trigger hiện cộng 100 điểm cho câu đúng và đếm mọi sự kiện hợp lệ là một lần trả lời. Nếu muốn sai được làm lại nhưng chỉ tính đúng lần đầu, hãy dùng chính sách đó trong cả client lẫn backend.
- Đây là module backend, chưa phải bằng chứng game đã kết nối hoặc đã triển khai lên Firebase. Không thay đổi Rules đang chạy bằng cách dán đè toàn bộ file.
