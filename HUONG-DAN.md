# Dashboard chung cho các game

## Cấu trúc thư mục

```
index.html        Trang cho HỌC SINH: nhập mã, vào đúng game
admin.html        Dashboard cho THẦY CÔ: đăng nhập 1 lần, chọn dữ liệu, chọn game, tạo mã
hub.js            Lõi dùng chung + DANH SÁCH GAME (thêm game mới ở đây)
games/
  kho-bau/        Truy Tìm Kho Báu  (index.html, admin.html)
  doi-vang/       Đổi Vàng          (index.html, admin.html)
  bao-ve/         Bảo vệ vương quốc (index.html, admin.html, cau-hoi-mau.xlsx)
  chay-dua/       Chạy đua (index.html, admin.html, race*.js/css) – xem games/chay-dua/HUONG-DAN.md, CẦN thêm Rules cho nhánh race
  dua-xe/         Đua xe 3D (index.html, admin.html, dx-*.js) – xem games/dua-xe/HUONG-DAN.md, CẦN thêm Rules cho nhánh dx (file firebase-rules-full.json đã có sẵn)
  tank-war/       Tank War (index.html, admin.html) – xem games/tank-war/HUONG-DAN.md, CẦN thêm Rules cho nhánh tank (dùng lại file của chay-dua)
```

Đưa cả thư mục lên hosting (GitHub Pages, Netlify...) giữ nguyên cấu trúc. Dùng chung Firebase cũ, **không cần sửa Rules**.

## Cách dùng hằng ngày

1. Mở `admin.html`, nhập mật khẩu admin (chỉ 1 lần).
2. Bước 1: chọn bộ câu hỏi (hoặc nạp bộ mới ngay tại đó). Bước 2: chọn game. Bước 3: chỉnh cài đặt rồi bấm **Tạo mã**.
3. Bấm **Mở phòng điều khiển** (không phải đăng nhập lại) hoặc chép link gửi học sinh.
4. **Tất cả game dùng chung 1 trang học sinh: `index.html` ở thư mục gốc.** Link gửi học sinh chỉ khác nhau ở mã: `index.html?code=ABCDE`; trang tự tra mã trên Firebase rồi chuyển vào đúng game. Nút **Chép link kèm mã** (dashboard và phòng điều khiển Chạy đua) đều tạo link này. Link không kèm mã vẫn dùng để học sinh tự nhập mã.

**Báo cáo tất cả lượt chơi**: nút **📊 Báo cáo** trên thanh đầu dashboard mở danh sách mọi lượt chơi của cả 4 game (đọc thẳng từ Firebase, không phụ thuộc máy đang dùng). Mỗi dòng có nút Báo cáo, Phòng và 🗑 Xoá; có ô tìm theo mã/tên và lọc theo game.

Mã gần đây hiện ở cột phải, kèm trạng thái (đang chờ, đang chơi, đã kết thúc). Danh sách này lưu trên máy đang dùng.

## Phòng chờ của học sinh (v1.5)

Trong lúc chờ admin bấm **Bắt đầu**, màn hình học sinh của cả 5 game hiện **mã game** (bấm để chép) và mục **📖 Cách chơi** của đúng game đó (thu/mở được). Nội dung nằm trong `howto.js` (đối tượng `GUIDES`, mỗi game một mục); sửa luật ở đó là cập nhật cho mọi phòng chờ. Game mới: thêm 1 mục vào `GUIDES`, nạp `<script src="../../howto.js">` và chèn `${HowTo.block('id-game', CODE)}` vào HTML phòng chờ.

## Loại người chơi ở màn hình chờ (v1.7)

Ở phòng điều khiển của **cả 5 game**, trong lúc chờ Bắt đầu, admin thấy danh sách người đã vào và bấm **✕** cạnh tên để loại (đặt tên không phù hợp, vào nhầm...). Bạn bị loại thấy thông báo, không vào lại được bằng máy đó; muốn vào lại phải đổi tên (Đổi Vàng, Bảo vệ, Kho báu) hoặc admin phải tạo mã mới (Chạy đua, Tank War). Chạy đua và Tank War không cần đổi Rules (Chạy đua ghi sổ loại vào `race/sessions/<mã>/kicked`, chỉ admin ghi được).

## Lỗi TOO_MANY_ATTEMPTS_TRY_LATER

Firebase giới hạn số tài khoản ẩn danh tạo từ cùng một địa chỉ IP trong thời gian ngắn; cả lớp dùng chung Wi-Fi trường nên dễ chạm giới hạn lúc cả lớp vào phòng cùng lúc. Từ v1.7 Tank War và Chạy đua dùng lại tài khoản trong tab (tải lại trang không tạo mới), tự thử lại tối đa 4 lần và báo lỗi tiếng Việt. Nếu lớp rất đông (>40 máy) vẫn bị chặn: bảo học sinh vào lệch nhau vài giây, hoặc chờ khoảng 1 phút rồi bấm lại.

## Những điều cần biết

- **Đăng nhập một lần**: mật khẩu được giữ trên trình duyệt (localStorage, hết hạn sau 12 giờ) nên mở phòng điều khiển ở tab mới vẫn tự đăng nhập. Nếu máy dùng chung, bấm "Đăng xuất" ở dashboard để xoá ngay. Nếu phải nhập lại mật khẩu ở trang admin của game, trang vẫn mở đúng phòng điều khiển của mã (`?ctl=MÃ`) chứ không nhảy về thư viện.
- **Thư viện câu hỏi chỉ có một nơi lưu**: `lib/` (thông tin bộ), `libq/` (câu hỏi), `libimg/` (ảnh) ở gốc Firebase. Cả 4 game cùng đọc/ghi ở đây, bộ nào cũng chơi được ở mọi game, không cần chép ảnh. Thêm bộ mới ngay trên dashboard: Bước 1 → **➕ Nạp bộ câu hỏi mới** → chọn file Excel/JSON (và thư mục ảnh nếu có) → **Lưu vào thư viện**. Bộ vừa lưu được chọn sẵn, không cần chọn game. Trang admin của từng game vẫn nạp và lưu được như cũ, cùng vào một thư viện.
- **Chuyển dữ liệu cũ (làm 1 lần)**: nếu trước đây đã lưu bộ ở Đổi Vàng / Bảo vệ (`gold/lib`), vào dashboard sẽ thấy dòng cảnh báo vàng kèm nút **Chuyển về thư viện chung**. Bấm là chép câu hỏi và ảnh sang chỗ mới rồi xoá bản cũ. Phiên chơi cũ vẫn dùng được. Phiên chơi (`sessions/`, `gold/sessions/`) vẫn nằm ở vùng riêng của từng game.
- Trên dashboard, mỗi bộ có nút ✏️ đổi tên và 🗑 xoá (xoá cả câu hỏi và ảnh trên Firebase, không khôi phục được). Xoá một bộ chỉ dọn các lượt chơi của game đang mở trang admin; lượt chơi cũ của game khác tạo từ bộ đó (nếu có) sẽ mất ảnh.
- Mã tạo từ dashboard có thêm trường `game`. Mã tạo thẳng trong trang admin của từng game vẫn vào được: cổng học sinh tự nhận ra game dựa vào cấu trúc phiên chơi.
- Trong mỗi game có nút nhỏ "⌂ Dashboard chung" ở góc trái dưới của trang admin.

## Mã luôn vào đúng game

- Link cũ có kèm game (`?code=MÃ&g=GAME`) vẫn chạy: chuyển trang ngay, không chờ mạng. Link mới chỉ có `?code=MÃ` nên mất thêm một lần tra mã (rất nhanh). Học sinh gõ mã tay cũng tra mã trên Firebase; phiên có trường `game` thì chỉ vào đúng game đó.
- Nếu cùng một mã tồn tại ở 2 game (chỉ xảy ra với mã tạo thẳng trong trang admin của game), cổng không đoán mà báo học sinh nhờ thầy cô tạo mã mới.
- Mỗi trang game tự từ chối mã của game khác, kể cả khi học sinh mở nhầm link trực tiếp.
- Game mới nên luôn ghi trường `game` vào phiên chơi (mẫu trong `hub.js` đã có).

## Thêm game mới

Cần 4 việc:

**1. Đặt game vào `games/ten-game/`** với `index.html` (trang học sinh) và `admin.html` (phòng điều khiển).

**2. Trang học sinh nhận mã từ link.** Sau khi màn nhập mã đã hiện, thêm:

```js
const c = new URLSearchParams(location.search).get('code');
if (c) { /* điền c vào ô mã rồi gọi hàm kiểm tra mã của game */ }
```

**3. Trang admin nhận đăng nhập từ dashboard.** Lúc khởi động trang admin:

```js
const P = sessionStorage.getItem('hubPw');          // mật khẩu do dashboard để lại
if (P) { /* đăng nhập Firebase bằng P, rồi nếu có ?ctl=MÃ thì mở phòng điều khiển của MÃ đó */ }
```

**4. Khai báo trong `hub.js`**, thêm 1 mục vào mảng `GAMES` (có sẵn mẫu bị comment ở cuối mảng):

| Trường | Ý nghĩa |
|---|---|
| `id`, `name`, `icon`, `tone`, `blurb` | Hiển thị ở bước 2 của dashboard |
| `dir` | Thư mục game, ví dụ `games/ten-game/` |
| `ns` | Vùng Firebase của phiên chơi (không áp dụng cho thư viện câu hỏi, đã dùng chung): `''` hoặc `'gold/'` hoặc vùng riêng như `'ten-game/'` |
| `match(keys)` | Nhận ra phiên của game này. Game mới nên ghi trường `game` khi tạo phiên, `match` có thể chỉ là `k => !!k.game` |
| `options` | Các ô cài đặt ở bước 3. Hỗ trợ `number`, `select`, `checkbox`, `datetime`, có `showIf` để ẩn/hiện theo ô khác |
| `create(ctx)` | Ghi phiên chơi lên Firebase, trả về `{ control: 'admin.html?ctl=' + ctx.code }` |

`ctx` gồm: `code`, `title`, `qs` (câu hỏi dạng chuỗi JSON), `nq` (số câu), `o` (giá trị các ô cài đặt), `bank`, `me` (mã người tạo), `now`.

Nếu game mới dùng vùng Firebase riêng, nhớ thêm Rules cho vùng đó như các game hiện tại.

## Kết thúc lượt chơi

- Khi một lượt kết thúc (thầy cô bấm Kết thúc, hết giờ, hoặc có người về đích ở Chạy đua), mã **không dùng lại được nữa**: học sinh nhập mã sẽ bị từ chối.
- **Báo cáo của lượt chơi được giữ lại cho đến khi admin xoá** (nút 🗑 trong 📊 Báo cáo trên dashboard). Không có gì tự xoá.
- Học sinh đang ở màn hình kết quả không bị đẩy ra khi thầy cô xoá lượt.

## Cập nhật bản mới
Deploy lại các file thay đổi lên hosting (GitHub), rồi tải lại trang bằng Ctrl+F5. Dashboard không còn tính năng "Cập nhật file" (bản vá qua Firebase) nữa.

## Giữ Firebase không quá tải (quota)

Gói Spark của Firebase giới hạn **10 GB tải xuống / tháng**. Các game hỏi Firebase liên tục (mỗi vài giây), nên đã có `quota.js` (nạp đầu mọi trang) và vài chỉnh sửa tần suất:

- `quota.js` bọc `fetch` cho mọi yêu cầu tới Realtime Database: ghi không nhận lại dữ liệu (`print=silent`), ảnh + câu hỏi lưu bền trong IndexedDB (tải lại trang không tải lại ảnh), đọc kèm ETag (không đổi thì Firebase trả 304), tab ẩn thì dùng lại dữ liệu cũ tối đa 15 giây. Tắt khẩn cấp: gỡ dòng `<script src="quota.js">` khỏi trang.
- Phòng chờ Kho Báu không còn tải cả bộ câu hỏi mỗi 2 giây (chỉ hỏi `status`/`kicked`).
- Danh sách người chơi (phần nặng nhất, tỷ lệ với sĩ số) thưa dần theo số học sinh: 4–8 giây/lần thay vì 1–2 giây.
- Dashboard: Báo cáo không tải bộ câu hỏi của từng phiên Kho Báu; danh sách bộ câu hỏi nhớ 2 phút.
- **Game mới**: thêm `<script src="../../quota.js"></script>` ngay sau `<head>`, đừng poll quá 1 lần/2 giây, và đừng đọc cả nhánh `players/` hay `sessions/` (chứa câu hỏi) nếu chỉ cần vài trường.
- Đo kiểm: xem `tools/loadtest/README.md`.

## Trắc nghiệm Classic: thời gian và chế độ Tự luyện

- **Thời gian suy nghĩ** và **Hình thức chơi** nay nằm ở Bước 3 (Cài đặt và tạo mã). Mục "Không giới hạn" luôn có sẵn cạnh các mức 10–60 giây, dùng được cho cả hai hình thức. Ở phòng điều khiển kiểu trình chiếu, phòng chờ không còn ô chọn thời gian; ô chọn giữa các câu vẫn còn để đổi cho câu kế tiếp.
- **Bài tập về nhà (tự luyện)**, giống Kho báu/Café/Tank War: đặt *Mở từ* và *Đóng lúc* ở Bước 3, không cần thầy cô điều khiển; hết giờ đóng, học sinh không ghi điểm được nữa (Rules cũng chặn). Nút tạo mã mở thẳng trang báo cáo/xếp hạng. Mỗi bạn nhập mã, tự làm từng câu theo tốc độ riêng (có đếm giờ nếu đã chọn), xem đáp án và giải thích ngay, bạn nào vào cùng mã sẽ chơi chung và xem bảng xếp hạng cập nhật mỗi 5 giây. Mỗi câu đúng được 100 điểm, bằng điểm thì xếp theo số câu đúng rồi thời gian ít hơn. Thầy cô xem xếp hạng trực tiếp và có thể bấm **Đóng bài tập sớm**.
- Kỹ thuật: câu hỏi (kèm đáp án) được lưu ở `classic/sessions/<mã>/pq` để học sinh tự chấm; tiến độ mỗi bạn ghi ở `classic/self/<mã>/<id>`. **Cần dán Rules mới `firebase-rules-full-v13.json`** (thêm nhánh `classic/self`, các nhánh khác giữ nguyên).

## Trắc nghiệm Classic: giao diện toàn màn hình, hiệu ứng, nhạc nền

- Giao diện rộng hết màn hình (phòng điều khiển, trang học sinh). Thanh đầu trang có 2 nút: **⛶** toàn màn hình thật và **🔊/🔇** bật/tắt toàn bộ âm thanh (nhạc nền lẫn hiệu ứng). Lựa chọn được nhớ trên máy.
- Câu hỏi và đáp án vào có chuyển động; đáp án là ô màu A/B/C/D, chọn thì nổi lên. Công bố đáp án: ô đúng nháy xanh có ✔, ô chọn sai đỏ có ✘, kèm pháo giấy, +điểm bay lên, rung khi sai. Bảng xếp hạng trượt vào, kết thúc có pháo giấy.
- Nhạc nền và âm thanh tạo bằng WebAudio (file `games/classic/fx.js`, không cần file nhạc). Âm thanh mặc định: **bật** ở phòng điều khiển của thầy cô và ở bài tập về nhà; **tắt** ở máy học sinh khi thầy cô trình chiếu (tránh cả lớp cùng phát tiếng), học sinh tự bật bằng nút 🔊. Trình duyệt chỉ cho phát tiếng sau khi bấm vào trang một lần.
- Ở bài tập về nhà, đáp án vừa làm được tô đúng/sai ngay trên câu hỏi. Máy bật chế độ giảm chuyển động thì hiệu ứng tự tắt.

- Màn hình câu hỏi vừa khít một màn hình: đồng hồ một hàng, câu hỏi và các ô đáp án tự co giãn, chỉ cuộn bên trong khung khi câu quá dài. **Đáp án đúng** (khối xanh, dấu ✔) và **Giải thích** (khối vàng, biểu tượng 💡) là hai khối riêng, xếp cạnh nhau khi màn hình đủ rộng.

## Trắc nghiệm Classic: tạm dừng và danh sách đã/chưa chọn (phòng điều khiển)

- Khi câu hỏi đang mở và có giới hạn thời gian, nút **⏸ Tạm dừng** đứng cạnh nút "Kết thúc câu". Bấm thì đồng hồ của thầy cô và của mọi học sinh dừng, câu hỏi trên máy học sinh bị làm mờ và không gửi được; bấm **▶ Tiếp tục** thì đếm tiếp đúng số giây còn lại. Học sinh vào lại hoặc tải lại trang lúc đang dừng vẫn thấy trạng thái tạm dừng. Câu không giới hạn thời gian không có nút này. Đang dừng vẫn bấm được "Kết thúc câu".
- Dưới đồng hồ có hai danh sách cập nhật mỗi 2 giây: **✅ Đã chọn đáp án** và **⏳ Chưa chọn** (avatar + tên).
- Kỹ thuật: số ms còn lại lưu ở `classic/sessions/<mã>/st/pz`; không cần đổi Rules.
