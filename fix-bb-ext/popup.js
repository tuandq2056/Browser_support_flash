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

let savedCoords = { x: null, y: null, sx: null, sy: null };

function savePrefs(clearScreen = false) {
  const x = Number(posXEl.value);
  const y = Number(posYEl.value);
  const data = {
    x,
    y,
    count: Number(countEl.value),
    delayMs: Number(delayEl.value),
  };
  if (clearScreen) {
    savedCoords = { x, y, sx: null, sy: null };
    data.sx = null;
    data.sy = null;
  }
  chrome.storage.local.set(data);
}

chrome.storage.local.get(["x", "y", "sx", "sy", "count", "delayMs"], (res) => {
  if (typeof res.x === "number") posXEl.value = res.x;
  if (typeof res.y === "number") posYEl.value = res.y;
  if (typeof res.count === "number") countEl.value = res.count;
  if (typeof res.delayMs === "number") delayEl.value = res.delayMs;
  savedCoords = {
    x: typeof res.x === "number" ? res.x : null,
    y: typeof res.y === "number" ? res.y : null,
    sx: typeof res.sx === "number" ? res.sx : null,
    sy: typeof res.sy === "number" ? res.sy : null,
  };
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
      savePrefs(true);
      statusEl.textContent = `Đã đặt toạ độ (${posXEl.value}, ${posYEl.value}) theo khung ${w}×${h}.`;
    }
  );
}

document.getElementById("presetLeft5").addEventListener("click", () => applyPreset("left5"));
document.getElementById("presetRight5").addEventListener("click", () => applyPreset("right5"));

document.getElementById("pickBtn").addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (!tab) return;
  statusEl.textContent = "Đang mở bảng chọn điểm trên tab...";
  chrome.tabs.executeScript(tab.id, { file: "picker_hud.js" }, () => {
    if (chrome.runtime.lastError) {
      statusEl.innerHTML = `<span class="err">Không thể chọn trên tab này: ${chrome.runtime.lastError.message}</span>`;
    } else {
      window.close();
    }
  });
});

startBtn.addEventListener("click", async () => {
  const x = Number(posXEl.value);
  const y = Number(posYEl.value);
  const useSavedScreen =
    savedCoords.x === x &&
    savedCoords.y === y &&
    typeof savedCoords.sx === "number" &&
    typeof savedCoords.sy === "number";
  savePrefs(!useSavedScreen);
  const tab = await getActiveTab();
  if (!tab) return;
  chrome.runtime.sendMessage({
    type: "startAutoClick",
    tabId: tab.id,
    x,
    y,
    sx: useSavedScreen ? savedCoords.sx : undefined,
    sy: useSavedScreen ? savedCoords.sy : undefined,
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
