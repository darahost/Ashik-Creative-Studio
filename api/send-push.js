/* Cartoon Studio Bangla — অ্যাডমিন প্যানেল থেকে FCM ওয়েব পুশ পাঠানো।
   Vercel-এর ফ্রি (Hobby) serverless function — কোনো বিলিং লাগে না।
   FCM HTTP v1-তে পাঠাতে Firebase service account লাগে; সেটা সিক্রেট,
   তাই কোডে নয় — Vercel-এর Environment Variable-এ রাখতে হবে:
     FIREBASE_SERVICE_ACCOUNT = service account JSON পুরোটা (এক লাইনে)
   env না থাকলে এই function পরিষ্কার বার্তা দিয়ে থামে, কিছু পাঠায় না।
   কে পাঠাতে পারবে: শুধু Firestore admins/{uid}-তে থাকা অ্যাডমিন —
   অ্যাডমিন প্যানেলের Firebase idToken দিয়ে যাচাই হয়। */
"use strict";
const crypto = require("crypto");

const PROJECT_ID = "cartoon-studio-bangla";
const API_KEY = "AIzaSyD-6CR4S5fDAqrYKSo6Z3dg6lgRzy5Wloc"; /* public web key */
const FS = "https://firestore.googleapis.com/v1/projects/" + PROJECT_ID +
  "/databases/(default)/documents";

function b64url(buf) {
  return Buffer.from(buf).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/* service account দিয়ে Google OAuth access token */
async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600
  }));
  const unsigned = header + "." + claim;
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(sa.private_key);
  const jwt = unsigned + "." + b64url(sig);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer" +
      "&assertion=" + encodeURIComponent(jwt)
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.access_token) throw new Error("oauth-failed");
  return d.access_token;
}

function fsDecode(val) {
  if (!val) return null;
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("arrayValue" in val) return (val.arrayValue.values || []).map(fsDecode);
  return null;
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "method", message: "শুধু POST চলবে" });
    return;
  }
  try {
    const auth = String(req.headers.authorization || "");
    const idToken = auth.replace(/^Bearer\s+/i, "");
    if (!idToken) {
      res.status(401).json({ ok: false, error: "no-auth", message: "আগে অ্যাডমিন লগইন করুন" });
      return;
    }
    /* idToken যাচাই + uid */
    const lookup = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + API_KEY,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }) });
    const look = await lookup.json().catch(() => null);
    const uid = look && look.users && look.users[0] && look.users[0].localId;
    if (!uid) {
      res.status(401).json({ ok: false, error: "bad-auth", message: "লগইন যাচাই হয়নি — আবার লগইন করুন" });
      return;
    }
    /* অ্যাডমিন কিনা: admins/{uid} ডক থাকলেই অ্যাডমিন (Firestore Rules-ও তাই বলে) */
    const adminDoc = await fetch(FS + "/admins/" + encodeURIComponent(uid), {
      headers: { Authorization: "Bearer " + idToken }
    });
    if (!adminDoc.ok) {
      res.status(403).json({ ok: false, error: "not-admin", message: "শুধু অ্যাডমিন পুশ পাঠাতে পারবে" });
      return;
    }

    const raw = process.env.FIREBASE_SERVICE_ACCOUNT || "";
    if (!raw) {
      res.status(501).json({
        ok: false, error: "not-configured",
        message: "পুশ পাঠানোর সার্ভার-কী এখনো সেট করা নেই। Vercel-এ FIREBASE_SERVICE_ACCOUNT env বসালে এখান থেকেই সবার কাছে পুশ যাবে। ততক্ষণ Firebase Console → Messaging থেকে ম্যানুয়ালি পাঠানো যাবে।"
      });
      return;
    }
    let sa;
    try { sa = JSON.parse(raw); } catch (e) { sa = null; }
    if (!sa || !sa.client_email || !sa.private_key) {
      res.status(500).json({ ok: false, error: "bad-env", message: "FIREBASE_SERVICE_ACCOUNT ঠিকমতো বসানো হয়নি (পুরো JSON লাগবে)" });
      return;
    }

    const body = typeof req.body === "string"
      ? JSON.parse(req.body || "{}") : (req.body || {});
    const title = String(body.title || "").trim().slice(0, 120);
    const text = String(body.body || "").trim().slice(0, 500);
    let url = String(body.url || "/").trim();
    if (!/^https:\/\//.test(url)) url = "https://cartoonstudiobangla.vercel.app" +
      (url.startsWith("/") ? url : "/" + url);
    if (!title) {
      res.status(400).json({ ok: false, error: "no-title", message: "শিরোনাম দিন" });
      return;
    }

    /* সব ইউজারের টোকেন (অ্যাডমিনের idToken-এ users পড়া যায়) */
    const targets = []; /* {uid, token} */
    let pageToken = "";
    do {
      const r = await fetch(FS + "/users?pageSize=300" +
        (pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : ""),
        { headers: { Authorization: "Bearer " + idToken } });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error("users-read-failed");
      (d.documents || []).forEach((doc) => {
        const f = doc.fields || {};
        const tokens = fsDecode(f.fcmTokens) || [];
        const docUid = String(doc.name || "").split("/").pop();
        if (Array.isArray(tokens)) tokens.forEach((t) => {
          if (t) targets.push({ uid: docUid, token: t });
        });
      });
      pageToken = d.nextPageToken || "";
    } while (pageToken);

    const seen = new Set();
    const uniq = targets.filter((t) => {
      if (seen.has(t.token)) return false;
      seen.add(t.token); return true;
    });
    if (!uniq.length) {
      res.status(200).json({
        ok: true, sent: 0, failed: 0,
        message: "এখনো কোনো ইউজার পুশ নোটিফিকেশন চালু করেনি — কেউ 🔔 চেপে অনুমতি দিলেই তার কাছে যাবে।"
      });
      return;
    }

    const token = await accessToken(sa);
    let sent = 0, failed = 0;
    const invalid = {}; /* uid -> [token] */
    for (const t of uniq) {
      const r = await fetch(
        "https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send",
        { method: "POST",
          headers: { "Content-Type": "application/json",
                     Authorization: "Bearer " + token },
          body: JSON.stringify({ message: {
            token: t.token,
            notification: { title: title, body: text },
            data: { url: url },
            webpush: {
              notification: { icon: "https://cartoonstudiobangla.vercel.app/icon-192.png" },
              fcm_options: { link: url }
            }
          } }) });
      if (r.ok) sent++;
      else {
        failed++;
        const d = await r.json().catch(() => null);
        const status = d && d.error && d.error.status;
        if (status === "NOT_FOUND" || status === "INVALID_ARGUMENT") {
          (invalid[t.uid] = invalid[t.uid] || []).push(t.token);
        }
      }
    }

    /* মেয়াদ-শেষ টোকেন প্রোফাইল থেকে সরিয়ে রাখা */
    for (const docUid of Object.keys(invalid)) {
      try {
        const r = await fetch(FS + "/users/" + encodeURIComponent(docUid),
          { headers: { Authorization: "Bearer " + idToken } });
        const d = await r.json().catch(() => null);
        const cur = (d && fsDecode((d.fields || {}).fcmTokens)) || [];
        const keep = (Array.isArray(cur) ? cur : [])
          .filter((t) => invalid[docUid].indexOf(t) < 0);
        await fetch(FS + "/users/" + encodeURIComponent(docUid) +
          "?updateMask.fieldPaths=fcmTokens",
          { method: "PATCH",
            headers: { "Content-Type": "application/json",
                       Authorization: "Bearer " + idToken },
            body: JSON.stringify({ fields: { fcmTokens:
              { arrayValue: { values: keep.map((t) => ({ stringValue: t })) } } } }) });
      } catch (e) { /* পরিষ্কার না হলেও পাঠানো আটকাবে না */ }
    }

    res.status(200).json({
      ok: true, sent: sent, failed: failed,
      message: sent + " জনের কাছে পুশ নোটিফিকেশন গেছে" +
        (failed ? " (" + failed + "টা যায়নি)" : "")
    });
  } catch (e) {
    res.status(500).json({
      ok: false, error: "server",
      message: "পুশ পাঠানো হয়নি — একটু পরে আবার চেষ্টা করুন"
    });
  }
};
