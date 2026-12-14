# Browser Support Flash (Linux)

Trình duyệt Chromium 87 + PepperFlash `34.0.0.137` gọn nhẹ, tối ưu cho **tất cả các webgame / file `.swf` Flash** trên Linux (X11 / XWayland).

## Tính năng chính
- **Tự động bật Flash vĩnh viễn cho mọi trang web & file `.swf` cục bộ** (`plugins = 1`, `run_all_flash_in_allow_mode = true`, và `contentSettings` `allow` cho `<all_urls>`) ngay khi khởi động, tắt cảnh báo hết hạn Flash.
- **Tích hợp sẵn Flash Auto Clicker trong trình duyệt** (icon extension trên toolbar hoặc phím tắt `Alt+Shift+Q` / `Alt+Shift+W` / `Alt+Shift+X`), gửi trusted mouse event trực tiếp vào PepperFlash.
- **Sửa lỗi hiển thị ô vuông `[X]` ở font FTE/TLF** (thường gặp trong khung chat / UI webgame Flash) bằng `fonts.conf` cô lập, ưu tiên family Windows/CJK ở index `0` cho Pango/PepperFlash.
- **Tối ưu hiệu năng & cắt dịch vụ nền**: tắt sync, translate, crashpad, breakpad, component updater, media router, background throttling; bật GPU/OOP rasterization và zero-copy.
- **Tích hợp sẵn fix Cookie / SameSite** cho các game cần bypass cross-site cookie (ví dụ `bangbangsun.id.vn`).

## Cài đặt nhanh
1. Cài bộ font static (nếu chưa có):
   - **Fedora**: `sudo dnf install liberation-sans-fonts liberation-serif-fonts google-carlito-fonts open-sans-fonts`
   - **Ubuntu/Debian**: `sudo apt install fonts-liberation fonts-crosextra-carlito fonts-open-sans`
2. Clone repo và ghép + giải nén gói Chromium 87 + PepperFlash có sẵn (`cr87_pkg.part.*`):
   ```bash
   git clone https://github.com/tuandq2056/Browser_support_flash.git
   cd Browser_support_flash
   make setup
   ```
3. Mở trình duyệt Flash:
   ```bash
   make                                  # Mở trình duyệt đầy đủ (nhập bất kỳ URL Flash nào)
   make run URL=https://example.com      # Mở thẳng trang web Flash
   make run URL=file:///path/game.swf    # Chạy file .swf cục bộ
   make app URL=https://example.com      # Mở cửa sổ app gọn (ẩn thanh địa chỉ & tab)
   make bangbang                         # Mở nhanh BangBangSun ở chế độ cửa sổ app
   make sw                               # Dự phòng CPU rendering (SwiftShader) nếu lỗi GPU
   ```
4. (Tuỳ chọn) Cài lệnh `flash-browser` toàn hệ thống và icon menu ứng dụng:
   ```bash
   make shortcut
   ```

## Tiện ích
- `make kill`: Tắt sạch tiến trình Chromium 87 chạy ngầm.
- `make clean-cache`: Xoá cache & fontconfig cache (giữ nguyên đăng nhập).
- `make help`: Xem toàn bộ các lệnh hỗ trợ.
