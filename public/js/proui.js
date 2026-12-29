'use strict';
/* Cartoon Studio — Version D "Pro Editor" UI: timeline (scene/audio/subtitle
   tracks with playhead), tool row, big render button, bottom navigation.
   Loaded last; only adds behaviour on top of app.js/editor.js/extras.js. */
(function () {
  const $p = s => document.querySelector(s);
  const LABEL_W = 54;
  const tl = {
    pps: null,           // pixels per second (null = auto-fit)
    sig: '', queue: 0,
    thumbCache: new Map(), // shot signature -> dataURL
    envCache: { buf: null, env: null },
    shotEls: [], subEls: [], cues: []
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const hash = str => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return h; };

  function goTab(name) {
    const b = document.querySelector('#tabs button[data-tab="' + name + '"]');
    if (b) { b.click(); return; }
    /* উপরে লাইব্রেরি বাটন নেই — মোবাইল বটম ন্যাভ/টুল থেকে সরাসরি ট্যাব চালু হয়।
       ডেস্কটপে লাইব্রেরি বাম প্যানেলেই থাকে, তাই স্টুডিওতেই প্যানেল ঝলক দেয়। */
    if (name === 'library' && window.matchMedia('(min-width:1024px)').matches) {
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-studio'));
      document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'studio'));
      const left = document.getElementById('deskLeft'), lb = document.getElementById('deskLeftBody');
      if (lb) lb.scrollTop = 0;
      if (left) { left.classList.remove('lib-flash'); void left.offsetWidth; left.classList.add('lib-flash');
        setTimeout(() => left.classList.remove('lib-flash'), 1400); }
      return;
    }
    document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('on'));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + name));
    if (name === 'library' && typeof initLibrary === 'function') initLibrary();
    if (name !== 'studio' && window.__App && __App.playing && !__App.recording && typeof pause === 'function') pause();
  }
  function flash(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.remove('pro-flash'); void el.offsetWidth; el.classList.add('pro-flash');
    setTimeout(() => el.classList.remove('pro-flash'), 1600);
  }

  /* ---------- timeline build ---------- */
  function fitPps(total) {
    const sc = $p('#tlScroll');
    const w = sc ? sc.clientWidth : 360;
    return clamp((w - LABEL_W - 10) / Math.max(1, total), 13, 26);
  }

  function buildTimeline() {
    const proj = window.__App && __App.proj;
    const inner = $p('#tlInner'); if (!inner || !proj || !proj.shots.length) return;
    const total = proj.total;
    const pps = tl.pps || fitPps(total);
    const laneW = Math.max(120, Math.ceil(total * pps));
    inner.style.width = (LABEL_W + laneW + 6) + 'px';

    $p('#tlTitle').textContent = proj.meta.title || 'প্রজেক্ট';
    const zEl = $p('#tlZoom'); if (zEl && document.activeElement !== zEl) zEl.value = Math.round(pps);
    updateQualityMeta();

    /* ruler */
    const ruler = $p('#tlRuler'); ruler.innerHTML = '';
    const steps = [1, 2, 5, 10, 15, 30, 60, 120];
    const step = steps.find(s => s * pps >= 58) || 120;
    for (let t = 0; t <= total + .01; t += step) {
      const tick = document.createElement('span');
      tick.className = 'tl-tick'; tick.style.left = (LABEL_W + t * pps) + 'px';
      tick.textContent = mmss(t); ruler.appendChild(tick);
    }

    /* scene blocks */
    const lane = $p('#tlShots'); lane.innerHTML = ''; tl.shotEls = [];
    const jobs = [];
    proj.shots.forEach((s, i) => {
      const b = document.createElement('button');
      b.className = 'tl-shot'; b.type = 'button';
      b.style.left = (s.start * pps) + 'px';
      b.style.width = Math.max(36, s.duration * pps - 3) + 'px';
      b.title = 'শট ' + (i + 1) + ' · ' + fmt(s.start) + ' · ' + s.duration.toFixed(1) + 's';
      const img = document.createElement('img'); img.alt = ''; img.draggable = false;
      const dur = document.createElement('span'); dur.className = 'tl-shot-dur'; dur.textContent = mmss(s.start); dur.title = 'শুরু ' + mmss(s.start) + ' · দৈর্ঘ্য ' + s.duration.toFixed(1) + 's';
      const num = document.createElement('span'); num.className = 'tl-shot-num'; num.textContent = i + 1;
      b.append(img, num, dur);
      b.onclick = () => seek(Math.min(s.start + .05, Math.max(0, total - .01)));
      lane.appendChild(b); tl.shotEls.push(b);
      const rawShot = (__App.raw && __App.raw.shots && __App.raw.shots[i]) || s;
      const key = hash(JSON.stringify(rawShot) + '|' + (proj.meta.subtitles ? 1 : 0) + '|' + (proj.meta.aspect || '16:9'));
      const cached = tl.thumbCache.get(key);
      if (cached) img.src = cached; else jobs.push([s, img, key]);
    });
    queueThumbs(jobs);

    /* audio track */
    buildAudioLane(total, pps);

    /* subtitle track */
    const subs = $p('#tlSubs'); subs.innerHTML = ''; tl.subEls = []; tl.cues = [];
    proj.shots.forEach(s => {
      if (s.narration && String(s.narration).trim())
        tl.cues.push({ start: s.start, end: s.start + s.duration, text: String(s.narration).trim() });
      (s.actors || []).forEach(a => (a.lines || []).forEach(l => {
        if (l.text && String(l.text).trim())
          tl.cues.push({ start: s.start + (l.start || 0), end: s.start + (l.start || 0) + Math.max(.8, l.dur || 1), text: String(l.text).trim() });
      }));
    });
    tl.cues.sort((a, b) => a.start - b.start);
    if (!tl.cues.length) {
      const e = document.createElement('span'); e.className = 'tl-empty';
      e.textContent = 'সাবটাইটেল নেই — বর্ণনা/সংলাপ যোগ করুন'; subs.appendChild(e);
    }
    tl.cues.forEach(c => {
      const chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'tl-sub';
      chip.style.left = (c.start * pps) + 'px';
      chip.style.width = Math.max(44, (c.end - c.start) * pps - 3) + 'px';
      chip.textContent = c.text; chip.title = c.text;
      chip.onclick = () => seek(Math.min(c.start + .02, Math.max(0, total - .01)));
      subs.appendChild(chip); tl.subEls.push(chip);
    });

    updatePlayhead(true);
  }

  function queueThumbs(jobs) {
    const run = ++tl.queue;
    if (!jobs.length) return;
    const port = typeof isPortrait === 'function' && isPortrait();
    const full = makeCanvas(port ? 360 : 640, port ? 640 : 360);
    let i = 0;
    const stepFn = () => {
      if (run !== tl.queue || i >= jobs.length) return;
      if (__App.recording || __App.offlineRendering) { setTimeout(stepFn, 600); return; }
      const [s, img, key] = jobs[i++];
      try {
        const g = full.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0);
        renderShot(g, __App.proj, s, s.duration * .5, 1);
        const small = makeCanvas(port ? 108 : 192, port ? 192 : 108);
        small.getContext('2d').drawImage(full, 0, 0, small.width, small.height);
        const url = small.toDataURL('image/jpeg', .68);
        if (tl.thumbCache.size > 240) tl.thumbCache.clear();
        tl.thumbCache.set(key, url);
        if (img.isConnected) img.src = url;
      } catch (e) { /* thumbnail is best-effort */ }
      setTimeout(stepFn, 40);
    };
    setTimeout(stepFn, 60);
  }

  function buildAudioLane(total, pps) {
    const lane = $p('#tlAudio'); lane.innerHTML = '';
    const cv = document.createElement('canvas');
    const w = Math.max(120, Math.ceil(total * pps)), h = 46;
    cv.width = w; cv.height = h; cv.className = 'tl-wave';
    cv.title = 'অডিও ট্র্যাক — ক্লিক করলে ওই জায়গায় যাবে';
    cv.onclick = e => {
      const r = cv.getBoundingClientRect();
      seek(clamp((e.clientX - r.left) / pps, 0, Math.max(0, total - .01)));
    };
    lane.appendChild(cv);
    const g = cv.getContext('2d');
    const narr = __App.audio && __App.audio.narr;
    let env = null;
    if (narr) {
      if (tl.envCache.buf !== narr) tl.envCache = { buf: narr, env: envelopeFromBuffer(narr) };
      env = tl.envCache.env;
    }
    g.fillStyle = 'rgba(124,92,255,.16)'; g.fillRect(0, 0, w, h);
    /* shot separators */
    g.fillStyle = 'rgba(255,255,255,.14)';
    __App.proj.shots.forEach(s => g.fillRect(Math.round(s.start * pps), 0, 1, h));
    g.fillStyle = '#9d7bff';
    const barW = 3, gap = 2;
    for (let x = 2; x < w - 2; x += barW + gap) {
      const t = x / pps;
      let amp;
      if (env) amp = env[Math.floor(t / .04)] || 0;
      else {
        const si = shotIndexAt(__App.proj, Math.min(t, total - .01));
        const sh = __App.proj.shots[si];
        const speaking = sh && (sh.narration || (sh.actors || []).some(a => (a.lines || []).length));
        amp = speaking ? .25 + .7 * hash01(Math.floor(t * 9) + si * 131) : .08 + .18 * hash01(Math.floor(t * 5) + si * 57);
      }
      const bh = Math.max(3, amp * (h - 8));
      g.fillRect(x, (h - bh) / 2, barW, bh);
    }
    if (!narr) {
      const tag = document.createElement('span'); tag.className = 'tl-audio-tag';
      tag.textContent = 'আবহ + সুর'; lane.appendChild(tag);
    }
  }

  /* ---------- playhead + active highlights ---------- */
  let lastShot = -1, lastSub = -1;
  function updatePlayhead(force) {
    const proj = window.__App && __App.proj;
    const ph = $p('#tlPlayhead'); if (!ph || !proj || !proj.shots.length) return;
    const pps = tl.pps || fitPps(proj.total);
    const x = LABEL_W + __App.T * pps;
    ph.style.left = x + 'px';
    const i = shotIndexAt(proj, __App.T);
    if (force || i !== lastShot) {
      lastShot = i;
      tl.shotEls.forEach((b, k) => b.classList.toggle('on', k === i));
    }
    let si = -1;
    for (let k = 0; k < tl.cues.length; k++) if (__App.T >= tl.cues[k].start && __App.T < tl.cues[k].end) { si = k; break; }
    if (force || si !== lastSub) {
      lastSub = si;
      tl.subEls.forEach((b, k) => b.classList.toggle('on', k === si));
    }
    if (__App.playing) {
      const sc = $p('#tlScroll');
      if (sc && (x < sc.scrollLeft + LABEL_W + 8 || x > sc.scrollLeft + sc.clientWidth - 30))
        sc.scrollLeft = Math.max(0, x - LABEL_W - 40);
    }
  }
  let _lastT = -1;
  (function loop() {
    requestAnimationFrame(loop);
    if (document.hidden || !window.__App) return;
    if (__App.T === _lastT && !__App.playing) return;
    _lastT = __App.T;
    if ($p('#tab-studio') && $p('#tab-studio').classList.contains('on')) updatePlayhead(false);
  })();

  /* ---------- rebuild when project/audio changes ---------- */
  function signature() {
    if (!window.__App || !__App.proj) return '';
    /* পুরো JSON stringify+hash প্রতি ৭০০ms-এ বড় প্রজেক্টে হ্যাং করায়; টাইমলাইনের জন্য
       শুধু গঠন (শট/সময়/বর্ণনা) বদলালেই রিবিল্ড দরকার */
    const p = __App.proj;
    let durs = 0, txt = 0;
    p.shots.forEach(s => { durs = (durs * 31 + Math.round(s.duration * 20)) | 0; txt = (txt * 31 + (s.narration ? s.narration.length : 0) + s.bg.length) | 0; });
    return [p.total.toFixed(2), p.shots.length, p.meta.subtitles ? 1 : 0, p.meta.aspect || '16:9', __App.audio.narr ? 1 : 0, durs, txt].join('|');
  }
  setInterval(() => {
    if (document.hidden) return;
    const sig = signature();
    if (sig && sig !== tl.sig) { tl.sig = sig; lastShot = -1; lastSub = -1; buildTimeline(); updateEstimate(); }
    syncRenderButtons();
  }, 700);

  let resizeT = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (!tl.pps) buildTimeline(); }, 250);
  });

  /* ---------- zoom ---------- */
  const zoom = $p('#tlZoom');
  function setZoom(v) {
    tl.pps = clamp(v, 6, 44);
    if (zoom) zoom.value = tl.pps;
    buildTimeline();
  }
  if (zoom) zoom.oninput = () => setZoom(+zoom.value);
  const zo = $p('#tlZoomOut'), zi = $p('#tlZoomIn');
  if (zo) zo.onclick = () => setZoom((tl.pps || fitPps(__App.proj ? __App.proj.total : 60)) * .75);
  if (zi) zi.onclick = () => setZoom((tl.pps || fitPps(__App.proj ? __App.proj.total : 60)) * 1.35);

  /* ---------- quality / estimate / render buttons ---------- */
  function qualityLabel() {
    const q = $p('#qSel');
    const base = q && q.value === '1' ? '720p' : '1080p';
    const port = window.__App && __App.proj && __App.proj.meta.aspect === '9:16';
    return base + (port ? ' 9:16' : ' 16:9');
  }
  function updateQualityMeta() {
    const m = $p('#tlMeta'); if (m) m.textContent = qualityLabel() + ' • 30fps';
  }
  function updateEstimate() {
    const el = $p('#renderEst'); if (!el) return;
    const total = window.__App && __App.proj ? __App.proj.total : 0;
    const q = qualityLabel();
    updateQualityMeta();
    if (!total) { el.textContent = '🕐 আনুমানিক সময়: — • ' + q; return; }
    const est = total * (q.startsWith('1080p') ? 1.3 : .75);
    const mins = Math.floor(est / 60), secs = Math.round(est % 60);
    const txt = mins ? bn(mins) + ' মিনিট ' + bn(secs) + ' সেকেন্ড' : bn(secs) + ' সেকেন্ড';
    el.textContent = '🕐 আনুমানিক সময়: ' + txt + ' • ' + q + ' • ভিডিও ' + fmt(total);
  }
  const qSel = $p('#qSel');
  if (qSel) qSel.addEventListener('change', updateEstimate);

  function syncRenderButtons() {
    const big = $p('#bRenderBig'); if (!big) return;
    const busy = !!(window.__App && (__App.recording || __App.offlineRendering));
    big.disabled = busy;
    big.innerHTML = busy ? '🔴 রেন্ডার হচ্ছে…' : '🎞️ রেন্ডার করুন <span class="render-big-arrow">▶️</span>';
  }
  const big = $p('#bRenderBig');
  if (big) big.onclick = () => { const b = $p('#bRender'); if (b && !b.disabled) b.click(); };

  const exp = $p('#bExportTop');
  if (exp) exp.onclick = () => { goTab('studio');
    const adj = document.querySelector('.desk-prop[data-pane="adjust"]');
    if (adj) adj.click();
    setTimeout(() => flash($p('#renderPanel')), 80); };
  const expCtl = $p('#bExportCtl');
  if (expCtl) expCtl.onclick = () => { if (exp) exp.click(); };

  const full2 = $p('#bFull2');
  if (full2) full2.onclick = e => { e.stopPropagation(); const b = $p('#bFull'); if (b) b.click(); };

  /* ---------- tool row ---------- */
  const toolRow = $p('#toolRow');
  if (toolRow) toolRow.addEventListener('click', e => {
    const btn = e.target.closest('button[data-tool]'); if (!btn) return;
    toolRow.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === btn));
    const tool = btn.dataset.tool;
    if (tool === 'shot') flash($p('#editor'));
    else if (tool === 'dialogue') {
      flash($p('#editor'));
      setTimeout(() => { const inp = $p('#eActors input.full'); if (inp) inp.focus(); }, 450);
    } else if (tool === 'audio') flash($p('#audioPanel'));
    else if (tool === 'subs') {
      const c = $p('#cSubs');
      if (c) { c.click(); if (window.csToast) csToast(c.checked ? '💬 সাবটাইটেল চালু হয়েছে' : 'সাবটাইটেল বন্ধ হয়েছে', c.checked); }
      btn.classList.toggle('on', !!(c && c.checked));
    } else if (tool === 'char' || tool === 'bg') {
      goTab('library');
      const lib = document.querySelector('#libNav button[data-lib="' + (tool === 'char' ? 'chars' : 'bgs') + '"]');
      if (lib) lib.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tool === 'more') flash($p('#renderPanel'));
  });

  /* ---------- bottom navigation ---------- */
  const bottomNav = $p('#bottomNav');
  function syncBottomNav() {
    if (!bottomNav) return;
    const on = document.querySelector('.tab.on');
    const name = on ? on.id.replace('tab-', '') : 'studio';
    bottomNav.querySelectorAll('button[data-nav]').forEach(b =>
      b.classList.toggle('on', b.dataset.nav === name));
  }
  if (bottomNav) bottomNav.addEventListener('click', e => {
    const btn = e.target.closest('button[data-nav]'); if (!btn) return;
    if (btn.dataset.nav === 'new') { const n = $p('#bNew'); if (n) n.click(); }
    else goTab(btn.dataset.nav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    syncBottomNav(); setTimeout(syncBottomNav, 60);
  });
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => setTimeout(syncBottomNav, 30)));
  syncBottomNav();
  updateEstimate();
})();

/* মোবাইল এডিটিং প্যানেল টগল (Dark, 2026-12-28) */
(function(){var b=document.getElementById('bEditPanel'),r=document.getElementById('toolRow');if(!b||!r)return;b.addEventListener('click',function(){r.classList.toggle('open');b.textContent=r.classList.contains('open')?'🎬 এডিটিং প্যানেল বন্ধ করুন':'🎬 এডিটিং প্যানেল';});})();

/* মোবাইল Flat+3D এডিটিং প্যানেল বাটন (Dark, 2026-12-28) */
(function(){function add(){var r=document.querySelector('#f3d .tool-row');if(!r||r.dataset.ep)return;r.dataset.ep='1';var b=document.createElement('button');b.type='button';b.className='edit-panel-btn';b.textContent='🎬 এডিটিং প্যানেল';r.parentNode.insertBefore(b,r);b.addEventListener('click',function(){r.classList.toggle('open');b.textContent=r.classList.contains('open')?'🎬 এডিটিং প্যানেল বন্ধ করুন':'🎬 এডিটিং প্যানেল';});}new MutationObserver(add).observe(document.body,{childList:true,subtree:true});add();})();

/* মোবাইল ফাংশন শিট (Dark, 2026-12-28) */
(function(){if(innerWidth>767)return;var map={shot:'#editor',dialogue:'#editor',audio:'#audioPanel',more:'#renderPanel'};
function closeAll(){document.querySelectorAll('.sheet-open').forEach(function(e){e.classList.remove('sheet-open');});}
document.addEventListener('click',function(e){var btn=e.target.closest&&e.target.closest('#toolRow button[data-tool]');if(!btn)return;var sel=map[btn.dataset.tool];if(!sel)return;var el=document.querySelector(sel);if(!el)return;var was=el.classList.contains('sheet-open');closeAll();if(!was){el.classList.add('sheet-open');if(!el.querySelector('.sheet-close')){var c=document.createElement('button');c.className='sheet-close';c.textContent='✕';c.onclick=closeAll;el.prepend(c);}}},true);})();

/* মোবাইল ট্যাব নেভিগেশনে আমার ভিডিও (Dark, 2026-12-28) */
(function(){var b=document.querySelector('#bottomNav button[data-nav="history"]');if(!b)return;b.addEventListener('click',function(e){e.stopPropagation();var el=document.getElementById('historyPanel');if(!el)return;var was=el.classList.contains('sheet-open');document.querySelectorAll('.sheet-open').forEach(function(x){x.classList.remove('sheet-open');});if(!was){el.classList.add('sheet-open');if(!el.querySelector('.sheet-close')){var c=document.createElement('button');c.className='sheet-close';c.textContent='✕';c.onclick=function(){el.classList.remove('sheet-open');};el.prepend(c);}}},true);})();

/* মোবাইল এক্সট্রা প্যানেল + হিস্টোরি ট্যাব ফিক্স (Dark, 2026-12-28) */
(function(){var b=document.getElementById('bExtraPanel'),el=document.getElementById('extraPanel');if(b&&el)b.addEventListener('click',function(){var was=el.classList.contains('sheet-open');document.querySelectorAll('.sheet-open').forEach(function(x){x.classList.remove('sheet-open');});if(!was){el.classList.add('sheet-open');if(!el.querySelector('.sheet-close')){var c=document.createElement('button');c.className='sheet-close';c.textContent='✕';c.onclick=function(){el.classList.remove('sheet-open');};el.prepend(c);}}});
var hb=document.querySelector('#bottomNav button[data-nav="history"]');if(hb)hb.addEventListener('click',function(e){e.stopImmediatePropagation();e.preventDefault();var h=document.getElementById('historyPanel');if(!h)return;var was=h.classList.contains('sheet-open');document.querySelectorAll('.sheet-open').forEach(function(x){x.classList.remove('sheet-open');});if(!was)h.classList.add('sheet-open');},true);})();

/* আমার ভিডিও আলাদা পৃষ্ঠা (Dark, 2026-12-28) */
(function(){var hb=document.querySelector('#bottomNav button[data-nav="history"]');if(hb)hb.addEventListener('click',function(e){e.stopImmediatePropagation();e.preventDefault();location.href='my-videos.html';},true);})();

/* মোবাইল Flat+3D ট্যাব শিট (Dark, 2026-12-28) */
(function(){document.addEventListener('click',function(e){if(innerWidth>767)return;var btn=e.target.closest&&e.target.closest('#f3d .tool-row button');if(!btn)return;var t=btn.textContent;var sel=/অডিও/.test(t)?'#f3d .audio-panel':/আরও|রেন্ডার/.test(t)?'#f3d .render-panel':'#f3d .edit-panel';var el=document.querySelector(sel);if(!el)return;var was=el.classList.contains('sheet-open');document.querySelectorAll('#f3d .sheet-open').forEach(function(x){x.classList.remove('sheet-open');});if(!was){el.classList.add('sheet-open');if(!el.querySelector('.sheet-close')){var c=document.createElement('button');c.className='sheet-close';c.textContent='✕';c.onclick=function(){el.classList.remove('sheet-open');};el.prepend(c);}}},true);})();
