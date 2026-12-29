/* Cartoon Studio Bangla — Firebase Cloud Messaging (FCM) ওয়েব পুশ।
   ওয়েবসাইট বন্ধ থাকলেও আপডেট/ঘোষণার নোটিফিকেশন যাবে।
   VAPID public key অ্যাডমিন প্যানেল থেকে Firestore app_config/push-এ
   বসানো হয় (public key, সিক্রেট নয়)। key না থাকলে এই ফাইল চুপচাপ
   আগের ব্রাউজার নোটিফিকেশন ব্যবস্থাতেই ছেড়ে দেয়।
   টোকেন লগইন করা ইউজারের users/{uid} ডকে fcmTokens তালিকায় সেভ হয়। */
(function () {
  "use strict";
  var CFG = window.CS_CONFIG || {};
  var FB = CFG.firebase || {};
  var FS = "https://firestore.googleapis.com/v1/projects/" + FB.projectId +
    "/databases/(default)/documents";
  var LS_TOKEN = "cs-fcm-token";
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  var vapidKey = CFG.fcmVapidKey || "";
  var cfgLoaded = false;
  var messaging = null;

  function session() {
    try { return JSON.parse(localStorage.getItem("cs-firebase-session") || "null"); }
    catch (e) { return null; }
  }
  function toast(msg) {
    if (window.__csToast) { window.__csToast(msg); return; }
    var d = document.createElement("div");
    d.textContent = msg;
    d.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#17171c;color:#fff;border:1px solid #FFD21F;padding:10px 18px;border-radius:12px;z-index:10000;max-width:90vw;text-align:center";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4200);
  }
  function fsValue(v) {
    if (typeof v === "boolean") return { booleanValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
    return { stringValue: String(v) };
  }
  function fsFields(obj) {
    var out = {};
    Object.keys(obj).forEach(function (k) { out[k] = fsValue(obj[k]); });
    return out;
  }
  function fsDecode(val) {
    if (!val) return null;
    if ("stringValue" in val) return val.stringValue;
    if ("booleanValue" in val) return val.booleanValue;
    if ("arrayValue" in val) return (val.arrayValue.values || []).map(fsDecode);
    return null;
  }
  function fsFetch(path, opts) {
    opts = opts || {};
    var s = session();
    var headers = { "Content-Type": "application/json" };
    if (s && s.idToken) headers["Authorization"] = "Bearer " + s.idToken;
    return fetch(FS + path, {
      method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) { }
        if (!r.ok) throw new Error((data && data.error && data.error.message) || ("HTTP " + r.status));
        return data;
      });
    });
  }

  /* অ্যাডমিনের বসানো VAPID key পড়া (app_config/push, সবার জন্য পঠনযোগ্য) */
  function loadConfig() {
    if (cfgLoaded) return Promise.resolve(vapidKey);
    if (!FB.projectId) return Promise.resolve(vapidKey);
    return fetch(FS + "/app_config/push").then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (doc) {
      cfgLoaded = true;
      var f = (doc && doc.fields) || {};
      var key = fsDecode(f.vapidKey) || "";
      var enabled = fsDecode(f.enabled);
      if (key && enabled !== false) vapidKey = key;
      else if (enabled === false) vapidKey = "";
      return vapidKey;
    }).catch(function () { cfgLoaded = true; return vapidKey; });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function getMessaging() {
    if (messaging) return Promise.resolve(messaging);
    var chain = Promise.resolve();
    if (!window.firebase || !window.firebase.initializeApp) {
      chain = chain.then(function () { return loadScript(SDK + "firebase-app-compat.js"); });
    }
    chain = chain.then(function () {
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(FB);
      }
      if (!window.firebase.messaging) return loadScript(SDK + "firebase-messaging-compat.js");
    }).then(function () {
      messaging = window.firebase.messaging();
      /* ওয়েবসাইট খোলা থাকলে পুশ এলে নোটিফিকেশন দেখানো */
      messaging.onMessage(function (payload) {
        var n = (payload && payload.notification) || {};
        var d = (payload && payload.data) || {};
        var title = n.title || d.title || "Cartoon Studio Bangla";
        var body = n.body || d.body || "";
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) {
            reg.showNotification(title, {
              body: body, icon: "/icon-192.png", badge: "/icon-192.png",
              data: { url: d.url || "/" }
            });
          }).catch(function () { toast(title + (body ? " — " + body : "")); });
        } else toast(title + (body ? " — " + body : ""));
      });
      return messaging;
    });
    return chain;
  }

  /* টোকেন users/{uid}-তে সেভ (লগইন থাকলে); না থাকলে পরে লগইনে সিঙ্ক হবে */
  function saveToken(token) {
    try { localStorage.setItem(LS_TOKEN, token); } catch (e) { }
    var s = session();
    if (!s || !s.user || !s.user.uid) return Promise.resolve(false);
    var uid = encodeURIComponent(s.user.uid);
    return fsFetch("/users/" + uid).then(function (doc) {
      var f = (doc && doc.fields) || {};
      var tokens = fsDecode(f.fcmTokens) || [];
      if (!Array.isArray(tokens)) tokens = [];
      if (tokens.indexOf(token) < 0) tokens.push(token);
      tokens = tokens.slice(-5); /* সর্বশেষ ৫টা ডিভাইস */
      var fields = {
        fcmTokens: tokens, pushEnabled: true,
        pushUpdatedAt: new Date().toISOString()
      };
      var mask = Object.keys(fields).map(function (k) {
        return "updateMask.fieldPaths=" + encodeURIComponent(k);
      }).join("&");
      return fsFetch("/users/" + uid + "?" + mask, {
        method: "PATCH", body: { fields: fsFields(fields) }
      }).then(function () { return true; });
    }).catch(function () { return false; });
  }

  function registerToken() {
    return loadConfig().then(function (key) {
      if (!key) return { ok: false, reason: "no-vapid" };
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        return { ok: false, reason: "unsupported" };
      }
      return getMessaging().then(function (m) {
        return navigator.serviceWorker.ready.then(function (reg) {
          return m.getToken({ vapidKey: key, serviceWorkerRegistration: reg });
        });
      }).then(function (token) {
        if (!token) return { ok: false, reason: "no-token" };
        return saveToken(token).then(function (saved) {
          return { ok: true, token: token, saved: saved };
        });
      });
    });
  }

  /* ইউজার 🔔 চাপলে: অনুমতি নিয়ে পুশ চালু করা */
  function enable() {
    if (!("Notification" in window)) {
      toast("এই ব্রাউজারে নোটিফিকেশন চলবে না");
      return Promise.resolve({ ok: false, reason: "unsupported" });
    }
    return Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") {
        toast("নোটিফিকেশনের অনুমতি দেওয়া হয়নি");
        return { ok: false, reason: "denied" };
      }
      return registerToken().then(function (res) {
        if (res.ok) {
          toast("🔔 পুশ নোটিফিকেশন চালু হয়েছে — ওয়েবসাইট বন্ধ থাকলেও আপডেট/ঘোষণা পাবেন");
        } else if (res.reason === "no-vapid") {
          /* VAPID key এখনো বসানো হয়নি — আগের ব্যবস্থা চলবে */
          toast("নোটিফিকেশন চালু হয়েছে");
          try {
            new Notification("🔔 Cartoon Studio Bangla", {
              body: "নতুন আপডেট ও ঘোষণা এলেই এখানে জানাবো।", icon: "/icon-192.png"
            });
          } catch (e) { }
        } else {
          toast("নোটিফিকেশন চালু হয়েছে");
        }
        return res;
      }).catch(function () {
        toast("নোটিফিকেশন চালু হয়েছে");
        return { ok: false, reason: "error" };
      });
    });
  }

  function status() {
    var perm = ("Notification" in window) ? Notification.permission : "unsupported";
    var token = null;
    try { token = localStorage.getItem(LS_TOKEN); } catch (e) { }
    return loadConfig().then(function (key) {
      return { permission: perm, hasToken: !!token, configured: !!key };
    });
  }

  /* পেজ খুললে: অনুমতি আগে থেকেই থাকলে টোকেন টাটকা করে সেভ রাখা */
  function init() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (window.AndroidBridge) return; /* অ্যাপের WebView-তে ওয়েব পুশ নয় */
    registerToken().catch(function () { });
  }
  if (document.readyState === "complete") setTimeout(init, 1500);
  else window.addEventListener("load", function () { setTimeout(init, 1500); });

  window.CSPush = {
    enable: enable,
    status: status,
    /* লগইনের পর সংরক্ষিত টোকেন প্রোফাইলে সিঙ্ক করা */
    syncToken: function () {
      var token = null;
      try { token = localStorage.getItem(LS_TOKEN); } catch (e) { }
      if (token) return saveToken(token);
      if (("Notification" in window) && Notification.permission === "granted") {
        return registerToken().catch(function () { return { ok: false }; });
      }
      return Promise.resolve(false);
    }
  };
})();
