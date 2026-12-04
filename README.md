# A1mini Card Writer

Viết tên khách lên thiệp cưới hàng loạt bằng **Bambu Lab A1 mini** gắn bút (pen plotter).

Toàn bộ ứng dụng nằm trong một file `index.html`, chạy ngay trên trình duyệt.

## Tính năng

- Nhập danh sách tên, hoặc nạp từ file `.txt` / `.csv`
- 13 kiểu **chữ viết tay nét đơn thật** (bút đi đúng một nét như người viết, nét liền, không bị hai đường như font viền; tự ghép đủ dấu tiếng Việt kể cả ấ ầ ẩ ẫ ậ ơ ư ặ ỵ) cùng 1 font in nét đơn và 7 font viền/tô đủ dấu; thêm được font `.ttf` / `.otf` riêng
- Xem trước trên bàn 180 × 180 mm, zoom, kéo, soi chữ
- Tên dài tự thu nhỏ hoặc xuống 2 dòng (gõ `|` để tự chia dòng)
- Viết viền hoặc tô kín
- Nhập danh sách thông minh: kéo thả file `.xlsx` / `.csv` / `.txt`, dán từ Excel hoặc danh sách ngăn bằng dấu phẩy; tự nhận tiêu đề, chọn cột tên, bỏ số thứ tự và tên trùng; có hoàn tác
- Một file G-code chứa nhiều thiệp, máy tạm dừng giữa các thiệp để thay
- Hộp thoại kiểm tra an toàn G-code trước khi tải (chặn lệnh gia nhiệt, đùn nhựa, dò mặt bàn, tọa độ ngoài vùng, Z quá thấp, tốc độ quá nhanh)
- Tạo file canh gá, file thử độ ấn bút và STL gá chữ L
- Lưu / mở dự án (.json), hồ sơ máy cho từng giá kẹp bút, in lại một thiệp
- Tự sắp thứ tự nét và làm mượt đường nét để bớt nhấc bút, file G-code nhỏ hơn

## Cách dùng

1. Tải `index.html` về và mở bằng Chrome hoặc Edge.
2. In giá kẹp bút cho A1 mini (chưa kèm trong repo) và gá chữ L (`jig/ga_chu_L.stl`).
3. Đo độ lệch đầu bút so với đầu phun, nhập ở mục **Máy**. Giá trị mặc định chỉ là ví dụ.
4. **Canh gá (làm một lần):** tải file canh gá, chạy khi bàn trống và chưa lắp bút. Máy dừng thì đặt giấy nháp, hạ bút vừa chạm giấy, bấm Resume. Dán gá chữ L sát phía ngoài hai nét góc máy vừa vẽ.
5. **Viết hàng loạt:** tải G-code, giải nén, chép các file `.gcode` vào thẻ nhớ.
   - Tháo bút, lấy thiệp ra, chạy file để máy homing.
   - Máy dừng: đặt thiệp đầu tiên, hạ bút chạm mặt thiệp, siết lại, bấm Resume. Máy viết ngay.
   - Bàn đẩy ra thì thay thiệp kế tiếp theo đúng thứ tự, bấm Resume.
   - Hết file: lấy thiệp, tháo bút, bấm Resume.

## ⚠️ An toàn

**G-code của dự án chưa được kiểm chứng trên máy in thật.** Dùng với rủi ro của bạn.

- Lần đầu chạy không lắp bút, đứng cạnh công tắc nguồn.
- Không lắp bút khi máy homing.
- Đầu phun phải sạch nhựa; theo dõi xem máy có tự làm nóng khi homing không.
- Kẹp thiệp phải thấp hơn đường chạy của bút hoặc nằm ngoài đường đó.

## G-code

File tạo ra theo các lệnh có trong profile chính thức của Bambu Studio cho A1 mini:

| Lệnh | Mục đích |
|---|---|
| `M104 S0`, `M140 S0`, `M106 S0` | Chạy nguội, không gia nhiệt |
| `G28` | Homing (đầu phun chạm bàn để lấy Z, nên chưa lắp bút) |
| `G29.2 S0` | Tắt bù mặt bàn (ABL) để Z cố định |
| `M204 S<gia tốc>` ... `M204 S6000` | Gia tốc thấp khi viết, trả về mặc định lúc kết thúc |
| `M400 U1` | Tạm dừng chờ bấm Resume (pause G-code chính thức) |
| `M73 P R` | Hiện tiến độ trên màn hình máy |
| `M18 X Y Z` | Tắt động cơ cuối file, giống G-code kết thúc của A1 mini |

Trước khi tải, `src/safety.js` quét lại toàn bộ file và chặn lệnh ngoài danh sách cho phép.
**Vẫn chưa kiểm chứng trên máy thật.** Làm theo mục An toàn bên dưới.

## Kiểm thử

```bash
node --test tests/*.test.js
```

Test chạy bằng Node (không cần cài thêm gói): phân tích danh sách, dựng nét, G-code, bộ kiểm tra an toàn.

## Cấu trúc

```
index.html      bản đã build, mở là chạy
src/            page.html (giao diện), app.js (tương tác), core.js (dựng nét, G-code, STL), stroke.js (font nét đơn + ghép dấu),
                names.js (nhập danh sách), safety.js (kiểm tra an toàn G-code)
tests/          test chạy bằng Node
fonts/          font gốc và giấy phép
vendor/         opentype.js, natural.json (chữ viết tay nét đơn: EMS, Mistral SingleLine), centerline.json (Great Vibes, Dancing Script, Charm, Alex Brush lấy đường tâm), hershey.json (chữ in nét đơn)
jig/            STL gá chữ L
build.py        ghép thành index.html
```

## Build lại

```bash
pip install -r requirements.txt
python build.py
```

Sửa file trong `src/` rồi chạy build, không sửa trực tiếp `index.html`.

## Thành phần bên thứ ba

- Đường tâm (nét đơn) của Great Vibes, Dancing Script, Charm, Alex Brush: tự tạo từ các font SIL OFL có sẵn trong `fonts/` bằng `tools/make_centerline.py` (làm mỏng nét thành xương 1 điểm ảnh, nối nét, làm trơn); bản quyền và giấy phép của font gốc xem `fonts/licenses/`.
- Chữ viết tay nét đơn: các font EMS (Sheldon B. Michaels, Windell H. Oskay, Evil Mad Scientist Laboratories; mỗi font là bản nét đơn của một font Google Fonts, xem `vendor/natural.LICENSE.txt`) và [Mistral SingleLine](https://github.com/isdat-type/Mistral-SingleLine) (isdaT-type), tất cả SIL OFL 1.1. Dấu tiếng Việt do `src/stroke.js` ghép từ hình dấu của chính font. Tạo lại dữ liệu bằng `bash tools/fetch_natural.sh`.
- Nét chữ nét đơn: bộ font Hershey (phạm vi công cộng) qua gói npm [hersheytext](https://github.com/techninja/hersheytextjs), giấy phép MIT (`vendor/hershey.LICENSE.txt`). Tạo lại dữ liệu bằng `tools/make_hershey.py`. Dấu tiếng Việt do dự án tự ghép lên chữ cái gốc.
- [opentype.js](https://github.com/opentypejs/opentype.js), giấy phép MIT (`vendor/opentype.LICENSE.txt`)
- Font từ [Google Fonts](https://github.com/google/fonts), giấy phép SIL OFL 1.1 (`fonts/licenses/`): Dancing Script, Great Vibes, Charm, Charmonman, Alex Brush, Allura, Playfair Display
- Trong `index.html`, các font đã được gộp nét chồng nhau. Bản chỉnh sửa từ Dancing Script và Playfair Display được đổi tên thành `TW Script` và `TW Serif` theo điều khoản OFL.
- Giao diện tải thêm font Be Vietnam Pro từ Google Fonts khi có mạng.
