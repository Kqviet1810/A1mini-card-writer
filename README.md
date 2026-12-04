# A1mini Card Writer

Viết tên khách lên thiệp cưới hàng loạt bằng **Bambu Lab A1 mini** gắn bút (pen plotter).

Toàn bộ ứng dụng nằm trong một file `index.html`, chạy ngay trên trình duyệt.

## Tính năng

- Nhập danh sách tên, hoặc nạp từ file `.txt` / `.csv`
- 7 font có sẵn đủ dấu tiếng Việt, thêm được font `.ttf` / `.otf` riêng
- Xem trước trên bàn 180 × 180 mm, zoom, kéo, soi chữ
- Tên dài tự thu nhỏ hoặc xuống 2 dòng (gõ `|` để tự chia dòng)
- Viết viền hoặc tô kín
- Một file G-code chứa nhiều thiệp, máy tạm dừng giữa các thiệp để thay
- Tạo file canh gá và STL gá chữ L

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

## Cấu trúc

```
index.html      bản đã build, mở là chạy
src/            page.html (giao diện), app.js (tương tác), core.js (dựng nét, G-code, STL)
fonts/          font gốc và giấy phép
vendor/         opentype.js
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

- [opentype.js](https://github.com/opentypejs/opentype.js), giấy phép MIT (`vendor/opentype.LICENSE.txt`)
- Font từ [Google Fonts](https://github.com/google/fonts), giấy phép SIL OFL 1.1 (`fonts/licenses/`): Dancing Script, Great Vibes, Charm, Charmonman, Alex Brush, Allura, Playfair Display
- Trong `index.html`, các font đã được gộp nét chồng nhau. Bản chỉnh sửa từ Dancing Script và Playfair Display được đổi tên thành `TW Script` và `TW Serif` theo điều khoản OFL.
- Giao diện tải thêm font Be Vietnam Pro từ Google Fonts khi có mạng.
