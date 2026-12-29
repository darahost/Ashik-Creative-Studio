/*
 * CR Bangla Admin — Firebase Auth (Gmail লগইন)।
 * WebView Google লগইন আটকায়, তাই লগইন হয় সিস্টেম ব্রাউজারে
 * ওয়েবসাইটের auth.html পেজে; সেখান থেকে deep link-এ সেশন নিয়ে
 * অ্যাপে ফেরে (csbanglaadmin://auth#csauth=...)।
 * সেশন localStorage-এ থাকে, মেয়াদ শেষের আগে refresh token দিয়ে নবায়ন হয়।
 */
(function () {
  "use strict";
  var SESSION_KEY = "cs_admin_firebase_session";

  function cfg() { return window.CS_CONFIG || {}; }
  function fb() { return cfg().firebase || {}; }
  function configured() { return !!(fb().apiKey && fb().projectId); }

  function saveSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { }
    return s;
  }
  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearSession() { saveSession(null); }

  /* admin.js-এর পুরোনো user আকারে সাজানো */
  function adaptUser(u) {
    if (!u) return null;
    return {
      id: u.uid, uid: u.uid, email: u.email || "",
      user_metadata: { full_name: u.name || "", avatar_url: u.picture || "" }
    };
  }

  /* অ্যাপের ভেতরে Gmail লগইন (Credential Manager) — ব্রাউজারে যায় না।
     Native পাশ Google ID token দেয়, Firebase সেশনে বদলে নেওয়া হয়। */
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
        window.AndroidBridge.googleSignIn(cfg().webClientId || "");
      } catch (e) { reject(new Error("error")); }
      setTimeout(function () {
        if (!done) { done = true; reject(new Error("timeout")); }
      }, 180000);
    });
  }
  function sessionFromGoogleIdToken(idToken) {
    var site = String(cfg().siteUrl || "").replace(/\/+$/, "");
    return fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=" +
      fb().apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody: "id_token=" + encodeURIComponent(idToken) + "&providerId=google.com",
        requestUri: site + "/",
        returnIdpCredential: true,
        returnSecureToken: true
      })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.idToken || !d.localId) throw new Error("firebase-exchange-failed");
      return saveSession({
        idToken: d.idToken,
        refreshToken: d.refreshToken,
        expiresAt: Date.now() + (Number(d.expiresIn || 3600) * 1000),
        user: {
          uid: d.localId, email: d.email || "",
          name: d.displayName || "", picture: d.photoUrl || ""
        }
      });
    });
  }
  function browserLogin() {
    var site = String(cfg().siteUrl || "").replace(/\/+$/, "");
    /* অ্যাপে (bridge আছে) ব্রাউজার fallback deep link-এ ফেরে;
       ওয়েবসাইটে admin.html-এই ফিরে আসে */
    if (window.AndroidBridge && typeof window.AndroidBridge.googleSignIn === "function") {
      window.location.href = site + "/auth.html?app=admin";
    } else {
      window.location.href = "/auth.html?app=adminweb";
    }
    return Promise.resolve(null);
  }


  /* ---------- ইমেইল/ইউজারনেম + পাসওয়ার্ড (Firebase Email/Password) ---------- */
  function authRest(path, body) {
    return fetch("https://identitytoolkit.googleapis.com/v1/" + path + "?key=" + fb().apiKey, {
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
      return "ইমেইল লগইন এখনো চালু হয়নি — Google দিয়ে লগইন করুন।";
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
  function fsBase() {
    return "https://firestore.googleapis.com/v1/projects/" + fb().projectId +
      "/databases/(default)/documents";
  }
  function fsFields(obj) {
    var out = {};
    Object.keys(obj).forEach(function (k) {
      out[k] = { stringValue: String(obj[k] == null ? "" : obj[k]) };
    });
    return out;
  }
  function fsReq(method, path, fields) {
    var s = getSession();
    var headers = { "Content-Type": "application/json" };
    if (s && s.idToken) headers["Authorization"] = "Bearer " + s.idToken;
    return fetch(fsBase() + path, {
      method: method, headers: headers,
      body: fields ? JSON.stringify({ fields: fsFields(fields) }) : undefined
    }).then(function (r) {
      return r.text().then(function (txt) {
        var d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) { }
        if (!r.ok) {
          var e = new Error((d && d.error && d.error.message) || ("HTTP " + r.status));
          e.status = r.status; throw e;
        }
        return d;
      });
    });
  }
  function sessionFromAuthRest(d, extra) {
    var user = {
      uid: d.localId, email: d.email || "",
      name: (extra && extra.name) || d.displayName || "",
      picture: d.photoUrl || ""
    };
    if (extra && extra.username) user.username = extra.username;
    if (extra && extra.mobile) user.mobile = extra.mobile;
    return saveSession({
      idToken: d.idToken, refreshToken: d.refreshToken,
      expiresAt: Date.now() + (Number(d.expiresIn || 3600) * 1000),
      user: user
    });
  }
  /* প্রোফাইল users/{uid}-তে সেভ (ইউজার তালিকায় দেখাবে) */
  function upsertProfile(s) {
    var now = new Date().toISOString();
    var base = {
      name: s.user.name || "", email: s.user.email || "",
      avatar_url: s.user.picture || "", platform: (window.AndroidBridge ? "android-admin" : "web-admin"),
      last_login_at: now
    };
    if (s.user.username) base.username = s.user.username;
    if (s.user.mobile) base.mobile = s.user.mobile;
    var mask = Object.keys(base).map(function (k) {
      return "updateMask.fieldPaths=" + encodeURIComponent(k);
    }).join("&");
    return fsReq("GET", "/users/" + encodeURIComponent(s.user.uid)).then(function () {
      return fsReq("PATCH", "/users/" + encodeURIComponent(s.user.uid) + "?" + mask, base);
    }).catch(function (err) {
      if (err.status !== 404) return null;
      var create = Object.assign({}, base, { status: "active", created_at: now, trialStart: now });
      return fsReq("POST", "/users?documentId=" + encodeURIComponent(s.user.uid), create);
    }).catch(function () { return null; });
  }
  function registerUser(f) {
    if (!configured()) return Promise.reject(new Error("ব্যাকএন্ড সেটআপ বাকি"));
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
      return authRest("accounts:update", {
        idToken: d.idToken, displayName: name, returnSecureToken: false
      }).catch(function () { });
    }).then(function () {
      return fsReq("POST", "/usernames?documentId=" + encodeURIComponent(username), {
        uid: s.user.uid, email: email, username: username,
        created_at: new Date().toISOString()
      }).catch(function (err) {
        if (err.status === 409) {
          return authRest("accounts:delete", { idToken: s.idToken })
            .catch(function () { })
            .then(function () {
              clearSession();
              var e = new Error("username-taken"); e.code = "username-taken";
              throw e;
            });
        }
        return null; /* rules না থাকলে আটকাবে না */
      });
    }).then(function () {
      return upsertProfile(s).then(function () { return s; });
    }).catch(function (err) {
      if (!(err && err.code === "username-taken")) clearSession();
      throw new Error(authErrBn(err));
    });
  }
  function loginEmail(idRaw, password) {
    if (!configured()) return Promise.reject(new Error("ব্যাকএন্ড সেটআপ বাকি"));
    var id = String(idRaw || "").trim().toLowerCase();
    if (!id) return Promise.reject(new Error("ইমেইল অথবা ইউজারনেম লিখুন।"));
    if (!password) return Promise.reject(new Error("পাসওয়ার্ড লিখুন।"));
    var emailP = id.indexOf("@") !== -1 ? Promise.resolve(id)
      : fsReq("GET", "/usernames/" + encodeURIComponent(id)).then(function (doc) {
          var em = doc && doc.fields && doc.fields.email &&
            doc.fields.email.stringValue;
          if (!em) { var e = new Error("username-not-found"); e.code = e.message; throw e; }
          return em;
        }).catch(function () {
          var e = new Error("username-not-found"); e.code = e.message; throw e;
        });
    return emailP.then(function (email) {
      return authRest("accounts:signInWithPassword", {
        email: email, password: password, returnSecureToken: true
      });
    }).then(function (d) {
      var extra = id.indexOf("@") === -1 ? { username: id } : null;
      var s = sessionFromAuthRest(d, extra);
      return upsertProfile(s).then(function () { return s; });
    }).catch(function (err) {
      throw new Error(authErrBn(err));
    });
  }
  function resetPassword(email) {
    return authRest("accounts:sendOobCode", {
      requestType: "PASSWORD_RESET", email: String(email).trim().toLowerCase()
    }).catch(function (err) { throw new Error(authErrBn(err)); });
  }

  function login() {
    if (!configured()) return Promise.reject(new Error("ব্যাকএন্ড সেটআপ বাকি"));
    if (window.AndroidBridge &&
        typeof window.AndroidBridge.googleSignIn === "function") {
      return nativeGoogleToken()
        .then(sessionFromGoogleIdToken)
        .catch(function (err) {
          var code = err && err.message;
          if (code === "cancelled") {
            throw new Error("লগইন বাতিল করা হয়েছে");
          }
          /* fallback: পুরোনো ব্রাউজার পথ */
          return browserLogin();
        });
    }
    return browserLogin();
  }

  /* deep link-এর #csauth=... থেকে সেশন নেওয়া */
  function sessionFromHash() {
    var m = /[#&]csauth=([^&]+)/.exec(window.location.hash || "");
    if (!m) return null;
    try {
      var json = decodeURIComponent(escape(atob(
        m[1].replace(/-/g, "+").replace(/_/g, "/"))));
      var s = JSON.parse(json);
      if (s && s.idToken && s.user && s.user.uid) return s;
    } catch (e) { }
    return null;
  }

  function refresh() {
    var s = getSession();
    if (!s || !s.refreshToken) return Promise.resolve(null);
    return fetch("https://securetoken.googleapis.com/v1/token?key=" + fb().apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.id_token) throw new Error("refresh failed");
      s.idToken = d.id_token;
      s.refreshToken = d.refresh_token || s.refreshToken;
      s.expiresAt = Date.now() + (Number(d.expires_in || 3600) * 1000);
      return saveSession(s);
    }).catch(function () { clearSession(); return null; });
  }

  function ensureSession() {
    var fromHash = sessionFromHash();
    if (fromHash) {
      try {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (e) { }
      saveSession(fromHash);
      return Promise.resolve(fromHash);
    }
    var s = getSession();
    if (!s) return Promise.resolve(null);
    if (s.expiresAt && s.expiresAt > Date.now() + 60000) return Promise.resolve(s);
    return refresh();
  }

  function fetchUser(session) {
    return Promise.resolve(adaptUser(session && session.user));
  }

  function logout() {
    clearSession();
    return Promise.resolve();
  }

  window.CSAuth = {
    configured: configured,
    login: login,
    loginEmail: loginEmail,
    registerUser: registerUser,
    resetPassword: resetPassword,
    getSession: getSession,
    ensureSession: ensureSession,
    refresh: refresh,
    fetchUser: fetchUser,
    logout: logout,
    clearSession: clearSession,
    adaptUser: adaptUser
  };
})();
