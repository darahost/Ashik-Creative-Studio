/* Cartoon Studio Bangla — ওয়েব আপডেট পপ-আপ
   ওয়েবসাইটটাই ওয়েব অ্যাপ, কোনো APK নেই। প্রতিটা ডিপ্লয়ে এখানকার
   CURRENT_VERSION আর সাইটের version.json-এর version/notes একসাথে
   বাড়াতে হবে — তাহলেই ব্যবহারকারীর ওয়েবসাইটে পপ-আপ যাবে, আপডেট
   বাটনে রিফ্রেশ হয়ে নতুন সংস্করণ আসবে। একই সংস্করণে একবারই দেখায়। */
(function () {
  'use strict';
  var CURRENT_VERSION = '3.136';
  var VERSION_URL = 'https://cartoonstudiobangla.vercel.app/version.json';
  var isMobile = window.innerWidth < 768 || /Android|iPhone|iPad/i.test(navigator.userAgent || '');

  function cmpVer(a, b) {
    var pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
    for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
      var d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d;
    }
    return 0;
  }
  function seen() { try { return localStorage.getItem('cs-seen-version'); } catch (e) { return null; } }
  function markSeen(v) { try { localStorage.setItem('cs-seen-version', v); } catch (e) {} }

  function showPopup(info) {
    if (document.getElementById('updatePop')) return;
    var notes = (info.notes || []).map(function (n) {
      var li = document.createElement('li'); li.textContent = n; return li;
    });
    var pop = document.createElement('div');
    pop.id = 'updatePop'; pop.className = 'update-pop';
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'নতুন আপডেট');
    var card = document.createElement('div'); card.className = 'update-card';
    var h = document.createElement('div'); h.className = 'update-title';
    h.textContent = '🎉 নতুন আপডেট এসেছে!';
    var sub = document.createElement('div'); sub.className = 'update-sub';
    sub.textContent = 'Cartoon Studio Bangla · সংস্করণ ' + info.version;
    var ul = document.createElement('ul'); ul.className = 'update-notes';
    notes.forEach(function (li) { ul.appendChild(li); });
    var btns = document.createElement('div'); btns.className = 'update-btns';
    var btnNow = document.createElement('button'); btnNow.className = 'primary update-now';
    var btnLater = document.createElement('button'); btnLater.className = 'ghost';
    btnLater.textContent = 'পরে';
    btnNow.textContent = '🔄 এখনই আপডেট করুন';
    btns.appendChild(btnNow); btns.appendChild(btnLater);
    card.appendChild(h); card.appendChild(sub); card.appendChild(ul);
    card.appendChild(btns);
    pop.appendChild(card); document.body.appendChild(pop);
    requestAnimationFrame(function () { pop.classList.add('show'); });

    function close() { markSeen(info.version); pop.classList.remove('show');
      setTimeout(function () { pop.remove(); }, 300); }
    btnLater.onclick = close;
    pop.addEventListener('click', function (e) { if (e.target === pop) close(); });

    btnNow.onclick = function () {
      /* ওয়েব আপডেট: রিফ্রেশ করে নতুন সংস্করণ */
      markSeen(info.version);
      btnNow.disabled = true; btnNow.textContent = '🔄 আপডেট হচ্ছে…';
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (r) return r.update();
        }).catch(function () {}).then(function () { location.reload(); });
        setTimeout(function () { location.reload(); }, 1500);
      } else location.reload();
    };
  }

  function check() {
    fetch(VERSION_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
      .then(function (info) {
        if (!info || !info.version) return;
        if (seen() !== info.version) {
          /* ওয়েবসাইটে প্রতি সংস্করণে একবার (স্প্ল্যাশের পর) */
          setTimeout(function () { showPopup(info); }, isMobile ? 2500 : 1200);
        }
      })
      .catch(function () { /* ইন্টারনেট না থাকলে চুপচাপ */ });
  }
  if (document.readyState === 'complete') check();
  else window.addEventListener('load', check);
  window.__csUpdateCheck = check; /* টেস্ট/ম্যানুয়াল যাচাইয়ের জন্য */
})();
