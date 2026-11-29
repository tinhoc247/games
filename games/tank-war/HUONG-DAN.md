# Tank War

Xe tăng nhìn từ trên xuống, dùng chung thư viện câu hỏi của hub. Nhân vật đại diện ngồi trên tháp pháo.

## Cách dùng
1. Dashboard chung → chọn bộ câu hỏi → game **Tank War** → chỉnh cài đặt → **Tạo mã**.
2. **Chế độ**
   - **Nhiều người**: học sinh vào bằng mã, chờ thầy/cô bấm **▶ Bắt đầu** (đếm ngược 3-2-1 đồng bộ). Chơi đơn hoặc chia **N đội** (xếp vòng theo thứ tự vào phòng, không bắn nhầm đồng đội). Hết giờ phòng điều khiển tự kết thúc.
   - **Offline (bài tập về nhà)**: thầy/cô chọn **Mở từ – Đóng lúc**; ngoài khung giờ này học sinh không vào mới được (bạn đã vào trận trước giờ đóng vẫn chơi nốt lượt của mình). Thời gian chơi là của **mỗi lượt từng bạn**. Mã mở trong khung giờ; mỗi bạn chơi một mình đấu với **số xe tăng máy** do thầy/cô chọn. Đồng hồ chạy riêng cho từng bạn từ lúc vào trận (tải lại trang không làm lại giờ). Điểm của từng bạn nằm trong bảng ở phòng điều khiển / CSV.
3. **Xếp hạng**: theo **số lần hạ đối thủ**, hòa thì xét **vàng đang có**. Chế độ chia đội cộng điểm theo cùng thứ tự.

## Quản lý người chơi (kick)
Ở phòng điều khiển có khung **👥 Người tham gia** liệt kê mọi bạn đã vào phòng (theo thứ tự vào). Bấm dấu **✕** cạnh tên để loại bạn đặt tên không phù hợp hoặc gian lận: bạn đó bị đẩy ra ngay (thấy thông báo "bị mời ra khỏi phòng"), bị ghi vào `tank/kicked/<mã>/<uid>` nên không thể vào lại hay ghi dữ liệu nữa. **Cần dán lại Rules** (xem dưới) vì có thêm nhánh `kicked`. Trang xem báo cáo (`rep`) không có nút này.

## Điều khiển & mạng chậm (v1.4)
- Lái: WASD hoặc ←↑↓→ (nhận theo vị trí phím nên vẫn chạy khi bật Unikey/EVKey, bàn phím AZERTY); giữ chuột phải = đi tới con trỏ; điện thoại/máy tính bảng: kéo ngón tay nửa trái để lái, chạm giữ nửa phải để ngắm và bắn.
- Sát thương do máy bị bắn tính: khi nhận sự kiện bắn trễ, máy bay lại đường đạn theo lịch sử vị trí của mình (có bù ~0,4 s độ trễ hiển thị) nên người bắn thấy trúng thì đa số được tính. Mỗi phát có mã id để không bị tính trùng khi mạng buộc gửi lại.
- Mọi yêu cầu mạng có thời hạn chờ và tự thử lại; ghi vị trí chỉ 1 yêu cầu tại một thời điểm; góc màn hình hiện ping (cam >400 ms, đỏ >800 ms).
- Không cần đổi Rules so với v1.3.
- Kiểm thử: `SCEN=move,combat,chase,join,sync,net LAT=300 JIT=200 LOSS=0.03 node tools/loadtest/tank-test.js`

## Giảm giật lắc
Phòng chờ chỉ cập nhật danh sách khi có người vào/ra (không vẽ lại cả khung nữa), bỏ hiệu ứng nảy ở huy hiệu, bảng xếp hạng trong trận có chiều rộng cố định và chỉ vẽ lại khi số liệu đổi.

## Kiểu chiến trường
Khi tạo mã (dashboard, bước 3) thầy/cô chọn **Kiểu chiến trường**: 🗺️ Hỗn hợp (rừng – đồng bằng – đồi núi, như cũ) · 🌲 Rừng rậm · 🏜️ Sa mạc · ❄️ Tuyết nguyên · 🏙️ Thành phố đổ nát (nhà cao tầng chắn đạn, đường phố) · 🎲 Ngẫu nhiên · 🙋 Học sinh tự chọn (chỉ chế độ Offline; chế độ Online dùng chung 1 bản đồ nên tự về Hỗn hợp). Mỗi kiểu có địa hình, vật cản và tốc độ di chuyển riêng. Cả lớp trong cùng một mã luôn thấy cùng một bản đồ. Mã cũ không có lựa chọn này vẫn chơi như Hỗn hợp.

## Hiển thị giáp & vũ khí
- **Trên xe** (cả xe mình và xe đối thủ): giáp cấp 1 = tấm giáp hông · cấp 2 = thêm giáp mũi và khối giáp phản ứng · cấp 3 = thêm viền vàng và vòng giáp tháp pháo. Súng cấp 0 = nòng đơn 75mm · cấp 1 = nòng to 90mm có hãm lửa · cấp 2 = nòng kép 105mm · cấp 3 = nòng kép + bệ tên lửa 120mm (đạn to và đỏ hơn). Vòng xanh quanh xe = số lớp giáp còn lại. Trên đầu xe có nhãn 🛡/🔫 kèm cấp.
- **Bảng "Xe của em"** (góc trái dưới): hình xe hiện tại, tên cấp giáp, tên vũ khí, thanh cấp và mô tả (xuyên mấy lớp giáp). Nút ở xưởng cũng ghi rõ tên cấp kế tiếp.

## Luật chơi
- Xuất hiện ngẫu nhiên trên bản đồ (rừng – đồng bằng – đồi núi, đi chậm hơn ở rừng/đồi). Lái: **WASD/mũi tên**, ngắm bằng **chuột**, **giữ chuột trái** để bắn.
- Bắn trúng đối phương: **+100 vàng**. Bị hạ: trả lời đúng một câu hỏi để hồi sinh ở vị trí ngẫu nhiên (sai thì **bắt buộc làm lại đúng câu đó**, đáp án được xáo lại, cho tới khi đúng mới hồi sinh).
- 4 **xưởng** ở 4 góc (vùng an toàn, không bắn được, không bị bắn). Vào xưởng: **[1] nâng giáp** (1000 vàng, +1 lớp chịu 1 phát, tối đa 3) · **[2] nâng súng** (1000 vàng, tối đa 3).
- **Súng cấp N bỏ qua N lớp giáp**: nếu giáp của đối thủ còn trên N thì chỉ mất 1 lớp; còn từ N trở xuống thì bị hạ gục. (Cấp 0 + giáp 0 = hạ gục; cấp 1 phá 1 giáp; cấp 3 phá 3 giáp.)
- **Trúng đạn: giáp hạ dần từng cấp (mỗi phát mất 1 cấp)** cho tới khi hết giáp thì bị tiêu diệt; súng giữ nguyên khi trúng đạn. Khi hồi sinh, giáp và súng về cấp ban đầu (0), phải vào xưởng mua lại.
- Giá nâng súng không nêu trong đề nên đặt 1000 vàng như giáp (hằng `COST` trong `index.html`).
- Trò chơi kết thúc khi hết thời gian (phút do admin đặt).

## BƯỚC BẮT BUỘC: thêm Rules cho Firebase (làm 1 lần)
Cách nhanh: dán cả file `firebase-rules-full.json` (đầy đủ mọi nhánh, đã gồm `tank`). Hoặc mở `firebase-rules-tank.json`, chép **nội dung bên trong** `"tank": { ... }` và dán vào Rules ngay sau nhánh `"race": { ... }` (cùng cấp với `gold`, `race`, `bida`). Rules theo đúng kiểu hiện có: chỉ admin đăng nhập bằng mật khẩu được tạo/ghi phiên và câu hỏi; mỗi học sinh chỉ ghi được hồ sơ của chính mình (vàng, hạ, giáp, súng đều bị giới hạn khoảng hợp lệ); sự kiện bắn/trúng đạn chỉ ghi mới, đúng uid của người gửi.

## Tệp & dữ liệu
Phiên chơi có thêm trường `map` (`mix|forest|desert|snow|city|random|pick`), không cần sửa Rules vì chỉ admin ghi phiên.

`index.html` (học sinh) · `admin.html` (điều khiển + báo cáo). Dùng lại `../chay-dua/race.js`, `race-q.js`, `qbase.css`, `race.css` (đừng xoá thư mục chay-dua). Firebase: `tank/sessions|quiz|players|events/<mã>`. Bản đồ sinh từ `seed` của phiên nên mọi máy thấy cùng một bản đồ.

## Hiệu năng & lớp đông (v1.6)
- **Nguyên nhân lag thường gặp**: máy học sinh yếu (Chromebook, tablet, máy phòng tin học không có card đồ hoạ) phải vẽ + tính va chạm cho cả lớp; mạng Wi-Fi trường chia sẻ cho nhiều máy. Mỗi máy tải danh sách người chơi của cả lớp nên tải mạng tăng theo bình phương số người.
- **Đã tối ưu**: va chạm dùng lưới không gian; xe/tên/đạn vẽ bằng sprite dựng sẵn; máy chạy < 25 fps tự giảm độ phân giải; nhịp hỏi mạng tự giãn theo số người (≈ 20% ít băng thông hơn ở lớp 40 người).
- **Gợi ý khi dạy**: lớp trên ~35 máy nên chia 2 phòng (2 mã) hoặc chia đội trong cùng phòng nhưng giảm số máy chơi cùng lúc; dùng Chrome/Edge bản mới, đóng bớt tab; bật "Tăng tốc phần cứng" trong cài đặt trình duyệt; nếu ping ở góc màn hình thường > 400 ms (cam/đỏ) thì lỗi nằm ở Wi-Fi, không phải ở game.
- **Đo thử**: `node tools/loadtest/perf-bench.js . 40 20` (xem `tools/loadtest/README.md`).

## Giữ quota
Máy học sinh ghi vị trí mỗi 0,3 giây và hỏi danh sách người chơi + sự kiện bắn mỗi 0,7 giây (chế độ nhiều người); chế độ 1 người chỉ ghi điểm mỗi 3 giây. Lớp trên ~40 máy nên thử trước bằng `tools/loadtest`.
