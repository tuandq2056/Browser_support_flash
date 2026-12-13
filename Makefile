.PHONY: run app fps60 sw setup kill clean-cache shortcut help
.DEFAULT_GOAL := app

BASE_DIR    := $(CURDIR)
export FONTCONFIG_FILE := $(BASE_DIR)/fonts.conf

CHROME_BIN  := $(shell find "$(BASE_DIR)" -maxdepth 4 -type f -name chrome 2>/dev/null | head -n 1)
FLASH_SO    := $(shell find "$(BASE_DIR)" -maxdepth 6 -type f -name libpepflashplayer.so 2>/dev/null | head -n 1)
FLASH_VER   := 34.0.0.137
EXT_DIR     := $(BASE_DIR)/fix-bb-ext
PROFILE_DIR := $(BASE_DIR)/profile
URL         := https://bangbangsun.id.vn
UA          := Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36

# Cắt tối đa dịch vụ nền Chromium + tối ưu GPU/IPC cho Flash Game Client
COMMON_FLAGS := \
  --no-sandbox \
  --no-first-run \
  --no-default-browser-check \
  --password-store=basic \
  --disable-sync \
  --disable-translate \
  --disable-default-apps \
  --disable-background-networking \
  --disable-component-update \
  --disable-breakpad \
  --disable-crash-reporter \
  --disable-domain-reliability \
  --disable-client-side-phishing-detection \
  --disable-notifications \
  --disable-speech-api \
  --disable-print-preview \
  --no-pings \
  --metrics-recording-only \
  --disable-renderer-backgrounding \
  --disable-background-timer-throttling \
  --disable-backgrounding-occluded-windows \
  --disable-ipc-flooding-protection \
  --disable-extensions-http-throttling \
  --disable-hang-monitor \
  --autoplay-policy=no-user-gesture-required \
  --ignore-gpu-blocklist \
  --enable-gpu-rasterization \
  --enable-oop-rasterization \
  --enable-zero-copy \
  --enable-native-gpu-memory-buffers \
  --force-device-scale-factor=1 \
  --allow-outdated-plugins \
  --disable-features=FlashDeprecationWarning,DisallowExtensionsToSetPluginContentSettings,DisallowWildcardsInPluginContentSettings,MediaRouter,OptimizationHints,AutofillServerCommunication,PreloadMediaEngagementData,HardwareMediaKeyHandling,NetworkTimeServiceQuerying \
  --disable-extensions-except="$(EXT_DIR)" \
  --load-extension="$(EXT_DIR)" \
  --user-agent="$(UA)" \
  --user-data-dir="$(PROFILE_DIR)" \
  --ppapi-flash-path="$(FLASH_SO)" \
  --ppapi-flash-version=$(FLASH_VER)

define CHECK_BIN
	@if [ -z "$(CHROME_BIN)" ] || [ -z "$(FLASH_SO)" ]; then \
		echo "Error: Chromium 87 / PepperFlash binary not found in $(BASE_DIR)."; \
		echo "Run 'make setup' if you have cr87_pkg, or extract Chromium 87 + PepperFlash here."; \
		exit 1; \
	fi
endef

setup: ## Ghép & giải nén gói cr87_pkg (Chromium 87 + PepperFlash)
	@if [ -z "$(CHROME_BIN)" ]; then \
		if [ ! -f "$(BASE_DIR)/cr87_pkg" ] && ls "$(BASE_DIR)"/cr87_pkg.part.* >/dev/null 2>&1; then \
			echo "Reassembling cr87_pkg from parts..."; \
			cat "$(BASE_DIR)"/cr87_pkg.part.* > "$(BASE_DIR)/cr87_pkg"; \
		fi; \
		if [ -f "$(BASE_DIR)/cr87_pkg" ]; then \
			if [ -f "$(BASE_DIR)/cr87_pkg.sha256" ]; then \
				(cd "$(BASE_DIR)" && sha256sum -c cr87_pkg.sha256); \
			fi; \
			echo "Extracting cr87_pkg..."; \
			unzip -q -o "$(BASE_DIR)/cr87_pkg" -d "$(BASE_DIR)"; \
		fi; \
	fi
	@if [ -z "$$(find "$(BASE_DIR)" -maxdepth 4 -type f -name chrome 2>/dev/null | head -n 1)" ]; then \
		echo "Missing Chromium 87 binary. Ensure cr87_pkg.part.* or cr87_pkg exists in $(BASE_DIR)."; \
		exit 1; \
	fi
	@echo "Chromium & PepperFlash ready."

run: ## Mở game dạng trình duyệt đầy đủ (có thanh địa chỉ để F5/F12)
	$(CHECK_BIN)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) "$(URL)"

app: ## Mở cửa sổ game gọn (ẩn thanh địa chỉ & tab, mặc định)
	$(CHECK_BIN)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --app="$(URL)"

fps60: ## Mở cửa sổ game ở chế độ 60 FPS (nếu server hỗ trợ)
	$(CHECK_BIN)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --app="$(URL)/?fps=60"

sw: ## Chạy dự phòng bằng CPU rendering (swiftshader) nếu lỗi GPU
	$(CHECK_BIN)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --use-gl=swiftshader --app="$(URL)"

kill: ## Tắt sạch các tiến trình Chromium 87 đang chạy ngầm
	@-if [ -n "$(CHROME_BIN)" ]; then pkill -f "$(CHROME_BIN)" || true; fi

clean-cache: kill ## Xóa cache game & fontconfig cache (giữ nguyên đăng nhập & profile)
	@rm -rf "$(PROFILE_DIR)/Default/Cache" "$(PROFILE_DIR)/Default/Code Cache" "$(PROFILE_DIR)/Default/GPUCache"
	@rm -rf "$${XDG_CACHE_HOME:-$(HOME)/.cache}/flash-fontconfig-cache" /tmp/flash-fontconfig-cache

shortcut: ## Tạo lệnh `bangbang` toàn hệ thống và icon trong menu Desktop
	@mkdir -p "$(HOME)/.local/bin" "$(HOME)/.local/share/applications"
	@printf '#!/usr/bin/env bash\nexec make -s -C "%s" app\n' "$(BASE_DIR)" > "$(HOME)/.local/bin/bangbang"
	@chmod +x "$(HOME)/.local/bin/bangbang"
	@printf '[Desktop Entry]\nName=BangBangSun\nExec=%s/.local/bin/bangbang\nType=Application\nCategories=Game;\n' "$(HOME)" > "$(HOME)/.local/share/applications/bangbang.desktop"
	@echo "Installed: ~/.local/bin/bangbang"

help: ## Hiện danh sách lệnh
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk -F ':.*?## ' '{printf "make %-12s %s\n", $$1, $$2}'
