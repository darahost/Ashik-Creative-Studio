/* Cartoon Studio Bangla — Gmail (Google) লগইন, Firebase Auth + Firestore।
   লগইন ঐচ্ছিক: লগইন ছাড়াও পুরো স্টুডিও ব্যবহার করা যায়।
   ওয়েব: Firebase SDK popup (আটকালে auth.html redirect পথ)।
   অ্যাপ (WebView): সিস্টেম ব্রাউজারে auth.html-এ লগইন হয়ে deep link-এ
   সেশন নিয়ে অ্যাপে ফেরে (Google WebView-তে লগইন আটকে দেয় বলে)।
   প্রোফাইল/ঘোষণা Firestore REST দিয়ে — SDK শুধু লগইনের মুহূর্তে লোড হয়। */
(function () {
  "use strict";
  var CFG = window.CS_CONFIG || {};
  var FB = CFG.firebase || {};
  var SITE = (CFG.siteUrl || location.origin).replace(/\/$/, "");
  var configured = !!(FB.apiKey && FB.projectId);
  var isApp = !!window.AndroidBridge || /cartoonstudio\.local/.test(location.host);
  var platform = isApp ? "android" : "web";
  var LS_SESSION = "cs-firebase-session", LS_NOTICE = "cs-notice-seen";
  var FS = "https://firestore.googleapis.com/v1/projects/" + FB.projectId +
    "/databases/(default)/documents";

  /* ---------- ছোট স্টাইল (style.css-এ হাত না দিয়ে) ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".cs-login-btn{display:inline-flex;align-items:center;gap:6px}" +
    ".cs-user{display:inline-flex;align-items:center;gap:7px;max-width:190px}" +
    ".cs-user img{width:26px;height:26px;border-radius:50%;object-fit:cover;border:2px solid #FFD21F}" +
    ".cs-user b{font-size:var(--fs-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".cs-notice-pop{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:16000;display:flex;align-items:center;justify-content:center;padding:18px}" +
    ".cs-notice-card{background:var(--card,#17171c);color:var(--text,#fff);border:1px solid var(--line,#333);border-top:4px solid #FFD21F;border-radius:16px;max-width:420px;width:100%;padding:20px;box-shadow:0 18px 50px rgba(0,0,0,.45)}" +
    ".cs-notice-card h3{margin:0 0 8px;font-size:var(--fs-title)}.cs-notice-card p{margin:0 0 16px;line-height:1.55;white-space:pre-wrap}" +
    ".cs-notice-card button{background:#FFD21F;color:#111;border:0;border-radius:10px;padding:10px 22px;font-weight:700;cursor:pointer}" +
    ".cs-gate{position:fixed;inset:0;z-index:20000;background:var(--bg,#0b0b0d);color:var(--tx,#fff);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto}" +
    ".cs-gate-card{width:100%;max-width:420px;text-align:center;background:var(--panel,#16161a);border:1px solid var(--line,#2b2b33);border-radius:24px;padding:34px 26px 26px;box-shadow:0 24px 60px rgba(0,0,0,.4)}" +
    ".cs-gate-card img{width:104px;height:104px;border-radius:26px;box-shadow:0 12px 30px rgba(0,0,0,.35)}" +
    ".cs-gate-card h1{font-size:var(--fs-head,20px);margin:16px 0 2px;line-height:1.25}" +
    ".cs-gate-card h1 .b1{color:#2f7bff}.cs-gate-card h1 .b2{color:#d8a90f}" +
    ".cs-gate-sub{color:var(--mut,#a6a6b0);margin:0 0 22px;font-size:var(--fs-body)}" +
    ".cs-gate-msg{display:none;background:rgba(217,58,71,.12);border:1px solid rgba(217,58,71,.5);color:var(--tx,#fff);border-radius:12px;padding:11px 14px;margin:0 0 16px;font-size:var(--fs-body);line-height:1.5}" +
    ".cs-gate-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:11px;background:#fff;color:#1f1f1f;border:1px solid #dadce0;border-radius:14px;padding:15px 18px;font-size:var(--fs-title);font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.18)}" +
    ".cs-gate-btn:active{transform:scale(.99)}" +
    ".cs-gate-note{color:var(--mut,#a6a6b0);font-size:var(--fs-body);margin:14px 0 0;line-height:1.6}" +
    ".cs-gate-foot{margin-top:22px;padding-top:16px;border-top:1px solid var(--line,#2b2b33);font-size:var(--fs-body);color:var(--mut,#a6a6b0);line-height:1.9}" +
    ".cs-gate-foot a{color:#d8a90f;font-weight:600;text-decoration:none}" +
    ".cs-div{display:flex;align-items:center;gap:10px;color:var(--mut,#a6a6b0);font-size:var(--fs-body);margin:18px 0 14px}.cs-div:before,.cs-div:after{content:'';flex:1;border-top:1px solid var(--line,#2b2b33)}" +
    ".cs-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:rgba(127,127,127,.12);border-radius:12px;padding:5px;margin:0 0 14px}" +
    ".cs-tabs button{border:0;background:transparent;color:var(--mut,#a6a6b0);font-weight:800;padding:10px;border-radius:9px;cursor:pointer;font-size:var(--fs-body)}" +
    ".cs-tabs button.on{background:#FFD21F;color:#4a3800}" +
    ".cs-form{display:grid;gap:10px;text-align:left}" +
    ".cs-form label{font-size:var(--fs-body);font-weight:700;color:var(--mut,#a6a6b0);display:grid;gap:5px}" +
    ".cs-form input{width:100%;box-sizing:border-box;padding:13px 14px;border-radius:12px;border:1.5px solid var(--line,#2b2b33);background:var(--bg,#0b0b0d);color:var(--tx,#fff);font-size:16px}" +
    ".cs-form input:focus{outline:2px solid #FFD21F;border-color:transparent}" +
    ".cs-form-btn{width:100%;background:linear-gradient(135deg,#FFD21F,#ffb300);color:#4a3800;border:0;border-radius:14px;padding:15px;font-size:var(--fs-title);font-weight:800;cursor:pointer}" +
    ".cs-form-btn:disabled{opacity:.6}" +
    ".cs-form input::placeholder{font-size:var(--fs-body)}" +
    ".cs-link{background:none;border:0;color:#d8a90f;font-weight:700;cursor:pointer;font-size:var(--fs-body);padding:4px}";
  document.head.appendChild(css);

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function session() {
    try { return JSON.parse(localStorage.getItem(LS_SESSION) || "null"); } catch (e) { return null; }
  }
  function saveSession(s) {
    try {
      if (s) localStorage.setItem(LS_SESSION, JSON.stringify(s));
      else localStorage.removeItem(LS_SESSION);
    } catch (e) { }
  }
  function toast(msg) {
    if (window.__csToast) { window.__csToast(msg); return; }
    var d = document.createElement("div");
    d.textContent = msg;
    d.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#17171c;color:#fff;border:1px solid #FFD21F;padding:10px 18px;border-radius:12px;z-index:10000;font-size:var(--fs-body);max-width:90vw;text-align:center";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 4200);
  }


  /* ---------- লগইন গেট: লগইন ছাড়া স্টুডিও খুলবে না (Dark-এর নিয়ম) ---------- */
  var gateEl = null;
  function showLoginGate(msg) {
    if (!gateEl) {
      gateEl = document.createElement("div");
      gateEl.className = "cs-gate";
      gateEl.id = "csLoginGate";
      gateEl.innerHTML =
        '<header class="site-header"><div class="header-in">' +
        '<a class="header-brand" href="/" aria-label="Cartoon Studio Bangla — হোম">' +
        '<img src="logo.png" alt="Cartoon Studio Bangla logo" width="44" height="44">' +
        '<span class="hb-text"><span class="hb-name">Cartoon <span class="blue">Studio</span> <span class="yellow">Bangla</span></span>' +
        '<span class="hb-sub">বাংলা কার্টুন ভিডিও এডিটর</span></span></a>' +
        '<nav class="header-nav" aria-label="প্রধান নেভিগেশন">' +
        '<a href="/">🏠 হোম</a><a class="primary" href="/">🎬 স্টুডিও</a>' +
        '<a href="premium.html">👑 প্রিমিয়াম</a></nav></div></header>' +
        '<div class="cs-gate-card">' +
        '<div class="cs-gate-brand">' +
        '<img src="icon-512.png" alt="Cartoon Studio Bangla">' +
        '<h1>Cartoon <span class="b1">Studio</span> <span class="b2">Bangla</span></h1>' +
        '<p class="cs-gate-sub">বাংলা কার্টুন ভিডিও এডিটর</p>' +
        '<button type="button" class="cs-gate-btn" id="csGateLogin">' +
        '<svg width="21" height="21" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.2 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>' +
        'Gmail দিয়ে লগইন করুন</button>' +
        '</div>' +
        '<div class="cs-gate-form">' +
        '<p class="cs-gate-msg" id="csGateMsg"></p>' +
        '<div class="cs-div">অথবা ইমেইল / ইউজারনেম দিয়ে</div>' +
        '<div class="cs-tabs"><button type="button" id="csTabLogin" class="on">লগইন</button>' +
        '<button type="button" id="csTabReg">রেজিস্ট্রেশন</button></div>' +
        '<form class="cs-form" id="csLoginForm">' +
        '<label>ইমেইল অথবা ইউজারনেম<input id="csLiId" type="text" autocomplete="username" placeholder="you@example.com / username"></label>' +
        '<label>পাসওয়ার্ড<input id="csLiPass" type="password" autocomplete="current-password" placeholder="পাসওয়ার্ড"></label>' +
        '<button type="submit" class="cs-form-btn" id="csLiBtn">লগইন করুন</button>' +
        '<button type="button" class="cs-link" id="csForgot">পাসওয়ার্ড ভুলে গেছেন?</button></form>' +
        '<form class="cs-form" id="csRegForm" style="display:none">' +
        '<label>আপনার নাম<input id="csRgName" type="text" autocomplete="name" placeholder="পুরো নাম"></label>' +
        '<label>ইউজারনেম (ইংরেজি অক্ষর, সংখ্যা, . _)<input id="csRgUser" type="text" autocomplete="username" placeholder="username"></label>' +
        '<label>ইমেইল ঠিকানা<input id="csRgEmail" type="email" autocomplete="email" placeholder="you@example.com"></label>' +
        '<label>মোবাইল নম্বর<input id="csRgMobile" type="tel" autocomplete="tel" placeholder="01XXXXXXXXX"></label>' +
        '<label>পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)<input id="csRgPass" type="password" autocomplete="new-password" placeholder="পাসওয়ার্ড"></label>' +
        '<label>আবার পাসওয়ার্ড<input id="csRgPass2" type="password" autocomplete="new-password" placeholder="আবার পাসওয়ার্ড"></label>' +
        '<button type="submit" class="cs-form-btn" id="csRgBtn">রেজিস্ট্রেশন করুন</button></form>' +
        '<button type="button" id="csGateBack" style="width:100%;margin-top:12px;background:transparent;color:var(--mut,#a6a6b0);border:1px solid var(--line,#2b2b33);border-radius:14px;padding:12px;font-weight:700;cursor:pointer;font-size:var(--fs-body)">🔙 হোম পেজে ফিরুন</button>' +
        '<p class="cs-gate-note">স্টুডিও ব্যবহার করতে প্রথমে লগইন করুন।<br>একবার লগইন থাকলে পরেরবার সরাসরি স্টুডিও খুলবে।</p>' +
        '</div></div>' +
        '<footer class="dev-footer"><div class="dev-wrap">' +
        '<div class="dev-icon"><img src="icon-512.png" alt="Cartoon Studio Bangla"></div>' +
        '<div class="dev-info"><div class="dev-title">Cartoon Studio Bangla</div>' +
        '<div>Developer: <b>Md Ashik Ahmed</b></div>' +
        '<div>Mobile<span class="dev-long"> number</span>: <a href="tel:+8801303216921">+8801303216921</a> (<a href="https://wa.me/8801303216921" target="_blank" rel="noopener">WhatsApp</a>)</div>' +
        '<div><span class="dev-long">Support </span>Email: <a href="mailto:cartoonstudiobangla@yahoo.com">cartoonstudiobangla@yahoo.com</a></div>' +
        '<div>Facebook: <a href="https://facebook.com/mdashikahmed02" target="_blank" rel="noopener">facebook.com/mdashikahmed02</a></div></div>' +
        '<div class="dev-actions"><div class="dev-sites">' +
        '<span><span class="dev-long">Social Media Service Provider: </span><span class="dev-short">Social: </span><a href="https://ashikcreativestudio.vercel.app" target="_blank" rel="noopener">ashikcreativestudio.vercel.app</a></span>' +
        '<span><span class="dev-long">Domain And Hosting: </span><span class="dev-short">Hosting: </span><a href="https://dharahost.vercel.app" target="_blank" rel="noopener">dharahost.vercel.app</a></span>' +
        '</div></div></div></footer>';
      document.body.appendChild(gateEl);
      gateEl.querySelector("#csGateLogin").addEventListener("click", function () { login(); });
      var tabL = gateEl.querySelector("#csTabLogin"), tabR = gateEl.querySelector("#csTabReg");
      var formL = gateEl.querySelector("#csLoginForm"), formR = gateEl.querySelector("#csRegForm");
      function setTab(reg) {
        tabL.classList.toggle("on", !reg); tabR.classList.toggle("on", reg);
        formL.style.display = reg ? "none" : "grid";
        formR.style.display = reg ? "grid" : "none";
        gateMsg("");
      }
      tabL.addEventListener("click", function () { setTab(false); });
      tabR.addEventListener("click", function () { setTab(true); });
      formL.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = gateEl.querySelector("#csLiBtn");
        btn.disabled = true; btn.textContent = "লগইন হচ্ছে…";
        loginEmail(gateEl.querySelector("#csLiId").value,
                   gateEl.querySelector("#csLiPass").value)
          .catch(function (err) { gateMsg(err.message); })
          .then(function () { btn.disabled = false; btn.textContent = "লগইন করুন"; });
      });
      formR.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = gateEl.querySelector("#csRgBtn");
        btn.disabled = true; btn.textContent = "রেজিস্ট্রেশন হচ্ছে…";
        registerUser({
          name: gateEl.querySelector("#csRgName").value,
          username: gateEl.querySelector("#csRgUser").value,
          email: gateEl.querySelector("#csRgEmail").value,
          mobile: gateEl.querySelector("#csRgMobile").value,
          password: gateEl.querySelector("#csRgPass").value,
          password2: gateEl.querySelector("#csRgPass2").value
        }).catch(function (err) { gateMsg(err.message); })
          .then(function () { btn.disabled = false; btn.textContent = "রেজিস্ট্রেশন করুন"; });
      });
      gateEl.querySelector("#csForgot").addEventListener("click", function () {
        var id = gateEl.querySelector("#csLiId").value.trim();
        if (id.indexOf("@") === -1) {
          gateMsg("পাসওয়ার্ড রিসেটের জন্য ওপরের ঘরে আপনার ইমেইল ঠিকানা লিখুন।");
          return;
        }
        resetPassword(id).then(function () {
          gateMsg("পাসওয়ার্ড রিসেটের লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স (ও স্প্যাম) দেখুন।", true);
        }).catch(function (err) { gateMsg(err.message); });
      });
      gateEl.querySelector("#csGateBack").addEventListener("click", function () { try { localStorage.removeItem("cs-pending-buy"); } catch (e) { } hideLoginGate(); if (window.__csShowLanding) window.__csShowLanding(); });
    }
    gateMsg(msg || "");
    gateEl.style.display = "flex";
    document.body.style.overflow = "hidden";
    if (window.__csBootDone) window.__csBootDone();
  }
  function gateMsg(msg, ok) {
    if (!gateEl) return;
    var m = gateEl.querySelector("#csGateMsg");
    if (!m) return;
    if (msg) {
      m.textContent = msg; m.style.display = "block";
      m.style.background = ok ? "rgba(37,211,102,.14)" : "rgba(217,58,71,.12)";
      m.style.borderColor = ok ? "rgba(37,211,102,.55)" : "rgba(217,58,71,.5)";
    } else { m.textContent = ""; m.style.display = "none"; }
  }
  function hideLoginGate() {
    if (gateEl) gateEl.style.display = "none";
    document.body.style.overflow = "";
    window.scrollTo(0, 0); /* স্টুডিওতে ঢুকলে হেডার একদম উপরে */
  }

  /* ---------- Firestore REST ---------- */
  function fsValue(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === "boolean") return { booleanValue: v };
    if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
    if (typeof v === "object") return { mapValue: { fields: fsFields(v) } };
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
    if ("integerValue" in val) return Number(val.integerValue);
    if ("doubleValue" in val) return val.doubleValue;
    if ("timestampValue" in val) return val.timestampValue;
    if ("nullValue" in val) return null;
    if ("arrayValue" in val) return (val.arrayValue.values || []).map(fsDecode);
    if ("mapValue" in val) return fsDoc({ fields: val.mapValue.fields || {} });
    return null;
  }
  function fsDoc(doc) {
    var out = {};
    var fields = (doc && doc.fields) || {};
    Object.keys(fields).forEach(function (k) { out[k] = fsDecode(fields[k]); });
    if (doc && doc.name) out._id = doc.name.split("/").pop();
    return out;
  }
  function fsFetch(path, opts) {
    opts = opts || {};
    var s = session();
    var headers = { "Content-Type": "application/json" };
    if (s && s.idToken) headers["Authorization"] = "Bearer " + s.idToken;
    return fetch(FS + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) { }
        if (!r.ok) {
          var err = new Error((data && data.error && data.error.message) || ("HTTP " + r.status));
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }
  function patchDoc(path, fields) {
    var mask = Object.keys(fields).map(function (k) {
      return "updateMask.fieldPaths=" + encodeURIComponent(k);
    }).join("&");
    return fsFetch("/" + path + "?" + mask, {
      method: "PATCH", body: { fields: fsFields(fields) }
    });
  }

  /* ---------- সেশন নবায়ন ---------- */
  function refreshIfNeeded() {
    var s = session();
    if (!s || !s.refreshToken) return Promise.resolve(s);
    if (s.expiresAt && s.expiresAt > Date.now() + 60000) return Promise.resolve(s);
    return fetch("https://securetoken.googleapis.com/v1/token?key=" + FB.apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.id_token) throw new Error("refresh failed");
      s.idToken = d.id_token;
      s.refreshToken = d.refresh_token || s.refreshToken;
      s.expiresAt = Date.now() + (Number(d.expires_in || 3600) * 1000);
      saveSession(s);
      return s;
    }).catch(function () { saveSession(null); return null; });
  }

  /* ---------- প্রোফাইল ---------- */
  function upsertProfile(user) {
    var now = new Date().toISOString();
    var base = {
      name: user.name || "", email: user.email || "",
      avatar_url: user.picture || "", platform: platform, last_login_at: now
    };
    if (user.username) base.username = user.username;
    if (user.mobile) base.mobile = user.mobile;
    return fsFetch("/users/" + encodeURIComponent(user.uid)).then(function (doc) {
      var existing = fsDoc(doc);
      return patchDoc("users/" + encodeURIComponent(user.uid), base)
        .then(function () {
          profile = existing;
          return existing.status || "active";
        });
    }).catch(function (err) {
      if (err.status !== 404) throw err;
      var create = Object.assign({}, base, {
        status: "active", created_at: now, trialStart: now
      });
      return fsFetch("/users?documentId=" + encodeURIComponent(user.uid), {
        method: "POST", body: { fields: fsFields(create) }
      }).then(function () { profile = create; return "active"; });
    });
  }

  /* প্যাকেজ কেনার মাঝপথে লগইন হলে পেমেন্ট ধাপে ফেরা:
     premium.html কেনার ইচ্ছা cs-pending-buy-তে রাখে / URL-এ next=premium-buy থাকে */
  function pendingBuyUrl() {
    var plan = "";
    try {
      var pend = JSON.parse(localStorage.getItem("cs-pending-buy") || "null");
      if (pend && Date.now() - Number(pend.ts || 0) < 30 * 60 * 1000) plan = pend.plan || "";
      else localStorage.removeItem("cs-pending-buy");
    } catch (e) { }
    var fromUrl = /[?&]next=premium-buy(&|$)/.test(location.search);
    if (!fromUrl && !plan) return "";
    if (plan !== "monthly" && plan !== "yearly") plan = "monthly";
    return "/payment.html?plan=" + plan;
  }
  function afterLogin(s, welcome) {
    saveSession(s);
    return upsertProfile(s.user).then(function (status) {
      if (status === "blocked" || status === "deleted") {
        saveSession(null); renderHeader();
        showLoginGate("আপনার অ্যাকাউন্টটি বন্ধ করা হয়েছে। প্রয়োজনে অ্যাডমিনের সাথে যোগাযোগ করুন।");
        return false;
      }
      hideLoginGate();
      if (window.__csHideLanding) window.__csHideLanding();
      renderHeader();
      if (window.CSPush) window.CSPush.syncToken();
      if (welcome) toast("স্বাগতম, " + (s.user.name || s.user.email) + "!");
      var backToBuy = pendingBuyUrl();
      if (backToBuy) { location.href = backToBuy; }
      return true;
    }).catch(function () {
      /* প্রোফাইল সেভ ব্যর্থ হলেও লগইন থাকবে */
      hideLoginGate();
      if (window.__csHideLanding) window.__csHideLanding();
      renderHeader();
      var backToBuy2 = pendingBuyUrl();
      if (backToBuy2) { location.href = backToBuy2; }
      return true;
    });
  }


  /* ---------- প্রিমিয়াম মোড (অ্যাডমিন প্যানেল থেকে নিয়ন্ত্রিত) ---------- */
  var premiumCfg = null;   /* app_config/premium */
  var profile = null;      /* users/{uid} */
  function loadPremium() {
    if (!configured) return Promise.resolve(null);
    return fsFetch("/app_config/premium").then(function (doc) {
      premiumCfg = fsDoc(doc);
      return premiumCfg;
    }).catch(function () { premiumCfg = null; return null; });
  }
  function premiumState() {
    /* {mode: off|trial|premium|locked|login, daysLeft, until} */
    if (!premiumCfg || !premiumCfg.enabled) return { mode: "off" };
    var s = session();
    if (!s || !s.user) return { mode: "login" };
    var now = Date.now();
    var until = profile && profile.premiumUntil
      ? new Date(profile.premiumUntil).getTime() : 0;
    if (until > now) {
      return { mode: "premium", until: until,
        daysLeft: Math.ceil((until - now) / 86400000) };
    }
    var startRaw = (profile && (profile.trialStart || profile.created_at)) || null;
    var start = startRaw ? new Date(startRaw).getTime() : now;
    var trialDays = Number(premiumCfg.trialDays || 7);
    var trialEnd = start + trialDays * 86400000;
    if (now < trialEnd) {
      return { mode: "trial", end: trialEnd, daysLeft: Math.ceil((trialEnd - now) / 86400000) };
    }
    return { mode: "locked", daysLeft: 0 };
  }
  function premiumLocked() {
    var st = premiumState();
    return st.mode === "locked" || st.mode === "login";
  }
  /* ট্রায়াল/প্রিমিয়াম ট্যাব: হেডারে নয় — অ্যাপ ডাউনলোড ব্যানারের নিচে
     সেন্টারে (.cs-trial-slot, ল্যান্ডিং পেজ ও স্টুডিও দুটোতেই) */
  function statusChip() {
    var st = premiumState();
    if (st.mode === "off") return "";
    var icon = st.mode === "trial" ? "🎁" : st.mode === "locked" ? "🔒" : "👑";
    var label = st.mode === "premium"
      ? "প্রিমিয়াম · " + new Date(st.until).toLocaleDateString("bn-BD")
      : st.mode === "trial" ? "ট্রায়াল বাকি " + st.daysLeft + " দিন"
      : st.mode === "login" ? "প্রিমিয়াম নিন" : "ট্রায়াল শেষ";
    var sub = st.mode === "premium" ? "সব প্রিমিয়াম সুবিধা চালু আছে"
      : st.mode === "trial" ? "ফ্রি ট্রায়াল চলছে — বিস্তারিত দেখুন"
      : st.mode === "login" ? "সাবস্ক্রিপশন নিন — প্রথম " + Number((premiumCfg || {}).trialDays || 7) + " দিন ফ্রি ট্রায়াল · প্যাকেজ ও অফার দেখুন"
      : "সাবস্ক্রিপশন নিয়ে আবার চালু করুন";
    var end = st.mode === "trial" ? st.end : st.mode === "premium" ? st.until : 0;
    var count = "";
    if (end) {
      var endDate = new Date(end).toLocaleDateString("bn-BD",
        { day: "numeric", month: "long", year: "numeric" });
      count = '<span class="cs-trial-count" data-end="' + end + '">' +
        '<span class="cs-trial-count-lab">⏳ বাকি সময়</span>' +
        ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"].map(function (u, i) {
          return (i ? '<span class="cs-trial-colon">:</span>' : "") +
            '<span class="cs-trial-unit"><span class="cs-trial-dig">00</span>' +
            "<small>" + u + "</small></span>";
        }).join("") +
        '<span class="cs-trial-enddate">শেষ: ' + esc(endDate) + "</span></span>";
    }
    return '<button type="button" class="cs-trial-chip cs-trial-' + st.mode +
      '" title="প্রিমিয়াম অবস্থা"><span class="cs-trial-ic">' + icon +
      '</span><span class="cs-trial-tx"><b>' + esc(label) + "</b><small>" +
      esc(sub) + '</small></span><span class="cs-trial-arrow">›</span>' +
      count + "</button>";
  }
  /* ডিজিটাল কাউন্টডাউন: প্রতি সেকেন্ডে দিন:ঘণ্টা:মিনিট:সেকেন্ড আপডেট,
     বদলানো ডিজিটে ফ্লিপ অ্যানিমেশন, কোলন ঝলকায় (CSS) */
  var trialTimer = null;
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function tickTrialCounts() {
    var nodes = document.querySelectorAll(".cs-trial-count");
    if (!nodes.length) return;
    var now = Date.now(), expired = false;
    nodes.forEach(function (node) {
      var left = Number(node.getAttribute("data-end") || 0) - now;
      if (left <= 0) { expired = true; left = 0; }
      var vals = [Math.floor(left / 86400000),
        Math.floor(left / 3600000) % 24,
        Math.floor(left / 60000) % 60,
        Math.floor(left / 1000) % 60];
      node.querySelectorAll(".cs-trial-dig").forEach(function (dig, i) {
        var txt = pad2(vals[i]);
        if (dig.textContent !== txt) {
          dig.textContent = txt;
          dig.classList.remove("cs-trial-flip");
          void dig.offsetWidth;
          dig.classList.add("cs-trial-flip");
        }
      });
    });
    if (expired) renderTrialSlots();
  }
  function startTrialTimer() {
    tickTrialCounts();
    if (!trialTimer) trialTimer = setInterval(tickTrialCounts, 1000);
  }
  function renderTrialSlots() {
    var html = statusChip();
    document.querySelectorAll(".cs-trial-slot").forEach(function (slot) {
      slot.innerHTML = html;
      var chip = slot.querySelector(".cs-trial-chip");
      if (chip) chip.addEventListener("click", function () {
        location.href = "premium.html";
      });
    });
    startTrialTimer();
  }
  function showPaywall() {
    var cfg = premiumCfg || {};
    var st = premiumState();
    var s = session();
    var old = document.getElementById("csPaywall");
    if (old) old.remove();
    var pop = document.createElement("div");
    pop.className = "cs-notice-pop";
    pop.id = "csPaywall";
    var monthly = Number(cfg.monthlyPrice || 0);
    /* ডিফল্ট হার: বিকাশ সাধারণ এজেন্ট (অ্যাপ ও *247#) প্রতি হাজারে ৳১৮.৫০ (১.৮৫%);
       নগদ অ্যাপ প্রতি হাজারে ৳১২.৯৯ ভ্যাটসহ (১.২৯৯%); নগদ USSD (*167#) প্রতি হাজারে ৳১৫ (১.৫%) */
    function cashoutOf(method, amount) {
      var pct = Number(method === "nagad_ussd"
        ? (cfg.nagadUssdCashout != null ? cfg.nagadUssdCashout : 1.5)
        : (method === "nagad_app" || method === "nagad")
          ? (cfg.nagadAppCashout != null ? cfg.nagadAppCashout : 1.299)
          : (cfg.bkashCashout != null ? cfg.bkashCashout : 1.85));
      if (!(pct > 0)) pct = 0;
      var charge = Math.ceil(amount * pct / 100);
      return { percent: pct, perThousand: pct * 10, charge: charge, total: amount + charge };
    }
    var yearly = Number(cfg.yearlyPrice || 0);
    pop.innerHTML =
      '<div class="cs-notice-card" style="max-width:460px;max-height:92vh;overflow:auto">' +
      "<h3>👑 প্রিমিয়াম সাবস্ক্রিপশন</h3>" +
      "<p>" + (st.mode === "login"
        ? "ভিডিও রেন্ডার করতে Gmail দিয়ে লগইন করুন — প্রথমে " +
          Number(cfg.trialDays || 7) + " দিন ফ্রি ট্রায়াল পাবেন।"
        : "আপনার ফ্রি ট্রায়াল শেষ। ভিডিও রেন্ডার করতে সাবস্ক্রিপশন নিন। " +
          "প্রজেক্ট খোলা ও এডিট আগের মতোই চলবে।") + "</p>" +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0">' +
      '<label style="border:1px solid var(--line,#333);border-radius:12px;padding:12px;cursor:pointer">' +
      '<input type="radio" name="csPlan" value="monthly" checked> <b>মাসিক</b><br>৳' +
      monthly + " / ৩০ দিন</label>" +
      '<label style="border:1px solid var(--line,#333);border-radius:12px;padding:12px;cursor:pointer">' +
      '<input type="radio" name="csPlan" value="yearly"> <b>বার্ষিক</b><br>৳' +
      yearly + " / ৩৬৫ দিন</label></div>" +
      (s && s.user
        ? '<button type="button" id="csBuyStart" style="width:100%">🛒 প্যাকেজ কিনুন — পেমেন্ট পৃষ্ঠায় যান</button>' +
          '<p style="margin:8px 0 0">পেমেন্টের নম্বর শুধু আলাদা পেমেন্ট পৃষ্ঠাতেই দেখাবে। প্রত্যেক পেমেন্টে <b>ক্যাশ আউট চার্জ প্রযোজ্য</b> — চার্জসহ মোট টাকা পাঠাতে হবে, হিসাব পেমেন্ট পৃষ্ঠায় দেখাবে। TrxID জমা দিলে অ্যাডমিন যাচাই করে অনুমোদন দিলেই প্যাকেজ অ্যাক্টিভ হবে।</p>'
        : '<button type="button" id="csPayLogin" style="width:100%">🔐 Gmail দিয়ে লগইন করুন</button>') +
      '<a href="premium.html" style="display:block;text-align:center;margin-top:10px;font-weight:700">📦 প্যাকেজ, অফার, রেফার ও প্রোমো কোড দেখুন ›</a>' +
      '<button type="button" id="csPayClose" style="width:100%;margin-top:10px;background:transparent;color:inherit;border:1px solid var(--line,#333)">বন্ধ করুন</button>' +
      "</div>";
    document.body.appendChild(pop);
    pop.querySelector("#csPayClose").addEventListener("click", function () { pop.remove(); });
    var loginBtn = pop.querySelector("#csPayLogin");
    if (loginBtn) loginBtn.addEventListener("click", function () { pop.remove(); login(); });
    var buyBtn = pop.querySelector("#csBuyStart");
    if (buyBtn) buyBtn.addEventListener("click", function () {
      /* পেমেন্ট সিস্টেম আলাদা পৃষ্ঠায় — সব এক জায়গায় নয় (Dark) */
      var plan = pop.querySelector('input[name="csPlan"]:checked').value;
      location.href = "payment.html?plan=" + plan;
    });
  }
  /* রেন্ডার বাটনে তালা: ট্রায়াল শেষ/লগইন না থাকলে পে-ওয়াল */
  document.addEventListener("click", function (e) {
    if (!premiumCfg || !premiumCfg.enabled || !premiumLocked()) return;
    var btn = e.target.closest
      ? e.target.closest("#bRender, #bRenderBig, button") : null;
    if (!btn) return;
    var isRender = btn.id === "bRender" || btn.id === "bRenderBig" ||
      /রেন্ডার শুরু|ভিডিও রেন্ডার|রেন্ডার করুন/.test(btn.textContent || "");
    if (!isRender) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    showPaywall();
  }, true);

  /* ---------- হেডার UI ---------- */
  var holder = null;
  function renderHeader() {
    renderTrialSlots();
    var actions = document.querySelector(".top-actions");
    if (!actions) return;
    if (!holder) {
      holder = document.createElement("span");
      holder.id = "csAuth";
      actions.insertBefore(holder, actions.firstChild);
    }
    var s = session();
    if (s && s.user) {
      holder.innerHTML =
        '<span class="cs-user">' + (s.user.picture
          ? '<img alt="" src="' + esc(s.user.picture) + '">' : "👤") +
        "<b>" + esc(s.user.name || s.user.email) + "</b></span>" +
        ' <button id="csLogout" title="লগআউট">🚪 লগআউট</button>';
      document.getElementById("csLogout").addEventListener("click", logout);
    } else {
      holder.innerHTML = '<button id="csLogin" class="ghost cs-login-btn" title="Gmail দিয়ে লগইন করুন (ঐচ্ছিক)">🔐 Gmail লগইন</button>';
      document.getElementById("csLogin").addEventListener("click", login);
    }
  }

  /* ---------- Firebase SDK (শুধু ওয়েবে, দরকারে লোড) ---------- */
  var sdkPromise = null;
  function loadSdk() {
    if (window.firebase && window.firebase.auth) return Promise.resolve(window.firebase);
    if (sdkPromise) return sdkPromise;
    function script(src) {
      return new Promise(function (resolve, reject) {
        var el = document.createElement("script");
        el.src = src; el.onload = resolve; el.onerror = reject;
        document.head.appendChild(el);
      });
    }
    var base = "https://www.gstatic.com/firebasejs/10.14.1/";
    sdkPromise = script(base + "firebase-app-compat.js")
      .then(function () { return script(base + "firebase-auth-compat.js"); })
      .then(function () {
        if (!window.firebase.apps.length) window.firebase.initializeApp(FB);
        return window.firebase;
      });
    return sdkPromise;
  }
  function sessionFromFirebaseUser(user) {
    return user.getIdToken().then(function (idToken) {
      return {
        idToken: idToken,
        refreshToken: user.refreshToken,
        expiresAt: Date.now() + 55 * 60 * 1000,
        user: {
          uid: user.uid, email: user.email || "",
          name: user.displayName || "", picture: user.photoURL || ""
        }
      };
    });
  }

  /* ---------- অ্যাপের ভেতরে Gmail লগইন (Credential Manager) ----------
     অ্যাকাউন্ট বাছাই পর্দা অ্যাপেই আসে, ব্রাউজারে যায় না। Native পাশ
     Google ID token দেয়, সেটা Firebase Auth সেশনে বদলে নেওয়া হয়। */
  function nativeGoogleToken() {
    return new Promise(function (resolve, reject) {
      var done = false;
      window.__csNativeAuthResult = function (token, code) {
        if (done) return;
        done = true;
        if (token) resolve(token);
        else reject(new Error(code || "error"));
      };
      try {
        window.AndroidBridge.googleSignIn(CFG.webClientId || "");
      } catch (e) { reject(new Error("error")); }
      setTimeout(function () {
        if (!done) { done = true; reject(new Error("timeout")); }
      }, 180000);
    });
  }
  function sessionFromGoogleIdToken(idToken) {
    return fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=" +
      FB.apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody: "id_token=" + encodeURIComponent(idToken) + "&providerId=google.com",
        requestUri: SITE + "/",
        returnIdpCredential: true,
        returnSecureToken: true
      })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.idToken || !d.localId) throw new Error("firebase-exchange-failed");
      return {
        idToken: d.idToken,
        refreshToken: d.refreshToken,
        expiresAt: Date.now() + (Number(d.expiresIn || 3600) * 1000),
        user: {
          uid: d.localId, email: d.email || "",
          name: d.displayName || "", picture: d.photoUrl || ""
        }
      };
    });
  }
  function nativeLogin() {
    toast("Gmail অ্যাকাউন্ট বেছে নিন…");
    return nativeGoogleToken()
      .then(sessionFromGoogleIdToken)
      .then(function (s) { return afterLogin(s, true); })
      .then(showAnnouncements)
      .catch(function (err) {
        var code = err && err.message;
        if (code === "cancelled") { toast("লগইন বাতিল করা হয়েছে"); return; }
        if (code === "no-credential") {
          toast("ফোনে কোনো Gmail অ্যাকাউন্ট পাওয়া যায়নি — ব্রাউজারে লগইন খুলছি");
        } else if (code === "config") {
          toast("অ্যাপের ভেতরে লগইন এখনো সেটআপ হয়নি — ব্রাউজারে লগইন খুলছি");
        } else {
          toast("অ্যাপের ভেতরে লগইন হয়নি — ব্রাউজারে লগইন খুলছি");
        }
        /* fallback: পুরোনো ব্রাউজার পথ */
        setTimeout(function () {
          location.href = SITE + "/auth.html?app=user";
        }, 900);
      });
  }


  /* ---------- ইমেইল/ইউজারনেম + পাসওয়ার্ড (Firebase Email/Password) ---------- */
  function authRest(path, body) {
    return fetch("https://identitytoolkit.googleapis.com/v1/" + path + "?key=" + FB.apiKey, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.error) {
        var e = new Error(d.error.message || "auth-error");
        e.code = d.error.message; throw e;
      }
      return d;
    });
  }
  function authErrBn(err) {
    var c = String((err && (err.code || err.message)) || "");
    if (c.indexOf("EMAIL_EXISTS") !== -1) return "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে — লগইন করুন।";
    if (c.indexOf("INVALID_EMAIL") !== -1) return "ইমেইল ঠিকানাটা ঠিক নয়।";
    if (c.indexOf("WEAK_PASSWORD") !== -1) return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    if (c.indexOf("INVALID_LOGIN_CREDENTIALS") !== -1 ||
        c.indexOf("INVALID_PASSWORD") !== -1 ||
        c.indexOf("EMAIL_NOT_FOUND") !== -1)
      return "ইমেইল/ইউজারনেম অথবা পাসওয়ার্ড ভুল।";
    if (c.indexOf("USER_DISABLED") !== -1) return "আপনার অ্যাকাউন্টটি বন্ধ করা হয়েছে।";
    if (c.indexOf("TOO_MANY_ATTEMPTS") !== -1)
      return "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।";
    if (c.indexOf("OPERATION_NOT_ALLOWED") !== -1 ||
        c.indexOf("PASSWORD_LOGIN_DISABLED") !== -1)
      return "ইমেইল লগইন এখনো চালু হয়নি — Gmail দিয়ে লগইন করুন।";
    if (c.indexOf("username-taken") !== -1)
      return "এই ইউজারনেম আগেই নেওয়া হয়েছে — অন্য ইউজারনেম দিন।";
    if (c.indexOf("username-not-found") !== -1)
      return "এই ইউজারনেমে কোনো অ্যাকাউন্ট পাওয়া যায়নি — ইমেইল দিয়ে লগইন করুন।";
    return "হয়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।";
  }
  function normMobile(raw) {
    var m = String(raw || "").replace(/[\s-]/g, "");
    if (/^01[3-9]\d{8}$/.test(m)) return "+88" + m;
    if (/^8801[3-9]\d{8}$/.test(m)) return "+" + m;
    if (/^\+8801[3-9]\d{8}$/.test(m)) return m;
    return null;
  }
  function sessionFromAuthRest(d, extra) {
    var user = {
      uid: d.localId, email: d.email || "",
      name: (extra && extra.name) || d.displayName || "",
      picture: d.photoUrl || ""
    };
    if (extra && extra.username) user.username = extra.username;
    if (extra && extra.mobile) user.mobile = extra.mobile;
    return {
      idToken: d.idToken, refreshToken: d.refreshToken,
      expiresAt: Date.now() + (Number(d.expiresIn || 3600) * 1000),
      user: user
    };
  }
  function registerUser(f) {
    var name = String(f.name || "").trim();
    var username = String(f.username || "").trim().toLowerCase();
    var email = String(f.email || "").trim().toLowerCase();
    var mobile = normMobile(f.mobile);
    if (name.length < 2) return Promise.reject(new Error("আপনার নাম লিখুন।"));
    if (!/^[a-z0-9_.]{3,20}$/.test(username))
      return Promise.reject(new Error("ইউজারনেম ৩–২০ অক্ষরের হবে: ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, . অথবা _"));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return Promise.reject(new Error("সঠিক ইমেইল ঠিকানা লিখুন।"));
    if (!mobile)
      return Promise.reject(new Error("সঠিক মোবাইল নম্বর লিখুন (যেমন: 01XXXXXXXXX)।"));
    if (!f.password || f.password.length < 6)
      return Promise.reject(new Error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"));
    if (f.password !== f.password2)
      return Promise.reject(new Error("দুইবার দেওয়া পাসওয়ার্ড মেলেনি।"));
    var s = null;
    return authRest("accounts:signUp", {
      email: email, password: f.password, returnSecureToken: true
    }).then(function (d) {
      s = sessionFromAuthRest(d, { name: name, username: username, mobile: mobile });
      saveSession(s); /* Firestore দাবির জন্য টোকেন লাগবে */
      return authRest("accounts:update", {
        idToken: d.idToken, displayName: name, returnSecureToken: false
      }).catch(function () { });
    }).then(function () {
      /* ইউজারনেম দাবি: usernames/{username} — আগেই থাকলে 409 */
      return fsFetch("/usernames?documentId=" + encodeURIComponent(username), {
        method: "POST",
        body: { fields: fsFields({
          uid: s.user.uid, email: email, username: username,
          created_at: new Date().toISOString()
        }) }
      }).catch(function (err) {
        if (err.status === 409) {
          /* ইউজারনেম নেওয়া: সদ্য বানানো অ্যাকাউন্ট মুছে ফেলো */
          return authRest("accounts:delete", { idToken: s.idToken })
            .catch(function () { })
            .then(function () {
              saveSession(null);
              var e = new Error("username-taken"); e.code = "username-taken";
              throw e;
            });
        }
        /* rules এখনো না থাকলে (403) রেজিস্ট্রেশন আটকাবে না */
        return null;
      });
    }).then(function () {
      return afterLogin(s, true);
    }).then(showAnnouncements).catch(function (err) {
      if (err && err.code === "username-taken") throw new Error(authErrBn(err));
      saveSession(null);
      throw new Error(authErrBn(err));
    });
  }
  function loginEmail(idRaw, password) {
    var id = String(idRaw || "").trim().toLowerCase();
    if (!id) return Promise.reject(new Error("ইমেইল অথবা ইউজারনেম লিখুন।"));
    if (!password) return Promise.reject(new Error("পাসওয়ার্ড লিখুন।"));
    var emailP = id.indexOf("@") !== -1 ? Promise.resolve(id)
      : fsFetch("/usernames/" + encodeURIComponent(id)).then(function (doc) {
          var d = fsDoc(doc);
          if (!d.email) { var e = new Error("username-not-found"); e.code = e.message; throw e; }
          return d.email;
        }).catch(function (err) {
          if (err.code === "username-not-found") throw err;
          var e = new Error("username-not-found"); e.code = e.message; throw e;
        });
    return emailP.then(function (email) {
      return authRest("accounts:signInWithPassword", {
        email: email, password: password, returnSecureToken: true
      });
    }).then(function (d) {
      var extra = id.indexOf("@") === -1 ? { username: id } : null;
      return afterLogin(sessionFromAuthRest(d, extra), true);
    }).then(showAnnouncements).catch(function (err) {
      throw new Error(authErrBn(err));
    });
  }
  function resetPassword(email) {
    return authRest("accounts:sendOobCode", {
      requestType: "PASSWORD_RESET", email: String(email).trim().toLowerCase()
    }).catch(function (err) { throw new Error(authErrBn(err)); });
  }

  function login() {
    if (!configured) { toast("Gmail লগইন শীঘ্রই চালু হচ্ছে"); return; }
    if (isApp && window.AndroidBridge &&
        typeof window.AndroidBridge.googleSignIn === "function") {
      nativeLogin();
      return;
    }
    if (isApp) {
      /* পুরোনো অ্যাপ সংস্করণ: সিস্টেম ব্রাউজারে auth.html খুলবে */
      location.href = SITE + "/auth.html?app=user";
      return;
    }
    loadSdk().then(function (firebase) {
      var provider = new firebase.auth.GoogleAuthProvider();
      return firebase.auth().signInWithPopup(provider);
    }).then(function (result) {
      return sessionFromFirebaseUser(result.user);
    }).then(function (s) {
      return afterLogin(s, true);
    }).then(showAnnouncements).catch(function (err) {
      if (err && (err.code === "auth/popup-blocked" ||
          err.code === "auth/cancelled-popup-request" ||
          err.code === "auth/operation-not-supported-in-this-environment")) {
        location.href = SITE + "/auth.html?app=web";
        return;
      }
      if (err && err.code === "auth/popup-closed-by-user") return;
      toast("লগইন হয়নি — আবার চেষ্টা করুন");
    });
  }

  function logout() {
    saveSession(null);
    renderHeader();
    if (window.__csShowLanding) window.__csShowLanding(); else showLoginGate();
    toast("লগআউট হয়েছে");
    if (window.firebase && window.firebase.auth) {
      try { window.firebase.auth().signOut(); } catch (e) { }
    }
  }

  /* ---------- অ্যাডমিনের ঘোষণা পপ-আপ ---------- */
  function showAnnouncements() {
    if (!configured) return Promise.resolve();
    return fsFetch("/announcements?pageSize=20").then(function (data) {
      var docs = (data && data.documents) || [];
      var list = docs.map(fsDoc).filter(function (a) { return a.active; });
      list.sort(function (a, b) {
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      });
      var n = list[0];
      if (!n) return;
      if (localStorage.getItem(LS_NOTICE) === n._id) return;
      notifyBrowser("📢 " + (n.title || "ঘোষণা"), n.body || "");
      var pop = document.createElement("div");
      pop.className = "cs-notice-pop";
      pop.innerHTML = '<div class="cs-notice-card"><h3>📢 ' + esc(n.title || "ঘোষণা") +
        "</h3><p>" + esc(n.body || "") +
        '</p><button type="button">ঠিক আছে</button></div>';
      pop.querySelector("button").addEventListener("click", function () {
        try { localStorage.setItem(LS_NOTICE, n._id); } catch (e) { }
        pop.remove();
      });
      document.body.appendChild(pop);
    }).catch(function () { });
  }


  /* ---------- ব্রাউজার নোটিফিকেশন (অনুমতি থাকলে) ---------- */
  function notifyBrowser(title, body) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      new Notification(title, { body: body || "", icon: "/icon-192.png" });
    } catch (e) { }
  }
  function checkUpdateNotification() {
    if (isApp || !("Notification" in window)) return;
    fetch(SITE + "/version.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (info) {
        if (!info || !info.version) return;
        var seen = null;
        try { seen = localStorage.getItem("cs-notified-version"); } catch (e) { }
        if (seen === info.version) return;
        try { localStorage.setItem("cs-notified-version", info.version); } catch (e) { }
        if (seen) { /* প্রথমবার নয়, সত্যিই নতুন সংস্করণ */
          notifyBrowser("🎉 Cartoon Studio Bangla-র নতুন আপডেট এসেছে",
            "ভার্সন " + info.version +
            (info.notes && info.notes[0] ? " — " + info.notes[0] : ""));
        }
      }).catch(function () { });
  }
  function addNotifyButton() {
    if (isApp || !("Notification" in window)) return;
    var actions = document.querySelector(".top-actions");
    if (!actions || document.getElementById("csNotifyBtn")) return;
    var btn = document.createElement("button");
    btn.id = "csNotifyBtn";
    btn.className = "ghost";
    btn.title = "আপডেট ও ঘোষণার নোটিফিকেশন";
    btn.textContent = Notification.permission === "granted" ? "🔔" : "🔕 নোটিফিকেশন";
    btn.addEventListener("click", function () {
      if (Notification.permission === "granted") {
        showNotifyPanel();
        return;
      }
      if (window.CSPush) {
        /* FCM পুশ চালু করা — ওয়েবসাইট বন্ধ থাকলেও নোটিফিকেশন যাবে */
        window.CSPush.enable().then(function () {
          if (Notification.permission === "granted") btn.textContent = "🔔";
        });
        return;
      }
      Notification.requestPermission().then(function (perm) {
        if (perm === "granted") {
          btn.textContent = "🔔";
          toast("নোটিফিকেশন চালু হয়েছে");
          notifyBrowser("🔔 Cartoon Studio Bangla",
            "নতুন আপডেট ও ঘোষণা এলেই এখানে জানাবো।");
        } else {
          toast("নোটিফিকেশনের অনুমতি দেওয়া হয়নি");
        }
      });
    });
    actions.appendChild(btn);
  }

  /* নোটিফিকেশন প্যানেল: সর্বশেষ ঘোষণা ও আপডেট তথ্য */
  function showNotifyPanel() {
    var old = document.getElementById("csNotifyPanel");
    if (old) { old.remove(); return; }
    var pop = document.createElement("div");
    pop.id = "csNotifyPanel"; pop.className = "cs-notice-pop";
    pop.innerHTML = '<div class="cs-notice-card"><h3>🔔 নোটিফিকেশন</h3>' +
      '<p>নোটিফিকেশন চালু আছে — ওয়েবসাইট বন্ধ থাকলেও নতুন আপডেট/ঘোষণার পুশ নোটিফিকেশন যাবে।</p>' +
      '<div id="csNotifyBody"><p>লোড হচ্ছে…</p></div>' +
      '<button type="button">বন্ধ করুন</button></div>';
    pop.querySelector("button").addEventListener("click", function () { pop.remove(); });
    pop.addEventListener("click", function (e) { if (e.target === pop) pop.remove(); });
    document.body.appendChild(pop);
    var body = pop.querySelector("#csNotifyBody");
    Promise.all([
      fetch(SITE + "/version.json", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return null; }),
      fsFetch("/announcements?pageSize=5").catch(function () { return null; })
    ]).then(function (res) {
      var h = "";
      if (res[0] && res[0].version) h += "<p><b>সর্বশেষ সংস্করণ:</b> v" + esc(res[0].version) +
        (res[0].notes && res[0].notes[0] ? " — " + esc(res[0].notes[0]) : "") + "</p>";
      var docs = ((res[1] && res[1].documents) || []).map(fsDoc).filter(function (a) { return a.active; });
      if (docs.length) h += docs.slice(0, 3).map(function (a) {
        return "<p><b>📢 " + esc(a.title || "ঘোষণা") + "</b><br>" + esc(a.body || "") + "</p>";
      }).join("");
      body.innerHTML = h || "<p>এখনো কোনো ঘোষণা নেই।</p>";
    });
  }

  /* ---------- অ্যাপ থেকে deep link-এ ফেরা সেশন ---------- */
  function sessionFromHash() {
    var m = /[#&]csauth=([^&]+)/.exec(location.hash || "");
    if (!m) return null;
    try {
      var json = decodeURIComponent(escape(atob(
        m[1].replace(/-/g, "+").replace(/_/g, "/"))));
      var s = JSON.parse(json);
      if (s && s.idToken && s.user && s.user.uid) return s;
    } catch (e) { }
    return null;
  }

  function init() {
    renderHeader();
    addNotifyButton();
    checkUpdateNotification();
    loadPremium().then(renderHeader);
    var fromHash = sessionFromHash();
    if (fromHash) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
      afterLogin(fromHash, true).then(showAnnouncements);
      return;
    }
    if (!configured) return;
    refreshIfNeeded().then(function (s) {
      if (!s || !s.user) {
        /* প্রিমিয়াম পৃষ্ঠা থেকে ?login=1 এলে সরাসরি লগইন গেট */
        if (/[?&]login=1(&|$)/.test(location.search)) {
          showLoginGate(/[?&]next=premium-buy(&|$)/.test(location.search)
            ? "🛒 প্যাকেজ কিনতে আগে লগইন অথবা রেজিস্ট্রেশন করুন — লগইনের পর সরাসরি পেমেন্ট ধাপে ফিরে যাবেন।"
            : "");
          return;
        }
        /* সেশন নেই/মেয়াদ শেষ: ল্যান্ডিং পেজ, স্টুডিও বাটনে লগইন গেট */
        if (window.__csShowLanding) window.__csShowLanding();
        return;
      }
      /* কেনার পথে এসে আগেই লগইন থাকলে সরাসরি পেমেন্ট ধাপে */
      if (/[?&]next=premium-buy(&|$)/.test(location.search)) {
        var buyUrl = pendingBuyUrl();
        if (buyUrl) { location.href = buyUrl; return; }
      }
      renderHeader();
      if (window.__csBootDone) window.__csBootDone();
      if (s && s.user) {
        /* ব্লক করা হলে পরের ভিজিটেই লগআউট */
        upsertProfile(s.user).then(function (status) {
          if (status === "blocked" || status === "deleted") {
            saveSession(null); renderHeader();
            showLoginGate("আপনার অ্যাকাউন্টটি বন্ধ করা হয়েছে। প্রয়োজনে অ্যাডমিনের সাথে যোগাযোগ করুন।");
          }
        }).catch(function () { });
      }
      showAnnouncements();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  function enterStudio() {
    if (session() && session().user) {
      hideLoginGate();
      if (window.__csHideLanding) window.__csHideLanding();
      var st = document.querySelector('#tabs button[data-tab="studio"]');
      if (st) st.click();
    } else {
      showLoginGate();
    }
  }
  window.CSAuth = { login: login, loginEmail: loginEmail, registerUser: registerUser, resetPassword: resetPassword, logout: logout, session: session, configured: configured,
    enterStudio: enterStudio, showLoginGate: showLoginGate };
  window.CSPremium = { state: premiumState, locked: premiumLocked, showPaywall: showPaywall, refresh: renderTrialSlots,
    openPage: function () { location.href = "premium.html"; } };
})();
