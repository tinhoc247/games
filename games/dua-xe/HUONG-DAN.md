# 🏎️ Đua xe 3D – thiết kế & hướng dẫn

Game ôn tập cho **45–50 học sinh chơi cùng lúc**, tổng khoảng **10 phút**: lái xe trên đường đua 3D nhìn từ phía sau xe, va chướng ngại thì trả lời câu hỏi, về đích rồi làm **Thử thách cuối**. Có xếp hạng **cá nhân** và **đồng đội**. Câu hỏi dùng đúng thư viện, định dạng và khung hỏi đáp của game **Chạy đua** (`race-q.js`: chọn 1/nhiều đáp án, điền chỗ trống, nối, sắp xếp, phân loại…).

## 1. Cách tạo và chơi
1. Hub → chọn **Đua xe 3D** → chọn bộ câu hỏi → đặt số vòng, thời gian đua, thời gian thử thách cuối, số câu thử thách, số đội (0 = chỉ cá nhân).
   - **Hình dạng đường đua** (chọn khi tạo mã): Ngẫu nhiên (như cũ) · Bầu dục · Hình chữ nhật · Hình tam giác · Bầu dục có khúc uốn chữ S. Kết hợp được với Đồng bằng / Đồi núi. Hình dạng hiện ở bản đồ nhỏ góc dưới bên phải màn hình đua (ô vuông đỏ-trắng là vạch xuất phát, mũi tên đỏ là hướng chạy, chấm vàng là xe của mình).
2. Học sinh nhập mã ở trang chủ, nhập tên, chọn nhân vật. Vào phòng chờ có hướng dẫn; **xe chưa điều khiển được** cho đến khi giáo viên bấm Bắt đầu và đếm ngược xong. Nếu có chia đội, hệ thống **tự chia đội cân bằng** (vào đội đang ít người nhất).
3. Admin bấm **▶ Bắt đầu** → cả lớp đếm ngược 3‑2‑1‑GO cùng lúc (theo giờ máy chủ).
4. Admin có thể bấm **⏭ Sang thử thách cuối** (rút ngắn giai đoạn đua) hoặc **⏹ Kết thúc**. Hết giờ chung thì phòng tự kết thúc.

Điều khiển: **← →** rẽ, **↑** ga, **↓ / Space** phanh. Trên điện thoại có nút cảm ứng; tuỳ chọn **Ga tự động** (mặc định bật trên điện thoại) để em chỉ cần lái và phanh.

## 2. Luật chơi đầy đủ
**Dòng thời gian (mặc định 10 phút):** đếm ngược 5 giây → **Đua 7 phút** → **Thử thách cuối 2 phút** → tổng kết (khoảng 1 phút). Ai về đích sớm (đủ số vòng) thì vào Thử thách cuối sớm hơn; ai chưa về đích khi hết 7 phút bị chuyển sang Thử thách cuối ngay. Mốc hết giờ là chung cho cả lớp.

**Đường đua:** 3 làn, có khúc cua và dốc, sinh từ một *seed* của phòng nên **mọi máy thấy cùng một đường, cùng vị trí chướng ngại và hộp ❓**. Mỗi vòng chướng ngại hồi lại.

**Chọn đường đua (khi tạo mã, mục *Đường đua*):**
| Kiểu | Đặc điểm |
|---|---|
| 🏞️ **Đồng bằng** (mặc định) | Đường rộng, gần như phẳng, cua thoải, nhiều đoạn thẳng; nhà dân, cao ốc, cầu vượt. Dễ lái, hợp lớp mới chơi hoặc máy yếu. |
| ⛰️ **Đồi núi** | Dốc cao, cua gấp, có đoạn vừa cua vừa lên/xuống dốc; **lên dốc xe chậm dần, xuống dốc xe nhanh dần**. Rừng thông, đá tảng, núi tuyết phía xa. Khó hơn, phải biết phanh trước khúc cua sau đỉnh dốc. |

Hai kiểu đều có số chướng ngại và hộp ❓ như nhau nên không ảnh hưởng độ công bằng khi tính điểm. Phòng tạo từ bản cũ (không có lựa chọn này) tự chạy **Đồng bằng**. Trường dữ liệu: `terrain` (`plain` | `hill`) trong `dx/sessions/<mã>`.

**Hiệu ứng va chạm:** đụng chướng ngại → màn hình rung, loé đỏ, vật cản bị hất tung kèm mảnh vỡ, tia lửa, khói, xe lắc; chạm hộp ❓ → vòng sáng và sao vàng. **Lan can** hai bên đường giữ xe lại: đâm vào thì mất tốc độ và bắn tia lửa (không còn chạy ra bãi cỏ).

**Âm thanh xe** (tạo bằng WebAudio, không cần file, tắt cùng nút 🔊): tiếng động cơ đổi theo tốc độ và có sang số, gió, rít bánh khi phanh gấp / cua gắt, xì nitro, rung khi chạy sát lề, tiếng rầm khi đâm (cọc, thùng, rào mỗi loại một âm sắc), tiếng cọ lan can. Mã nằm trong `dx-sound.js`.

**Xe không va chạm với xe khác** (xe bạn bè hiện như “bóng ma” có tên, đồng đội có tên vàng) → không cần đồng bộ vật lý, không lag, 50 xe vẫn công bằng.

## 3. Cơ chế câu hỏi khi va chạm
| Sự kiện | Điều gì xảy ra |
|---|---|
| 💥 Đụng **chướng ngại** (cọc, thùng, rào) | Xe dừng ngay, hiện câu hỏi ngay trên đường đua (nền đường mờ phía sau) |
| 🎁 Chạm **hộp ❓** | Xe dừng, hiện câu hỏi; đúng thì nitro mạnh hơn và điểm ×1,5 |
| ✅ Đúng ngay lần đầu | Chạy tiếp ngay + **nitro** (2,2 giây; hộp ❓ 4 giây), được điểm |
| ❌ Sai | Phải **trả lời lại đúng câu đó** (đáp án xáo lại, giống Chạy đua). Làm lại đúng thì chạy tiếp nhưng **không điểm**, không tính câu đúng, **xe bị phạt dừng** 1–3 giây theo số lần sai |
| ⏱ Đồng hồ | Không dừng khi đang trả lời (tạo áp lực vừa phải). Hết giờ đua giữa chừng thì câu hỏi bị đóng và chuyển sang Thử thách cuối |

Mỗi lần va chạm bốc câu tiếp theo trong danh sách đã xáo của từng em, nên các bạn gặp câu khác nhau, khó chép nhau.

## 4. Cách tính điểm
- Câu đúng ngay lần đầu: **+100**, **thưởng chuỗi +20** cho mỗi câu đúng liên tiếp trước đó (tối đa +100). Sai là reset chuỗi. Câu ở hộp ❓ nhân **1,5**.
- Hoàn thành mỗi vòng: **+100**.
- **Thưởng về đích** theo thứ tự về đích: hạng 1: **+300**, hạng 2: +200, hạng 3: +150, hạng 4: +100, còn lại +50.
- **Thử thách cuối**: mỗi em một bộ câu (mặc định 5 câu), mỗi câu đúng **+150**, chỉ trả lời một lần, không làm lại.
- **Điểm cá nhân** = điểm đua + thưởng về đích + điểm Thử thách cuối. Hoà điểm thì ai về đích trước xếp trên.
- **Điểm đội** = **điểm trung bình** các thành viên (công bằng khi các đội lệch sĩ số). Bảng đội cũng hiện số bạn về đích và độ chính xác.
- Tổng kết hiện: bảng đội, top 10 cá nhân (và hạng của em), độ chính xác, **các câu sai nhiều** để giáo viên ôn lại. Admin tải **CSV**.

Mọi hằng số nằm ở đầu `dx-common.js` (`PT_OK`, `PT_STREAK`, `BOX_MUL`, `PT_LAP`, `PT_FINAL`, `FIN_BONUS`) nếu muốn chỉnh.

## 5. Kiến trúc đồng bộ cho 45–50 máy
Firebase Realtime Database qua REST (như các game khác trong hub), **không dùng vật lý chung**: mỗi máy tự mô phỏng xe của mình và chỉ **báo vị trí**.

```
dx/sessions/<mã>  cấu hình + trạng thái + startedAt (giờ máy chủ) + seed
dx/quiz/<mã>      bộ câu hỏi (JSON, cùng định dạng Chạy đua)
dx/roster/<mã>/<id>  {tên, nhân vật, đội}      ghi 1 lần khi vào phòng (tĩnh)
dx/live/<mã>/<id>    "quãng đường,x,tốc độ,điểm,vòng,mốc về đích,cờ"   ghi ≈1 lần/giây (chuỗi ~35 ký tự)
dx/players/<mã>/<id> thống kê: sc, fs, ok, bad, wq, fin…   ghi khi trả lời / hết vòng / về đích
dx/logs/<mã>/<id>    nhật ký trả lời để lập danh sách câu sai nhiều
```
- **Đồng hồ chung:** `startedAt` là giờ máy chủ; mỗi máy đo độ lệch đồng hồ (`fbClockOffset`) nên GO!, hết giờ đua và hết giờ thử thách trùng nhau trên mọi máy.
- **Băng thông:** mỗi máy ghi 1 chuỗi nhỏ/giây (50 máy ≈ 50 lần ghi/giây) và đọc `live` mỗi ~1,3 giây (≈2 KB/lần). Danh sách người (roster) ít đổi nên đọc thưa (3–9 giây). Hiển thị xe người khác bằng **nội suy + ngoại suy theo tốc độ** nên mượt dù dữ liệu thưa.
- **Vào lại giữa chừng:** tải lại trang vẫn giữ tài khoản, điểm, vị trí (khôi phục từ `live`/`players`) và tiếp tục đúng giai đoạn theo giờ máy chủ.
- **Chống gian lận cơ bản:** Rules giới hạn kiểu dữ liệu và biên độ điểm; mốc về đích là giờ máy chủ; thứ tự thưởng về đích tính từ mốc máy chủ.
- **Nếu cần hơn 50 máy:** gộp `live` thành một nút `board` do trang admin tổng hợp (mỗi máy chỉ đọc 1 nút nhỏ), hoặc chuyển sang WebSocket/Realtime server. Cấu trúc hiện tại đã tách `roster` (tĩnh) và `live` (động) để làm bước này dễ dàng.

## 6. Cài Rules (bắt buộc, một lần)
Game dùng nhánh dữ liệu mới **`dx`**. Vào Firebase Console → Realtime Database → **Rules**:
- Cách nhanh: dán nguyên file **`firebase-rules-full.json`** (đã có đủ các nhánh, kể cả `dx`), hoặc
- Chỉ thêm nhánh `dx` trong **`firebase-rules-dx.json`** vào trong `"rules"` (cùng cấp với `race`, `tank`).
Rồi bấm **Publish**.

## 7. Cấu trúc mã
- `dx-sound.js` – âm thanh xe (động cơ, gió, nitro, va chạm).
- `dx-engine.js` – động cơ đường đua giả 3D (canvas): sinh đường từ seed, cua/dốc, núi/thành phố/cây/khán đài, chướng ngại + hộp ❓, xe người chơi, bản đồ nhỏ. Không phụ thuộc Firebase.
- `dx-common.js` – luật điểm, xếp hạng cá nhân/đội, mã hoá trạng thái xe.
- `index.html` – trang học sinh (vào phòng, phòng chờ, đua, hỏi đáp, thử thách cuối, tổng kết).
- `admin.html` – điều khiển: bảng đua trực tiếp (50 hàng), điểm đội, nút Bắt đầu / Sang thử thách cuối / Kết thúc, mời ra khỏi phòng (di chuột vào hàng, bấm ✕), CSV, câu sai nhiều.
- Dùng chung của Chạy đua: `race.js`, `race-q.js`, `race.css`, `qbase.css`.

## 8. Lộ trình sau bản mẫu này
1. **Bản mẫu (đã xong):** đường đua 3D giả, lái, va chạm → câu hỏi, điểm, đội, thử thách cuối, tổng kết, 50 người.
2. **Thử nghiệm lớp thật (1–2 tuần):** chơi thử với 1 lớp, đo độ trễ, độ khó chướng ngại, cân bằng điểm (thời lượng 10 phút), chỉnh hằng số điểm.
3. **Làm đẹp:** nhiều mẫu xe/màu sơn theo nhân vật, nhiều chủ đề đường (thành phố, sa mạc, tuyết), âm thanh động cơ, camera “rear view” và hiệu ứng khán giả hò reo.
4. **Mở rộng:** chế độ bài tập về nhà (đua với xe máy), tính năng “bóng ma” kỷ lục lớp, nút ga tự động theo tilt, nâng cấp xe bằng điểm.
5. **Quy mô lớn hơn 50:** gộp `live` qua admin hoặc WebSocket (xem mục 5).
