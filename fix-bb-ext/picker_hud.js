(() => {
  const ROOT_ID = "__flash_autoclick_root";
  const STYLE_ID = "__flash_autoclick_style";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      @keyframes __flashPulse {
        0%   { transform: translate(-50%, -50%) scale(0.4); opacity: 1; }
        100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
      }
      @keyframes __flashTargetBeat {
        0%, 100% { transform: translate(-50%, -50%) scale(1); }
        50%      { transform: translate(-50%, -50%) scale(1.12); }
      }
    `;
    document.head.appendChild(style);
  }

  let root = document.getElementById(ROOT_ID);
  if (root) root.remove();

  root = document.createElement("div");
  root.id = ROOT_ID;
  root.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:system-ui,sans-serif;";

  const pickerLayer = document.createElement("div");
  pickerLayer.style.cssText = "position:fixed;inset:0;cursor:crosshair;background:rgba(0,0,0,0.16);pointer-events:auto;";

  const hoverBadge = document.createElement("div");
  hoverBadge.style.cssText = "position:fixed;padding:4px 8px;border-radius:6px;background:rgba(20,22,28,0.92);color:#ffd166;font-size:12px;font-weight:700;border:1px solid #f7b731;pointer-events:none;transform:translate(14px,14px);white-space:nowrap;";
  hoverBadge.textContent = "Rê chuột tới nút cần bấm rồi click 1 cái";

  const marker = document.createElement("div");
  marker.style.cssText = "display:none;position:fixed;width:28px;height:28px;border-radius:50%;border:2.5px solid #ff5722;box-shadow:0 0 12px rgba(255,87,34,0.9),inset 0 0 6px rgba(255,193,7,0.7);background:rgba(255,87,34,0.16);pointer-events:none;transform:translate(-50%,-50%);animation:__flashTargetBeat 1.2s ease-in-out infinite;";
  const dot = document.createElement("div");
  dot.style.cssText = "position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:#ffeb3b;transform:translate(-50%,-50%);";
  marker.appendChild(dot);

  const hud = document.createElement("div");
  hud.style.cssText = "position:fixed;top:12px;right:12px;width:315px;padding:12px;border-radius:10px;background:rgba(24,26,32,0.96);color:#e8eaed;border:1px solid #3c4252;box-shadow:0 8px 28px rgba(0,0,0,0.55);pointer-events:auto;font-size:12px;";
  hud.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="color:#f7b731;font-size:13px;">🎯 Flash Auto Clicker</strong>
      <button id="__fh_close" style="background:none;border:none;color:#9aa4b2;cursor:pointer;font-size:15px;line-height:1;">✕</button>
    </div>
    <div id="__fh_msg" style="margin-bottom:8px;color:#ffd166;line-height:1.4;">
      Bước 1: Di chuột từ từ vào nút cần bấm rồi <b>click 1 lần</b>.
    </div>
    <div id="__fh_coords_box" style="display:none;margin-bottom:8px;padding:8px;background:#23262f;border-radius:6px;">
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">
        <span style="color:#b0b7c3;">X:</span>
        <input id="__fh_x" type="number" min="0" style="width:68px;padding:3px 5px;background:#181a20;color:#fff;border:1px solid #3c4252;border-radius:4px;">
        <span style="color:#b0b7c3;">Y:</span>
        <input id="__fh_y" type="number" min="0" style="width:68px;padding:3px 5px;background:#181a20;color:#fff;border:1px solid #3c4252;border-radius:4px;">
        <span id="__fh_screen_lbl" style="color:#7bed9f;font-size:11px;"></span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <span style="color:#b0b7c3;">Số lần:</span>
        <input id="__fh_count" type="number" min="1" max="9999" value="30" style="width:54px;padding:3px 5px;background:#181a20;color:#fff;border:1px solid #3c4252;border-radius:4px;">
        <span style="color:#b0b7c3;">Delay(ms):</span>
        <input id="__fh_delay" type="number" min="100" step="100" value="1000" style="width:62px;padding:3px 5px;background:#181a20;color:#fff;border:1px solid #3c4252;border-radius:4px;">
      </div>
    </div>
    <div id="__fh_actions_confirm" style="display:none;gap:6px;">
      <button id="__fh_start" style="flex:1;padding:7px;border:none;border-radius:6px;background:#27ae60;color:#fff;font-weight:700;cursor:pointer;">✅ Xác nhận & Auto</button>
      <button id="__fh_repick" style="padding:7px 10px;border:none;border-radius:6px;background:#2d4b73;color:#fff;font-weight:600;cursor:pointer;">Chọn lại</button>
    </div>
    <div id="__fh_actions_run" style="display:none;gap:6px;align-items:center;">
      <div id="__fh_progress" style="flex:1;color:#7bed9f;font-weight:700;">Đang chạy...</div>
      <button id="__fh_stop" style="padding:7px 12px;border:none;border-radius:6px;background:#c0392b;color:#fff;font-weight:700;cursor:pointer;">⏹ Dừng</button>
    </div>
  `;

  root.appendChild(pickerLayer);
  root.appendChild(hoverBadge);
  root.appendChild(marker);
  root.appendChild(hud);
  document.documentElement.appendChild(root);

  const msgEl = hud.querySelector("#__fh_msg");
  const coordsBox = hud.querySelector("#__fh_coords_box");
  const xInput = hud.querySelector("#__fh_x");
  const yInput = hud.querySelector("#__fh_y");
  const screenLbl = hud.querySelector("#__fh_screen_lbl");
  const countInput = hud.querySelector("#__fh_count");
  const delayInput = hud.querySelector("#__fh_delay");
  const confirmRow = hud.querySelector("#__fh_actions_confirm");
  const runRow = hud.querySelector("#__fh_actions_run");
  const progressEl = hud.querySelector("#__fh_progress");

  let baseClientX = 0;
  let baseClientY = 0;
  let baseScreenX = 0;
  let baseScreenY = 0;

  chrome.storage.local.get(["count", "delayMs"], (cfg) => {
    if (typeof cfg.count === "number") countInput.value = cfg.count;
    if (typeof cfg.delayMs === "number") delayInput.value = cfg.delayMs;
  });

  function showMarker(x, y) {
    marker.style.left = `${x}px`;
    marker.style.top = `${y}px`;
    marker.style.display = "block";
  }

  function spawnRipple(x, y, label) {
    const ring = document.createElement("div");
    ring.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:26px;height:26px;border-radius:50%;border:3px solid #ffd166;box-shadow:0 0 14px #ff9f43;pointer-events:none;animation:__flashPulse 0.55s ease-out forwards;`;
    root.appendChild(ring);
    if (label) {
      const tag = document.createElement("div");
      tag.style.cssText = `position:fixed;left:${x + 14}px;top:${y - 20}px;padding:2px 6px;border-radius:4px;background:rgba(24,26,32,0.9);color:#7bed9f;font-size:11px;font-weight:700;pointer-events:none;`;
      tag.textContent = label;
      root.appendChild(tag);
      setTimeout(() => tag.remove(), 600);
    }
    setTimeout(() => ring.remove(), 600);
  }

  function currentScreenCoords() {
    const cx = Number(xInput.value) || 0;
    const cy = Number(yInput.value) || 0;
    return {
      x: cx,
      y: cy,
      sx: Math.round(baseScreenX + (cx - baseClientX)),
      sy: Math.round(baseScreenY + (cy - baseClientY)),
    };
  }

  function enterPickMode() {
    pickerLayer.style.display = "block";
    hoverBadge.style.display = "block";
    marker.style.display = "none";
    coordsBox.style.display = "none";
    confirmRow.style.display = "none";
    runRow.style.display = "none";
    msgEl.innerHTML = "Bước 1: Di chuột từ từ vào nút cần bấm rồi <b>click 1 lần</b>.";
  }

  function enterConfirmMode(cx, cy, sx, sy) {
    pickerLayer.style.display = "none";
    hoverBadge.style.display = "none";
    baseClientX = cx;
    baseClientY = cy;
    baseScreenX = sx;
    baseScreenY = sy;
    xInput.value = cx;
    yInput.value = cy;
    screenLbl.textContent = `(${sx},${sy})`;
    showMarker(cx, cy);
    coordsBox.style.display = "block";
    confirmRow.style.display = "flex";
    runRow.style.display = "none";
    msgEl.innerHTML = "Bước 2: Kiểm tra vòng ngắm màu cam tại toạ độ rồi bấm <b>Xác nhận & Auto</b>.";
    chrome.storage.local.set({ x: cx, y: cy, sx, sy });
  }

  pickerLayer.addEventListener("mousemove", (e) => {
    const x = Math.round(e.clientX);
    const y = Math.round(e.clientY);
    hoverBadge.style.left = `${x}px`;
    hoverBadge.style.top = `${y}px`;
    hoverBadge.textContent = `X=${x}, Y=${y} (click để chọn)`;
  });

  pickerLayer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    enterConfirmMode(
      Math.round(e.clientX),
      Math.round(e.clientY),
      Math.round(e.screenX),
      Math.round(e.screenY)
    );
  });

  [xInput, yInput].forEach((inp) => {
    inp.addEventListener("input", () => {
      const { x, y, sx, sy } = currentScreenCoords();
      screenLbl.textContent = `(${sx},${sy})`;
      showMarker(x, y);
      chrome.storage.local.set({ x, y, sx, sy });
    });
  });

  hud.querySelector("#__fh_repick").addEventListener("click", enterPickMode);

  hud.querySelector("#__fh_close").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "stopAutoClick" });
    root.remove();
  });

  hud.querySelector("#__fh_start").addEventListener("click", () => {
    const { x, y, sx, sy } = currentScreenCoords();
    const total = Math.max(1, Number(countInput.value) || 30);
    const delayMs = Math.max(100, Number(delayInput.value) || 1000);
    chrome.storage.local.set({ x, y, sx, sy, count: total, delayMs });

    confirmRow.style.display = "none";
    coordsBox.style.display = "none";
    runRow.style.display = "flex";
    progressEl.textContent = `Đang chạy: 0/${total} tại (${x}, ${y})`;
    msgEl.textContent = "Đang auto click thật qua hệ thống...";

    chrome.runtime.sendMessage({
      type: "startAutoClickFromTab",
      x,
      y,
      sx,
      sy,
      screenW: window.screen.width,
      screenH: window.screen.height,
      total,
      delayMs,
    });
  });

  hud.querySelector("#__fh_stop").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "stopAutoClick" });
  });

  window.__flashHudUpdate = (ev) => {
    if (!document.getElementById(ROOT_ID)) return;
    if (ev.kind === "pulse") {
      showMarker(ev.x, ev.y);
      spawnRipple(ev.x, ev.y, `${ev.done}/${ev.total}`);
      progressEl.textContent = `Đang chạy: ${ev.done}/${ev.total} tại (${ev.x}, ${ev.y})`;
    } else if (ev.kind === "done") {
      runRow.style.display = "none";
      confirmRow.style.display = "flex";
      coordsBox.style.display = "block";
      msgEl.innerHTML = ev.error
        ? `<span style="color:#ff6b6b;">Lỗi: ${ev.error}</span>`
        : `<span style="color:#7bed9f;">✅ Hoàn tất ${ev.done}/${ev.total} lần tại (${ev.x}, ${ev.y}).</span>`;
    }
  };
})();
