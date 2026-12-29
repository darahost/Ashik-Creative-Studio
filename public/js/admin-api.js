/*
 * CR Bangla Admin — Firestore REST ডেটা স্তর।
 * admin.js-এর পুরোনো কলগুলো (profiles / announcements / app_config)
 * এখানে Firestore collection-এ অনুবাদ হয়:
 *   profiles      -> users/{uid}
 *   announcements -> announcements/{id}
 *   app_config    -> app_config/{key}  (value ফিল্ডে তথ্য)
 * আসল নিরাপত্তা Firestore Rules: শুধু অ্যাডমিন ইমেইলই সব পড়তে/লিখতে পারে।
 */
(function () {
  "use strict";

  function cfg() { return window.CS_CONFIG || {}; }
  function fb() { return cfg().firebase || {}; }
  function base() {
    return "https://firestore.googleapis.com/v1/projects/" + fb().projectId +
      "/databases/(default)/documents";
  }

  function fsValue(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === "boolean") return { booleanValue: v };
    if (typeof v === "number") {
      return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    }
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

  function request(method, path, body) {
    return window.CSAuth.ensureSession().then(function (session) {
      if (!session) throw new Error("সেশন শেষ — আবার লগইন করুন");
      var opts = {
        method: method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + session.idToken
        }
      };
      if (body !== undefined && body !== null) opts.body = JSON.stringify(body);
      return fetch(base() + path, opts);
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        if (text) { try { data = JSON.parse(text); } catch (e) { data = text; } }
        if (!res.ok) {
          var msg = (data && data.error && data.error.message) ||
            ("সার্ভার ত্রুটি (HTTP " + res.status + ")");
          if (res.status === 403) msg = "অনুমতি নেই — অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন";
          var err = new Error(msg);
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function listCollection(name) {
    var docs = [];
    function page(token) {
      var path = "/" + name + "?pageSize=300" +
        (token ? "&pageToken=" + encodeURIComponent(token) : "");
      return request("GET", path).then(function (data) {
        ((data && data.documents) || []).forEach(function (d) { docs.push(fsDoc(d)); });
        if (data && data.nextPageToken) return page(data.nextPageToken);
        return docs;
      });
    }
    return page(null);
  }
  function getDoc(path) {
    return request("GET", "/" + path).then(fsDoc).catch(function (err) {
      if (err.status === 404) return null;
      throw err;
    });
  }
  function patchDoc(path, fields) {
    var mask = Object.keys(fields).map(function (k) {
      return "updateMask.fieldPaths=" + encodeURIComponent(k);
    }).join("&");
    return request("PATCH", "/" + path + "?" + mask, { fields: fsFields(fields) })
      .then(fsDoc);
  }
  function createDoc(collection, fields) {
    return request("POST", "/" + collection, { fields: fsFields(fields) }).then(fsDoc);
  }
  function setDoc(path, fields) {
    return request("PATCH", "/" + path, { fields: fsFields(fields) }).then(fsDoc);
  }
  function deleteDoc(path) {
    return request("DELETE", "/" + path);
  }

  /* ---------- পুরোনো আকারে সাজানো ---------- */
  function userRow(u) {
    return {
      id: u._id, name: u.name || "", full_name: u.name || "",
      email: u.email || "", username: u.username || "", mobile: u.mobile || "", avatar_url: u.avatar_url || "",
      status: u.status || "active", platform: u.platform || "",
      created_at: u.created_at || null,
      last_login_at: u.last_login_at || null,
      trialStart: u.trialStart || null,
      premiumUntil: u.premiumUntil || ""
    };
  }
  function annRow(a) {
    return {
      id: a._id, title: a.title || "", body: a.body || "",
      active: !!a.active, created_at: a.created_at || null
    };
  }
  function eqId(path) {
    var m = /[?&]id=eq\.([^&]+)/.exec(path);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function get(path) {
    if (path.indexOf("profiles") === 0) {
      var id = eqId(path);
      if (id) {
        return getDoc("users/" + encodeURIComponent(id)).then(function (u) {
          return u ? [userRow(u)] : [];
        });
      }
      return listCollection("users").then(function (rows) {
        return rows.map(userRow).sort(function (a, b) {
          return String(b.created_at || "").localeCompare(String(a.created_at || ""));
        });
      });
    }
    if (path.indexOf("announcements") === 0) {
      return listCollection("announcements").then(function (rows) {
        return rows.map(annRow).sort(function (a, b) {
          return String(b.created_at || "").localeCompare(String(a.created_at || ""));
        });
      });
    }
    if (path.indexOf("app_config") === 0) {
      return getDoc("app_config/app_update").then(function (doc) {
        if (!doc) return [];
        return [{ key: "app_update", value: doc.value || null }];
      });
    }
    if (path.indexOf("admins") === 0) return Promise.resolve([]);
    return Promise.reject(new Error("অজানা অনুরোধ: " + path));
  }

  function post(path, body) {
    if (path.indexOf("announcements") === 0) {
      var payload = {
        title: body.title || "", body: body.body || "",
        active: !!body.active, created_at: new Date().toISOString()
      };
      return createDoc("announcements", payload).then(function (doc) {
        return [annRow(doc)];
      });
    }
    if (path.indexOf("app_config") === 0) {
      return setDoc("app_config/" + encodeURIComponent(body.key || "app_update"),
        { value: body.value }).then(function () { return [body]; });
    }
    return Promise.reject(new Error("অজানা অনুরোধ: " + path));
  }

  function patch(path, body) {
    var id = eqId(path);
    if (path.indexOf("profiles") === 0 && id) {
      return patchDoc("users/" + encodeURIComponent(id), body)
        .then(function (doc) { return [userRow(doc)]; });
    }
    if (path.indexOf("announcements") === 0 && id) {
      return patchDoc("announcements/" + encodeURIComponent(id), body)
        .then(function (doc) { return [annRow(doc)]; });
    }
    return Promise.reject(new Error("অজানা অনুরোধ: " + path));
  }

  function del(path) {
    var id = eqId(path);
    if (path.indexOf("announcements") === 0 && id) {
      return deleteDoc("announcements/" + encodeURIComponent(id));
    }
    return Promise.reject(new Error("অজানা অনুরোধ: " + path));
  }

  function createDocWithId(collection, id, fields) {
    return request("POST", "/" + collection + "?documentId=" + encodeURIComponent(id),
      { fields: fsFields(fields) }).then(fsDoc);
  }

  window.CSApi = {
    request: request, get: get, post: post, patch: patch, del: del,
    getDoc: getDoc, setDoc: setDoc, listCollection: listCollection,
    createDocWithId: createDocWithId, deleteDoc: deleteDoc, patchDoc: patchDoc
  };
})();
