let cachedCookie = "";

function refreshCookies() {
  chrome.cookies.getAll({ domain: "bangbangsun.id.vn" }, (cookies) => {
    cachedCookie = (cookies || []).map((c) => `${c.name}=${c.value}`).join("; ");
  });
}

refreshCookies();
chrome.cookies.onChanged.addListener((info) => {
  if (info.cookie && info.cookie.domain.includes("bangbangsun.id.vn")) {
    refreshCookies();
  }
});

function allowFlashEverywhere() {
  if (!chrome.contentSettings || !chrome.contentSettings.plugins) return;
  for (const primaryPattern of [
    "<all_urls>",
    "https://*/*",
    "http://*/*",
    "file:///*",
  ]) {
    chrome.contentSettings.plugins.set(
      { primaryPattern, setting: "allow" },
      () => {
        void chrome.runtime.lastError;
      }
    );
  }
}

allowFlashEverywhere();
if (chrome.runtime && chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(allowFlashEverywhere);
}
if (chrome.runtime && chrome.runtime.onInstalled) {
  chrome.runtime.onInstalled.addListener(allowFlashEverywhere);
}

chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    const headers = (details.responseHeaders || []).map((h) => {
      if (h.name.toLowerCase() === "set-cookie" && h.value) {
        let v = h.value;
        if (/;\s*samesite=/i.test(v)) {
          v = v.replace(/;\s*samesite=[^;]*/i, "; SameSite=None");
        } else {
          v += "; SameSite=None";
        }
        if (!/;\s*secure\b/i.test(v)) {
          v += "; Secure";
        }
        return { name: h.name, value: v };
      }
      return h;
    });
    return { responseHeaders: headers };
  },
  { urls: ["*://*.bangbangsun.id.vn/*"] },
  ["blocking", "responseHeaders", "extraHeaders"]
);

chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const headers = details.requestHeaders || [];
    let hasCookie = false;
    for (const h of headers) {
      const name = h.name.toLowerCase();
      if (name === "cookie") hasCookie = true;
      if (name === "sec-fetch-site" && h.value === "cross-site") {
        h.value = "same-origin";
      }
    }
    if (!hasCookie && cachedCookie) {
      headers.push({ name: "Cookie", value: cachedCookie });
    }
    return { requestHeaders: headers };
  },
  { urls: ["*://*.bangbangsun.id.vn/*"] },
  ["blocking", "requestHeaders", "extraHeaders"]
);

// === Built-in OS-level Flash Auto Clicker (Native Messaging -> /dev/uinput) ===
const NATIVE_HOST = "com.flashbrowser.autoclick";

const clickState = {
  running: false,
  tabId: null,
  done: 0,
  total: 30,
  delayMs: 1000,
  x: 0,
  y: 0,
  lastError: "",
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function connectNativeMouse() {
  return new Promise((resolve, reject) => {
    let port;
    try {
      port = chrome.runtime.connectNative(NATIVE_HOST);
    } catch (e) {
      return reject(e);
    }
    let settled = false;
    const onDisconnect = () => {
      if (!settled) {
        settled = true;
        const msg = chrome.runtime.lastError
          ? chrome.runtime.lastError.message
          : "Native host disconnected";
        reject(new Error(msg));
      }
    };
    const onMsg = (resp) => {
      if (!settled) {
        settled = true;
        port.onDisconnect.removeListener(onDisconnect);
        port.onMessage.removeListener(onMsg);
        if (resp && resp.ok) resolve(port);
        else reject(new Error((resp && resp.error) || "uinput init failed"));
      }
    };
    port.onDisconnect.addListener(onDisconnect);
    port.onMessage.addListener(onMsg);
    port.postMessage({ cmd: "ping" });
  });
}

function nativeClick(port, sx, sy, screenW, screenH) {
  return new Promise((resolve, reject) => {
    const onDisconnect = () => {
      const msg = chrome.runtime.lastError
        ? chrome.runtime.lastError.message
        : "Native host disconnected";
      reject(new Error(msg));
    };
    const onMsg = (resp) => {
      port.onDisconnect.removeListener(onDisconnect);
      port.onMessage.removeListener(onMsg);
      if (resp && resp.ok) resolve();
      else reject(new Error((resp && resp.error) || "Click failed"));
    };
    port.onDisconnect.addListener(onDisconnect);
    port.onMessage.addListener(onMsg);
    port.postMessage({
      cmd: "click",
      x: Math.round(sx),
      y: Math.round(sy),
      screenW: Math.round(screenW || 1920),
      screenH: Math.round(screenH || 1080),
    });
  });
}

function notifyHud(tabId, payload) {
  if (tabId == null) return;
  const json = JSON.stringify(payload);
  chrome.tabs.executeScript(
    tabId,
    { code: `if (window.__flashHudUpdate) window.__flashHudUpdate(${json});` },
    () => {
      void chrome.runtime.lastError;
    }
  );
}

function ensureOverlayMarker(tabId) {
  chrome.tabs.executeScript(
    tabId,
    {
      code: `(() => {
        if (window.__flashHudUpdate) return;
        let s = document.getElementById("__flash_autoclick_style");
        if (!s) {
          s = document.createElement("style");
          s.id = "__flash_autoclick_style";
          s.textContent = "@keyframes __flashPulse{0%{transform:translate(-50%,-50%) scale(0.4);opacity:1}100%{transform:translate(-50%,-50%) scale(2.4);opacity:0}}";
          document.head.appendChild(s);
        }
        window.__flashHudUpdate = (ev) => {
          if (ev.kind !== "pulse") return;
          const r = document.createElement("div");
          r.style.cssText = "position:fixed;left:"+ev.x+"px;top:"+ev.y+"px;width:28px;height:28px;border-radius:50%;border:3px solid #ffd166;box-shadow:0 0 14px #ff9f43;z-index:2147483647;pointer-events:none;animation:__flashPulse 0.55s ease-out forwards;";
          document.documentElement.appendChild(r);
          const t = document.createElement("div");
          t.style.cssText = "position:fixed;left:"+(ev.x+14)+"px;top:"+(ev.y-20)+"px;padding:2px 6px;border-radius:4px;background:rgba(24,26,32,0.9);color:#7bed9f;font:700 11px system-ui;z-index:2147483647;pointer-events:none;";
          t.textContent = ev.done + "/" + ev.total;
          document.documentElement.appendChild(t);
          setTimeout(() => { r.remove(); t.remove(); }, 600);
        };
      })();`,
    },
    () => {
      void chrome.runtime.lastError;
    }
  );
}

function resolveTabScreenCoords(tabId, clientX, clientY) {
  return new Promise((resolve) => {
    chrome.tabs.executeScript(
      tabId,
      {
        code: `(() => {
          const border = Math.round((window.outerWidth - window.innerWidth) / 2);
          const topBar = window.outerHeight - window.innerHeight - border;
          return {
            sx: Math.round(window.screenX + border + ${Math.round(clientX)}),
            sy: Math.round(window.screenY + Math.max(0, topBar) + ${Math.round(clientY)}),
            sw: window.screen.width,
            sh: window.screen.height,
          };
        })()`,
      },
      (res) => {
        if (chrome.runtime.lastError || !res || !res[0]) {
          resolve({ sx: clientX, sy: clientY, sw: 1920, sh: 1080 });
        } else {
          resolve(res[0]);
        }
      }
    );
  });
}

function updateBadge() {
  if (clickState.running) {
    chrome.browserAction.setBadgeText({ text: `${clickState.done}` });
    chrome.browserAction.setBadgeBackgroundColor({ color: "#e67e22" });
  } else {
    chrome.browserAction.setBadgeText({ text: "" });
  }
}

async function runAutoClick({ tabId, x, y, sx, sy, screenW, screenH, total, delayMs }) {
  if (clickState.running) return;
  clickState.running = true;
  clickState.tabId = tabId;
  clickState.done = 0;
  clickState.total = total;
  clickState.delayMs = delayMs;
  clickState.x = Math.round(x);
  clickState.y = Math.round(y);
  clickState.lastError = "";
  updateBadge();
  ensureOverlayMarker(tabId);

  let port = null;
  try {
    let targetSX = sx;
    let targetSY = sy;
    let sw = screenW;
    let sh = screenH;
    if (typeof targetSX !== "number" || typeof targetSY !== "number") {
      const mapped = await resolveTabScreenCoords(tabId, clickState.x, clickState.y);
      targetSX = mapped.sx;
      targetSY = mapped.sy;
      sw = mapped.sw;
      sh = mapped.sh;
    }

    port = await connectNativeMouse();
    for (let i = 1; i <= total; i++) {
      if (!clickState.running) break;
      await nativeClick(port, targetSX, targetSY, sw, sh);
      clickState.done = i;
      updateBadge();
      notifyHud(tabId, {
        kind: "pulse",
        done: i,
        total,
        x: clickState.x,
        y: clickState.y,
      });
      if (i < total && clickState.running) {
        await sleep(delayMs);
      }
    }
  } catch (err) {
    clickState.lastError = err && err.message ? err.message : String(err);
  } finally {
    if (port) {
      try {
        port.disconnect();
      } catch (_e) {}
    }
    clickState.running = false;
    updateBadge();
    notifyHud(tabId, {
      kind: "done",
      done: clickState.done,
      total,
      x: clickState.x,
      y: clickState.y,
      error: clickState.lastError,
    });
  }
}

const PRESETS = {
  left5: { rx: 451.5 / 1024, ry: (433.5 - 55) / 521 },
  right5: { rx: 609.5 / 1024, ry: (432.5 - 55) / 521 },
};

function startPresetOnActiveTab(presetKey) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab) return;
    chrome.tabs.executeScript(
      tab.id,
      { code: "({ w: window.innerWidth, h: window.innerHeight })" },
      (results) => {
        if (chrome.runtime.lastError || !results || !results[0]) return;
        const { w, h } = results[0];
        const x = Math.round(PRESETS[presetKey].rx * w);
        const y = Math.round(PRESETS[presetKey].ry * h);
        chrome.storage.local.get(["count", "delayMs"], (cfg) => {
          runAutoClick({
            tabId: tab.id,
            x,
            y,
            total: Math.max(1, Number(cfg.count) || 30),
            delayMs: Math.max(100, Number(cfg.delayMs) || 1000),
          });
        });
      }
    );
  });
}

if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === "stop-click") {
      clickState.running = false;
      updateBadge();
    } else if (command === "run-left5") {
      startPresetOnActiveTab("left5");
    } else if (command === "run-right5") {
      startPresetOnActiveTab("right5");
    }
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;
  if (msg.type === "getStatus") {
    sendResponse({ ...clickState });
    return;
  }
  if (msg.type === "stopAutoClick") {
    clickState.running = false;
    updateBadge();
    sendResponse({ ok: true });
    return;
  }
  if (msg.type === "startAutoClick" || msg.type === "startAutoClickFromTab") {
    const tabId = msg.tabId || (sender && sender.tab && sender.tab.id);
    if (!tabId) {
      sendResponse({ ok: false });
      return;
    }
    runAutoClick({
      tabId,
      x: msg.x,
      y: msg.y,
      sx: typeof msg.sx === "number" ? msg.sx : undefined,
      sy: typeof msg.sy === "number" ? msg.sy : undefined,
      screenW: msg.screenW,
      screenH: msg.screenH,
      total: Math.max(1, Number(msg.total) || 30),
      delayMs: Math.max(100, Number(msg.delayMs) || 1000),
    });
    sendResponse({ ok: true });
    return;
  }
});
