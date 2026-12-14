.PHONY: run app bangbang fps60 sw setup kill clean-cache shortcut help
.DEFAULT_GOAL := run

BASE_DIR    := $(CURDIR)
export FONTCONFIG_FILE := $(BASE_DIR)/fonts.conf

CHROME_BIN  := $(shell find "$(BASE_DIR)" -maxdepth 4 -type f -name chrome 2>/dev/null | head -n 1)
FLASH_SO    := $(shell find "$(BASE_DIR)" -maxdepth 6 -type f -name libpepflashplayer.so 2>/dev/null | head -n 1)
FLASH_VER   := 34.0.0.137
EXT_DIR     := $(BASE_DIR)/fix-bb-ext
PROFILE_DIR := $(BASE_DIR)/profile
URL         ?=
BB_URL      := https://bangbangsun.id.vn
UA          := Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36

# Cắt tối đa dịch vụ nền Chromium + tối ưu GPU/IPC cho Flash Browser / Game Client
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
  --silent-debugger-extension-api \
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
		echo "Run 'make setup' first."; \
		exit 1; \
	fi
endef

define PREPARE_PROFILE
	@mkdir -p "$(PROFILE_DIR)/NativeMessagingHosts"
	@python3 -c 'import hashlib, json, os; ext = os.path.realpath("$(EXT_DIR)"); eid = "".join(chr(ord("a") + int(c, 16)) for c in hashlib.sha256(ext.encode()).hexdigest()[:32]); m = {"name": "com.flashbrowser.autoclick", "description": "Flash Browser uinput click host", "path": os.path.join(ext, "native_click_host.py"), "type": "stdio", "allowed_origins": [f"chrome-extension://{eid}/"]}; json.dump(m, open("$(PROFILE_DIR)/NativeMessagingHosts/com.flashbrowser.autoclick.json", "w"), indent=2)'
	@chmod +x "$(EXT_DIR)/native_click_host.py"
	@if ! pgrep -f "$(CHROME_BIN)" >/dev/null 2>&1; then \
		mkdir -p "$(PROFILE_DIR)/Default"; \
		python3 -c 'import json, os; p = "$(PROFILE_DIR)/Default/Preferences"; d = json.load(open(p)) if os.path.exists(p) else {}; d.setdefault("profile", {}).setdefault("default_content_setting_values", {})["plugins"] = 1; d.setdefault("plugins", {}).update({"allow_outdated": True, "run_all_flash_in_allow_mode": True}); json.dump(d, open(p, "w"))'; \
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

run: ## Mở trình duyệt Flash đầy đủ (mặc định; truyền URL=... để mở thẳng trang)
	$(CHECK_BIN)
	$(PREPARE_PROFILE)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) $(if $(URL),"$(URL)")

app: ## Mở cửa sổ app gọn (truyền URL=... hoặc mặc định mở BangBangSun)
	$(CHECK_BIN)
	$(PREPARE_PROFILE)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --app="$(if $(URL),$(URL),$(BB_URL))"

bangbang: ## Mở nhanh cửa sổ game BangBangSun
	$(CHECK_BIN)
	$(PREPARE_PROFILE)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --app="$(BB_URL)"

fps60: ## Mở cửa sổ game BangBangSun ở chế độ 60 FPS (nếu server hỗ trợ)
	$(CHECK_BIN)
	$(PREPARE_PROFILE)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --app="$(BB_URL)/?fps=60"

sw: ## Chạy dự phòng bằng CPU rendering (swiftshader) nếu lỗi GPU
	$(CHECK_BIN)
	$(PREPARE_PROFILE)
	@"$(CHROME_BIN)" $(COMMON_FLAGS) --use-gl=swiftshader $(if $(URL),"$(URL)")

kill: ## Tắt sạch các tiến trình Chromium 87 đang chạy ngầm
	@-if [ -n "$(CHROME_BIN)" ]; then pkill -f "$(CHROME_BIN)" || true; fi

clean-cache: kill ## Xóa cache & fontconfig cache (giữ nguyên đăng nhập & profile)
	@rm -rf "$(PROFILE_DIR)/Default/Cache" "$(PROFILE_DIR)/Default/Code Cache" "$(PROFILE_DIR)/Default/GPUCache"
	@rm -rf "$${XDG_CACHE_HOME:-$(HOME)/.cache}/flash-fontconfig-cache" /tmp/flash-fontconfig-cache

shortcut: ## Tạo lệnh `flash-browser` toàn hệ thống và icon trong menu Desktop
	@mkdir -p "$(HOME)/.local/bin" "$(HOME)/.local/share/applications"
	@printf '#!/usr/bin/env bash\nexec make -s -C "%s" run URL="$${1:-}"\n' "$(BASE_DIR)" > "$(HOME)/.local/bin/flash-browser"
	@chmod +x "$(HOME)/.local/bin/flash-browser"
	@printf '[Desktop Entry]\nName=Flash Browser\nExec=%s/.local/bin/flash-browser %%u\nType=Application\nCategories=Network;Game;\n' "$(HOME)" > "$(HOME)/.local/share/applications/flash-browser.desktop"
	@echo "Installed: ~/.local/bin/flash-browser"

help: ## Hiện danh sách lệnh
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | awk -F ':.*?## ' '{printf "make %-12s %s\n", $$1, $$2}'
