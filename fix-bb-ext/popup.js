const posXEl = document.getElementById("posX");
const posYEl = document.getElementById("posY");
const countEl = document.getElementById("count");
const delayEl = document.getElementById("delayMs");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const statusEl = document.getElementById("status");

// Tỷ lệ trong viewport tab đo từ BangBangSun (1024x521 viewport)
const PRESETS = {
  left5: { rx: 451.5 / 1024, ry: (433.5 - 55) / 521 },
  right5: { rx: 609.5 / 1024, ry: (432.5 - 55) / 521 },
};

function savePrefs() {
  chrome.storage.local.set({
    x: Number(posXEl.value),
    y: Number(posYEl.value),
    count: Number(countEl.value),
    delayMs: Number(delayEl.value),
  });
}

chrome.storage.local.get(["x", "y", "count", "delayMs"], (res) => {
  if (typeof res.x === "number") posXEl.value = res.x;
  if (typeof res.y === "number") posYEl.value = res.y;
  if (typeof res.count === "number") countEl.value = res.count;
  if (typeof res.delayMs === "number") delayEl.value = res.delayMs;
});

function getActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => resolve(tabs[0]));
  });
}

async function applyPreset(key) {
  const tab = await getActiveTab();
  if (!tab) return;
  chrome.tabs.executeScript(
    tab.id,
    { code: "({ w: window.innerWidth, h: window.innerHeight })" },
    (results) => {
      if (chrome.runtime.lastError || !results || !results[0]) return;
      const { w, h } = results[0];
      posXEl.value = Math.round(PRESETS[key].rx * w);
      posYEl.value = Math.round(PRESETS[key].ry * h);
      savePrefs();
      statusEl.textContent = `Đã đặt toạ độ (${posXEl.value}, ${posYEl.value}) theo khung ${w}×${h}.`;
    }
  );
}

document.getElementById("presetLeft5").addEventListener("click", () => applyPreset("left5"));
document.getElementById("presetRight5").addEventListener("click", () => applyPreset("right5"));

document.getElementById("pickBtn").addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (!tab) return;
  statusEl.textContent = "Hãy click 1 lần vào vị trí muốn auto trên tab...";
  chrome.tabs.executeScript(
    tab.id,
    {
      code: `(() => {
        const old = document.getElementById("__flash_pick_overlay");
        if (old) old.remove();
        const ov = document.createElement("div");
        ov.id = "__flash_pick_overlay";
        ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(0,0,0,0.12);";
        ov.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const x = Math.round(e.clientX);
          const y = Math.round(e.clientY);
          ov.remove();
          chrome.storage.local.set({ x, y });
        }, { capture: true, once: true });
        document.documentElement.appendChild(ov);
      })();`,
    },
    () => {
      if (chrome.runtime.lastError) {
        statusEl.innerHTML = `<span class="err">Không thể chọn trên tab này: ${chrome.runtime.lastError.message}</span>`;
      } else {
        window.close();
      }
    }
  );
});

startBtn.addEventListener("click", async () => {
  savePrefs();
  const tab = await getActiveTab();
  if (!tab) return;
  chrome.runtime.sendMessage({
    type: "startAutoClick",
    tabId: tab.id,
    x: Number(posXEl.value),
    y: Number(posYEl.value),
    total: Number(countEl.value),
    delayMs: Number(delayEl.value),
  });
  refreshStatus();
});

stopBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "stopAutoClick" }, refreshStatus);
});

function refreshStatus() {
  chrome.runtime.sendMessage({ type: "getStatus" }, (st) => {
    if (!st) return;
    if (st.running) {
      startBtn.style.display = "none";
      stopBtn.style.display = "block";
      statusEl.textContent = `Đang chạy: ${st.done}/${st.total} tại (${st.x}, ${st.y})`;
    } else {
      startBtn.style.display = "block";
      stopBtn.style.display = "none";
      if (st.lastError) {
        statusEl.innerHTML = `<span class="err">Lỗi: ${st.lastError}</span>`;
      } else if (st.done > 0) {
        statusEl.textContent = `Đã xong ${st.done}/${st.total} lần tại (${st.x}, ${st.y}).`;
      }
    }
  });
}

[posXEl, posYEl, countEl, delayEl].forEach((el) => el.addEventListener("change", savePrefs));
refreshStatus();
setInterval(refreshStatus, 300);
