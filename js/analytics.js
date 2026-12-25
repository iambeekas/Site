/* Optional first-party analytics for bikasb.com.np. No visitor IDs or query strings. */
(() => {
  "use strict";
  const CONSENT_KEY = "bikasb-analytics-consent";
  let queue = [];
  let flushTimer = null;

  function choice() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (_) { return "no"; }
  }
  function token(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48);
  }
  function pageKey() {
    const last = location.pathname.split("/").filter(Boolean).pop() || "home";
    return token(last.replace(/\.html?$/i, "")) || "home";
  }
  function pagePath() {
    let path = location.pathname.replace(/\/{2,}/g, "/");
    if (/\/post(?:\.html?)?$/i.test(path)) {
      const heading = document.querySelector("h1");
      const title = token(heading && heading.textContent);
      if (title) path = "/blog/" + title;
    }
    return path.length > 180 ? path.slice(0, 180) : path;
  }
  function trackPageViewWhenReady() {
    if (!/\/post(?:\.html?)?$/i.test(location.pathname) || document.querySelector(".post-title")) {
      track("page_view", pageKey());
      return;
    }
    const root = document.getElementById("post-root") || document.body;
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      observer.disconnect();
      track("page_view", pageKey());
    };
    const observer = new MutationObserver(() => {
      if (document.querySelector(".post-title")) send();
    });
    observer.observe(root, { childList: true, subtree: true });
    setTimeout(send, 10000);
  }
  function deviceType() {
    const width = window.innerWidth || 0;
    if (width < 600) return "mobile";
    if (width < 1024) return "tablet";
    return "desktop";
  }
  function flush() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    if (choice() !== "yes" || !queue.length) { queue = []; return; }
    const events = queue.splice(0, 20);
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events }),
      credentials: "same-origin",
      cache: "no-store",
      keepalive: true
    }).catch(() => {});
    if (queue.length) flushTimer = setTimeout(flush, 1000);
  }
  function sizeBucket(files) {
    if (!files || !files.length) return "unknown";
    const total = Array.from(files).reduce((sum, file) => sum + (Number(file.size) || 0), 0);
    if (total < 1024 * 1024) return "lt_1mb";
    if (total < 5 * 1024 * 1024) return "1_5mb";
    if (total < 10 * 1024 * 1024) return "5_10mb";
    if (total <= 25 * 1024 * 1024) return "10_25mb";
    if (total <= 50 * 1024 * 1024) return "25_50mb";
    if (total <= 100 * 1024 * 1024) return "50_100mb";
    return "over_100mb";
  }
  function track(type, targetId, files, durationMs) {
    if (choice() !== "yes") return;
    queue.push({
      type, toolId: token(targetId) || pageKey(), pagePath: pagePath(), deviceType: deviceType(),
      fileSizeBucket: sizeBucket(files),
      durationMs: Math.max(0, Math.min(86400000, Math.round(durationMs || 0)))
    });
    if (queue.length >= 10) flush();
    else if (!flushTimer) flushTimer = setTimeout(flush, 1200);
  }
  function createConsentPanel() {
    let panel = document.getElementById("analytics-consent");
    if (panel) return panel;
    panel = document.createElement("aside");
    panel.id = "analytics-consent";
    panel.setAttribute("aria-label", "Analytics preferences");
    panel.style.cssText = "position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:760px;margin:auto;padding:16px 18px;background:#171b24;color:#fff;border:1px solid #424b5b;border-radius:12px;box-shadow:0 8px 32px #0005;font:14px/1.5 system-ui,sans-serif;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap";
    const copy = document.createElement("div");
    const heading = document.createElement("strong");
    heading.textContent = "Help improve Business Bikas Solution";
    const desc = document.createElement("p");
    desc.textContent = "Allow privacy-focused analytics for page visits and sessions. Random first-party IDs are hashed on our server and session records expire after 35 days. No names, form contents, IP addresses, or full referrer URLs are stored.";
    desc.style.cssText = "margin:4px 0 0;color:#d1d5db;max-width:490px";
    copy.append(heading, desc);
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    function makeButton(id, label, primary) {
      const button = document.createElement("button");
      button.id = id;
      button.type = "button";
      button.textContent = label;
      button.style.cssText = "border:1px solid " + (primary ? "#e4002b" : "#9ca3af") + ";border-radius:7px;padding:8px 12px;background:" + (primary ? "#e4002b" : "transparent") + ";color:#fff;font:600 13px system-ui;cursor:pointer";
      return button;
    }
    actions.append(makeButton("analytics-reject", "Decline", false), makeButton("analytics-accept", "Allow analytics", true));
    panel.append(copy, actions);
    document.body.append(panel);
    return panel;
  }
  function renderConsent() {
    const panel = createConsentPanel();
    panel.hidden = choice() === "yes" || choice() === "no";
    panel.style.display = panel.hidden ? "none" : "flex";
    const status = document.getElementById("analytics-consent-status");
    if (status) status.textContent = choice() === "yes" ? "Optional analytics enabled." : choice() === "no" ? "Optional analytics disabled." : "No choice saved.";
  }
  function setChoice(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (_) {}
    renderConsent();
    if (value === "yes") { trackPageViewWhenReady(); startSessionMeasurement(); }
    else { queue = []; try { localStorage.removeItem(VISITOR_KEY); localStorage.removeItem(VISITOR_TIME_KEY); sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(ACTIVITY_KEY); } catch (_) {} }
  }

  document.addEventListener("click", event => {
    if (choice() !== "yes") return;
    const element = event.target && event.target.closest
      ? event.target.closest("a,button,[role='button'],input[type='button'],input[type='submit']")
      : null;
    if (!element || element.closest("#analytics-consent")) return;
    const page = pageKey();
    const href = element.tagName === "A" ? element.getAttribute("href") || "" : "";
    let type = "button_click";
    let target = element.getAttribute("data-analytics-id") || element.id || "";
    if (href) {
      let parsed;
      try { parsed = new URL(href, location.href); } catch (_) {}
      const path = parsed ? parsed.pathname : href;
      const isDownload = element.hasAttribute("download") || /\.(pdf|csv|xlsx?|docx?|pptx?|zip|png|jpe?g)$/i.test(path);
      if (isDownload) type = "download_click";
      else if (parsed && parsed.origin !== location.origin) type = "external_link_click";
      else type = "internal_link_click";
      if (!target && parsed) target = parsed.pathname;
    }
    if (!target) target = element.tagName.toLowerCase();
    track(type, target);
  });

  document.addEventListener("click", event => {
    const button = event.target && event.target.closest
      ? event.target.closest("#analytics-accept,#analytics-reject")
      : null;
    if (button) setChoice(button.id === "analytics-accept" ? "yes" : "no");
  });
  const settingsButton = document.getElementById("analytics-settings");
  settingsButton?.addEventListener("click", () => {
    const panel = createConsentPanel();
    panel.hidden = false;
    panel.style.display = "flex";
    panel.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  const VISITOR_KEY = "bikasb-analytics-visitor-v2";
  const VISITOR_TIME_KEY = "bikasb-analytics-visitor-time-v2";
  const SESSION_KEY = "bikasb-analytics-session-v2";
  const ACTIVITY_KEY = "bikasb-analytics-activity-v2";
  const SESSION_TIMEOUT = 30 * 60 * 1000;
  function randomId() {
    const bytes = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
    return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  }
  function sourceCategory() {
    let host = "";
    try { host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./,""); } catch (_) {}
    const params = new URLSearchParams(location.search);
    const campaign = (params.get("utm_source") || "").toLowerCase();
    const candidate = campaign || host;
    if (!candidate) return "direct";
    if (/google/.test(candidate)) return "google";
    if (/bing/.test(candidate)) return "bing";
    if (/yahoo/.test(candidate)) return "yahoo";
    if (/facebook|fb\./.test(candidate)) return "facebook";
    if (/instagram/.test(candidate)) return "instagram";
    if (/linkedin/.test(candidate)) return "linkedin";
    if (/youtube|youtu\.be/.test(candidate)) return "youtube";
    if (/chatgpt|openai/.test(candidate)) return "chatgpt";
    return "other";
  }
  function sessionIdentity() {
    try {
      let visitor = localStorage.getItem(VISITOR_KEY);
      const visitorTime = Number(localStorage.getItem(VISITOR_TIME_KEY) || 0);
      if (!/^[a-f0-9]{32}$/i.test(visitor || "") || !visitorTime || Date.now()-visitorTime>90*86400000) {
        visitor = randomId(); localStorage.setItem(VISITOR_KEY,visitor); localStorage.setItem(VISITOR_TIME_KEY,String(Date.now()));
      }
      let session = sessionStorage.getItem(SESSION_KEY);
      const last = Number(sessionStorage.getItem(ACTIVITY_KEY) || 0);
      if (!/^[a-f0-9]{32}$/i.test(session || "") || !last || Date.now()-last>SESSION_TIMEOUT) {
        session = randomId(); sessionStorage.setItem(SESSION_KEY,session); sessionStarted = false; engagementSent = false;
      }
      sessionStorage.setItem(ACTIVITY_KEY,String(Date.now()));
      return {visitorId:visitor,sessionId:session};
    } catch (_) { return null; }
  }
  let sessionStarted = false;
  let engagementSent = false;
  function sendSession(type) {
    if (choice() !== "yes" || document.visibilityState === "hidden") return;
    const ids = sessionIdentity();
    if (!ids) return;
    if (!sessionStarted && type !== "page_view") type = "page_view";
    if (type === "page_view" && sessionStarted) return;
    if (type === "engagement" && engagementSent) return;
    if (type === "page_view") sessionStarted = true;
    if (type === "engagement") engagementSent = true;
    const payload = {
      type, ...ids, page: pagePath(), source: sourceCategory(), deviceType: deviceType()
    };
    fetch("/api/analytics/session", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload), credentials:"same-origin", cache:"no-store", keepalive:true
    }).catch(()=>{});
  }
  function startSessionMeasurement() {
    if (choice() !== "yes") return;
    sendSession("page_view");
    const heartbeat = () => sendSession("heartbeat");
    const onEngagement = () => sendSession("engagement");
    document.addEventListener("click",onEngagement,{once:true,passive:true});
    document.addEventListener("scroll",onEngagement,{once:true,passive:true});
    const timer = setInterval(heartbeat,20000);
    document.addEventListener("visibilitychange",() => {
      if (document.visibilityState === "visible") heartbeat();
      else return;
    });
  }

  window.addEventListener("pagehide", flush);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderConsent, { once: true });
  } else {
    renderConsent();
  }
  if (choice() === "yes") { trackPageViewWhenReady(); startSessionMeasurement(); }
  window.BikasBAnalytics = { track };
})();