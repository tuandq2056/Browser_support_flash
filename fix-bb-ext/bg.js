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
