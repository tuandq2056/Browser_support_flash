# BangBangSun Flash Client (Linux)

Client gọn nhẹ để chơi [BangBangSun](https://bangbangsun.id.vn) trên Linux (X11 / XWayland) dựa trên Chromium 87 + PepperFlash `34.0.0.137`.

## Tính năng chính
- **Tự động bật Flash khi khởi động** cho `bangbangsun.id.vn` và tắt banner cảnh báo hết hạn Flash.
- **Vượt lỗi Cookie / SameSite / `Sec-Fetch-Site`** qua extension `fix-bb-ext` để đăng nhập & vào sảnh bình thường.
- **Sửa triệt để lỗi `[X]` ở khung chat FTE/TLF** bằng `fonts.conf` cô lập, map chuẩn family `微软雅黑` / `Microsoft YaHei` / `宋体` / `SimSun` ở index `0` cho Pango/PepperFlash.
- **Tối ưu thành Flash Game Client chuyên dụng**: tắt sync, translate, crashpad, breakpad, component updater, media router, background throttling, và bật GPU/OOP rasterization + zero-copy.

## Cài đặt nhanh
1. Cài font static tiếng Việt (nếu chưa có):
   - **Fedora**: `sudo dnf install liberation-sans-fonts liberation-serif-fonts google-carlito-fonts open-sans-fonts`
   - **Ubuntu/Debian**: `sudo apt install fonts-liberation fonts-crosextra-carlito fonts-open-sans`
2. Clone repo và giải nén gói Chromium 87 + PepperFlash `34.0.0.137` có sẵn trong repo (`cr87_pkg.part.*`):
   ```bash
   git clone https://github.com/tuandq2056/Browser_support_flash.git
   cd Browser_support_flash
   make setup
   ```
3. Mở game:
   ```bash
   make app      # Cửa sổ game gọn (mặc định)
   make run      # Mở dạng trình duyệt đầy đủ (có thanh địa chỉ & DevTools F12)
   make fps60    # Thử chế độ ?fps=60
   make sw       # Dự phòng CPU rendering (SwiftShader) nếu lỗi GPU
   ```
4. (Tuỳ chọn) Tạo lệnh `bangbang` và icon menu ứng dụng:
   ```bash
   make shortcut
   ```

## Tiện ích
- `make kill`: Tắt sạch tiến trình Chromium 87 chạy ngầm.
- `make clean-cache`: Xoá cache SWF/GPU/fontconfig (giữ nguyên đăng nhập).
- `make help`: Xem toàn bộ các lệnh hỗ trợ.
