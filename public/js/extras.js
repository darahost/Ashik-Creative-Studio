'use strict';
/* Cartoon Studio — extras: PWA install/offline, share, SRT export,
   thumbnail maker, autosave indicator, keyboard shortcuts, stats.
   Loaded after app.js/editor.js; only adds behaviour, never replaces studio logic. */
(function () {
  const $x = s => document.querySelector(s);
  const SITE = 'https://cartoonstudiobangla.vercel.app/';
  const toast = (text, ok) => {
    let t = $x('#csToast');
    if (!t) { t = document.createElement('div'); t.id = 'csToast'; t.className = 'cs-toast'; document.body.appendChild(t); }
    t.textContent = text; t.classList.toggle('ok', !!ok); t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
  };
  window.csToast = toast;

  /* ---------- PWA: service worker (offline) ---------- */
  var inApp = !!window.AndroidBridge || location.hostname === 'cartoonstudio.local';
  if (inApp && 'serviceWorker' in navigator) {
    /* অ্যাপে assets বান্ডল করা — SW পুরোনো লেআউট আটকে রাখে, তাই মুছে ফেলো */
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
    if (window.caches) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
  } else if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (nw) nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('নতুন আপডেট এসেছে — পেজ রিফ্রেশ করলেই পাবেন ✅', true);
          });
        });
      }).catch(() => { /* offline support is best-effort */ });
    });
  }


  /* ---------- dark / light theme ---------- */
  const bTheme = $x('#bTheme');
  function applyTheme(t, save) {
    document.documentElement.dataset.theme = t;
    if (bTheme) bTheme.textContent = t === 'dark' ? '☀️ লাইট' : '🌙 ডার্ক';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b0b0d' : '#f4f4f1');
    if (save) { try { localStorage.setItem('cs-theme', t); } catch (e) { } }
  }
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', false);
  if (bTheme) bTheme.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    toast(next === 'light' ? '☀️ লাইট মোড চালু' : '🌙 ডার্ক মোড চালু', true);
  };

  /* ---------- PWA: install button ---------- */
  let installPrompt = null;
  const bInstall = $x('#bInstall');
  if (bInstall && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone)) bInstall.hidden = true;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); installPrompt = e;
    if (bInstall) bInstall.hidden = false;
  });
  window.addEventListener('appinstalled', () => { installPrompt = null; if (bInstall) bInstall.hidden = true; toast('Cartoon Studio Bangla হোম স্ক্রিনে যোগ হয়েছে ✅', true); });
  if (bInstall) bInstall.onclick = async () => {
    if (!installPrompt) { toast('ব্রাউজারের মেনু থেকে “Install app / হোম স্ক্রিনে যোগ করুন” বেছে নিন'); return; }
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch (e) { }
    installPrompt = null;
  };

  /* ---------- share ---------- */
  const bShare = $x('#bShare');
  if (bShare) bShare.onclick = async () => {
    const data = { title: 'Cartoon Studio Bangla — বাংলা কার্টুন ভিডিও স্টুডিও', text: 'ফ্রি বাংলা 2D কার্টুন ভিডিও বানানোর অনলাইন স্টুডিও — Cartoon Studio Bangla', url: SITE };
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    let copied = false;
    try { await navigator.clipboard.writeText(SITE); copied = true; } catch (e) { }
    if (!copied) {
      const ta = document.createElement('textarea'); ta.value = SITE; document.body.appendChild(ta);
      ta.select(); try { copied = document.execCommand('copy'); } catch (e) { } ta.remove();
    }
    toast(copied ? 'ওয়েবসাইটের লিংক কপি হয়েছে ✅' : SITE, copied);
  };

  /* ---------- autosave indicator + project stats ---------- */
  const saveEl = $x('#saveState'), statsEl = $x('#projStats');
  let lastHash = '';
  const hash = s => { let h = 0; const step = Math.max(1, Math.floor(s.length / 4000)); for (let i = 0; i < s.length; i += step) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
  setInterval(() => {
    if (document.hidden) return;
    try {
      const raw = localStorage.getItem('cartoon-studio-project-v1') || '';
      const h = hash(raw);
      if (raw && h !== lastHash) {
        const first = !lastHash; lastHash = h;
        if (saveEl) {
          const now = new Date();
          saveEl.textContent = '💾 অটোসেভ ' + now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
          saveEl.title = 'প্রজেক্ট এই ব্রাউজারেই অটোসেভ হয় — পেজ বন্ধ করে আবার খুললেও থাকবে';
          if (!first) { saveEl.classList.add('pulse'); setTimeout(() => saveEl.classList.remove('pulse'), 900); }
        }
      }
      if (statsEl && window.__App && __App.proj) {
        const p = __App.proj;
        const txt = `${p.shots.length} শট · ${fmt(p.total)} · ${Object.keys(p.chars || {}).length} চরিত্র`;
        if (statsEl.textContent !== txt) statsEl.textContent = txt;
      }
    } catch (e) { }
  }, 1500);

  /* ---------- SRT subtitle export ---------- */
  const srtTime = s => {
    s = Math.max(0, s);
    const t = Math.round(Math.max(0, s) * 1000);
    return [Math.floor(t / 3600000), Math.floor(t / 60000) % 60, Math.floor(t / 1000) % 60].map(v => String(v).padStart(2, '0')).join(':') + ',' + String(t % 1000).padStart(3, '0');
  };
  function buildSRT(proj) {
    const cues = [];
    (proj.shots || []).forEach(sh => {
      if (sh.narration && String(sh.narration).trim())
        cues.push({ start: sh.start + (sh.narrAt || 0), end: sh.start + (sh.narrAt || 0) + Math.max(.8, sh.narrDur || sh.duration), text: String(sh.narration).trim() });
      (sh.actors || []).forEach(a => (a.lines || []).forEach(l => {
        if (l.text && String(l.text).trim())
          cues.push({ start: sh.start + (l.start || 0), end: sh.start + (l.start || 0) + Math.max(.8, l.dur || 1), text: String(l.text).trim() });
      }));
    });
    cues.sort((a, b) => a.start - b.start);
    cues.forEach((c, i) => { const nx = cues[i + 1]; if (nx && c.end > nx.start) c.end = Math.max(c.start + .4, nx.start); });
    return cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(Math.max(c.end, c.start + .4))}\n${c.text}\n`).join('\n');
  }
  window.__buildSRT = buildSRT;
  const safeName = (t, fb) => (String(t || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || fb);
  const bSrt = $x('#bSrt');
  if (bSrt) bSrt.onclick = async () => {
    if (!window.__App || !__App.proj || !__App.proj.shots.length) { toast('আগে প্রজেক্ট লোড করুন'); return; }
    const srt = buildSRT(__App.proj);
    if (!srt.trim()) { toast('এই প্রজেক্টে বর্ণনা/সংলাপ নেই — সাবটাইটেল বানানো যাবে না'); return; }
    await saveFile(safeName(__App.proj.meta.title, 'cartoon') + '.srt', new Blob(['\ufeff' + srt], { type: 'text/plain;charset=utf-8' }));
    toast('SRT সাবটাইটেল ডাউনলোড হয়েছে ✅ (YouTube-এ আপলোড করা যাবে)', true);
  };

  /* ---------- thumbnail maker (1280×720 PNG) ---------- */
  const thumbPanel = $x('#thumbPanel'), thumbText = $x('#thumbText'), thumbStyle = $x('#thumbStyle'), thumbPrev = $x('#thumbPrev');
  function wrapLines(g, text, maxW) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean), lines = [];
    let cur = '';
    words.forEach(w => {
      const test = cur ? cur + ' ' + w : w;
      if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }
  function drawThumbnail() {
    /* থাম্বনেইল প্রজেক্টের সাইজ অনুযায়ী: 16:9=1280×720, 9:16=1080×1920 */
    const port = typeof isPortrait === 'function' && isPortrait();
    const TW = port ? 1080 : 1280, TH = port ? 1920 : 720;
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    g.fillStyle = '#121522'; g.fillRect(0, 0, TW, TH);
    if (window.__App && __App.proj && typeof renderFrame === 'function') { const fc = document.createElement('canvas'); fc.width = W; fc.height = H; renderFrame(fc.getContext('2d'), __App.proj, __App.T, 1); g.drawImage(fc, 0, 0, TW, TH); }
    else { const stage = $x('#stage'); g.drawImage(stage, 0, 0, TW, TH); }
    const style = thumbStyle ? thumbStyle.value : 'dark';
    const grad = g.createLinearGradient(0, TH * .42, 0, TH);
    if (style === 'red') { grad.addColorStop(0, 'rgba(120,0,10,0)'); grad.addColorStop(1, 'rgba(120,0,10,.88)'); }
    else if (style === 'blue') { grad.addColorStop(0, 'rgba(0,30,90,0)'); grad.addColorStop(1, 'rgba(0,30,90,.88)'); }
    else { grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.88)'); }
    g.fillStyle = grad; g.fillRect(0, 0, TW, TH);
    const title = (thumbText && thumbText.value.trim()) || (window.__App && __App.proj && __App.proj.meta.title) || 'কার্টুন গল্প';
    let size = port ? 118 : 104;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let lines = [];
    const maxTW = TW - 110, maxLines = port ? 4 : 2;
    while (size > 44) {
      g.font = `700 ${size}px "SolaimanLipi","Hind Siliguri","Noto Sans Bengali",sans-serif`;
      lines = wrapLines(g, title, maxTW);
      if (lines.length <= maxLines && lines.every(l => g.measureText(l).width <= maxTW)) break;
      size -= 8;
    }
    lines = lines.slice(0, maxLines);
    const lh = size * 1.18, y0 = TH - (port ? 190 : 56) - lh * (lines.length - .5);
    // accent bar
    g.fillStyle = '#ffd257'; g.fillRect(TW / 2 - 90, y0 - lh / 2 - 34, 180, 10);
    lines.forEach((l, i) => {
      const y = y0 + i * lh;
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.92)'; g.lineWidth = Math.max(8, size / 7);
      g.strokeText(l, TW / 2, y);
      g.fillStyle = i === lines.length - 1 ? '#ffd257' : '#ffffff';
      g.fillText(l, TW / 2, y);
    });
    const wm = ($x('#wmText') && $x('#wmText').value.trim()) || '';
    if (wm) {
      g.font = '700 34px "SolaimanLipi","Hind Siliguri",sans-serif'; g.textAlign = 'left';
      const w = g.measureText(wm).width + 36;
      g.fillStyle = 'rgba(18,21,34,.82)';
      g.beginPath(); g.roundRect(28, 28, w, 56, 28); g.fill();
      g.fillStyle = '#fff'; g.fillText(wm, 46, 58);
    }
    return c;
  }
  function refreshThumbPreview() {
    if (!thumbPrev || !thumbPanel || thumbPanel.hidden) return;
    try { thumbPrev.src = drawThumbnail().toDataURL('image/png'); } catch (e) { }
  }
  const bThumb = $x('#bThumb');
  if (bThumb && thumbPanel) bThumb.onclick = () => {
    thumbPanel.hidden = !thumbPanel.hidden;
    if (!thumbPanel.hidden) {
      if (thumbText && !thumbText.value && window.__App && __App.proj) thumbText.value = __App.proj.meta.title || '';
      refreshThumbPreview();
      thumbPanel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };
  [thumbText, thumbStyle].forEach(el => { if (el) el.addEventListener('input', refreshThumbPreview); });
  const bThumbDl = $x('#bThumbDl');
  if (bThumbDl) bThumbDl.onclick = () => {
    drawThumbnail().toBlob(async b => {
      await saveFile(safeName(thumbText && thumbText.value, 'thumbnail') + '-thumbnail.png', b);
      toast('থাম্বনেইল (' + (typeof isPortrait === 'function' && isPortrait() ? '1080×1920' : '1280×720') + ') ডাউনলোড হয়েছে ✅', true);
    }, 'image/png');
  };
  const bThumbFrame = $x('#bThumbFrame');
  if (bThumbFrame) bThumbFrame.onclick = refreshThumbPreview;

  /* ---------- extra keyboard shortcuts ---------- */
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$x('#tab-studio').classList.contains('on') || !window.__App || !__App.proj) return;
    if (e.code === 'ArrowRight') { e.preventDefault(); seek(__App.T + 5); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); seek(__App.T - 5); }
    else if (e.code === 'KeyF') { const b = $x('#bFull'); if (b) b.click(); }
  });


  /* ---------- render popup (modal preview + live progress) ---------- */
  const modal = document.createElement('div');
  modal.id = 'renderModal'; modal.className = 'render-modal'; modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'ভিডিও রেন্ডার');
  modal.innerHTML = `
    <div class="rm-card">
      <div class="rm-head"><b>🎞️ ভিডিও রেন্ডার হচ্ছে</b><button id="rmClose" class="rm-x" aria-label="বন্ধ করুন" disabled>❌</button></div>
      <canvas id="rmCanvas" width="640" height="360"></canvas>
      <div class="rm-pct" id="rmPct">0%</div>
      <div class="rm-bar"><div id="rmBar"></div></div>
      <div class="rm-meta"><span id="rmTime">0:00 / 0:00</span><span id="rmLeft"></span></div>
      <p class="rm-note" id="rmNote">রেন্ডার চলছে — এই পপ-আপ এখন বন্ধ করা যাবে না। ট্যাব/অ্যাপ সামনে রাখুন, অন্য ট্যাবে যাবেন না।</p>
      <div class="rm-btns">
        <button id="rmCancel" class="danger">⏹ রেন্ডার বাতিল করুন</button>
        <button id="rmDownload" class="primary" hidden>📥 ভিডিও ডাউনলোড</button>
        <button id="rmClose2" class="primary" hidden>বন্ধ করুন</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  const rm = id => modal.querySelector('#' + id);
  let rmOpen = false, rmDone = false, rmTotal = 0, rmStartTs = 0, rmOpts = {};
  let rmMirrorLast = 0;
  function rmMirror(ts) {
    if (!rmOpen) return;
    if (!ts || ts - rmMirrorLast > 100) { /* ~10fps মিরর: রিয়েল-টাইম রেন্ডারে চাপ কম */
      rmMirrorLast = ts || 0;
      const stage = rmOpts.canvas || window.__f3RenderCanvas || $x('#stage'), c = rm('rmCanvas'), g = c.getContext('2d');
      try { g.drawImage(stage, 0, 0, c.width, c.height); } catch (e) { }
    }
    requestAnimationFrame(rmMirror);
  }
  function rmSetState(done, cancelled) {
    rmDone = done;
    rm('rmClose').disabled = !done;
    rm('rmCancel').hidden = done;
    rm('rmDownload').hidden = !(done && !cancelled);
    rm('rmClose2').hidden = !done;
    modal.querySelector('.rm-head b').textContent = cancelled ? '⏹ রেন্ডার বাতিল হয়েছে' : done ? '✅ রেন্ডার শেষ!' : '🎞️ ভিডিও রেন্ডার হচ্ছে';
    rm('rmNote').textContent = cancelled
      ? 'রেন্ডার বাতিল করা হয়েছে, কোনো ভিডিও তৈরি হয়নি। এখন পপ-আপ বন্ধ করতে পারেন।'
      : done ? (rmOpts.doneNote || 'ভিডিও তৈরি ✅ অটোমেটিক ডাউনলোড হয়ে যাচ্ছে — না নামলে নিচের ডাউনলোড বাটনে চাপ দিন। তারপর পপ-আপ বন্ধ করুন।')
      : 'রেন্ডার চলছে — এই পপ-আপ এখন বন্ধ করা যাবে না। ট্যাব/অ্যাপ সামনে রাখুন, অন্য ট্যাবে যাবেন না।';
  }
  function rmCloseModal() {
    if (!rmDone) { toast('রেন্ডার শেষ না হলে পপ-আপ বন্ধ করা যাবে না'); return; }
    rmOpen = false; modal.hidden = true; document.body.style.overflow = '';
  }
  rm('rmClose').onclick = rmCloseModal;
  rm('rmClose2').onclick = rmCloseModal;
  modal.addEventListener('click', e => { if (e.target === modal) rmCloseModal(); });
  document.addEventListener('keydown', e => { if (rmOpen && e.code === 'Escape') rmCloseModal(); });
  rm('rmCancel').onclick = () => {
    const b = rm('rmCancel'); b.disabled = true; b.textContent = '⏹ বাতিল হচ্ছে…';
    const fn = rmOpts.cancel || window.__f3CancelRender || window.cancelRecording;
    if (fn) fn();
  };
  rm('rmDownload').onclick = () => { if (rmOpts.download) rmOpts.download(); else { const b = $x('#bSaveVid'); if (b) b.click(); } };
  /* opts (ঐচ্ছিক, ফ্ল্যাট+3D-র জন্য): {canvas: মিরর করার ক্যানভাস, cancel: বাতিল ফাংশন, download: ডাউনলোড ফাংশন, doneNote: শেষের নোট} */
  window.onRenderStart = (total, note, opts) => {
    rmTotal = total || 0; rmStartTs = Date.now(); rmOpen = true; rmOpts = opts || {};
    /* পপআপ প্রিভিউ ভিডিওর সাইজ অনুযায়ী: 16:9=640×360, 9:16=360×640 */
    { const src = rmOpts.canvas || window.__f3RenderCanvas || $x('#stage');
      const port = src && src.height > src.width;
      const c = rm('rmCanvas');
      c.width = port ? 360 : 640; c.height = port ? 640 : 360;
      c.classList.toggle('portrait', !!port); }
    modal.hidden = false; document.body.style.overflow = 'hidden';
    rmSetState(false, false);
    if (note) rm('rmNote').textContent = note;
    rm('rmPct').textContent = '0%'; rm('rmBar').style.width = '0%';
    const cb = rm('rmCancel'); cb.disabled = false; cb.textContent = '⏹ রেন্ডার বাতিল করুন';
    try { const c = rm('rmCanvas'), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); } catch (e) { }
    rm('rmTime').textContent = `0:00 / ${fmt(rmTotal)}`; rm('rmLeft').textContent = '';
    requestAnimationFrame(rmMirror);
  };
  window.onRenderProgress = (pct, t, total) => {
    if (!rmOpen) return;
    const p = Math.min(100, Math.max(0, pct));
    rm('rmPct').textContent = Math.round(p) + '%';
    rm('rmBar').style.width = p + '%';
    rm('rmTime').textContent = `${fmt(Math.min(t, total))} / ${fmt(total)}`;
    /* বাকি সময় আসল রেন্ডার গতি থেকে: অতিবাহিত সময় × বাকি অংশ / হয়ে যাওয়া অংশ */
    const elapsed = (Date.now() - rmStartTs) / 1000;
    const eta = p > 1 ? elapsed * (100 - p) / p : Math.max(0, total - t);
    rm('rmLeft').textContent = p >= 100 ? '' : `আর প্রায় ${fmt(eta)} বাকি`;
  };
  window.onRenderDone = () => {
    if (!rmOpen) return;
    rm('rmPct').textContent = '100%'; rm('rmBar').style.width = '100%';
    rm('rmTime').textContent = `${fmt(rmTotal)} / ${fmt(rmTotal)}`; rm('rmLeft').textContent = '';
    rmSetState(true, false);
  };
  window.onAutoSaveResult = (ok) => {
    if (!rmOpen) return;
    rm('rmNote').textContent = ok
      ? 'ভিডিও ডাউনলোড হয়ে গেছে ✅ (Downloads ফোল্ডারে দেখুন)। আবার নামাতে চাইলে ডাউনলোড বাটন আছে। এখন পপ-আপ বন্ধ করতে পারেন।'
      : 'অটো-ডাউনলোড হয়নি — নিচের ডাউনলোড বাটনে চাপ দিয়ে ভিডিও নামিয়ে নিন।';
  };
  window.onRenderCancelled = () => {
    if (!rmOpen) return;
    if (rmOpts.closeOnCancel) { rmDone = true; rmOpen = false; modal.hidden = true; document.body.style.overflow = ''; toast('⏹ রেন্ডার বাতিল হয়েছে'); }
    else rmSetState(true, true);
  };
  document.addEventListener('visibilitychange', () => {
    if (rmOpen && !rmDone && document.hidden) rm('rmNote').textContent = '⚠️ ট্যাব লুকানো — রেন্ডার অনেক ধীর হয়ে যাবে (সিঙ্ক ভাঙবে না), এই ট্যাবে ফিরে আসুন।';
  });

  /* ---------- friendly runtime error note (once) ---------- */
  let errShown = false;
  window.addEventListener('error', e => {
    if (errShown || !e.message) return; errShown = true;
    toast('একটা সমস্যা হয়েছে — পেজ রিফ্রেশ করে আবার চেষ্টা করুন');
  });
})();
