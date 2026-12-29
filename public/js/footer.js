/* Cartoon Studio Bangla — ফুটার (সব পৃষ্ঠায় একই)।
   ফুটারের সকল লিংক ও টেক্সট অ্যাডমিন প্যানেল থেকে পরিবর্তন করা যায়
   (Firestore app_config/footer)। ডকুমেন্ট না থাকলে নিচের ডিফল্ট।
   সেভ হলেই সব পৃষ্ঠার ফুটারে লাইভ বদলে যাবে (Dark-এর নিয়ম)। */
(function () {
  "use strict";
  var DEFAULTS = {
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
  /* দুটি লেআউট: মোবাইল ও ডেস্কটপ — অ্যাডমিন প্যানেল থেকে আলাদা সেট করা যায় */
  var cfgAll = { mobile: Object.assign({}, DEFAULTS), desktop: Object.assign({}, DEFAULTS) };
  function layoutName() {
    return (window.innerWidth || 1024) <= 767 ? "mobile" : "desktop";
  }
  var cfg = cfgAll[layoutName()];
  function pickCfg() { cfg = cfgAll[layoutName()]; }
  function mergeCfg(base, v) {
    var next = Object.assign({}, DEFAULTS, base || {});
    if (!v || typeof v !== "object") return next;
    Object.keys(DEFAULTS).forEach(function (k) {
      if (typeof DEFAULTS[k] === "boolean") {
        if (typeof v[k] === "boolean") next[k] = v[k];
      } else if (v[k] != null && String(v[k]).trim() !== "") {
        next[k] = String(v[k]).trim();
      }
    });
    return next;
  }
  function setCfgAll(v) {
    if (!v || typeof v !== "object") return;
    var flat = mergeCfg(null, v);
    cfgAll.mobile = mergeCfg(flat, v.mobile);
    cfgAll.desktop = mergeCfg(flat, v.desktop);
    pickCfg();
  }
  try {
    var cached = JSON.parse(localStorage.getItem("cs-footer") || "null");
    if (cached) setCfgAll(cached);
  } catch (e) { }
  window.addEventListener("resize", function () { pickCfg(); apply(); });

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function href(link) {
    link = String(link || "").trim();
    if (!link) return "#";
    return /^https?:\/\//i.test(link) ? link : "https://" + link.replace(/^\/+/, "");
  }
  function display(link) {
    return String(link || "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  }
  function shortLabel(label) {
    label = String(label || "").trim();
    if (/hosting/i.test(label)) return "Hosting: ";
    if (/social/i.test(label)) return "Social: ";
    var first = label.split(/\s+/)[0] || label;
    return first + ": ";
  }
  function footerHTML() {
    var digits = String(cfg.mobile || "").replace(/[^\d]/g, "");
    var right = "";
    if (cfg.showMobile !== false) {
      right += '<div class="dev-line dev-mobile"><span class="dev-cicon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2.5"/><line x1="10.5" y1="18.5" x2="13.5" y2="18.5"/></svg></span><span class="dev-ctext"><span class="dev-label"><span class="dev-long">Mobile number:</span><span class="dev-short">Mobile:</span></span> <span class="dev-value"><a href="tel:' +
        esc(String(cfg.mobile || "").replace(/\s+/g, "")) + '">' + esc(cfg.mobile) +
        '</a> (<a href="https://wa.me/' + esc(digits) +
        '" target="_blank" rel="noopener">WhatsApp</a>)</span></span></div>';
    }
    if (cfg.showEmail !== false) {
      right += '<div class="dev-line dev-email"><span class="dev-cicon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M3 7l9 6 9-6"/></svg></span><span class="dev-ctext"><span class="dev-label"><span class="dev-long">Support Email:</span><span class="dev-short">Email:</span></span> <span class="dev-value"><a href="mailto:' +
        esc(cfg.email) + '">' + esc(cfg.email) + "</a></span></span></div>";
    }
    if (cfg.showFacebook !== false) {
      right += '<div class="dev-line dev-facebook"><span class="dev-cicon dev-cicon-fb" aria-hidden="true">f</span><span class="dev-ctext"><span class="dev-label">Facebook:</span> <span class="dev-value"><a href="' + esc(href(cfg.facebook)) +
        '" target="_blank" rel="noopener">' + esc(display(cfg.facebook)) + "</a></span></span></div>";
    }
    /* পেমেন্ট লোগো: শুধু মোবাইলে Social লেখার ঠিক নিচে, ওই লেখার
       দৈর্ঘ্য ও সেন্টার অনুযায়ী এক লাইনে (Dark-এর অনুমোদিত ডেমো)।
       ডেস্কটপে CSS দিয়ে লুকানো থাকে। */
    var payLogos = '<div class="dev-paylogos" aria-label="পেমেন্ট মাধ্যম">' +
      ["visa|VISA", "mastercard|Mastercard", "dbbl-nexus|DBBL NEXUS",
       "bkash|bKash", "rocket|Rocket", "nagad|নগদ"].map(function (p) {
        var a = p.split("|");
        return '<img src="pay-' + a[0] + '.png" alt="' + a[1] +
          '" width="160" height="160" loading="lazy">';
      }).join("") + "</div>";
    if (cfg.showSocial !== false) {
      right += '<div class="dev-line dev-social"><span class="dev-cicon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/></svg></span><span class="dev-ctext"><span class="dev-label"><span class="dev-long">' + esc(cfg.socialLabel) + ':</span>' +
        '<span class="dev-short">' + esc(shortLabel(cfg.socialLabel)) + '</span></span> ' +
        '<span class="dev-value"><a href="' + esc(href(cfg.socialLink)) + '" target="_blank" rel="noopener">' +
        esc(display(cfg.socialLink)) + "</a></span></span></div>" + payLogos;
    } else {
      right += payLogos;
    }
    if (cfg.showHosting !== false) {
      right += '<div class="dev-line dev-hosting"><span class="dev-long">' + esc(cfg.hostingLabel) + ': </span>' +
        '<span class="dev-short">' + esc(shortLabel(cfg.hostingLabel)) + '</span>' +
        '<a href="' + esc(href(cfg.hostingLink)) + '" target="_blank" rel="noopener">' +
        esc(display(cfg.hostingLink)) + "</a></div>";
    }
    var titleWords = String(cfg.siteName || "").trim().split(/\s+/).map(function (w, i) {
      return '<span class="dev-title-word dev-title-word-' + (i + 1) + '">' + esc(w) + "</span>";
    }).join(" ");
    return '<div class="dev-wrap">' +
      '<div class="dev-left"><div class="dev-icon"><img src="icon-512.png" alt="Cartoon Studio Bangla" width="512" height="512"></div>' +
      '<div class="dev-brand"><div class="dev-title">' + titleWords + "</div>" +
      '<div class="dev-developer"><span class="dev-dev-label-full">Website Developer:</span>' +
      '<span class="dev-dev-label-short">' + esc(cfg.developerLabel) + ":</span> <b>" +
      esc(cfg.name) + "</b></div></div>" +
      '<div class="dev-slogan">' + esc(cfg.slogan || "").replace(/\n/g, " ") + "</div></div>" +
      '<div class="dev-right">' + right + "</div></div>";
  }
  var stamp = "";
  function apply() {
    var html = footerHTML();
    if (html === stamp && !document.querySelector(".dev-footer:not([data-cs-footer])")) return;
    stamp = html;
    document.querySelectorAll(".dev-footer").forEach(function (f) {
      if (f.getAttribute("data-cs-footer") !== html) {
        f.innerHTML = html;
        f.setAttribute("data-cs-footer", html);
      }
    });
  }
  function fsVal(v) {
    if (!v || typeof v !== "object") return null;
    if ("stringValue" in v) return v.stringValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return v.doubleValue;
    if ("mapValue" in v) return fsDoc(v.mapValue);
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(fsVal);
    return null;
  }
  function fsDoc(d) {
    var out = {}, fields = (d && d.fields) || {};
    Object.keys(fields).forEach(function (k) { out[k] = fsVal(fields[k]); });
    return out;
  }
  function load() {
    var projectId = ((window.CS_CONFIG || {}).firebase || {}).projectId ||
      "cartoon-studio-bangla";
    fetch("https://firestore.googleapis.com/v1/projects/" + projectId +
      "/databases/(default)/documents/app_config/footer")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        setCfgAll(fsDoc(d));
        try { localStorage.setItem("cs-footer", JSON.stringify(cfgAll)); } catch (e) { }
        apply();
      }).catch(function () { });
  }
  window.__csApplyFooter = function (v) {
    if (v) setCfgAll(v);
    apply();
  };
  function init() {
    apply();
    load();
    if (window.MutationObserver && document.body) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; apply(); }, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
