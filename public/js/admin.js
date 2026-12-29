/*
 * CR Bangla Admin — মূল UI লজিক (vanilla JS)।
 *
 * অ্যাডমিন গেট: লগইনের পর (১) ইমেইল allowlist-এ আছে কিনা এবং
 * (২) Firestore Rules-এও শুধু এই দুই ইমেইলই অ্যাডমিন।
 * মনে রাখবেন: আসল enforcement Firestore Rules — এই গেট শুধু UI-র।
 * Rules-এ admin-only না থাকলে ক্লায়েন্ট গেট ডেটা আটকাতে পারে না।
 */
(function () {
  "use strict";


  var state = {
    user: null,
    users: [],
    announcements: [],
    editingAnnId: null,
    loaded: { users: false, announcements: false, update: false },
    premiumLoaded: false,
    landingLoaded: false,
    footerLoaded: false,
    downloadLoaded: false,
    promoLoaded: false,
    pushLoaded: false,
    adminRole: null,
    admins: [],
    payments: []
  };

  function $(id) { return document.getElementById(id); }
  /* প্রিমিয়াম/ল্যান্ডিং/পেমেন্ট/অ্যাডমিন কার্ড ড্যাশবোর্ড, আপডেট ও সেটিংস —
     তিন ট্যাবেই আছে। ডুপ্লিকেট id-র বদলে data-dup দিয়ে সব কপি একসাথে
     ভরা ও সিঙ্ক করা হয়, যাতে কোনো কপি "লোড হচ্ছে…"-এ আটকে না থাকে। */
  function $all(name) {
    return Array.prototype.slice.call(
      document.querySelectorAll('[data-dup="' + name + '"]'));
  }
  function inForm(form, name) {
    return form ? form.querySelector('[data-dup="' + name + '"]') : null;
  }
  function setAllValue(name, v) {
    $all(name).forEach(function (el) { el.value = v; });
  }
  function setAllHTML(name, html) {
    $all(name).forEach(function (el) { el.innerHTML = html; });
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function bnNum(n) {
    try { return Number(n).toLocaleString("bn-BD"); } catch (e) { return String(n); }
  }
  function fmtDate(v) {
    if (!v) return "—";
    var d = new Date(v);
    if (isNaN(d.getTime())) return "—";
    try {
      return d.toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" });
    } catch (e) { return d.toLocaleDateString(); }
  }
  function fmtDateTime(v) {
    if (!v) return "—";
    var d = new Date(v);
    if (isNaN(d.getTime())) return "—";
    try {
      return d.toLocaleString("bn-BD", {
        day: "numeric", month: "short", year: "numeric",
        hour: "numeric", minute: "2-digit"
      });
    } catch (e) { return d.toLocaleString(); }
  }
  function toast(msg, isErr) {
    var t = $("toast");
    t.textContent = msg;
    t.className = "toast" + (isErr ? " err" : "");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { t.classList.add("hidden"); }, 3200);
  }

  /* ---------- পর্দা বদল ---------- */
  var VIEWS = ["view-setup", "view-login", "view-denied", "view-loading", "app"];
  function show(id) {
    VIEWS.forEach(function (v) { $(v).classList.toggle("hidden", v !== id); });
  }
  function showLoading(text) {
    $("loading-text").textContent = text || "লোড হচ্ছে…";
    show("view-loading");
  }
  function hideSplash() {
    var s = $("splash");
    if (!s || s.classList.contains("gone")) return;
    s.classList.add("gone");
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 600);
  }

  /* ---------- সাইট অবস্থা ---------- */
  function renderSiteStatus(el, info) {
    if (!el) return;
    if (!info) {
      el.innerHTML = '<span class="status-chip"><span class="dot"></span>যাচাই হচ্ছে…</span>';
      return;
    }
    if (info.online) {
      el.innerHTML =
        '<span class="status-chip"><span class="dot on"></span>ওয়েবসাইট অনলাইন</span>' +
        (info.version
          ? '<span class="status-chip">সাইট ভার্সন: ' + esc(info.version) + "</span>" : "") +
        '<span class="status-chip">' + esc(info.host) + "</span>";
    } else {
      el.innerHTML =
        '<span class="status-chip"><span class="dot off"></span>ওয়েবসাইটে পৌঁছানো যাচ্ছে না</span>' +
        '<span class="status-chip">' + esc(info.host) + "</span>";
    }
  }
  /* সংস্করণ সবসময় version.json থেকে (হার্ডকোড নয়) */
  var siteVersionPromise = null;
  function fetchSiteVersion(force) {
    if (siteVersionPromise && !force) return siteVersionPromise;
    var site = String((window.CS_CONFIG || {}).siteUrl || "").replace(/\/+$/, "");
    function tryUrl(url) {
      return fetch(url, { cache: "no-store" }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      });
    }
    siteVersionPromise = tryUrl("version.json").catch(function () {
      if (!site) throw new Error("version.json পাওয়া যায়নি");
      return tryUrl(site + "/version.json");
    }).then(function (data) {
      var v = data && data.version ? String(data.version) : "";
      var el = $("admin-version");
      if (el && v) el.textContent = v;
      return { version: v, notes: (data && data.notes) || [] };
    }).catch(function () {
      siteVersionPromise = null;
      var el = $("admin-version");
      if (el) el.textContent = "—";
      return { version: "", notes: [] };
    });
    return siteVersionPromise;
  }
  function checkSite() {
    var site = String((window.CS_CONFIG || {}).siteUrl || "").replace(/\/+$/, "");
    var host = site.replace(/^https?:\/\//, "");
    ["setup-site-status", "dash-site-status", "update-site-status", "settings-site-status"]
      .forEach(function (id) { renderSiteStatus($(id), null); });
    return fetch(site + "/version.json", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var info = { online: true, version: data && data.version, host: host };
        var verEl = $("admin-version");
        if (verEl && info.version) verEl.textContent = String(info.version);
        ["setup-site-status", "dash-site-status", "update-site-status", "settings-site-status"]
          .forEach(function (id) { renderSiteStatus($(id), info); });
        return info;
      })
      .catch(function () {
        var info = { online: false, host: host };
        ["setup-site-status", "dash-site-status", "update-site-status", "settings-site-status"]
          .forEach(function (id) { renderSiteStatus($(id), info); });
        return info;
      });
  }

  /* ---------- অ্যাডমিন যাচাই / প্রথম দাবি ---------- */
  function verifyAdmin(user) {
    var uid = user.id || user.uid;
    var email = String(user.email || "").toLowerCase();
    return window.CSApi.getDoc("admins/" + encodeURIComponent(uid))
      .then(function (doc) {
        if (doc) {
          state.adminRole = doc.role || "admin";
          return true;
        }
        return window.CSApi.getDoc("app_config/admin_claimed").then(function (claimed) {
          if (!claimed) {
            /* প্রথম লগইন — এই Gmail-ই মূল অ্যাডমিন */
            var now = new Date().toISOString();
            return window.CSApi.createDocWithId("admins", uid, {
              email: email, role: "main", createdAt: now
            }).then(function () {
              return window.CSApi.createDocWithId("app_config", "admin_claimed", {
                uid: uid, email: email, createdAt: now
              });
            }).then(function () {
              state.adminRole = "main";
              toast("আপনিই মূল অ্যাডমিন হিসেবে সেভ হয়েছেন");
              return true;
            });
          }
          /* মূল অ্যাডমিনের যোগ করা অপেক্ষমাণ ইমেইল হলে নিজের অ্যাডমিন ডক তৈরি */
          return window.CSApi.getDoc("app_config/pending_admins").then(function (pend) {
            var emails = (pend && pend.emails) || [];
            if (emails.indexOf(email) === -1) return false;
            return window.CSApi.createDocWithId("admins", uid, {
              email: email, role: "admin", createdAt: new Date().toISOString()
            }).then(function () {
              var rest = emails.filter(function (e) { return e !== email; });
              return window.CSApi.setDoc("app_config/pending_admins", { emails: rest })
                .catch(function () { });
            }).then(function () {
              state.adminRole = "admin";
              return true;
            });
          });
        });
      })
      .catch(function () { return false; });
  }

  /* ---------- অ্যাডমিন ব্যবস্থাপনা (সেটিংস) ---------- */
  function renderAdmins() {
    var isMain = state.adminRole === "main";
    $all("admin-add-form").forEach(function (f) {
      f.classList.toggle("hidden", !isMain);
    });
    if (!state.admins.length) {
      setAllHTML("admin-list", '<p class="muted">কোনো অ্যাডমিন নেই।</p>');
      return;
    }
    setAllHTML("admin-list", state.admins.map(function (a) {
      var main = a.role === "main";
      return '<div class="user-top" style="margin-bottom:10px">' +
        '<div class="user-main"><div class="user-name">' + esc(a.email || "—") + "</div>" +
        '<div class="user-email">' + (main ? "মূল অ্যাডমিন" : "অ্যাডমিন") +
        (a.createdAt ? " · " + fmtDate(a.createdAt) : "") + "</div></div>" +
        (isMain && !main
          ? '<button class="btn btn-sm btn-delete" data-admin-remove="' + esc(a._id) +
            '">সরান</button>'
          : '<span class="badge ' + (main ? "badge-active" : "") + '">' +
            (main ? "মূল" : "অ্যাডমিন") + "</span>") +
        "</div>";
    }).join(""));
  }
  function loadAdmins() {
    return window.CSApi.listCollection("admins").then(function (rows) {
      state.admins = rows.sort(function (a, b) {
        return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
      });
      renderAdmins();
    }).catch(function () {
      state.admins = [];
      setAllHTML("admin-list",
        '<p class="muted">অ্যাডমিন তালিকা লোড হয়নি — এখন দেখানোর মতো তথ্য নেই।</p>');
    });
  }


  /* ---------- প্রিমিয়াম মোড সেটিংস + পেমেন্ট ---------- */
  function fillPremium(v) {
    v = v || {};
    setAllValue("prem-enabled", v.enabled ? "on" : "off");
    setAllValue("prem-trial", v.trialDays != null ? v.trialDays : 7);
    setAllValue("prem-monthly", v.monthlyPrice != null ? v.monthlyPrice : 199);
    setAllValue("prem-yearly", v.yearlyPrice != null ? v.yearlyPrice : 1499);
    setAllValue("prem-bkash", v.bkash || "");
    setAllValue("prem-nagad", v.nagad || "");
    setAllValue("prem-bkash-cashout", v.bkashCashout != null ? v.bkashCashout : 1.85);
    /* নতুন হার: নগদ অ্যাপ ১.২৯৯% (প্রতি হাজারে ৳১২.৯৯ ভ্যাটসহ), USSD (*167#) ১.৫% (প্রতি হাজারে ৳১৫);
       পুরোনো nagadCashout (১.২৫%) আর ব্যবহার হয় না */
    setAllValue("prem-nagad-app-cashout", v.nagadAppCashout != null ? v.nagadAppCashout : 1.299);
    setAllValue("prem-nagad-ussd-cashout", v.nagadUssdCashout != null ? v.nagadUssdCashout : 1.5);
    setAllValue("prem-bkash-logo", v.bkashLogo || "/bkash-logo.jpg");
    setAllValue("prem-bkash-qr", v.bkashQr || "");
    setAllValue("prem-nagad-logo", v.nagadLogo || "/nagad-logo.jpg");
    setAllValue("prem-nagad-qr", v.nagadQr || "");
    ["prem-bkash-logo", "prem-bkash-qr", "prem-nagad-logo", "prem-nagad-qr"]
      .forEach(premPayThumb);
    setAllValue("prem-instructions", v.instructions || "");
    setAllValue("prem-offer-title", v.offerTitle || "");
    setAllValue("prem-offer-text", v.offerText || "");
    setAllValue("prem-promo-code", v.promoCode || "");
    setAllValue("prem-promo-discount", v.promoDiscount != null ? v.promoDiscount : 0);
    setAllValue("prem-referral-days", v.referralBonusDays != null ? v.referralBonusDays : 7);
  }
  function loadPremiumSettings() {
    return window.CSApi.getDoc("app_config/premium").then(function (doc) {
      fillPremium(doc || {});
      state.premiumLoaded = true;
    }).catch(function () {
      /* ডক/নেটওয়ার্ক এররেও ফর্ম খালি থাকবে না — ডিফল্ট মান দেখাবে */
      fillPremium({});
      state.premiumLoaded = true;
    });
  }


  /* পেমেন্ট লোগো/QR: মান URL অথবা fsimg:<id> (আপলোড করা ছবি) */
  var PREM_PAY_IMG = {
    "prem-bkash-logo": ["bkashLogo", "বিকাশ লোগো"],
    "prem-bkash-qr": ["bkashQr", "বিকাশ QR কোড"],
    "prem-nagad-logo": ["nagadLogo", "নগদ লোগো"],
    "prem-nagad-qr": ["nagadQr", "নগদ QR কোড"]
  };
  function premPayThumb(field) {
    var inp = $all(field)[0];
    var v = inp ? (inp.value || "").trim() : "";
    $all(field + "-img").forEach(function (img) {
      if (!v) { img.hidden = true; img.removeAttribute("src"); return; }
      if (v.indexOf("fsimg:") === 0) {
        var id = v.slice(6);
        if (fsImgCache[id]) { img.src = fsImgCache[id]; img.hidden = false; return; }
        window.CSApi.getDoc("app_config/" + id).then(function (doc) {
          if (doc && doc.data) {
            fsImgCache[id] = doc.data;
            img.src = doc.data; img.hidden = false;
          }
        }).catch(function () { });
      } else { img.src = v; img.hidden = false; }
    });
  }
  function uploadPayImage(file, field) {
    var meta = PREM_PAY_IMG[field];
    if (!meta) return;
    if (!/^image\//.test(file.type || "")) {
      toast("ছবির ফাইল বাছুন (JPG/PNG)", true); return;
    }
    toast(meta[1] + " আপলোড হচ্ছে…");
    compressImage(file).then(function (data) {
      var id = "sliderimg_" + Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
      return window.CSApi.setDoc("app_config/" + id, {
        data: data, name: file.name || "pay.jpg",
        updatedAt: new Date().toISOString()
      }).then(function () { return { id: id, data: data }; });
    }).then(function (r) {
      fsImgCache[r.id] = r.data;
      var patch = {};
      patch[meta[0]] = "fsimg:" + r.id;
      return window.CSApi.patchDoc("app_config/premium", patch)
        .then(function () { return r; });
    }).then(function (r) {
      setAllValue(field, "fsimg:" + r.id);
      premPayThumb(field);
      toast(meta[1] + " আপলোড হয়েছে — পেমেন্টের ধাপে লাইভ দেখাবে ✅");
    }).catch(function (err) {
      toast(meta[1] + " আপলোড হয়নি: " + err.message, true);
    });
  }

  /* ---------- ফুটার সেটিংস (সব পৃষ্ঠার ফুটার) ---------- */
  var FOOTER_DEFAULTS = {
    siteName: "Cartoon Studio Bangla",
    developerLabel: "Developer",
    name: "Md Ashik Ahmed",
    mobile: "+8801303216921",
    email: "cartoonstudiobangla@yahoo.com",
    facebook: "facebook.com/mdashikahmed02",
    socialLabel: "Social Media Service Provider",
    socialLink: "https://ashikcreativestudio.vercel.app",
    hostingLabel: "Domain And Hosting",
    hostingLink: "https://dharahost.vercel.app",
    showMobile: true,
    showEmail: true,
    showFacebook: true,
    showSocial: true,
    showHosting: true,
    slogan: "বাংলা কার্টুন ভিডিও বানান সহজেই, গল্প লিখুন\nআর তৈরি করুন YouTube ও Shorts-এর জন্য"
  };
  /* ফুটারের দুটি লেআউট: মোবাইল ও ডেস্কটপ আলাদা সেটিংস (Dark, 2026-12-28) */
  var footerLayout = "mobile";
  var footerCfgAll = { mobile: {}, desktop: {} };
  function fillFooter(v) {
    v = Object.assign({}, FOOTER_DEFAULTS, v || {});
    setAllValue("ft-site-name", v.siteName || "");
    setAllValue("ft-developer-label", v.developerLabel || "");
    setAllValue("ft-name", v.name || "");
    setAllValue("ft-slogan", v.slogan || "");
    setAllValue("ft-mobile", v.mobile || "");
    setAllValue("ft-email", v.email || "");
    setAllValue("ft-facebook", v.facebook || "");
    setAllValue("ft-social-label", v.socialLabel || "");
    setAllValue("ft-social-link", v.socialLink || "");
    setAllValue("ft-hosting-label", v.hostingLabel || "");
    setAllValue("ft-hosting-link", v.hostingLink || "");
    setAllValue("ft-show-mobile", v.showMobile === false ? "off" : "on");
    setAllValue("ft-show-email", v.showEmail === false ? "off" : "on");
    setAllValue("ft-show-facebook", v.showFacebook === false ? "off" : "on");
    setAllValue("ft-show-social", v.showSocial === false ? "off" : "on");
    setAllValue("ft-show-hosting", v.showHosting === false ? "off" : "on");
  }
  function loadFooterSettings() {
    return window.CSApi.getDoc("app_config/footer").then(function (doc) {
      doc = doc || {};
      footerCfgAll = {
        mobile: Object.assign({}, doc, doc.mobile || {}),
        desktop: Object.assign({}, doc, doc.desktop || {})
      };
      fillFooter(footerCfgAll[footerLayout]);
      state.footerLoaded = true;
    }).catch(function () {
      footerCfgAll = { mobile: {}, desktop: {} };
      fillFooter({});
      state.footerLoaded = true;
    });
  }

  /* ---------- ডাউনলোড পৃষ্ঠার ছবি/ভিডিও স্লট (যত খুশি, সর্বোচ্চ ১২টা) ---------- */
  var DOWNLOAD_DEFAULTS = {
    screenshots: ["splash.jpg", "og-image.png", "logo.png"]
  };
  function fillDownload(v) {
    var shots = (v && Array.isArray(v.screenshots) && v.screenshots.length)
      ? v.screenshots.slice(0, 12) : DOWNLOAD_DEFAULTS.screenshots.slice();
    /* lpFillList/lpRow নিচে সংজ্ঞায়িত — function declaration বলে চলবে */
    lpFillList("dl-shots-list", "download",
      shots.map(function (img) { return { img: img }; }));
  }
  function loadDownloadSettings() {
    return window.CSApi.getDoc("app_config/download").then(function (doc) {
      fillDownload(doc || {});
      state.downloadLoaded = true;
    }).catch(function () {
      fillDownload({});
      state.downloadLoaded = true;
    });
  }
  /* ---------- প্যাকেজ পৃষ্ঠার প্রমোশন পোস্টার স্লাইডার ----------
     premium.html-এ প্যাকেজের উপরে বাটন ছাড়া অটো স্লাইড; পোস্টারে ক্লিক
     করলে promo.html-এ ওই প্রমোশনের বিস্তারিত পৃষ্ঠা খোলে।
     ডেটা: app_config/promo_slider {show,title,items:[{id,img,title,
     details,buttonText,buttonLink}]} — ছবি লিংক অথবা fsimg: আপলোড। */
  var PROMO_DEFAULTS = { show: true, title: "🎉 প্রমোশন ও অফার", items: [
    { id: "promo-trial", img: "slider-1.jpg",
      title: "প্রথম ৭ দিন সম্পূর্ণ ফ্রি ট্রায়াল",
      details: "লগইন অথবা রেজিস্ট্রেশন করলেই প্রথম ৭ দিন Cartoon Studio Bangla-র সব সুবিধা সম্পূর্ণ ফ্রি ব্যবহার করতে পারবেন।\n\nট্রায়াল চলাকালে 2D স্টুডিও ও ফ্ল্যাট+3D — দুই মোডেই কার্টুন ভিডিও বানানো ও রেন্ডার করা যাবে, কোনো পেমেন্ট লাগবে না।\n\nট্রায়াল শেষ হলে প্যাকেজ নিলেই রেন্ডার আবার চালু হবে; প্রজেক্ট খোলা ও এডিট সবসময়ই চলবে।",
      buttonText: "📦 প্যাকেজ দেখুন", buttonLink: "premium.html#plansSection" },
    { id: "promo-studio", img: "slider-2.jpg",
      title: "সহজে কার্টুন ভিডিও বানান — 2D + ফ্ল্যাট+3D",
      details: "গল্প লিখলেই সাইট নিজে JSON বানিয়ে দেবে, প্রতিটা সংলাপ লাইনের জন্য আলাদা সিনসহ। অটোমেটিক বাংলা ভয়েস, মেজাজ অনুযায়ী মিউজিক আর সাউন্ড ইফেক্টও নিজে বসে যাবে।\n\nশত শত চরিত্র, ব্যাকগ্রাউন্ড ও প্রপস থেকে বেছে নিজের গল্প সাজান, তারপর এক ক্লিকে রেন্ডার করুন।",
      buttonText: "🎬 স্টুডিওতে যান", buttonLink: "/" },
    { id: "promo-size", img: "slider-4.jpg",
      title: "YouTube ও Shorts — দুটোই এক স্টুডিওতে",
      details: "একই স্টুডিওতে 16:9 সাইজে YouTube ভিডিও আর 9:16 সাইজে Shorts/Reels বানানো যাবে।\n\nসাইজ বদলালেও চরিত্র ও প্রপস ফ্রেমের ভেতরেই থাকবে, সাবটাইটেল ও থাম্বনেইলও সাইজ অনুযায়ী হবে।",
      buttonText: "📦 প্যাকেজ দেখুন", buttonLink: "premium.html#plansSection" }
  ] };
  function fillPromo(v) {
    v = v || PROMO_DEFAULTS;
    setAllValue("promo-show", v.show === false ? "off" : "on");
    setAllValue("promo-title", v.title || PROMO_DEFAULTS.title);
    lpFillList("promo-list", "promo",
      Array.isArray(v.items) ? v.items.slice(0, 12) : []);
  }
  function loadPromoSettings() {
    return window.CSApi.getDoc("app_config/promo_slider").then(function (doc) {
      /* ডক না থাকলে ডিফল্ট পোস্টারই ফর্মে দেখাবে; সেভ করলেই ডক তৈরি হবে */
      fillPromo(doc || PROMO_DEFAULTS);
      state.promoLoaded = true;
    }).catch(function () {
      fillPromo(PROMO_DEFAULTS);
      state.promoLoaded = true;
    });
  }
  function readPromo(form) {
    var showSel = form ? inForm(form, "promo-show") : null;
    var titleInp = form ? inForm(form, "promo-title") : null;
    var items = (form ? lpReadList(form, "promo-list") : [])
      .filter(function (o) { return o.img || o.title; })
      .slice(0, 12)
      .map(function (o) {
        return {
          id: o.id || ("promo-" + Date.now().toString(36) +
            Math.random().toString(36).slice(2, 7)),
          img: o.img || "", title: o.title || "", details: o.details || "",
          buttonText: o.buttonText || "", buttonLink: o.buttonLink || ""
        };
      });
    return { show: !showSel || showSel.value === "on",
      title: (titleInp && titleInp.value.trim()) || PROMO_DEFAULTS.title,
      items: items };
  }
  function uploadPromoImage(file, row) {
    if (!/^image\//.test(file.type || "")) {
      toast("ছবির ফাইল বাছুন (JPG/PNG)", true); return;
    }
    toast("পোস্টার ছবি আপলোড হচ্ছে…");
    compressImage(file).then(function (data) {
      var id = "sliderimg_" + Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
      return window.CSApi.setDoc("app_config/" + id, {
        data: data, name: file.name || "promo.jpg",
        updatedAt: new Date().toISOString()
      }).then(function () { return { id: id, data: data }; });
    }).then(function (r) {
      fsImgCache[r.id] = r.data;
      var inp = row.querySelector('[data-f="img"]');
      if (inp) inp.value = "fsimg:" + r.id;
      lpThumb(row);
      var form = row.closest("form");
      var value = readPromo(form);
      return window.CSApi.setDoc("app_config/promo_slider", value)
        .then(function () { return value; });
    }).then(function (value) {
      state.promoLoaded = true;
      fillPromo(value);
      toast("পোস্টার আপলোড হয়েছে — প্যাকেজ পৃষ্ঠায় লাইভ বদলে গেছে ✅");
    }).catch(function (err) {
      toast("পোস্টার আপলোড হয়নি: " + err.message, true);
    });
  }
  /* ---------- পুশ নোটিফিকেশন (FCM) ---------- */
  function loadPushSettings() {
    return Promise.all([
      window.CSApi.getDoc("app_config/push").catch(function () { return null; }),
      window.CSApi.listCollection("users").catch(function () { return []; })
    ]).then(function (res) {
      var doc = res[0] || {};
      var key = doc.vapidKey || "";
      if ($("push-vapid")) $("push-vapid").value = key;
      var subs = 0;
      (res[1] || []).forEach(function (u) {
        if (Array.isArray(u.fcmTokens)) subs += u.fcmTokens.length;
      });
      if ($("push-status")) {
        $("push-status").textContent = key
          ? "✅ VAPID key সেট আছে — ইউজাররা 🔔 চেপে পুশ চালু করতে পারবে। এখন পর্যন্ত পুশ চালু করা ডিভাইস: " + bnNum(subs) + "টা।"
          : "⚠️ VAPID key এখনো বসানো হয়নি — নিচের নির্দেশনা অনুযায়ী Firebase Console থেকে key এনে বসান। পুশ চালু করা ডিভাইস: " + bnNum(subs) + "টা।";
      }
      state.pushLoaded = true;
    });
  }
  function sendPush(title, body, url) {
    return window.CSAuth.ensureSession().then(function (session) {
      if (!session) throw new Error("সেশন শেষ — আবার লগইন করুন");
      return fetch("/api/send-push", {
        method: "POST",
        headers: { "Content-Type": "application/json",
                   "Authorization": "Bearer " + session.idToken },
        body: JSON.stringify({ title: title, body: body, url: url || "/" })
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (d) {
          if (!r.ok || !d || !d.ok) {
            throw new Error((d && d.message) || "পুশ পাঠানো হয়নি");
          }
          return d;
        });
      });
    });
  }

  function readDownloadShots(form) {
    return lpReadList(form, "dl-shots-list")
      .map(function (o) { return o.img; }).filter(Boolean).slice(0, 12);
  }

  /* ---------- ল্যান্ডিং পেজ এডিটর ---------- */
  var LANDING_DEFAULTS = {
    animations: true,
    guideVideo: "guide-video.mp4",
    hero: { show: true, title: "বাংলা কার্টুন ভিডিও বানান সহজেই",
      subtitle: "গল্প লিখুন, চরিত্র বাছুন, ভয়েস দিন — Cartoon Studio Bangla নিজেই সাজিয়ে দেবে পুরো কার্টুন ভিডিও। YouTube-এর জন্য 16:9, Shorts/Reels-এর জন্য 9:16।",
      button: "🎬 স্টুডিওতে যান" },
    slider: { show: true, items: [
      { img: "slider-1.jpg", caption: "Cartoon Studio Bangla — বাংলা কার্টুন ভিডিও এডিটর" },
      { img: "slider-2.jpg", caption: "সহজে কার্টুন ভিডিও বানান — 2D + Flat 3D" },
      { img: "slider-3.jpg", caption: "ভূতের গল্প, মজার গল্প — নিজের গল্প নিজেই বানান" },
      { img: "slider-4.jpg", caption: "YouTube ও Shorts দুটোই — 16:9 + 9:16" } ] },
    demos: { show: true, title: "🎬 ডেমো কার্টুন ভিডিও", items: [
      { title: "মায়ের ভরসা — ট্রেলার", img: "demo-mayer-bhorsha.jpg", video: "demo-mayer-bhorsha.mp4" },
        { title: "মেছো ভূতের বিল — ট্রেলার", img: "demo-mecho-bhuter-bil.jpg", video: "demo-mecho-bhuter-bil.mp4" },
        { title: "রিকশার ঘণ্টি — ট্রেলার", img: "demo-rickshawr-ghonti.jpg", video: "demo-rickshawr-ghonti.mp4" },
        { title: "দাদির আমবাগান (2D) — ট্রেলার", img: "demo-dadir-ambagan.jpg", video: "demo-dadir-ambagan.mp4" },
        { title: "পেতনির ডাক (2D) — ট্রেলার", img: "demo-petnir-dak.jpg", video: "demo-petnir-dak.mp4" },
        { title: "মেলার দিন (2D) — ট্রেলার", img: "demo-melar-din.jpg", video: "demo-melar-din.mp4" } ] },
    notice: { show: true, title: "📢 নোটিশ বোর্ড",
      text: "স্বাগতম! স্টুডিও ব্যবহার করতে Gmail দিয়ে লগইন করুন। নতুন আপডেট ও ঘোষণা এখানেই জানানো হবে।" },
    features: { show: true, items: [
      { icon: "🎨", title: "2D কার্টুন স্টুডিও", text: "১১৯টি চরিত্র, ৮৮টি ব্যাকগ্রাউন্ড, ২২৯টি প্রপস — প্রতিটা সংলাপ লাইনের জন্য আলাদা সিন।" },
      { icon: "🎬", title: "ফ্ল্যাট+3D মোড", text: "৪২টি 3D দৃশ্য, আবহাওয়া, ভঙ্গি আর মেজাজ অনুযায়ী মিউজিকসহ আলাদা মোড।" },
      { icon: "📐", title: "9:16 ও 16:9", text: "Shorts/Reels আর YouTube — দুই সাইজেই প্রিভিউ, রেন্ডার ও থাম্বনেইল।" },
      { icon: "⚡", title: "সিঙ্ক-ঠিক রেন্ডার", text: "ফ্রেম-বাই-ফ্রেম অফলাইন রেন্ডার — ধীর ফোনেও অডিও-সাবটাইটেল আগপিছ হয় না।" },
      { icon: "💬", title: "সাবটাইটেল ও থাম্বনেইল", text: "SRT সাবটাইটেল ফাইল আর বড় বাংলা টাইটেলসহ থাম্বনেইল এক ক্লিকে।" },
      { icon: "🎙️", title: "নিজের ভয়েস", text: "নিজের রেকর্ড করা ভয়েস বা মিউজিক বসান, মুখ অডিওর সাথে মিলে নড়বে।" } ] },
    steps: { show: true, items: [
      { title: "Gmail দিয়ে লগইন", text: "এক ক্লিকে লগইন, পরেরবার সরাসরি স্টুডিও।" },
      { title: "গল্প লিখুন", text: "লেখা → JSON ট্যাবে গল্প দিন, প্রতিটা লাইন আলাদা সিন হবে।" },
      { title: "চরিত্র ও দৃশ্য সাজান", text: "লাইব্রেরি থেকে চরিত্র, ব্যাকগ্রাউন্ড, সংলাপ বদলান।" },
      { title: "রেন্ডার করুন", text: "রেন্ডার শেষে ভিডিও অটোমেটিক ডাউনলোড হয়ে যাবে।" } ] },
    stats: { show: true, items: [
      { value: 119, label: "চরিত্র" }, { value: 88, label: "ব্যাকগ্রাউন্ড" },
      { value: 229, label: "প্রপস" }, { value: 42, label: "3D দৃশ্য" } ] },
    app: { show: true, title: "📱 ওয়েব অ্যাপ",
      text: "কোনো APK ডাউনলোড লাগবে না — ওয়েবসাইটটাই ওয়েব অ্যাপ। ফোনের হোম স্ক্রিনে যোগ করে অ্যাপের মতো ব্যবহার করুন, অফলাইনেও স্টুডিও খুলবে।" }
  };
  function lpMerge(base, over) {
    if (!over || typeof over !== "object") return base;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(over).forEach(function (k) {
      if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) &&
          base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
        out[k] = lpMerge(base[k], over[k]);
      } else if (Array.isArray(over[k]) && !over[k].length) {
        /* খালি তালিকা এলে ডিফল্ট আইটেমই থাকবে */
      } else if (over[k] !== undefined && over[k] !== null && over[k] !== "") out[k] = over[k];
    });
    return out;
  }
  function lpRow(kind, item) {
    var div = document.createElement("div");
    div.className = "lp-edit-row";
    div.dataset.kind = kind;
    var fields = kind === "promo"
      ? '<img class="lp-thumb" alt="" hidden>' +
        '<input type="hidden" data-f="id">' +
        '<input data-f="title" placeholder="প্রমোশনের শিরোনাম (বিস্তারিত পৃষ্ঠায় দেখাবে)">' +
        '<input data-f="img" placeholder="পোস্টার ছবির লিংক (URL) অথবা 📁 দিয়ে আপলোড">' +
        '<label class="lp-file-btn" title="ফাইল ম্যানেজার থেকে পোস্টার ছবি আপলোড করুন">📁<input type="file" accept="image/*" hidden></label>' +
        '<textarea data-f="details" rows="4" placeholder="বিস্তারিত তথ্য — পোস্টারে ক্লিক করলে এই লেখাসহ প্রমোশন পৃষ্ঠা খুলবে"></textarea>' +
        '<input data-f="buttonText" placeholder="বাটনের লেখা (খালি রাখলে: 📦 প্যাকেজ দেখুন)">' +
        '<input data-f="buttonLink" placeholder="বাটনের লিংক (খালি রাখলে প্যাকেজ অংশে যাবে)">'
      : kind === "slider"
      ? '<img class="lp-thumb" alt="" hidden><input data-f="img" placeholder="ছবির লিংক (URL) অথবা 📁 দিয়ে আপলোড"><input data-f="caption" placeholder="ক্যাপশন">' +
        '<label class="lp-file-btn" title="ফাইল ম্যানেজার থেকে ছবি আপলোড করুন">📁<input type="file" accept="image/*" hidden></label>'
      : kind === "download"
      ? '<img class="lp-thumb" alt="" hidden><video class="lp-thumb" hidden muted playsinline preload="metadata"></video><input data-f="img" placeholder="ছবি/ভিডিওর লিংক (URL) অথবা 📁 দিয়ে আপলোড">' +
        '<label class="lp-file-btn" title="ফাইল ম্যানেজার থেকে ছবি/ভিডিও আপলোড করুন">📁<input type="file" accept="image/*,video/*" hidden></label>'
      : kind === "demos"
      ? '<img class="lp-thumb" alt="" hidden><input data-f="title" placeholder="ভিডিওর শিরোনাম">' +
        '<input data-f="img" placeholder="থাম্বনেইল ছবির লিংক অথবা 🖼️ দিয়ে আপলোড">' +
        '<label class="lp-file-btn" title="থাম্বনেইল ছবি আপলোড করুন">🖼️<input type="file" accept="image/*" data-up="thumb" hidden></label>' +
        '<input data-f="video" placeholder="ভিডিও লিংক (YouTube/MP4) অথবা 🎬 দিয়ে আপলোড">' +
        '<label class="lp-file-btn" title="ভিডিও আপলোড করুন (সর্বোচ্চ ২০ MB)">🎬<input type="file" accept="video/*" data-up="video" hidden></label>'
      : kind === "features"
      ? '<input data-f="icon" placeholder="আইকন" style="max-width:70px"><input data-f="title" placeholder="শিরোনাম"><textarea data-f="text" rows="2" placeholder="বিবরণ"></textarea>'
      : '<input data-f="title" placeholder="শিরোনাম"><textarea data-f="text" rows="2" placeholder="বিবরণ"></textarea>';
    div.innerHTML = fields +
      '<span class="lp-edit-btns"><button type="button" data-act="up" title="উপরে সরান" aria-label="উপরে সরান">🔼</button>' +
      '<button type="button" data-act="down" title="নিচে সরান" aria-label="নিচে সরান">🔽</button>' +
      '<button type="button" data-act="del" title="মুছে ফেলুন" aria-label="মুছে ফেলুন">❌</button></span>';
    div.querySelectorAll("input,textarea").forEach(function (inp) {
      if (inp.dataset.f) inp.value = item[inp.dataset.f] || "";
    });
    if (kind === "promo" || kind === "slider" || kind === "download" || kind === "demos") {
      lpThumb(div);
      var imgInp = div.querySelector('[data-f="img"]');
      if (imgInp) imgInp.addEventListener("change", function () { lpThumb(div); });
      div.querySelectorAll('input[type="file"]').forEach(function (fileInp) {
        fileInp.addEventListener("change", function () {
          if (fileInp.files && fileInp.files[0]) {
            if (kind === "promo") uploadPromoImage(fileInp.files[0], div);
            else if (kind === "download") uploadDownloadMedia(fileInp.files[0], div);
            else if (kind === "demos" && fileInp.dataset.up === "video") uploadDemoVideo(fileInp.files[0], div);
            else if (kind === "demos") uploadDemoThumb(fileInp.files[0], div);
            else uploadSliderImage(fileInp.files[0], div);
          }
          fileInp.value = "";
        });
      });
    }
    div.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.act === "del") div.remove();
        else if (b.dataset.act === "up" && div.previousElementSibling) {
          div.parentElement.insertBefore(div, div.previousElementSibling);
        } else if (b.dataset.act === "down" && div.nextElementSibling) {
          div.parentElement.insertBefore(div.nextElementSibling, div);
        }
      });
    });
    return div;
  }
  function lpFillList(name, kind, items) {
    $all(name).forEach(function (box) {
      box.innerHTML = "";
      (items || []).forEach(function (it) { box.appendChild(lpRow(kind, it)); });
    });
  }
  function lpReadList(form, name) {
    var box = inForm(form, name);
    if (!box) return [];
    return Array.prototype.map.call(box.querySelectorAll(".lp-edit-row"), function (row) {
      var o = {};
      row.querySelectorAll("input,textarea").forEach(function (inp) {
        if (inp.dataset.f) o[inp.dataset.f] = inp.value.trim();
      });
      return o;
    }).filter(function (o) { return Object.keys(o).some(function (k) { return o[k]; }); });
  }
  function fillLanding(v) {
    v = v || {};
    v.hero = v.hero || {}; v.slider = v.slider || {}; v.demos = v.demos || {}; v.notice = v.notice || {};
    v.features = v.features || {}; v.steps = v.steps || {};
    v.stats = v.stats || {}; v.app = v.app || {};
    setAllValue("lp-animations", v.animations === false ? "off" : "on");
    setAllValue("lp-hero-title", v.hero.title || "");
    setAllValue("lp-hero-subtitle", v.hero.subtitle || "");
    setAllValue("lp-hero-button", v.hero.button || "");
    setAllValue("lp-guide-video", v.guideVideo || "");
    setAllValue("lp-notice-text", v.notice.text || "");
    setAllValue("lp-app-title", v.app.title || "");
    setAllValue("lp-app-text", v.app.text || "");
    lpFillList("lp-slider-list", "slider", v.slider.items);
    setAllValue("lp-demos-title", v.demos.title || "");
    lpFillList("lp-demos-list", "demos", v.demos.items);
    lpFillList("lp-features-list", "features", v.features.items);
    lpFillList("lp-steps-list", "steps", v.steps.items);
    setAllValue("lp-show-slider", v.slider.show === false ? "off" : "on");
    setAllValue("lp-show-demos", v.demos.show === false ? "off" : "on");
    setAllValue("lp-show-notice", v.notice.show === false ? "off" : "on");
    setAllValue("lp-show-features", v.features.show === false ? "off" : "on");
    setAllValue("lp-show-stats", v.stats.show === false ? "off" : "on");
    setAllValue("lp-show-steps", v.steps.show === false ? "off" : "on");
    setAllValue("lp-show-app", v.app.show === false ? "off" : "on");
    if (v.stats && v.stats.items) window.__lpStats = v.stats;
  }

  /* ---------- ফাইল আপলোড: গাইড ভিডিও ও স্লাইডার ছবি ----------
     Firebase Storage-এর বাকেট নেই (ফ্রি Spark-এ নতুন বাকেট খোলা যায় না,
     Blaze লাগে) — তাই ফ্রি পথ Firestore: ছবি সংকুচিত করে আলাদা ডকে
     (app_config/sliderimg_*), ভিডিও ৭০০KB করে টুকরো ডকে
     (app_config/guidevideo_*), ল্যান্ডিং ডকে শুধু fsimg:/fsvideo: রেফারেন্স।
     app_config সবার পড়া যায়, লেখা শুধু অ্যাডমিন — Rules আগের মতোই। */
  var fsImgCache = {};
  function lpThumb(row) {
    var img = row.querySelector("img.lp-thumb");
    var vid = row.querySelector("video.lp-thumb");
    var inp = row.querySelector('[data-f="img"]');
    if (!img || !inp) return;
    var v = (inp.value || "").trim();
    if (vid) { vid.hidden = true; vid.removeAttribute("src"); vid.removeAttribute("poster"); }
    if (!v) { img.hidden = true; img.removeAttribute("src"); return; }
    /* ভিডিও স্লট: আপলোড করা (fsvideo:), সরাসরি ভিডিও লিংক বা YouTube */
    var yt = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(v);
    if (yt) {
      img.src = "https://img.youtube.com/vi/" + yt[1] + "/hqdefault.jpg";
      img.hidden = false; return;
    }
    if (vid && (v.indexOf("fsvideo:") === 0 ||
        /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(v))) {
      img.hidden = true; img.removeAttribute("src");
      if (v.indexOf("fsvideo:") === 0) vid.poster = "splash.jpg";
      else vid.src = v;
      vid.hidden = false; return;
    }
    if (v.indexOf("fsimg:") === 0) {
      var id = v.slice(6);
      if (fsImgCache[id]) { img.src = fsImgCache[id]; img.hidden = false; return; }
      window.CSApi.getDoc("app_config/" + id).then(function (doc) {
        if (doc && doc.data) {
          fsImgCache[id] = doc.data;
          img.src = doc.data; img.hidden = false;
        }
      }).catch(function () { });
    } else {
      img.src = v; img.hidden = false;
    }
  }
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(url);
        var scales = [1600, 1280, 1024, 800, 640];
        var quals = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35];
        for (var si = 0; si < scales.length; si++) {
          var max = scales[si];
          var scale = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          var cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(im.naturalWidth * scale));
          cv.height = Math.max(1, Math.round(im.naturalHeight * scale));
          var ctx = cv.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
          for (var qi = 0; qi < quals.length; qi++) {
            var data = cv.toDataURL("image/jpeg", quals[qi]);
            if (data.length <= 700000) { resolve(data); return; }
          }
        }
        reject(new Error("ছবিটা বেশি বড় — ছোট ছবি দিয়ে চেষ্টা করুন"));
      };
      im.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("ছবি পড়া যায়নি — JPG/PNG ছবি বাছুন"));
      };
      im.src = url;
    });
  }
  function uploadSliderImage(file, row) {
    if (!/^image\//.test(file.type || "")) {
      toast("ছবির ফাইল বাছুন (JPG/PNG)", true); return;
    }
    toast("ছবি আপলোড হচ্ছে…");
    compressImage(file).then(function (data) {
      var id = "sliderimg_" + Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
      return window.CSApi.setDoc("app_config/" + id, {
        data: data, name: file.name || "slider.jpg",
        updatedAt: new Date().toISOString()
      }).then(function () { return { id: id, data: data }; });
    }).then(function (r) {
      fsImgCache[r.id] = r.data;
      var inp = row.querySelector('[data-f="img"]');
      if (inp) inp.value = "fsimg:" + r.id;
      lpThumb(row);
      var form = row.closest("form");
      var showSel = form ? inForm(form, "lp-show-slider") : null;
      return window.CSApi.patchDoc("app_config/landing", {
        slider: {
          show: !showSel || showSel.value === "on",
          items: form ? lpReadList(form, "lp-slider-list") : []
        }
      });
    }).then(function () {
      toast("ছবি আপলোড হয়েছে — ল্যান্ডিং পেজে লাইভ বদলে গেছে ✅");
      var form = row.closest("form");
      if (form) lpFillList("lp-slider-list", "slider", lpReadList(form, "lp-slider-list"));
    }).catch(function (err) {
      toast("ছবি আপলোড হয়নি: " + err.message, true);
    });
  }
  /* ভিডিও Firestore-এ ৭০০KB করে টুকরো ডকে (guidevideo_/dlvideo_ + _meta),
     রেফারেন্স fsvideo:<id> — গাইড ভিডিও ও ডাউনলোড পৃষ্ঠার ভিডিও দুটোতেই */
  function uploadVideoChunks(file, prefix, status) {
    status = status || function () { };
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      var bin = "";
      for (var i = 0; i < bytes.length; i += 32768) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      }
      var b64 = btoa(bin);
      var CH = 700000;
      var chunks = [];
      for (var j = 0; j < b64.length; j += CH) chunks.push(b64.slice(j, j + CH));
      var id = prefix + Date.now().toString(36) +
        Math.random().toString(36).slice(2, 7);
      var done = 0;
      function uploadOne(idx) {
        return window.CSApi.setDoc("app_config/" + id + "_" + idx, {
          data: chunks[idx]
        }).then(function () {
          done++;
          status("ভিডিও আপলোড হচ্ছে… " +
            Math.round(done / chunks.length * 100) + "%");
        });
      }
      var chain = Promise.resolve();
      for (var b = 0; b < chunks.length; b += 4) {
        (function (startAt) {
          chain = chain.then(function () {
            var batch = [];
            for (var k = startAt; k < Math.min(startAt + 4, chunks.length); k++) {
              batch.push(uploadOne(k));
            }
            return Promise.all(batch);
          });
        })(b);
      }
      return chain.then(function () {
        return window.CSApi.setDoc("app_config/" + id + "_meta", {
          type: file.type || "video/mp4", name: file.name || "video.mp4",
          size: file.size, chunks: chunks.length,
          updatedAt: new Date().toISOString()
        });
      }).then(function () { return id; });
    });
  }
  function uploadDownloadMedia(file, row) {
    var isVideo = /^video\//.test(file.type || "") ||
      /\.(mp4|webm|mov|m4v)$/i.test(file.name || "");
    if (!isVideo && !/^image\//.test(file.type || "")) {
      toast("ছবি অথবা ভিডিও ফাইল বাছুন", true); return;
    }
    if (isVideo && file.size > 20 * 1024 * 1024) {
      toast("ভিডিও ২০ MB-এর বেশি — ছোট ভিডিও দিন অথবা YouTube/ভিডিও লিংক বসান", true);
      return;
    }
    toast(isVideo ? "ভিডিও আপলোড হচ্ছে…" : "ছবি আপলোড হচ্ছে…");
    var upload = isVideo
      ? uploadVideoChunks(file, "dlvideo_", function (t) { toast(t); })
          .then(function (id) { return { ref: "fsvideo:" + id }; })
      : compressImage(file).then(function (data) {
          var id = "sliderimg_" + Date.now().toString(36) +
            Math.random().toString(36).slice(2, 7);
          return window.CSApi.setDoc("app_config/" + id, {
            data: data, name: file.name || "screenshot.jpg",
            updatedAt: new Date().toISOString()
          }).then(function () {
            fsImgCache[id] = data;
            return { ref: "fsimg:" + id };
          });
        });
    upload.then(function (r) {
      var inp = row.querySelector('[data-f="img"]');
      if (inp) inp.value = r.ref;
      lpThumb(row);
      var form = row.closest("form");
      return window.CSApi.setDoc("app_config/download", {
        screenshots: form ? readDownloadShots(form) : [r.ref]
      });
    }).then(function () {
      toast((isVideo ? "ভিডিও" : "ছবি") +
        " আপলোড হয়েছে — ডাউনলোড পৃষ্ঠায় লাইভ বদলে গেছে ✅");
      var form = row.closest("form");
      if (form) fillDownload({ screenshots: readDownloadShots(form) });
    }).catch(function (err) {
      toast("আপলোড হয়নি: " + err.message, true);
    });
  }
  function uploadGuideVideo(file, form) {
    var statusEls = form ? [inForm(form, "lp-guide-video-status")] : [];
    function status(t) {
      statusEls.forEach(function (el) { if (el) el.textContent = t; });
    }
    if (!/^video\//.test(file.type || "") &&
        !/\.(mp4|webm|mov|m4v)$/i.test(file.name || "")) {
      toast("ভিডিও ফাইল বাছুন (MP4/WebM)", true); return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast("ভিডিও ২০ MB-এর বেশি — ছোট ভিডিও দিন অথবা YouTube লিংক বসান", true);
      return;
    }
    status("ভিডিও পড়া হচ্ছে…");
    uploadVideoChunks(file, "guidevideo_", status).then(function (id) {
      return window.CSApi.patchDoc("app_config/landing", {
        guideVideo: "fsvideo:" + id
      }).then(function () { return id; });
    }).then(function (id) {
      setAllValue("lp-guide-video", "fsvideo:" + id);
      status("আপলোড শেষ ✅");
      toast("গাইড ভিডিও আপলোড হয়েছে — গাইড পৃষ্ঠায় লাইভ বদলে গেছে ✅");
    }).catch(function (err) {
      status("");
      toast("ভিডিও আপলোড হয়নি: " + err.message, true);
    });
  }
  function saveDemos(form) {
    var showSel = form ? inForm(form, "lp-show-demos") : null;
    var titleInp = form ? inForm(form, "lp-demos-title") : null;
    return window.CSApi.patchDoc("app_config/landing", {
      demos: {
        show: !showSel || showSel.value === "on",
        title: titleInp && titleInp.value.trim() ? titleInp.value.trim() : "🎬 ডেমো কার্টুন ভিডিও",
        items: form ? lpReadList(form, "lp-demos-list") : []
      }
    });
  }
  function uploadDemoThumb(file, row) {
    if (!/^image\//.test(file.type || "")) { toast("ছবির ফাইল বাছুন (JPG/PNG)", true); return; }
    toast("থাম্বনেইল আপলোড হচ্ছে…");
    compressImage(file).then(function (data) {
      var id = "sliderimg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      return window.CSApi.setDoc("app_config/" + id, {
        data: data, name: file.name || "thumb.jpg", updatedAt: new Date().toISOString()
      }).then(function () { return { id: id, data: data }; });
    }).then(function (r) {
      fsImgCache[r.id] = r.data;
      var inp = row.querySelector('[data-f="img"]');
      if (inp) inp.value = "fsimg:" + r.id;
      lpThumb(row);
      return saveDemos(row.closest("form"));
    }).then(function () {
      toast("থাম্বনেইল আপলোড হয়েছে — ল্যান্ডিং পেজে লাইভ বদলে গেছে ✅");
    }).catch(function (err) { toast("থাম্বনেইল আপলোড হয়নি: " + err.message, true); });
  }
  function uploadDemoVideo(file, row) {
    if (!/^video\//.test(file.type || "") && !/\.(mp4|webm|mov|m4v)$/i.test(file.name || "")) {
      toast("ভিডিও ফাইল বাছুন (MP4/WebM)", true); return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast("ভিডিও ২০ MB-এর বেশি — ছোট ভিডিও দিন অথবা YouTube লিংক বসান", true); return;
    }
    toast("ডেমো ভিডিও আপলোড হচ্ছে…");
    uploadVideoChunks(file, "demovideo_", function (t) { toast(t); }).then(function (id) {
      var inp = row.querySelector('[data-f="video"]');
      if (inp) inp.value = "fsvideo:" + id;
      return saveDemos(row.closest("form"));
    }).then(function () {
      toast("ডেমো ভিডিও আপলোড হয়েছে — ল্যান্ডিং পেজে লাইভ বদলে গেছে ✅");
    }).catch(function (err) { toast("ভিডিও আপলোড হয়নি: " + err.message, true); });
  }
  function loadLandingSettings() {
    return window.CSApi.getDoc("app_config/landing").then(function (doc) {
      var v = lpMerge(LANDING_DEFAULTS, doc || {});
      if (!doc) {
        /* প্রথমবার: ডিফল্ট দিয়ে ডকুমেন্ট তৈরি */
        window.CSApi.setDoc("app_config/landing", LANDING_DEFAULTS).catch(function () { });
      }
      fillLanding(v);
      state.landingLoaded = true;
    }).catch(function () {
      /* Firestore ডক না থাকলে/এরর হলেও ডিফল্ট আইটেম দেখাবে, খালি নয় */
      fillLanding(lpMerge(LANDING_DEFAULTS, {}));
      state.landingLoaded = true;
    });
  }
  function renderPayments(list) {
    if (!list.length) {
      setAllHTML("payment-list", '<p class="muted">কোনো পেমেন্ট অনুরোধ নেই।</p>');
      return;
    }
    var trxCount = {};
    list.forEach(function (r) {
      var t = String(r.trxId || "").trim().toUpperCase();
      if (t && r.status !== "rejected") trxCount[t] = (trxCount[t] || 0) + 1;
    });
    var pendingCount = list.filter(function (r) { return r.status === "pending"; }).length;
    setAllHTML("payment-list",
      '<p class="muted">🧾 যাচাই অপেক্ষমাণ: <b>' + pendingCount + 'টি</b> — বিকাশ/নগদ অ্যাপে TrxID, ' +
      'টাকার পরিমাণ ও পাঠানো নম্বর মিলিয়ে যাচাই করার পরই "যাচাই করে অ্যাক্টিভ করুন" চাপুন; ' +
      'তার আগে ইউজারের প্যাকেজ অ্যাক্টিভ হবে না।</p>' +
      list.map(function (r) {
      var pending = r.status === "pending";
      var dupTrx = trxCount[String(r.trxId || "").trim().toUpperCase()] > 1;
      var badge = pending ? '<span class="badge">⏳ যাচাই অপেক্ষমাণ</span>'
        : r.status === "approved" ? '<span class="badge badge-active">✅ যাচাই সম্পন্ন — অ্যাক্টিভ</span>'
        : '<span class="badge badge-deleted">❌ যাচাইয়ে বাতিল</span>';
      return '<article class="ann-card"><div class="ann-head"><h3>' +
        esc(r.name || r.email || "ইউজার") + "</h3>" + badge + "</div>" +
        '<p class="ann-body">' + esc(r.email || "") + "<br>" +
        (r.plan === "yearly" ? "বার্ষিক" : "মাসিক") + " · মোট ৳" + esc(r.amount) +
        " · " + (r.method === "nagad_ussd" ? "নগদ USSD (*167#)" : r.method === "nagad_app" ? "নগদ অ্যাপ" : r.method === "nagad" ? "নগদ" : "বিকাশ") +
        (r.cashoutCharge ? "<br>প্যাকেজের টাকা ৳" + esc(r.packageAmount || "") +
          " + ক্যাশ আউট চার্জ (" + esc(r.cashoutPercent) + "%) ৳" +
          esc(r.cashoutCharge) + " = মোট ৳" + esc(r.amount) : "") +
        (r.promoCode ? "<br>প্রোমো: <b>" + esc(r.promoCode) + "</b>" +
          (r.originalAmount ? " (আসল দাম ৳" + esc(r.originalAmount) + ")" : "") : "") +
        (r.referralCode ? "<br>রেফার কোড: <b>" + esc(r.referralCode) + "</b>" +
          (r.referralBonusDays ? " (বোনাস " + esc(r.referralBonusDays) + " দিন)" : "") : "") +
        "<br>TrxID: <b>" + esc(r.trxId || "") + "</b>" +
        (r.senderNumber ? "<br>পাঠানো নম্বর: <b>" + esc(r.senderNumber) + "</b>" : "") +
        (dupTrx ? '<br><b style="color:#e5484d">⚠️ সতর্কতা: একই TrxID একাধিক অনুরোধে আছে — ভালো করে যাচাই করুন!</b>' : "") +
        (r.status === "approved" && r.verifiedAt
          ? "<br>যাচাই: " + fmtDateTime(r.verifiedAt) +
            (r.verifiedBy ? " · " + esc(r.verifiedBy) : "") : "") +
        "<br>" + fmtDateTime(r.created_at) + "</p>" +
        (pending
          ? '<div class="ann-actions">' +
            '<button class="btn btn-sm" data-pay="copy" data-id="' + esc(r._id) + '">📋 TrxID কপি</button>' +
            '<button class="btn btn-sm btn-unblock" data-pay="approve" data-id="' + esc(r._id) + '">✅ TrxID যাচাই করে অ্যাক্টিভ করুন</button>' +
            '<button class="btn btn-sm btn-delete" data-pay="reject" data-id="' + esc(r._id) + '">❌ যাচাইয়ে বাতিল</button></div> '
          : "") +
        "</article>";
    }).join(""));
  }
  function loadPayments() {
    return window.CSApi.listCollection("payment_requests").then(function (rows) {
      state.payments = rows.sort(function (a, b) {
        var pa = a.status === "pending" ? 0 : 1, pb = b.status === "pending" ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      });
      renderPayments(state.payments);
    }).catch(function () {
      state.payments = [];
      setAllHTML("payment-list",
        '<p class="muted">পেমেন্ট তালিকা লোড হয়নি — এখন কোনো অনুরোধ দেখানো যাচ্ছে না, তথ্য নেই।</p>');
    });
  }
  function grantPremium(uid, days) {
    var u = state.users.filter(function (x) { return String(x.id) === String(uid); })[0];
    /* তালিকায় না থাকলে ডক পড়ে বর্তমান মেয়াদ জেনে নাও — মেয়াদ কমবে না */
    var known = u ? Promise.resolve(u.premiumUntil || "")
      : window.CSApi.getDoc("users/" + encodeURIComponent(uid))
          .then(function (d) { return (d && d.premiumUntil) || ""; })
          .catch(function () { return ""; });
    return known.then(function (cur) {
      var base = cur && new Date(cur) > new Date()
        ? new Date(cur).getTime() : Date.now();
      var until = new Date(base + days * 86400000).toISOString();
      return window.CSApi.patchDoc("users/" + encodeURIComponent(uid),
        { premiumUntil: until }).then(function () {
          if (u) u.premiumUntil = until;
          renderUsers();
          return until;
        });
    });
  }
  /* রেফার বোনাস: কোডের মালিককে খুঁজে (ইউজারনেম অথবা uid-এর প্রথম ৮ অক্ষর)
     ক্রেতা ও রেফারকারী দুজনকেই বোনাস দিন দাও */
  function grantReferralBonus(r) {
    var code = String(r.referralCode || "").trim().toUpperCase();
    var bonus = Number(r.referralBonusDays || 0);
    if (!code || !bonus) return Promise.resolve(false);
    function findIn(users) {
      return (users || []).filter(function (x) {
        return String(x.id) !== String(r.uid) &&
          ((x.username && String(x.username).toUpperCase() === code) ||
           String(x.id).slice(0, 8).toUpperCase() === code ||
           String(x.id).toUpperCase() === code);
      })[0];
    }
    var found = findIn(state.users);
    var lookup = found ? Promise.resolve(found)
      : window.CSApi.listCollection("users").then(function (rows) {
          return findIn(rows.map(function (x) {
            return { id: x._id, username: x.username || "" };
          }));
        }).catch(function () { return null; });
    return lookup.then(function (referrer) {
      if (!referrer) return false;
      return grantPremium(r.uid, bonus)
        .then(function () { return grantPremium(referrer.id, bonus); })
        .then(function () { return true; });
    });
  }

  /* ---------- ড্যাশবোর্ড ---------- */
  function userStatus(u) {
    var s = String(u.status || "active").toLowerCase();
    if (s === "blocked" || s === "banned") return "blocked";
    if (s === "deleted") return "deleted";
    return "active";
  }
  function renderDashboard() {
    var users = state.users;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var newToday = 0, active = 0, blocked = 0;
    users.forEach(function (u) {
      var st = userStatus(u);
      if (st === "active") active++;
      if (st === "blocked") blocked++;
      var c = u.created_at ? new Date(u.created_at) : null;
      if (c && !isNaN(c.getTime()) && c >= today) newToday++;
    });
    $("stat-total").textContent = bnNum(users.length);
    $("stat-today").textContent = bnNum(newToday);
    $("stat-active").textContent = bnNum(active);
    $("stat-blocked").textContent = bnNum(blocked);

    // গত ৭ দিনের গ্রাফ (CSS বার)
    var days = [], counts = [], total7 = 0;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getTime() - i * 86400000);
      days.push(d); counts.push(0);
    }
    users.forEach(function (u) {
      if (!u.created_at) return;
      var c = new Date(u.created_at);
      if (isNaN(c.getTime())) return;
      c.setHours(0, 0, 0, 0);
      for (var j = 0; j < 7; j++) {
        if (c.getTime() === days[j].getTime()) { counts[j]++; total7++; }
      }
    });
    var max = Math.max.apply(null, counts.concat([1]));
    var dayNames = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
    $("chart").innerHTML = days.map(function (d, idx) {
      var pct = counts[idx] === 0 ? 0
        : Math.max(8, Math.round((counts[idx] / max) * 100));
      return '<div class="bar-col' + (idx === 6 ? " today" : "") + '">' +
        '<span class="bar-val">' + bnNum(counts[idx]) + "</span>" +
        '<div class="bar-track"><div class="bar' + (counts[idx] === 0 ? " zero" : "") +
        '" style="height:' + pct + '%"></div></div>' +
        '<span class="bar-day">' + (idx === 6 ? "আজ" : dayNames[d.getDay()]) + "</span></div>";
    }).join("");
    $("chart-total").textContent = "মোট " + bnNum(total7) + " জন";
  }

  /* ---------- ইউজার তালিকা ---------- */
  function userName(u) {
    return u.full_name || u.name || u.display_name ||
      (u.email ? String(u.email).split("@")[0] : "নাম নেই");
  }
  function skeleton(el, n) {
    var html = "";
    for (var i = 0; i < (n || 3); i++) html += '<div class="skeleton"></div>';
    el.innerHTML = html;
  }
  function emptyState(title, text) {
    return '<div class="empty"><img src="icon-512.png" alt="">' +
      "<h3>" + esc(title) + "</h3><p>" + esc(text) + "</p></div>";
  }

  function renderUsers() {
    var q = $("user-search").value.trim().toLowerCase();
    var sort = $("user-sort").value;
    var list = state.users.filter(function (u) {
      if (!q) return true;
      return userName(u).toLowerCase().indexOf(q) !== -1 ||
        String(u.email || "").toLowerCase().indexOf(q) !== -1 ||
        String(u.username || "").toLowerCase().indexOf(q) !== -1 ||
        String(u.mobile || "").indexOf(q) !== -1;
    });
    list = list.slice().sort(function (a, b) {
      if (sort === "name") return userName(a).localeCompare(userName(b), "bn");
      var ta = new Date(a.created_at || 0).getTime();
      var tb = new Date(b.created_at || 0).getTime();
      return sort === "oldest" ? ta - tb : tb - ta;
    });
    $("user-count").textContent = bnNum(list.length) + " জন ইউজার দেখানো হচ্ছে";
    if (!list.length) {
      $("user-list").innerHTML = state.users.length
        ? emptyState("কাউকে পাওয়া যায়নি", "খোঁজার লেখা বদলে আবার চেষ্টা করুন।")
        : emptyState("এখনো কোনো ইউজার নেই", "ইউজার রেজিস্ট্রেশন করলে এখানে দেখা যাবে।");
      return;
    }
    $("user-list").innerHTML = list.map(function (u) {
      var st = userStatus(u);
      var badge = st === "blocked"
        ? '<span class="badge badge-blocked">ব্লক করা</span>'
        : st === "deleted"
          ? '<span class="badge badge-deleted">ডিলিট করা</span>'
          : '<span class="badge badge-active">সক্রিয়</span>';
      var avatar = u.avatar_url
        ? '<img class="avatar" src="' + esc(u.avatar_url) + '" alt="" ' +
          'onerror="this.outerHTML=\'<span class=&quot;avatar avatar-fallback&quot;>' +
          esc(userName(u).charAt(0).toUpperCase()) + '</span>\'">'
        : '<span class="avatar avatar-fallback">' +
          esc(userName(u).charAt(0).toUpperCase()) + "</span>";
      var actions = "";
      if (st === "active") {
        actions += '<button class="btn btn-sm btn-block" data-action="block" data-id="' +
          esc(u.id) + '">🚫 ব্লক করুন</button>';
      } else if (st === "blocked") {
        actions += '<button class="btn btn-sm btn-unblock" data-action="unblock" data-id="' +
          esc(u.id) + '">✅ আনব্লক করুন</button>';
      }
      if (st !== "deleted") {
        actions += '<button class="btn btn-sm btn-delete" data-action="delete" data-id="' +
          esc(u.id) + '">❌ ডিলিট করুন</button>';
      } else {
        actions += '<button class="btn btn-sm btn-unblock" data-action="unblock" data-id="' +
          esc(u.id) + '">♻️ ফিরিয়ে আনুন</button>';
      }
      actions += '<button class="btn btn-sm btn-unblock" data-action="premium30" data-id="' +
        esc(u.id) + '">👑 +৩০ দিন</button>';
      actions += '<button class="btn btn-sm btn-unblock" data-action="premium365" data-id="' +
        esc(u.id) + '">👑 +১ বছর</button>';
      if (u.premiumUntil && new Date(u.premiumUntil) > new Date()) {
        actions += '<button class="btn btn-sm btn-block" data-action="premiumOff" data-id="' +
          esc(u.id) + '">👑 প্রিমিয়াম সরান</button>';
      }
      return '<article class="user-card">' +
        '<div class="user-top">' + avatar +
        '<div class="user-main"><div class="user-name">' + esc(userName(u)) + "</div>" +
        '<div class="user-email">' + esc(u.email || "—") +
        (u.username ? " · @" + esc(u.username) : "") +
        (u.mobile ? " · " + esc(u.mobile) : "") + "</div></div>" + badge + "</div>" +
        '<div class="user-meta">' +
        "<div><span>রেজিস্ট্রেশন:</span> <b>" + fmtDate(u.created_at) + "</b></div>" +
        "<div><span>শেষ লগইন:</span> <b>" +
          fmtDateTime(u.last_login_at || u.last_sign_in_at || u.updated_at) + "</b></div>" +
        "<div><span>প্ল্যাটফর্ম:</span> <b>" + esc(u.platform || "—") + "</b></div>" +
        "<div><span>অবস্থা:</span> <b>" +
          (st === "active" ? "সক্রিয়" : st === "blocked" ? "ব্লক করা" : "ডিলিট করা") +
          "</b></div>" +
        "<div><span>প্রিমিয়াম:</span> <b>" +
          (u.premiumUntil && new Date(u.premiumUntil) > new Date()
            ? "👑 " + fmtDate(u.premiumUntil) + " পর্যন্ত"
            : "নেই") + "</b></div></div>" +
        '<div class="user-actions">' + actions + "</div></article>";
    }).join("");
  }

  function loadUsers() {
    if (!state.loaded.users) skeleton($("user-list"), 3);
    return window.CSApi.get("profiles?select=*&order=created_at.desc&limit=1000")
      .then(function (rows) {
        state.users = rows || [];
        state.loaded.users = true;
        renderDashboard();
        renderUsers();
      })
      .catch(function (err) {
        $("user-list").innerHTML = emptyState("ইউজার লোড হয়নি", err.message);
        toast("ইউজার লোড হয়নি: " + err.message, true);
      });
  }

  function setUserStatus(id, status, doneMsg) {
    return window.CSApi.patch(
      "profiles?id=eq." + encodeURIComponent(id), { status: status }
    ).then(function () {
      state.users.forEach(function (u) { if (String(u.id) === String(id)) u.status = status; });
      renderDashboard();
      renderUsers();
      toast(doneMsg);
    }).catch(function (err) {
      toast("হয়নি: " + err.message, true);
    });
  }

  /* ---------- ঘোষণা ---------- */
  function renderAnnouncements() {
    if (!state.announcements.length) {
      $("ann-list").innerHTML = emptyState(
        "কোনো ঘোষণা নেই", "উপরের ফর্ম থেকে প্রথম ঘোষণা প্রকাশ করুন।");
      return;
    }
    $("ann-list").innerHTML = state.announcements.map(function (a) {
      return '<article class="ann-card' + (a.active ? "" : " inactive") + '">' +
        '<div class="ann-head"><h3>' + esc(a.title) + "</h3>" +
        (a.active
          ? '<span class="badge badge-active">সক্রিয়</span>'
          : '<span class="badge badge-deleted">বন্ধ</span>') + "</div>" +
        '<p class="ann-body">' + esc(a.body || "") + "</p>" +
        '<span class="ann-date">' + fmtDateTime(a.created_at) + "</span>" +
        '<div class="ann-actions">' +
        '<button class="btn btn-sm btn-ghost" data-ann="edit" data-id="' + esc(a.id) + '">✏️ সম্পাদনা</button>' +
        '<button class="btn btn-sm ' + (a.active ? "btn-block" : "btn-unblock") +
          '" data-ann="toggle" data-id="' + esc(a.id) + '">' +
          (a.active ? "⏸️ বন্ধ করুন" : "▶️ চালু করুন") + "</button>" +
        '<button class="btn btn-sm btn-delete" data-ann="delete" data-id="' + esc(a.id) + '">❌ ডিলিট</button>' +
        "</div></article>";
    }).join("");
  }
  function loadAnnouncements() {
    if (!state.loaded.announcements) skeleton($("ann-list"), 2);
    return window.CSApi.get("announcements?select=*&order=created_at.desc")
      .then(function (rows) {
        state.announcements = rows || [];
        state.loaded.announcements = true;
        renderAnnouncements();
      })
      .catch(function (err) {
        $("ann-list").innerHTML = emptyState("ঘোষণা লোড হয়নি", err.message);
      });
  }
  function resetAnnForm() {
    state.editingAnnId = null;
    $("ann-form").reset();
    $("ann-active").checked = true;
    $("ann-form-title").textContent = "নতুন ঘোষণা";
    $("ann-save").textContent = "প্রকাশ করুন";
    $("ann-cancel").classList.add("hidden");
  }

  /* ---------- ওয়েব আপডেট তথ্য ---------- */
  function loadUpdateInfo() {
    return window.CSApi.get("app_config?select=*&key=eq.app_update&limit=1")
      .then(function (rows) {
        state.loaded.update = true;
        var v = rows && rows.length ? rows[0].value : null;
        if (typeof v === "string") {
          try { v = JSON.parse(v); } catch (e) { v = null; }
        }
        if (v && (v.version || (v.notes || []).length)) {
          $("upd-version").value = v.version || "";
          $("upd-notes").value = (v.notes || []).join("\n");
          return null;
        }
        /* ডক নেই — version.json-এর বর্তমান সংস্করণই ডিফল্ট (হার্ডকোড নয়) */
        return fetchSiteVersion().then(function (info) {
          $("upd-version").value = info.version || "";
          $("upd-notes").value = (info.notes || []).join("\n");
          if (info.version) {
            return window.CSApi.post("app_config?on_conflict=key", {
              key: "app_update",
              value: { version: info.version, notes: info.notes || [] }
            }).catch(function () { });
          }
          return null;
        });
      })
      .catch(function (err) {
        toast("আপডেট তথ্য লোড হয়নি: " + err.message, true);
      });
  }

  /* ---------- নিশ্চিতকরণ ডায়ালগ ---------- */
  var confirmCallback = null;
  function askConfirm(title, text, yesLabel, cb) {
    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("confirm-yes").textContent = yesLabel || "হ্যাঁ, করুন";
    confirmCallback = cb;
    $("confirm-overlay").classList.remove("hidden");
  }
  function closeConfirm() {
    $("confirm-overlay").classList.add("hidden");
    confirmCallback = null;
  }

  /* ---------- ট্যাব ---------- */
  function switchTab(name) {
    document.querySelectorAll(".tabbar .tab").forEach(function (t) {
      t.classList.toggle("active", t.getAttribute("data-tab") === name);
    });
    ["dashboard", "users", "announcements", "update", "settings"].forEach(function (n) {
      $("tab-" + n).classList.toggle("hidden", n !== name);
    });
    window.scrollTo(0, 0);
    if (name === "announcements") { if (!state.loaded.announcements) loadAnnouncements(); loadPushSettings(); }
    if (name === "update" && !state.loaded.update) loadUpdateInfo();
    /* প্রিমিয়াম/ল্যান্ডিং/পেমেন্ট/অ্যাডমিন কার্ড তিন ট্যাবেই আছে —
       যেকোনো ট্যাবে গেলেই তালিকা টাটকা হবে, ফর্ম একবার লোড হলেই থাকবে */
    if (name === "dashboard" || name === "update" || name === "settings") {
      loadAdmins();
      loadPayments();
      if (!state.premiumLoaded) loadPremiumSettings();
      if (!state.landingLoaded) loadLandingSettings();
      if (!state.footerLoaded) loadFooterSettings();
      if (!state.downloadLoaded) loadDownloadSettings();
      if (!state.promoLoaded) loadPromoSettings();
    }
  }

  function refreshAll() {
    var btn = $("btn-refresh");
    btn.classList.add("spinning");
    var jobs = [loadUsers(), checkSite(), loadAdmins(), loadPayments(),
      loadPremiumSettings(), loadLandingSettings(), loadFooterSettings(), loadDownloadSettings(), loadPromoSettings(), fetchSiteVersion(true)];
    if (state.loaded.announcements) jobs.push(loadAnnouncements());
    if (state.loaded.update) jobs.push(loadUpdateInfo());
    return Promise.all(jobs).then(function () {
      btn.classList.remove("spinning");
      toast("আপডেট হয়েছে");
    });
  }

  /* ---------- শুরু ---------- */
  function enterApp(user) {
    state.user = user;
    var meta = user.user_metadata || {};
    $("admin-name").textContent = meta.full_name || meta.name || "অ্যাডমিন";
    $("admin-email").textContent = user.email || "";
    if (meta.avatar_url || meta.picture) {
      $("admin-avatar").src = meta.avatar_url || meta.picture;
    }
    show("app");
    hideSplash();
    loadUsers();
    loadAdmins();
    loadPayments();
    loadPremiumSettings();
    loadLandingSettings();
    loadFooterSettings();
    loadDownloadSettings();
    loadPromoSettings();
    loadPushSettings();
    fetchSiteVersion();
    checkSite();
  }

  function boot() {
    // স্প্ল্যাশ অন্তত কিছুক্ষণ দেখা যাক, তারপর সরে যাবে
    setTimeout(hideSplash, 1600);
    fetchSiteVersion();

    if (!window.CSAuth.configured()) {
      show("view-setup");
      checkSite();
      return;
    }

    function afterSession(session) {
      if (!session) { show("view-login"); return; }
      showLoading("অ্যাডমিন অনুমতি যাচাই হচ্ছে…");
      var userPromise = window.CSAuth.fetchUser(session);
      userPromise.then(function (u) {
        return verifyAdmin(u).then(function (ok) {
          if (ok) {
            enterApp(u);
          } else {
            $("denied-email").textContent = u.email || "";
            show("view-denied");
          }
        });
      }).catch(function (err) {
        show("view-login");
        showLoginError(err.message);
      });
    }

    showLoading("লোড হচ্ছে…");
    window.CSAuth.ensureSession().then(afterSession).catch(function () {
      show("view-login");
    });
  }

  function showLoginError(msg) {
    var el = $("login-error");
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  /* ---------- ইভেন্ট ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    boot();

    /* ইমেইল/ইউজারনেম + পাসওয়ার্ড লগইন/রেজিস্ট্রেশন */
    function authTab(reg) {
      $("tab-auth-login").classList.toggle("on", !reg);
      $("tab-auth-reg").classList.toggle("on", reg);
      $("form-auth-login").classList.toggle("hidden", reg);
      $("form-auth-reg").classList.toggle("hidden", !reg);
      $("login-error").classList.add("hidden");
    }
    $("tab-auth-login").addEventListener("click", function () { authTab(false); });
    $("tab-auth-reg").addEventListener("click", function () { authTab(true); });
    $("form-auth-login").addEventListener("submit", function (e) {
      e.preventDefault();
      $("login-error").classList.add("hidden");
      var btn = $("btn-auth-login");
      btn.disabled = true; btn.textContent = "লগইন হচ্ছে…";
      window.CSAuth.loginEmail($("li-id").value, $("li-pass").value)
        .then(function () { boot(); })
        .catch(function (err) { showLoginError(err.message); })
        .then(function () { btn.disabled = false; btn.textContent = "লগইন করুন"; });
    });
    $("form-auth-reg").addEventListener("submit", function (e) {
      e.preventDefault();
      $("login-error").classList.add("hidden");
      var btn = $("btn-auth-reg");
      btn.disabled = true; btn.textContent = "রেজিস্ট্রেশন হচ্ছে…";
      window.CSAuth.registerUser({
        name: $("rg-name").value, username: $("rg-user").value,
        email: $("rg-email").value, mobile: $("rg-mobile").value,
        password: $("rg-pass").value, password2: $("rg-pass2").value
      }).then(function () { boot(); })
        .catch(function (err) { showLoginError(err.message); })
        .then(function () { btn.disabled = false; btn.textContent = "রেজিস্ট্রেশন করুন"; });
    });
    $("btn-forgot").addEventListener("click", function () {
      var id = $("li-id").value.trim();
      if (id.indexOf("@") === -1) {
        showLoginError("পাসওয়ার্ড রিসেটের জন্য ওপরের ঘরে আপনার ইমেইল ঠিকানা লিখুন।");
        return;
      }
      window.CSAuth.resetPassword(id).then(function () {
        showLoginError("পাসওয়ার্ড রিসেটের লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স (ও স্প্যাম) দেখুন।");
      }).catch(function (err) { showLoginError(err.message); });
    });
    $("btn-login").addEventListener("click", function () {
      $("login-error").classList.add("hidden");
      window.CSAuth.login().then(function (s) {
        if (s) boot(); /* অ্যাপের ভেতরে লগইন শেষ — ড্যাশবোর্ডে যাও */
      }).catch(function (err) { showLoginError(err.message); });
    });
    function doLogout() {
      window.CSAuth.logout().then(function () {
        state.user = null;
        state.users = [];
        state.announcements = [];
        state.loaded = { users: false, announcements: false, update: false };
        state.premiumLoaded = false;
        state.landingLoaded = false;
        state.footerLoaded = false;
        state.downloadLoaded = false;
        state.promoLoaded = false;
        state.admins = [];
        state.payments = [];
        setAllHTML("admin-list", '<p class="muted">তালিকা লোড হচ্ছে…</p>');
        setAllHTML("payment-list", '<p class="muted">লোড হচ্ছে…</p>');
        show("view-login");
        toast("লগআউট হয়েছে");
      });
    }
    $("btn-logout").addEventListener("click", doLogout);
    $("btn-denied-logout").addEventListener("click", doLogout);
    $("btn-refresh").addEventListener("click", refreshAll);


    /* প্রিমিয়াম/ল্যান্ডিং/পেমেন্ট/অ্যাডমিন কার্ড তিন ট্যাবেই আছে —
       প্রতিটা কপিতে ইভেন্ট বসে, সেভ হলে সব কপি সিঙ্ক হয় */
    [["lp-slider-add", "lp-slider-list", "slider"],
     ["lp-demos-add", "lp-demos-list", "demos"],
     ["lp-features-add", "lp-features-list", "features"],
     ["lp-steps-add", "lp-steps-list", "steps"],
     ["dl-shots-add", "dl-shots-list", "download"],
     ["promo-add", "promo-list", "promo"]].forEach(function (cfg) {
      $all(cfg[0]).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var list = inForm(btn.closest("form"), cfg[1]);
          if (!list) return;
          if ((cfg[2] === "download" || cfg[2] === "promo") &&
              list.querySelectorAll(".lp-edit-row").length >= 12) {
            toast(cfg[2] === "promo"
              ? "সর্বোচ্চ ১২টা পোস্টার রাখা যাবে"
              : "সর্বোচ্চ ১২টা স্লট রাখা যাবে", true); return;
          }
          list.appendChild(lpRow(cfg[2], {}));
        });
      });
    });
    Object.keys(PREM_PAY_IMG).forEach(function (field) {
      $all(field + "-file").forEach(function (inp) {
        inp.addEventListener("change", function () {
          if (inp.files && inp.files[0]) uploadPayImage(inp.files[0], field);
          inp.value = "";
        });
      });
      $all(field).forEach(function (inp) {
        inp.addEventListener("change", function () {
          setAllValue(field, inp.value.trim());
          premPayThumb(field);
        });
      });
    });
    $all("lp-guide-video-file").forEach(function (inp) {
      inp.addEventListener("change", function () {
        if (inp.files && inp.files[0]) {
          uploadGuideVideo(inp.files[0], inp.closest("form"));
        }
        inp.value = "";
      });
    });
    /* ল্যান্ডিং পেজের প্রতিটা ফাংশনের নিজস্ব সেভ বাটন —
       যেটা সেভ করা হবে শুধু ওই অংশটাই Firestore-এ বদলাবে (patchDoc),
       বাকি অংশের অ-সেভ করা সম্পাদনা যেমন আছে তেমনই থাকবে */
    var LP_SAVE_LABELS = {
      hero: "হিরো ও অ্যানিমেশন", guide: "গাইড ভিডিও", notice: "নোটিশ বোর্ড",
      app: "ওয়েব অ্যাপ অংশ", slider: "স্লাইডার ছবি", features: "ফিচার কার্ড",
      steps: "ধাপসমূহ", demos: "ডেমো কার্টুন ভিডিও", toggles: "অংশ অন/অফ"
    };
    function lpSyncPart(sourceForm, part) {
      var fields = {
        hero: ["lp-animations", "lp-hero-title", "lp-hero-subtitle", "lp-hero-button"],
        guide: ["lp-guide-video"], notice: ["lp-notice-text"],
        app: ["lp-app-title", "lp-app-text"],
        toggles: ["lp-show-slider", "lp-show-demos", "lp-show-notice", "lp-show-features",
          "lp-show-stats", "lp-show-steps", "lp-show-app"]
      }[part];
      if (fields) {
        fields.forEach(function (name) {
          var el = inForm(sourceForm, name);
          if (el) setAllValue(name, el.value);
        });
        return;
      }
      var listName = { slider: "lp-slider-list", demos: "lp-demos-list", features: "lp-features-list",
        steps: "lp-steps-list" }[part];
      if (listName) lpFillList(listName, part, lpReadList(sourceForm, listName));
    }
    $all("landing-form").forEach(function (form) {
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      form.querySelectorAll("[data-lp-save]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var part = btn.getAttribute("data-lp-save");
          btn.disabled = true;
          function val(name) {
            var el = inForm(form, name);
            return el ? el.value.trim() : "";
          }
          function on(name) {
            var el = inForm(form, name);
            return !!el && el.value === "on";
          }
          window.CSApi.getDoc("app_config/landing").then(function (doc) {
            var cur = lpMerge(LANDING_DEFAULTS, doc || {});
            var patch = {};
            if (part === "hero") {
              patch.animations = on("lp-animations");
              patch.hero = { show: true, title: val("lp-hero-title"),
                subtitle: val("lp-hero-subtitle"), button: val("lp-hero-button") };
            } else if (part === "guide") {
              patch.guideVideo = val("lp-guide-video");
            } else if (part === "notice") {
              patch.notice = Object.assign({}, cur.notice,
                { title: "📢 নোটিশ বোর্ড", text: val("lp-notice-text") });
            } else if (part === "app") {
              patch.app = Object.assign({}, cur.app,
                { title: val("lp-app-title"), text: val("lp-app-text") });
            } else if (part === "demos") {
              patch.demos = { show: on("lp-show-demos"),
                title: val("lp-demos-title") || "🎬 ডেমো কার্টুন ভিডিও",
                items: lpReadList(form, "lp-demos-list") };
            } else if (part === "slider" || part === "features" || part === "steps") {
              patch[part] = Object.assign({}, cur[part],
                { items: lpReadList(form, "lp-" + part + "-list") });
            } else if (part === "toggles") {
              patch.slider = Object.assign({}, cur.slider, { show: on("lp-show-slider") });
              patch.demos = Object.assign({}, cur.demos, { show: on("lp-show-demos") });
              patch.notice = Object.assign({}, cur.notice, { show: on("lp-show-notice") });
              patch.features = Object.assign({}, cur.features, { show: on("lp-show-features") });
              patch.stats = Object.assign({}, cur.stats, { show: on("lp-show-stats") });
              patch.steps = Object.assign({}, cur.steps, { show: on("lp-show-steps") });
              patch.app = Object.assign({}, cur.app, { show: on("lp-show-app") });
            }
            return window.CSApi.patchDoc("app_config/landing", patch);
          }).then(function () {
            state.landingLoaded = true;
            lpSyncPart(form, part);
            toast((LP_SAVE_LABELS[part] || "ল্যান্ডিং পেজ") +
              " সেভ হয়েছে — ল্যান্ডিং পেজে লাইভ বদলে যাবে");
          }).catch(function () {
            toast("সেভ হয়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন", true);
          }).then(function () { btn.disabled = false; });
        });
      });
    });
    /* ফুটারের প্রতিটা ফাংশনের নিজস্ব সেভ বাটন (তথ্য / লিংক অন-অফ) */
    $all("footer-form").forEach(function (form) {
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      form.querySelectorAll("[data-ft-layout]").forEach(function (tabBtn) {
        tabBtn.addEventListener("click", function () {
          footerLayout = tabBtn.getAttribute("data-ft-layout");
          document.querySelectorAll("[data-ft-layout]").forEach(function (b) {
            b.classList.toggle("on",
              b.getAttribute("data-ft-layout") === footerLayout);
          });
          fillFooter(footerCfgAll[footerLayout] || {});
          toast((footerLayout === "mobile" ? "📱 মোবাইল" : "🖥️ ডেস্কটপ") +
            " লেআউটের ফুটার সেটিংস খুলেছে");
        });
      });
      form.querySelectorAll("[data-ft-save]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var part = btn.getAttribute("data-ft-save");
          btn.disabled = true;
          function val(name) {
            var el = inForm(form, name);
            return el ? el.value.trim() : "";
          }
          var layoutPatch = part === "info" ? {
            slogan: val("ft-slogan") || FOOTER_DEFAULTS.slogan,
            siteName: val("ft-site-name") || FOOTER_DEFAULTS.siteName,
            developerLabel: val("ft-developer-label") || FOOTER_DEFAULTS.developerLabel,
            name: val("ft-name") || FOOTER_DEFAULTS.name,
            mobile: val("ft-mobile") || FOOTER_DEFAULTS.mobile,
            email: val("ft-email") || FOOTER_DEFAULTS.email,
            facebook: val("ft-facebook") || FOOTER_DEFAULTS.facebook,
            socialLabel: val("ft-social-label") || FOOTER_DEFAULTS.socialLabel,
            socialLink: val("ft-social-link") || FOOTER_DEFAULTS.socialLink,
            hostingLabel: val("ft-hosting-label") || FOOTER_DEFAULTS.hostingLabel,
            hostingLink: val("ft-hosting-link") || FOOTER_DEFAULTS.hostingLink
          } : {
            showMobile: val("ft-show-mobile") !== "off",
            showEmail: val("ft-show-email") !== "off",
            showFacebook: val("ft-show-facebook") !== "off",
            showSocial: val("ft-show-social") !== "off",
            showHosting: val("ft-show-hosting") !== "off"
          };
          var syncFields = part === "info"
            ? ["ft-site-name", "ft-developer-label", "ft-name", "ft-slogan", "ft-mobile",
               "ft-email", "ft-facebook", "ft-social-label", "ft-social-link",
               "ft-hosting-label", "ft-hosting-link"]
            : ["ft-show-mobile", "ft-show-email", "ft-show-facebook",
               "ft-show-social", "ft-show-hosting"];
          window.CSApi.getDoc("app_config/footer").then(function (doc) {
            doc = doc || {};
            var mergedLayout = Object.assign({}, FOOTER_DEFAULTS, doc,
              doc[footerLayout] || {}, layoutPatch);
            var patch = {};
            patch[footerLayout] = mergedLayout;
            var merged = {
              mobile: footerLayout === "mobile" ? mergedLayout
                : Object.assign({}, FOOTER_DEFAULTS, doc, doc.mobile || {}),
              desktop: footerLayout === "desktop" ? mergedLayout
                : Object.assign({}, FOOTER_DEFAULTS, doc, doc.desktop || {})
            };
            return window.CSApi.patchDoc("app_config/footer", patch)
              .then(function () { return merged; });
          }).then(function (merged) {
            footerCfgAll = merged;
            state.footerLoaded = true;
            syncFields.forEach(function (name) {
              var el = inForm(form, name);
              if (el) setAllValue(name, el.value);
            });
            try { localStorage.setItem("cs-footer", JSON.stringify(merged)); } catch (err) { }
            if (window.__csApplyFooter) window.__csApplyFooter(merged);
            toast((footerLayout === "mobile" ? "📱 মোবাইল" : "🖥️ ডেস্কটপ") +
              " লেআউটের " + (part === "info" ? "ফুটারের তথ্য" : "লিংক অন/অফ") +
              " সেভ হয়েছে — লাইভ বদলে যাবে");
          }).catch(function (err) {
            toast("সেভ হয়নি: " + err.message, true);
          }).then(function () { btn.disabled = false; });
        });
      });
    });
    $all("download-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = inForm(form, "dl-save");
        if (btn) btn.disabled = true;
        var shots = readDownloadShots(form);
        if (!shots.length) shots = DOWNLOAD_DEFAULTS.screenshots.slice();
        window.CSApi.setDoc("app_config/download", { screenshots: shots })
          .then(function () {
            state.downloadLoaded = true;
            fillDownload({ screenshots: shots });
            toast("ছবি/ভিডিও সেভ হয়েছে — ডাউনলোড পৃষ্ঠায় লাইভ বদলে যাবে");
          }).catch(function (err) {
            toast("সেভ হয়নি: " + err.message, true);
          }).then(function () { if (btn) btn.disabled = false; });
      });
    });
    $all("promo-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = inForm(form, "promo-save");
        if (btn) btn.disabled = true;
        var value = readPromo(form);
        window.CSApi.setDoc("app_config/promo_slider", value)
          .then(function () {
            state.promoLoaded = true;
            fillPromo(value);
            toast("প্রমোশন স্লাইডার সেভ হয়েছে — প্যাকেজ পৃষ্ঠায় লাইভ বদলে যাবে");
          }).catch(function (err) {
            toast("সেভ হয়নি: " + err.message, true);
          }).then(function () { if (btn) btn.disabled = false; });
      });
    });
    /* প্রিমিয়ামের প্রতিটা ফাংশনের নিজস্ব সেভ বাটন (মোড ও দাম / পেমেন্ট তথ্য) */
    $all("premium-form").forEach(function (form) {
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      form.querySelectorAll("[data-prem-save]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var part = btn.getAttribute("data-prem-save");
          btn.disabled = true;
          function val(name) {
            var el = inForm(form, name);
            return el ? el.value.trim() : "";
          }
          var patch = part === "mode" ? {
            enabled: val("prem-enabled") === "on",
            trialDays: Number(val("prem-trial") || 7),
            monthlyPrice: Number(val("prem-monthly") || 0),
            yearlyPrice: Number(val("prem-yearly") || 0)
          } : part === "offers" ? {
            offerTitle: val("prem-offer-title"),
            offerText: val("prem-offer-text"),
            promoCode: val("prem-promo-code").toUpperCase(),
            promoDiscount: Math.min(90, Math.max(0, Number(val("prem-promo-discount") || 0))),
            referralBonusDays: Math.min(365, Math.max(0, Number(val("prem-referral-days") || 0)))
          } : {
            bkash: val("prem-bkash"),
            nagad: val("prem-nagad"),
            bkashCashout: Math.min(20, Math.max(0, Number(val("prem-bkash-cashout") || 0))),
            nagadAppCashout: Math.min(20, Math.max(0, Number(val("prem-nagad-app-cashout") || 0))),
            nagadUssdCashout: Math.min(20, Math.max(0, Number(val("prem-nagad-ussd-cashout") || 0))),
            nagadCashout: Math.min(20, Math.max(0, Number(val("prem-nagad-app-cashout") || 0))),
            bkashLogo: val("prem-bkash-logo"),
            bkashQr: val("prem-bkash-qr"),
            nagadLogo: val("prem-nagad-logo"),
            nagadQr: val("prem-nagad-qr"),
            instructions: val("prem-instructions")
          };
          var syncFields = part === "mode"
            ? ["prem-enabled", "prem-trial", "prem-monthly", "prem-yearly"]
            : part === "offers"
              ? ["prem-offer-title", "prem-offer-text", "prem-promo-code",
                 "prem-promo-discount", "prem-referral-days"]
              : ["prem-bkash", "prem-nagad", "prem-bkash-cashout", "prem-nagad-app-cashout",
                 "prem-nagad-ussd-cashout",
                 "prem-bkash-logo", "prem-bkash-qr",
                 "prem-nagad-logo", "prem-nagad-qr", "prem-instructions"];
          window.CSApi.patchDoc("app_config/premium", patch).then(function () {
            state.premiumLoaded = true;
            syncFields.forEach(function (name) {
              var el = inForm(form, name);
              if (el) setAllValue(name, el.value);
            });
            if (part === "payment") {
              ["prem-bkash-logo", "prem-bkash-qr",
               "prem-nagad-logo", "prem-nagad-qr"].forEach(premPayThumb);
            }
            toast(part === "mode"
              ? (patch.enabled ? "প্রিমিয়াম মোড ও দাম সেভ হয়েছে — প্রিমিয়াম চালু"
                                : "প্রিমিয়াম মোড ও দাম সেভ হয়েছে — সব ফ্রি")
              : part === "offers" ? "অফার, প্রোমো ও রেফার সেভ হয়েছে"
              : "পেমেন্ট তথ্য সেভ হয়েছে");
          }).catch(function (err) {
            toast("সেভ হয়নি: " + err.message, true);
          }).then(function () { btn.disabled = false; });
        });
      });
    });
    $all("payment-list").forEach(function (listEl) {
      listEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-pay]");
        if (!btn) return;
        var id = btn.getAttribute("data-id");
        var r = state.payments.filter(function (x) { return x._id === id; })[0];
        if (!r) return;
        if (btn.getAttribute("data-pay") === "copy") {
          var trxTxt = String(r.trxId || "");
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(trxTxt).then(function () {
              toast("TrxID কপি হয়েছে: " + trxTxt);
            }).catch(function () { toast("TrxID: " + trxTxt); });
          } else toast("TrxID: " + trxTxt);
          return;
        }
        if (btn.getAttribute("data-pay") === "reject") {
          askConfirm("পেমেন্ট বাতিল করবেন?", "TrxID: " + (r.trxId || ""),
            "হ্যাঁ, বাতিল করুন", function () {
              window.CSApi.patchDoc("payment_requests/" + encodeURIComponent(id),
                { status: "rejected" }).then(function () {
                  toast("পেমেন্ট বাতিল হয়েছে");
                  return loadPayments();
                }).catch(function (err) { toast("হয়নি: " + err.message, true); });
            });
          return;
        }
        var days = r.plan === "yearly" ? 365 : 30;
        var trxNorm = String(r.trxId || "").trim().toUpperCase();
        var alreadyUsed = state.payments.filter(function (x) {
          return x._id !== r._id && x.status === "approved" &&
            String(x.trxId || "").trim().toUpperCase() === trxNorm;
        })[0];
        if (alreadyUsed) {
          toast("⚠️ এই TrxID দিয়ে আগেই একটি প্যাকেজ অ্যাক্টিভ করা হয়েছে — একই TrxID আবার যাচাই/অ্যাক্টিভ করা যাবে না।", true);
          return;
        }
        askConfirm("TrxID যাচাই করে প্যাকেজ অ্যাক্টিভ করবেন?",
          (r.email || "") + " — ৳" + r.amount + ", " +
          (r.method === "nagad_ussd" ? "নগদ USSD (*167#)" : r.method === "nagad_app" ? "নগদ অ্যাপ" : r.method === "nagad" ? "নগদ" : "বিকাশ") + ", TrxID: " + (r.trxId || "") +
          (r.senderNumber ? ", পাঠানো নম্বর: " + r.senderNumber : "") +
          "। বিকাশ/নগদ অ্যাপে TrxID, টাকার পরিমাণ ও পাঠানো নম্বর মিলিয়ে যাচাই করেছেন তো? " +
          "যাচাই সম্পন্ন হলেই প্যাকেজ অ্যাক্টিভ হবে (" + days + " দিন)।",
          "✅ যাচাই সম্পন্ন — অ্যাক্টিভ করুন", function () {
            grantPremium(r.uid, days).then(function () {
              return grantReferralBonus(r);
            }).then(function (bonusGiven) {
              return window.CSApi.patchDoc("payment_requests/" + encodeURIComponent(id),
                { status: "approved", verified: true,
                  verifiedAt: new Date().toISOString(),
                  verifiedBy: (state.user && state.user.email) || "",
                  referralBonusGranted: !!bonusGiven })
                .then(function () { return bonusGiven; });
            }).then(function (bonusGiven) {
              toast(bonusGiven
                ? "✅ TrxID যাচাই সম্পন্ন — প্যাকেজ অ্যাক্টিভ হয়েছে, রেফার বোনাস দুজনকেই দেওয়া হয়েছে"
                : "✅ TrxID যাচাই সম্পন্ন — প্যাকেজ অ্যাক্টিভ হয়েছে");
              return loadPayments();
            }).catch(function (err) { toast("হয়নি: " + err.message, true); });
          });
      });
    });
    $all("admin-add-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (state.adminRole !== "main") return;
        var input = inForm(form, "admin-add-email");
        var email = input ? input.value.trim().toLowerCase() : "";
        if (!email || email.indexOf("@") === -1) return;
        window.CSApi.getDoc("app_config/pending_admins").then(function (pend) {
          var emails = (pend && pend.emails) || [];
          if (emails.indexOf(email) === -1) emails.push(email);
          return window.CSApi.setDoc("app_config/pending_admins", { emails: emails });
        }).then(function () {
          setAllValue("admin-add-email", "");
          toast(email + " যোগ হয়েছে — ওই Gmail দিয়ে অ্যাডমিন অ্যাপে লগইন করলেই অ্যাডমিন হবে");
        }).catch(function (err) { toast("হয়নি: " + err.message, true); });
      });
    });
    $all("admin-list").forEach(function (listEl) {
      listEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-admin-remove]");
        if (!btn || state.adminRole !== "main") return;
        var id = btn.getAttribute("data-admin-remove");
        var a = state.admins.filter(function (x) { return x._id === id; })[0];
        if (!a || a.role === "main") return;
        askConfirm("অ্যাডমিন সরাবেন?", (a.email || "") + " আর অ্যাডমিন প্যানেলে ঢুকতে পারবে না।",
          "হ্যাঁ, সরান", function () {
            window.CSApi.deleteDoc("admins/" + encodeURIComponent(id)).then(function () {
              toast("অ্যাডমিন সরানো হয়েছে");
              return loadAdmins();
            }).catch(function (err) { toast("হয়নি: " + err.message, true); });
          });
      });
    });

    document.querySelectorAll(".tabbar .tab").forEach(function (t) {
      t.addEventListener("click", function () {
        switchTab(t.getAttribute("data-tab"));
      });
    });

    $("user-search").addEventListener("input", renderUsers);
    $("user-sort").addEventListener("change", renderUsers);
    $("user-list").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      var id = btn.getAttribute("data-id");
      var action = btn.getAttribute("data-action");
      var u = state.users.filter(function (x) { return String(x.id) === String(id); })[0];
      var label = u ? userName(u) : "এই ইউজার";
      if (action === "block") {
        askConfirm("ব্লক করবেন?", label + " আর অ্যাপ ব্যবহার করতে পারবে না।",
          "হ্যাঁ, ব্লক করুন", function () {
            setUserStatus(id, "blocked", label + " ব্লক হয়েছে");
          });
      } else if (action === "unblock") {
        setUserStatus(id, "active", label + " আবার সক্রিয় হয়েছে");
      } else if (action === "premium30" || action === "premium365") {
        var days = action === "premium365" ? 365 : 30;
        grantPremium(id, days).then(function () {
          toast(label + "-কে " + days + " দিনের প্রিমিয়াম দেওয়া হয়েছে");
        }).catch(function (err) { toast("হয়নি: " + err.message, true); });
      } else if (action === "premiumOff") {
        askConfirm("প্রিমিয়াম সরাবেন?", label + "-এর প্রিমিয়াম বন্ধ হয়ে যাবে।",
          "হ্যাঁ, সরান", function () {
            window.CSApi.patchDoc("users/" + encodeURIComponent(id),
              { premiumUntil: "" }).then(function () {
                if (u) u.premiumUntil = "";
                renderUsers();
                toast("প্রিমিয়াম সরানো হয়েছে");
              }).catch(function (err) { toast("হয়নি: " + err.message, true); });
          });
      } else if (action === "delete") {
        askConfirm("ডিলিট করবেন?",
          label + "-কে ডিলিট করা হবে। এটি soft-delete: অ্যাকাউন্টের তথ্য " +
          "সার্ভারে থেকে যাবে কিন্তু ইউজার আর ব্যবহার করতে পারবে না; " +
          "চাইলে পরে “ফিরিয়ে আনুন” দিয়ে আবার সক্রিয় করা যাবে।",
          "হ্যাঁ, ডিলিট করুন", function () {
            setUserStatus(id, "deleted", label + " ডিলিট হয়েছে");
          });
      }
    });

    $("ann-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var payload = {
        title: $("ann-title").value.trim(),
        body: $("ann-body").value.trim(),
        active: $("ann-active").checked
      };
      if (!payload.title) return;
      var btn = $("ann-save");
      btn.disabled = true;
      var job = state.editingAnnId
        ? window.CSApi.patch("announcements?id=eq." +
            encodeURIComponent(state.editingAnnId), payload)
        : window.CSApi.post("announcements", payload,
            { "Prefer": "return=representation" });
      var wantPush = $("ann-push") && $("ann-push").checked && payload.active &&
        !state.editingAnnId;
      job.then(function () {
        toast(state.editingAnnId ? "ঘোষণা আপডেট হয়েছে" : "ঘোষণা প্রকাশ হয়েছে");
        resetAnnForm();
        if (wantPush) {
          sendPush("📢 " + payload.title, payload.body, "/")
            .then(function (d) { toast("🔔 " + d.message); loadPushSettings(); })
            .catch(function (err) { toast("ঘোষণা প্রকাশ হয়েছে, কিন্তু পুশ যায়নি: " + err.message, true); });
        }
        return loadAnnouncements();
      }).catch(function (err) {
        toast("হয়নি: " + err.message, true);
      }).then(function () { btn.disabled = false; });
    });
    $("ann-cancel").addEventListener("click", resetAnnForm);
    if ($("push-vapid-save")) $("push-vapid-save").addEventListener("click", function () {
      var btn = $("push-vapid-save");
      var key = $("push-vapid").value.trim();
      if (!key) { toast("আগে VAPID public key বসান", true); return; }
      btn.disabled = true;
      window.CSApi.patchDoc("app_config/push", { vapidKey: key, enabled: true })
        .then(function () {
          toast("VAPID key সেভ হয়েছে — এখন ইউজাররা পুশ চালু করতে পারবে");
          return loadPushSettings();
        }).catch(function (err) { toast("সেভ হয়নি: " + err.message, true); })
        .then(function () { btn.disabled = false; });
    });
    if ($("push-send")) $("push-send").addEventListener("click", function () {
      var btn = $("push-send");
      var title = $("push-title").value.trim();
      if (!title) { toast("আগে শিরোনাম দিন", true); return; }
      btn.disabled = true;
      sendPush(title, $("push-body").value.trim(), $("push-url").value.trim() || "/")
        .then(function (d) { toast("🔔 " + d.message); return loadPushSettings(); })
        .catch(function (err) { toast(err.message, true); })
        .then(function () { btn.disabled = false; });
    });
    $("ann-list").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-ann]");
      if (!btn) return;
      var id = btn.getAttribute("data-id");
      var action = btn.getAttribute("data-ann");
      var a = state.announcements.filter(function (x) {
        return String(x.id) === String(id);
      })[0];
      if (!a) return;
      if (action === "edit") {
        state.editingAnnId = a.id;
        $("ann-title").value = a.title || "";
        $("ann-body").value = a.body || "";
        $("ann-active").checked = !!a.active;
        $("ann-form-title").textContent = "ঘোষণা সম্পাদনা";
        $("ann-save").textContent = "আপডেট করুন";
        $("ann-cancel").classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "toggle") {
        window.CSApi.patch("announcements?id=eq." + encodeURIComponent(id),
          { active: !a.active })
          .then(function () {
            a.active = !a.active;
            renderAnnouncements();
            toast(a.active ? "ঘোষণা চালু হয়েছে" : "ঘোষণা বন্ধ হয়েছে");
          })
          .catch(function (err) { toast("হয়নি: " + err.message, true); });
      } else if (action === "premium30" || action === "premium365") {
        var days = action === "premium365" ? 365 : 30;
        grantPremium(id, days).then(function () {
          toast(label + "-কে " + days + " দিনের প্রিমিয়াম দেওয়া হয়েছে");
        }).catch(function (err) { toast("হয়নি: " + err.message, true); });
      } else if (action === "premiumOff") {
        askConfirm("প্রিমিয়াম সরাবেন?", label + "-এর প্রিমিয়াম বন্ধ হয়ে যাবে।",
          "হ্যাঁ, সরান", function () {
            window.CSApi.patchDoc("users/" + encodeURIComponent(id),
              { premiumUntil: "" }).then(function () {
                if (u) u.premiumUntil = "";
                renderUsers();
                toast("প্রিমিয়াম সরানো হয়েছে");
              }).catch(function (err) { toast("হয়নি: " + err.message, true); });
          });
      } else if (action === "delete") {
        askConfirm("ঘোষণা ডিলিট করবেন?",
          "“" + (a.title || "") + "” স্থায়ীভাবে মুছে যাবে।",
          "হ্যাঁ, ডিলিট করুন", function () {
            window.CSApi.del("announcements?id=eq." + encodeURIComponent(id))
              .then(function () {
                state.announcements = state.announcements.filter(function (x) {
                  return String(x.id) !== String(id);
                });
                renderAnnouncements();
                toast("ঘোষণা ডিলিট হয়েছে");
              })
              .catch(function (err) { toast("হয়নি: " + err.message, true); });
          });
      }
    });

    $("update-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var value = {
        version: $("upd-version").value.trim(),
        notes: $("upd-notes").value.split("\n")
          .map(function (s) { return s.trim(); })
          .filter(function (s) { return s.length; })
      };
      var btn = $("upd-save");
      btn.disabled = true;
      window.CSApi.post("app_config?on_conflict=key",
        { key: "app_update", value: value },
        { "Prefer": "resolution=merge-duplicates,return=representation" })
        .then(function () { toast("আপডেট তথ্য সেভ হয়েছে"); })
        .catch(function (err) { toast("সেভ হয়নি: " + err.message, true); })
        .then(function () { btn.disabled = false; });
    });

    $("confirm-yes").addEventListener("click", function () {
      var cb = confirmCallback;
      closeConfirm();
      if (cb) cb();
    });
    $("confirm-no").addEventListener("click", closeConfirm);
    $("confirm-overlay").addEventListener("click", function (e) {
      if (e.target === $("confirm-overlay")) closeConfirm();
    });
  });
})();
