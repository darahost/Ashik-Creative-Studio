/* Cartoon Studio Bangla — ল্যান্ডিং (হোম) পেজ।
   ওয়েবসাইট ও অ্যাপ খুললেই প্রথমে এই পেজ; "স্টুডিও" বাটনে লগইন পৃষ্ঠা,
   লগইন হলে স্টুডিও। সব বিষয়বস্তু অ্যাডমিন প্যানেল থেকে নিয়ন্ত্রিত
   (Firestore app_config/landing), ডকুমেন্ট না থাকলে ডিফল্ট। */
(function () {
  "use strict";
  var CFG = window.CS_CONFIG || {};
  var FB = CFG.firebase || {};
  var FS = "https://firestore.googleapis.com/v1/projects/" + FB.projectId +
    "/databases/(default)/documents";

  var DEFAULTS = {
    animations: true,
    guideVideo: "guide-video.mp4",
    hero: {
      show: true,
      title: "বাংলা কার্টুন ভিডিও বানান সহজেই",
      subtitle: "গল্প লিখুন, চরিত্র বাছুন, ভয়েস দিন — Cartoon Studio Bangla নিজেই সাজিয়ে দেবে পুরো কার্টুন ভিডিও। YouTube-এর জন্য 16:9, Shorts/Reels-এর জন্য 9:16।",
      button: "🎬 স্টুডিওতে যান"
    },
    slider: {
      show: true,
      items: [
        { img: "slider-1.jpg", caption: "Cartoon Studio Bangla — বাংলা কার্টুন ভিডিও এডিটর" },
        { img: "slider-2.jpg", caption: "সহজে কার্টুন ভিডিও বানান — 2D + Flat 3D" },
        { img: "slider-3.jpg", caption: "ভূতের গল্প, মজার গল্প — নিজের গল্প নিজেই বানান" },
        { img: "slider-4.jpg", caption: "YouTube ও Shorts দুটোই — 16:9 + 9:16" }
      ]
    },
    demos: {
      show: true,
      title: "🎬 ডেমো কার্টুন ভিডিও",
      items: [
        { title: "মায়ের ভরসা — ট্রেলার", img: "demo-mayer-bhorsha.jpg", video: "demo-mayer-bhorsha.mp4" },
        { title: "মেছো ভূতের বিল — ট্রেলার", img: "demo-mecho-bhuter-bil.jpg", video: "demo-mecho-bhuter-bil.mp4" },
        { title: "রিকশার ঘণ্টি — ট্রেলার", img: "demo-rickshawr-ghonti.jpg", video: "demo-rickshawr-ghonti.mp4" },
        { title: "দাদির আমবাগান (2D) — ট্রেলার", img: "demo-dadir-ambagan.jpg", video: "demo-dadir-ambagan.mp4" },
        { title: "পেতনির ডাক (2D) — ট্রেলার", img: "demo-petnir-dak.jpg", video: "demo-petnir-dak.mp4" },
        { title: "মেলার দিন (2D) — ট্রেলার", img: "demo-melar-din.jpg", video: "demo-melar-din.mp4" }
      ]
    },
    notice: {
      show: true,
      title: "📢 নোটিশ বোর্ড",
      text: "স্বাগতম! স্টুডিও ব্যবহার করতে Gmail দিয়ে লগইন করুন। নতুন আপডেট ও ঘোষণা এখানেই জানানো হবে।"
    },
    features: {
      show: true,
      items: [
        { icon: "🎨", title: "2D কার্টুন স্টুডিও", text: "১১৯টি চরিত্র, ৮৮টি ব্যাকগ্রাউন্ড, ২২৯টি প্রপস — প্রতিটা সংলাপ লাইনের জন্য আলাদা সিন।" },
        { icon: "🎬", title: "ফ্ল্যাট+3D মোড", text: "৪২টি 3D দৃশ্য, আবহাওয়া, ভঙ্গি আর মেজাজ অনুযায়ী মিউজিকসহ আলাদা মোড।" },
        { icon: "📐", title: "9:16 ও 16:9", text: "Shorts/Reels আর YouTube — দুই সাইজেই প্রিভিউ, রেন্ডার ও থাম্বনেইল।" },
        { icon: "⚡", title: "সিঙ্ক-ঠিক রেন্ডার", text: "ফ্রেম-বাই-ফ্রেম অফলাইন রেন্ডার — ধীর ফোনেও অডিও-সাবটাইটেল আগপিছ হয় না।" },
        { icon: "💬", title: "সাবটাইটেল ও থাম্বনেইল", text: "SRT সাবটাইটেল ফাইল আর বড় বাংলা টাইটেলসহ থাম্বনেইল এক ক্লিকে।" },
        { icon: "🎙️", title: "নিজের ভয়েস", text: "নিজের রেকর্ড করা ভয়েস বা মিউজিক বসান, মুখ অডিওর সাথে মিলে নড়বে।" }
      ]
    },
    steps: {
      show: true,
      items: [
        { title: "Gmail দিয়ে লগইন", text: "এক ক্লিকে লগইন, পরেরবার সরাসরি স্টুডিও।" },
        { title: "গল্প লিখুন", text: "লেখা → JSON ট্যাবে গল্প দিন, প্রতিটা লাইন আলাদা সিন হবে।" },
        { title: "চরিত্র ও দৃশ্য সাজান", text: "লাইব্রেরি থেকে চরিত্র, ব্যাকগ্রাউন্ড, সংলাপ বদলান।" },
        { title: "রেন্ডার করুন", text: "রেন্ডার শেষে ভিডিও অটোমেটিক ডাউনলোড হয়ে যাবে।" }
      ]
    },
    stats: {
      show: true,
      items: [
        { value: 119, label: "চরিত্র" },
        { value: 88, label: "ব্যাকগ্রাউন্ড" },
        { value: 229, label: "প্রপস" },
        { value: 42, label: "3D দৃশ্য" }
      ]
    },
    app: {
      show: true,
      title: "📱 ওয়েব অ্যাপ",
      text: "কোনো APK ডাউনলোড লাগবে না — ওয়েবসাইটটাই ওয়েব অ্যাপ। ফোনের হোম স্ক্রিনে যোগ করে অ্যাপের মতো ব্যবহার করুন, অফলাইনেও স্টুডিও খুলবে।"
    }
  };
  window.CS_LANDING_DEFAULTS = DEFAULTS;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fsDecode(val) {
    if (!val) return null;
    if ("stringValue" in val) return val.stringValue;
    if ("booleanValue" in val) return val.booleanValue;
    if ("integerValue" in val) return Number(val.integerValue);
    if ("doubleValue" in val) return val.doubleValue;
    if ("nullValue" in val) return null;
    if ("arrayValue" in val) return (val.arrayValue.values || []).map(fsDecode);
    if ("mapValue" in val) {
      var out = {}, f = val.mapValue.fields || {};
      Object.keys(f).forEach(function (k) { out[k] = fsDecode(f[k]); });
      return out;
    }
    return null;
  }
  function fsDoc(doc) {
    var out = {}, f = (doc && doc.fields) || {};
    Object.keys(f).forEach(function (k) { out[k] = fsDecode(f[k]); });
    return out;
  }
  function merge(base, over) {
    if (!over || typeof over !== "object") return base;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(over).forEach(function (k) {
      if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) &&
          base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
        out[k] = merge(base[k], over[k]);
      } else if (over[k] !== undefined && over[k] !== null && over[k] !== "") {
        out[k] = over[k];
      }
    });
    return out;
  }


  /* পুরোনো ডিফল্ট স্লাইড (splash/og/icon) থাকলে নতুন প্রফেশনাল স্লাইড দেখাও;
     অ্যাডমিন নিজে ছবি বসালে সেটাই থাকবে। */
  function upgradeSlider(cfg) {
    try {
      var imgs = (cfg.slider.items || []).map(function (it) { return it && it.img; });
      var old = ["splash.jpg", "og-image.png", "icon-192.png"];
      if (imgs.length === old.length && imgs.every(function (v, i) { return v === old[i]; })) {
        cfg.slider.items = DEFAULTS.slider.items;
      }
    } catch (e) {}
    return cfg;
  }

  /* পুরোনো ডিফল্ট ৩টা ডেমো থাকলে নতুন 2D ট্রেলারসহ ৬টা দেখাও;
     অ্যাডমিন নিজে ডেমো বসালে সেটাই থাকবে। */
  function upgradeDemos(cfg) {
    try {
      var vids = (cfg.demos.items || []).map(function (it) { return it && it.video; });
      var old = ["demo-mayer-bhorsha.mp4", "demo-mecho-bhuter-bil.mp4", "demo-rickshawr-ghonti.mp4"];
      if (vids.length === old.length && vids.every(function (v, i) { return v === old[i]; })) {
        cfg.demos.items = DEFAULTS.demos.items;
      }
    } catch (e) {}
    return cfg;
  }

  var root = null, slideTimer = null, heroTimers = [];

  /* হিরো নাম: প্রতিটা অক্ষর আলাদা স্প্যান — মোশন গ্রাফিক্স অ্যানিমেশন */
  function motionName() {
    var words = [["Cartoon", ""], ["Studio", "b1"], ["Bangla", "b2"]];
    var i = 0;
    return '<span aria-hidden="true">' + words.map(function (w) {
      return '<span class="lp-word ' + w[1] + '">' + w[0].split("").map(function (ch) {
        return '<span class="lp-ch" style="--i:' + (i++) + '">' + ch + '</span>';
      }).join("") + '</span>';
    }).join(" ") + '</span>';
  }
  /* হিরো সাবটাইটেল: শব্দ ধরে ধরে মোশন টাইপিং রিভিল, 16:9/9:16 হাইলাইট */
  function motionWords(text) {
    return '<span aria-hidden="true">' + String(text || "").split(/\s+/).filter(Boolean)
      .map(function (w, i) {
        var ratio = /^(16:9|9:16)[,।.]?$/.test(w) ? " lp-ratio" : "";
        return '<span class="lp-w' + ratio + '" style="--i:' + i + '">' + esc(w) + '</span>';
      }).join(" ") + '</span>';
  }
  function graphemes(text) {
    try {
      if (window.Intl && Intl.Segmenter) {
        return Array.from(new Intl.Segmenter("bn", { granularity: "grapheme" })
          .segment(text), function (s) { return s.segment; });
      }
    } catch (e) {}
    return Array.from(text);
  }

  function footerHtml() {
    return '<footer class="dev-footer"><div class="dev-wrap">' +
      '<div class="dev-icon"><img src="icon-192.png" alt="Cartoon Studio Bangla"></div>' +
      '<div class="dev-info"><div class="dev-title">Cartoon Studio Bangla</div>' +
      '<div>Developer: <b>Md Ashik Ahmed</b></div>' +
      '<div>Mobile<span class="dev-long"> number</span>: <a href="tel:+8801303216921">+8801303216921</a> (<a href="https://wa.me/8801303216921" target="_blank" rel="noopener">WhatsApp</a>)</div>' +
      '<div><span class="dev-long">Support </span>Email: <a href="mailto:cartoonstudiobangla@yahoo.com">cartoonstudiobangla@yahoo.com</a></div>' +
      '<div>Facebook: <a href="https://facebook.com/mdashikahmed02" target="_blank" rel="noopener">facebook.com/mdashikahmed02</a></div></div>' +
      '<div class="dev-actions">' +
      '<div class="dev-sites"><span><span class="dev-long">Social Media Service Provider: </span><span class="dev-short">Social: </span> <a href="https://ashikcreativestudio.vercel.app" target="_blank" rel="noopener">ashikcreativestudio.vercel.app</a></span>' +
      '<span><span class="dev-long">Domain And Hosting: </span><span class="dev-short">Hosting: </span> <a href="https://dharahost.vercel.app" target="_blank" rel="noopener">dharahost.vercel.app</a></span></div>' +
      '</div></div></footer>';
  }

  function render(cfg, premium, announcements) {
    cfg = upgradeDemos(upgradeSlider(cfg));
    var anim = cfg.animations !== false &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var h = "";
    /* হিরো */
    if (cfg.hero.show !== false) {
      h += '<section class="lp-hero lp-cycle">' +
        '<div class="lp-orbs" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
        '<img class="lp-logo" src="icon-192.png" alt="Cartoon Studio Bangla">' +
        '<h1 class="lp-motion-name" aria-label="Cartoon Studio Bangla">' + motionName() + '</h1>' +
        '<p class="lp-hero-title lp-type" aria-label="' + esc(cfg.hero.title) + '">' +
        '<span class="lp-type-ghost" aria-hidden="true">' + esc(cfg.hero.title) + '</span>' +
        '<span class="lp-type-live" aria-hidden="true"><span class="lp-type-text">' +
        (anim ? "" : esc(cfg.hero.title)) +
        '</span><span class="lp-caret"></span></span></p>' +
        '<p class="lp-hero-sub" aria-label="' + esc(cfg.hero.subtitle) + '">' +
        motionWords(cfg.hero.subtitle) + '</p>' +
        '<div class="lp-cta"><button type="button" class="lp-studio-btn" id="lpStudioBtn">' +
        esc(cfg.hero.button || "🎬 স্টুডিওতে যান") + '</button>' +
        '<button type="button" class="lp-dl-btn" id="lpInstallBtn">📲 হোম স্ক্রিনে যোগ করুন</button></div>' +
        '<p class="lp-premium-note" id="lpPremiumNote"></p></section>';
    }
    /* স্লাইডার */
    if (cfg.slider.show !== false && cfg.slider.items && cfg.slider.items.length) {
      h += '<section class="lp-sec lp-reveal"><div class="lp-slider" id="lpSlider">' +
        cfg.slider.items.map(function (it, i) {
          var fsImg = /^fsimg:([A-Za-z0-9_]+)$/.exec(it.img || "");
          return '<figure class="lp-slide' + (i === 0 ? " on" : "") + '">' +
            (fsImg
              ? '<img data-fsimg="' + fsImg[1] + '" alt="" loading="' + (i === 0 ? "eager" : "lazy") + '">'
              : '<img src="' + esc(it.img) + '" alt="" loading="' + (i === 0 ? "eager" : "lazy") + '">') +
            '</figure>';
        }).join("") + '</div></section>';
    }
    /* ডেমো কার্টুন ভিডিও — স্লাইডারের নিচে, মাঝখান বরাবর, অটো বাম দিকে স্ক্রল */
    if (cfg.demos && cfg.demos.show !== false && cfg.demos.items && cfg.demos.items.length) {
      var demoItems = cfg.demos.items.filter(function (it) { return it && (it.video || it.img); });
      if (demoItems.length) {
        var demoCard = function (it) {
          var fsImg = /^fsimg:([A-Za-z0-9_]+)$/.exec(it.img || "");
          var yt = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(it.video || "");
          var thumb = it.img || (yt ? "https://img.youtube.com/vi/" + yt[1] + "/hqdefault.jpg" : "splash.jpg");
          var href = "watch.html?v=" + encodeURIComponent(it.video || "") +
            "&t=" + encodeURIComponent(it.title || "ডেমো কার্টুন ভিডিও") +
            "&thumb=" + encodeURIComponent(it.img || "");
          return '<a class="lp-demo-card" href="' + href + '">' +
            '<span class="lp-demo-thumb">' +
            (fsImg ? '<img data-fsimg="' + fsImg[1] + '" alt="" loading="lazy">'
                   : '<img src="' + esc(thumb) + '" alt="" loading="lazy">') +
            '<span class="lp-demo-play">▶</span></span>' +
            '<span class="lp-demo-title">' + esc(it.title || "ডেমো কার্টুন ভিডিও") + '</span></a>';
        };
        h += '<section class="lp-sec lp-demos-sec"><h2 class="lp-h2">' +
          esc(cfg.demos.title || "🎬 ডেমো কার্টুন ভিডিও") + '</h2>' +
          '<div class="lp-demos" id="lpDemos"><div class="lp-demos-track">' +
          demoItems.map(demoCard).join("") + demoItems.map(demoCard).join("") +
          '</div></div>' +
          '<div class="lp-demos-nav"><button type="button" class="lp-demos-btn" id="lpDemosPrev" aria-label="আগের ভিডিও">‹</button>' +
          '<button type="button" class="lp-demos-btn" id="lpDemosNext" aria-label="পরের ভিডিও">›</button></div>' +
          '<div class="lp-demos-dots" id="lpDemosDots">' +
          demoItems.map(function (_, i) {
            return '<span class="lp-demos-dot' + (i === 0 ? " on" : "") + '"></span>';
          }).join("") + '</div></section>';
      }
    }
    /* নোটিশ বোর্ড */
    if (cfg.notice.show !== false) {
      h += '<section class="lp-sec lp-reveal"><div class="lp-notice">' +
        '<h2>' + esc(cfg.notice.title || "📢 নোটিশ বোর্ড") + '</h2>' +
        '<p>' + esc(cfg.notice.text || "") + '</p><div id="lpAnn"></div></div></section>';
    }
    /* ফিচার কার্ড */
    if (cfg.features.show !== false && cfg.features.items && cfg.features.items.length) {
      h += '<section class="lp-sec lp-reveal"><h2 class="lp-h2">কী কী পাবেন</h2><div class="lp-cards">' +
        cfg.features.items.map(function (f) {
          return '<article class="lp-card"><div class="lp-card-ic">' + esc(String(f.icon || "✨").trim().split(/\s+/)[0]) +
            '</div><h3>' + esc(f.title) + '</h3><p>' + esc(f.text) + '</p></article>';
        }).join("") + '</div></section>';
    }
    /* সংখ্যা */
    if (cfg.stats.show !== false && cfg.stats.items && cfg.stats.items.length) {
      h += '<section class="lp-sec lp-reveal"><div class="lp-stats">' +
        cfg.stats.items.map(function (s) {
          return '<div class="lp-stat"><b data-count="' + Number(s.value || 0) + '">0</b><span>' +
            esc(s.label) + '</span></div>';
        }).join("") + '</div></section>';
    }
    /* ধাপ */
    if (cfg.steps.show !== false && cfg.steps.items && cfg.steps.items.length) {
      h += '<section class="lp-sec lp-reveal"><h2 class="lp-h2">কীভাবে কাজ করে</h2><div class="lp-steps">' +
        cfg.steps.items.map(function (s, i) {
          return '<div class="lp-step"><span class="lp-step-n">' + (i + 1) + '</span><h3>' +
            esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div>';
        }).join("") + '</div></section>';
    }
    /* ওয়েব অ্যাপ অংশ (পুরোনো APK-র লেখা থাকলে ওয়েব অ্যাপের লেখা দেখাবে) */
    if (cfg.app.show !== false) {
      var appTitle = /অ্যান্ড্রয়েড|APK/.test(cfg.app.title || "") ? DEFAULTS.app.title : cfg.app.title;
      var appText = /APK|ডাউনলোড/.test(cfg.app.text || "") ? DEFAULTS.app.text : cfg.app.text;
      h += '<section class="lp-sec lp-reveal"><div class="lp-app">' +
        '<img src="icon-192.png" alt=""><div><h2>' + esc(appTitle) + '</h2><p>' +
        esc(appText) + '</p><button type="button" class="lp-dl-btn" id="lpInstallBtn2">📲 হোম স্ক্রিনে যোগ করুন</button></div></div></section>';
    }
    h += footerHtml();
    root.innerHTML =
      '<div class="lp-top"><span class="lp-brand"><img src="icon-192.png" alt="">' +
      '<b>Cartoon <span class="b1">Studio</span> <span class="b2">Bangla</span></b></span>' +
      '<span class="lp-top-btns"><button type="button" id="lpTheme" title="ডার্ক/লাইট">🌓</button><a class="lp-nav" href="/">🏠 হোম</a>' +
      '<button type="button" class="lp-studio-btn lp-studio-sm" id="lpStudioBtn2">🎬 স্টুডিও</button><a class="lp-nav" href="premium.html">👑 প্রিমিয়াম</a></span></div>' +
      '<a href="download.html" class="fwapp" title="Cartoon Studio Bangla — অ্যাপ ডাউনলোড"><span class="fwapp-shine"></span><span class="fwapp-icon"><img src="logo.png" alt="" width="44" height="44"></span><span class="fwapp-text"><span class="fwapp-new">নতুন</span><span class="fwapp-title">Cartoon Studio <b>Bangla</b></span><span class="fwapp-sub">বাংলা কার্টুন ভিডিও এডিটর — ফোনেই কার্টুন ভিডিও বানান</span></span><span class="fwapp-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span><em>ডাউনলোড</em><small>অ্যান্ড্রয়েড ফোন</small></span></span></a><div class="cs-trial-slot" aria-live="polite"></div>' + h;
    root.classList.toggle("lp-anim", anim);
    /* হিরো মোশন/টাইপিং অ্যানিমেশন লুপে চলবে: নামের অক্ষর মোশন,
       শিরোনাম টাইপিং, সাবটাইটেল শব্দ ধরে ধরে — শেষে কিছুক্ষণ থেমে
       মসৃণ ফেড হয়ে আবার শুরু। বাটন/লোগো এই লুপের বাইরে। */
    heroTimers.forEach(clearTimeout); heroTimers = [];
    if (anim) {
      var hero = root.querySelector(".lp-hero");
      var typeText = root.querySelector(".lp-type-text");
      if (hero && typeText) {
        var parts = graphemes(cfg.hero.title || "");
        var CYCLE = 7500;
        var typeRun = function () {
          var pos = 0;
          typeText.textContent = "";
          var tick = function () {
            pos++;
            typeText.textContent = parts.slice(0, pos).join("");
            if (pos < parts.length) heroTimers.push(setTimeout(tick, 58));
          };
          heroTimers.push(setTimeout(tick, 620));
        };
        var cycle = function () {
          var r = hero.getBoundingClientRect();
          if (document.hidden || root.style.display === "none" ||
              r.bottom < 0 || r.top > window.innerHeight) {
            /* হিরো পর্দায় না থাকলে এই রাউন্ড বাদ — লেখা দেখা অবস্থায়ই থাকবে */
            heroTimers.push(setTimeout(cycle, CYCLE));
            return;
          }
          hero.classList.add("lp-fadeout");
          heroTimers.push(setTimeout(function () {
            hero.classList.remove("lp-cycle");
            void hero.offsetWidth; /* অ্যানিমেশন রিস্টার্টের জন্য রিফ্লো */
            hero.classList.add("lp-cycle");
            hero.classList.remove("lp-fadeout");
            typeRun();
            heroTimers.push(setTimeout(cycle, CYCLE));
          }, 380));
        };
        typeRun();
        heroTimers.push(setTimeout(cycle, CYCLE));
      }
    }
    if (window.CSPremium && CSPremium.refresh) CSPremium.refresh();
    /* অ্যাডমিন থেকে আপলোড করা স্লাইডার ছবি (Firestore ডক থেকে) */
    root.querySelectorAll("img[data-fsimg]").forEach(function (img) {
      fetch(FS + "/app_config/" + img.dataset.fsimg)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var doc = d ? fsDoc(d) : null;
          if (doc && doc.data) img.src = doc.data;
        }).catch(function () { });
    });

    function goStudio() {
      if (window.CSAuth && CSAuth.enterStudio) CSAuth.enterStudio();
      var st = document.querySelector('#tabs button[data-tab="studio"]');
      if (st) st.click(); /* স্টুডিওতেই যাবে, আগের ট্যাবে নয় */
    }
    var b1 = root.querySelector("#lpStudioBtn");
    if (b1) b1.addEventListener("click", goStudio);
    root.querySelector("#lpStudioBtn2").addEventListener("click", goStudio);
    ["#lpInstallBtn", "#lpInstallBtn2"].forEach(function (sel) {
      var ib = root.querySelector(sel);
      if (ib) ib.addEventListener("click", function () {
        var b = document.getElementById("bInstall");
        if (b) b.click();
      });
    });
    root.querySelector("#lpTheme").addEventListener("click", function () {
      var t = document.getElementById("bTheme");
      if (t) t.click();
    });

    /* প্রিমিয়াম তথ্য */
    var note = root.querySelector("#lpPremiumNote");
    if (note) {
      if (premium && premium.enabled) {
        note.innerHTML = '<a href="premium.html" style="color:inherit;text-decoration:underline">👑 প্রিমিয়াম: প্রথম ' +
          Number(premium.trialDays || 7) +
          " দিন ফ্রি ট্রায়াল, তারপর মাসিক ৳" + Number(premium.monthlyPrice || 0) +
          " / বার্ষিক ৳" + Number(premium.yearlyPrice || 0) +
          " — প্যাকেজ, অফার ও প্রোমো দেখুন ›</a>";
      } else {
        note.textContent = "✅ এখন সম্পূর্ণ ফ্রি — শুধু Gmail লগইন লাগবে";
      }
    }
    /* ঘোষণা */
    var ann = root.querySelector("#lpAnn");
    if (ann && announcements && announcements.length) {
      ann.innerHTML = announcements.slice(0, 5).map(function (a) {
        return '<div class="lp-ann"><b>' + esc(a.title || "ঘোষণা") + '</b><p>' +
          esc(a.body || "") + '</p></div>';
      }).join("");
    }
    /* স্লাইডার */
    /* ক্লিন স্লাইডার: কোনো তীর/ডট বাটন নেই, শুধু ছবি অটোমেটিক স্লাইড হবে */
    var slides = root.querySelectorAll(".lp-slide");
    if (slides.length > 1) {
      var cur = 0;
      clearInterval(slideTimer);
      slideTimer = setInterval(function () {
        cur = (cur + 1) % slides.length;
        slides.forEach(function (s, j) { s.classList.toggle("on", j === cur); });
      }, 4200);
    }
    /* ডেমো ক্যারোসেল: প্রতি ২.২ সেকেন্ডে এক কার্ড বাম দিকে, হোভারে থামবে */
    var demosBox = root.querySelector("#lpDemos");
    if (demosBox) {
      var track = demosBox.querySelector(".lp-demos-track");
      var cards = track.children;
      var total = cards.length / 2;
      var idx = 0, demoTimer = null, paused = false;
      var dots = root.querySelectorAll("#lpDemosDots .lp-demos-dot");
      function demoStep() {
        var card = cards[0];
        return card ? card.offsetWidth + 13 : 0;
      }
      function demoGo(animate) {
        var step = demoStep();
        var center = (demosBox.clientWidth - (cards[0] ? cards[0].offsetWidth : 0)) / 2;
        track.style.transition = animate === false ? "none" : "transform .65s ease";
        track.style.transform = "translateX(" + (center - idx * step) + "px)";
        dots.forEach(function (d, i) { d.classList.toggle("on", i === idx % total); });
      }
      function demoNext() {
        idx++;
        demoGo(true);
        if (idx >= total) {
          setTimeout(function () { idx = 0; demoGo(false); }, 680);
        }
      }
      function demoPrev() {
        if (idx === 0) { idx = total; demoGo(false); }
        requestAnimationFrame(function () { idx--; demoGo(true); });
      }
      function demoPlay() {
        clearInterval(demoTimer);
        if (anim && total > 1) {
          demoTimer = setInterval(function () { if (!paused) demoNext(); }, 2200);
        }
      }
      demoGo(false);
      demoPlay();
      demosBox.addEventListener("mouseenter", function () { paused = true; });
      demosBox.addEventListener("mouseleave", function () { paused = false; });
      demosBox.addEventListener("touchstart", function () { paused = true; }, { passive: true });
      demosBox.addEventListener("touchend", function () {
        setTimeout(function () { paused = false; }, 3000);
      }, { passive: true });
      var prevBtn = root.querySelector("#lpDemosPrev");
      var nextBtn = root.querySelector("#lpDemosNext");
      if (prevBtn) prevBtn.addEventListener("click", demoPrev);
      if (nextBtn) nextBtn.addEventListener("click", demoNext);
      window.addEventListener("resize", function () { demoGo(false); });
    }
    /* স্ক্রলে ভেসে ওঠা + সংখ্যা গোনা */
    var revealEls = root.querySelectorAll(".lp-reveal");
    var bnNum = function (n) { return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); };
    function countUp(el) {
      var target = Number(el.dataset.count || 0);
      if (!anim) { el.textContent = bnNum(target); return; }
      var t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 1100);
        el.textContent = bnNum(Math.round(target * p));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if ("IntersectionObserver" in window && anim) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            e.target.querySelectorAll("[data-count]").forEach(countUp);
            io.unobserve(e.target);
          }
        });
      }, { root: root, threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) {
        el.classList.add("in");
        el.querySelectorAll("[data-count]").forEach(countUp);
      });
    }
  }

  var lastGuideVideo = null;
  function setGuideVideo(url) {
    var wrap = document.getElementById("guideVideoWrap");
    if (!wrap || !url || url === lastGuideVideo) return;
    lastGuideVideo = url;
    var fsVid = /^fsvideo:([A-Za-z0-9_]+)$/.exec(url);
    if (fsVid) {
      /* অ্যাডমিন থেকে আপলোড করা ভিডিও: Firestore টুকরো ডক জোড়া দিয়ে Blob */
      wrap.innerHTML = '<p class="guide-video-loading">ভিডিও লোড হচ্ছে…</p>';
      var id = fsVid[1];
      fetch(FS + "/app_config/" + id + "_meta")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var meta = d ? fsDoc(d) : null;
          if (!meta || !meta.chunks) throw new Error("meta");
          var parts = new Array(meta.chunks);
          var jobs = [];
          for (var i = 0; i < meta.chunks; i++) {
            (function (idx) {
              jobs.push(fetch(FS + "/app_config/" + id + "_" + idx)
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (cd) {
                  var c = cd ? fsDoc(cd) : null;
                  if (!c || !c.data) throw new Error("chunk");
                  parts[idx] = c.data;
                }));
            })(i);
          }
          return Promise.all(jobs).then(function () { return { meta: meta, parts: parts }; });
        })
        .then(function (r) {
          var bin = atob(r.parts.join(""));
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          var blobUrl = URL.createObjectURL(
            new Blob([bytes], { type: r.meta.type || "video/mp4" }));
          wrap.innerHTML = '<video class="guide-video" controls preload="metadata" ' +
            'playsinline poster="splash.jpg" src="' + blobUrl + '"></video>';
        })
        .catch(function () {
          lastGuideVideo = null;
          wrap.innerHTML = '<video class="guide-video" controls preload="none" ' +
            'playsinline poster="splash.jpg" src="guide-video.mp4"></video>';
        });
      return;
    }
    var yt = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url);
    if (yt) {
      wrap.innerHTML = '<div class="guide-yt"><iframe src="https://www.youtube-nocookie.com/embed/' +
        yt[1] + '" title="ভিডিও গাইডলাইন" loading="lazy" allowfullscreen ' +
        'allow="accelerometer; autoplay; encrypted-media; picture-in-picture"></iframe></div>';
    } else {
      var src = url;
      if (!/^https?:\/\//.test(src) && window.AndroidBridge && CFG.siteUrl) {
        src = String(CFG.siteUrl).replace(/\/$/, "") + "/" + src.replace(/^\//, "");
      }
      wrap.innerHTML = '<video class="guide-video" controls preload="none" playsinline ' +
        'poster="splash.jpg" src="' + esc(src) + '"></video>';
    }
  }

  function load() {
    var cfg = DEFAULTS, premium = null, announcements = [];
    function done() {
      render(cfg, premium, announcements);
      setGuideVideo(cfg.guideVideo);
    }
    if (!FB.projectId) { done(); return; }
    Promise.all([
      fetch(FS + "/app_config/landing").then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d) cfg = merge(DEFAULTS, fsDoc(d)); }).catch(function () { }),
      fetch(FS + "/app_config/premium").then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d) premium = fsDoc(d); }).catch(function () { }),
      fetch(FS + "/announcements?pageSize=20").then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          announcements = ((d && d.documents) || []).map(fsDoc)
            .filter(function (a) { return a.active; })
            .sort(function (a, b) {
              return String(b.created_at || "").localeCompare(String(a.created_at || ""));
            });
        }).catch(function () { })
    ]).then(done);
  }

  function setRoute(r) { try { localStorage.setItem("cs-route", r); } catch (e) { } }
  function getRoute() { try { return localStorage.getItem("cs-route"); } catch (e) { return null; } }
  function hasSession() {
    try {
      var s = JSON.parse(localStorage.getItem("cs-firebase-session") || "null");
      return !!(s && s.user && s.user.uid);
    } catch (e) { return false; }
  }
  function sessionFresh() {
    try {
      var s = JSON.parse(localStorage.getItem("cs-firebase-session") || "null");
      return !!(s && s.user && s.user.uid && s.expiresAt && s.expiresAt > Date.now() + 60000);
    } catch (e) { return false; }
  }
  function show() {
    setRoute("landing");
    if (!root) {
      root = document.createElement("div");
      root.id = "csLanding";
      root.className = "cs-landing";
      document.body.appendChild(root);
      render(DEFAULTS, null, []);
      load();
    }
    root.style.display = "block";
    root.scrollTop = 0;
    document.body.style.overflow = "hidden";
    if (window.__csBootDone) window.__csBootDone();
  }
  function hide() {
    setRoute("studio");
    if (root) root.style.display = "none";
    clearInterval(slideTimer);
    heroTimers.forEach(clearTimeout); heroTimers = [];
    window.scrollTo(0, 0); /* স্টুডিওতে ঢুকলে হেডার একদম উপরে */
    document.body.style.overflow = "";
    if (window.__csBootDone) window.__csBootDone();
  }
  window.__csShowLanding = show;
  window.__csHideLanding = hide;

  /* গাইড পৃষ্ঠায় খোঁজা */
  function guideSearchInit() {
    var input = document.getElementById("guideSearch");
    if (!input) return;
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      document.querySelectorAll("#guideCards .guide-card").forEach(function (card) {
        card.style.display = !q || card.textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none";
      });
    });
  }
  function loadGuideVideoOnly() {
    if (!FB.projectId) return;
    fetch(FS + "/app_config/landing")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d) setGuideVideo(merge(DEFAULTS, fsDoc(d)).guideVideo);
      }).catch(function () { });
  }
  function initLanding() {
    guideSearchInit();
    loadGuideVideoOnly();
    /* লোগোতে চাপ দিলে হোম/ল্যান্ডিং */
    var brand = document.querySelector(".top .brand");
    if (brand) {
      brand.style.cursor = "pointer";
      brand.title = "হোম";
      brand.addEventListener("click", show);
    }
    /* লগইন থাকলে রিফ্রেশে স্টুডিওতেই থাকবে — ল্যান্ডিং ঝলক নয়।
       ল্যান্ডিং শুধু প্রথমবার/লগআউটে, বা লোগোতে চাপ দিলে (route=landing)। */
    if (/[#&]csauth=/.test(location.hash || "")) return; /* deep-link লগইন: auth.js সিদ্ধান্ত নেবে, বুট কভার থাকবে */
    if (hasSession() && getRoute() !== "landing") {
      /* টোকেন তাজা থাকলেই স্টুডিও দেখাও; মেয়াদ শেষের কাছাকাছি হলে
         auth.js-এর রিফ্রেশ সিদ্ধান্ত পর্যন্ত বুট কভার থাকবে — স্টুডিও
         ঝলক দেখিয়ে তারপর ল্যান্ডিংয়ে যাওয়া নয়। */
      if (sessionFresh() && window.__csBootDone) window.__csBootDone();
      return;
    }
    show();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLanding);
  } else { initLanding(); }
})();
