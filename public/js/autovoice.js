'use strict';
/* Cartoon Studio — অটোমেটিক ভয়েস: JSON তৈরি/লোড হলেই প্রতিটা লাইনের
   ভয়েস নিজে তৈরি হয় (ফ্রি বাংলা TTS, /api/tts প্রক্সি দিয়ে), চরিত্র
   অনুযায়ী কণ্ঠের পিচ বদলে — পুরুষ/মহিলা/শিশু/বৃদ্ধ/বৃদ্ধা আলাদা শোনায়।
   ভয়েস প্রিভিউ, মুখের নড়াচড়া, সাবটাইটেল ও রেন্ডার — সব জায়গায় যাবে।
   নিজে ভয়েস ফাইল আপলোড করলে সেটাই প্রাধান্য পাবে। */
window.AutoVoice = (() => {
  const LS = 'cs-autovoice';
  let enabled = true;
  try { enabled = localStorage.getItem(LS) !== '0'; } catch (e) { }
  let gen = 0, busy = false, lastSig = '', narrItems = []; // {shot, at, dur, buffer}
  const memCache = new Map(); // key -> {buffer, env, dur}

  const voiceOf = preset => {
    const sp = (window.CHAR_PRESETS || {})[preset] || {};
    const fem = ['saree', 'kameez'].includes(sp.outfit);
    if (sp.age === 'kid') return { name: 'শিশু', pitch: 1.38 };
    if (sp.age === 'old') return fem ? { name: 'বৃদ্ধা', pitch: 0.88 } : { name: 'বৃদ্ধ', pitch: 0.72 };
    if (sp.age === 'teen') return fem ? { name: 'কিশোরী', pitch: 1.12 } : { name: 'কিশোর', pitch: 0.95 };
    return fem ? { name: 'মহিলা', pitch: 1.0 } : { name: 'পুরুষ', pitch: 0.82 };
  };
  const NARRATOR = { name: 'বর্ণনাকারী (পুরুষ)', pitch: 0.85 };

  function status(t) {
    const el = document.getElementById('autoVoiceStat');
    if (el) el.textContent = t || '';
  }
  function chunkText(t) {
    const out = []; let cur = '';
    String(t).split(/(?<=[।?!…])\s+|\s+/u).forEach(w => {
      if ((cur + ' ' + w).trim().length > 170 && cur) { out.push(cur.trim()); cur = w; }
      else cur = (cur + ' ' + w).trim();
      while (cur.length > 190) { out.push(cur.slice(0, 190)); cur = cur.slice(190); }
    });
    if (cur) out.push(cur);
    return out.filter(Boolean);
  }
  /* পিচ বদলে বেক করা: রিস্যাম্পল (দ্রুত=উঁচু কণ্ঠ, ধীর=ভারী কণ্ঠ) */
  function pitchShift(ac, buf, pitch) {
    if (Math.abs(pitch - 1) < 0.01) return buf;
    const src = buf.getChannelData(0), n = Math.floor(src.length / pitch);
    const out = ac.createBuffer(1, n, buf.sampleRate), d = out.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const x = i * pitch, j = Math.floor(x), f = x - j;
      d[i] = (src[j] || 0) * (1 - f) + (src[j + 1] || 0) * f;
    }
    return out;
  }
  function joinBuffers(ac, bufs) {
    if (bufs.length === 1) return bufs[0];
    const sr = bufs[0].sampleRate, gap = Math.floor(sr * 0.18);
    const total = bufs.reduce((a, b) => a + b.length, 0) + gap * (bufs.length - 1);
    const out = ac.createBuffer(1, total, sr), d = out.getChannelData(0);
    let at = 0;
    bufs.forEach(b => { d.set(b.getChannelData(0), at); at += b.length + gap; });
    return out;
  }
  /* IndexedDB ক্যাশ — একই লাইন আবার এলে নেট ছাড়াই চলবে */
  function idb() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const rq = indexedDB.open('cartoon-studio-tts', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('clips');
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
  }
  async function cacheGet(key) {
    try {
      const db = await idb();
      return await new Promise(res => {
        const rq = db.transaction('clips').objectStore('clips').get(key);
        rq.onsuccess = () => { db.close(); res(rq.result || null); };
        rq.onerror = () => { db.close(); res(null); };
      });
    } catch (e) { return null; }
  }
  async function cachePut(key, blob) {
    try {
      const db = await idb();
      await new Promise(res => {
        const tx = db.transaction('clips', 'readwrite');
        tx.objectStore('clips').put(blob, key);
        tx.oncomplete = () => { db.close(); res(); };
        tx.onerror = () => { db.close(); res(); };
      });
    } catch (e) { }
  }

  async function fetchClip(ac, text, pitch) {
    const key = pitch.toFixed(2) + '|' + text;
    if (memCache.has(key)) return memCache.get(key);
    const bufs = [];
    for (const part of chunkText(text)) {
      const ck = 'mp3|' + part;
      let blob = await cacheGet(ck);
      if (!blob) {
        const r = await fetch('/api/tts?text=' + encodeURIComponent(part));
        if (!r.ok) throw new Error('ভয়েস সার্ভিস সাড়া দিচ্ছে না');
        blob = await r.blob();
        cachePut(ck, blob);
      }
      bufs.push(await ac.decodeAudioData(await blob.arrayBuffer()));
    }
    const buffer = pitchShift(ac, joinBuffers(ac, bufs), pitch);
    const clip = { buffer, env: envelopeFromBuffer(buffer), dur: buffer.duration };
    memCache.set(key, clip);
    return clip;
  }

  function collect() {
    const items = [];
    if (!window.App || !App.proj) return items;
    const userNarr = !!App.audio.narr;
    App.proj.shots.forEach((sh, si) => {
      if (sh.narration && sh.narration.trim() && !userNarr)
        items.push({ kind: 'narr', si, text: sh.narration.trim(), voice: NARRATOR });
      sh.actors.forEach((a, ai) => (a.lines || []).forEach((l, li) => {
        if (!l.text || !l.text.trim()) return;
        if (l.audio && !String(l.audio).startsWith('auto:') && Assets.audio[l.audio]) return; // ইউজারের ক্লিপ
        const preset = (App.proj.chars[a.char] || {}).preset || a.char;
        items.push({ kind: 'line', si, ai, li, text: l.text.trim(), voice: voiceOf(preset) });
      }));
    });
    return items;
  }
  const signature = items => items.map(i => i.kind + i.si + ':' + i.voice.pitch + ':' + i.text).join('|');

  async function build(force) {
    if (!enabled || !window.App || !App.proj || App.recording) return;
    const items = collect();
    const sig = signature(items);
    if (!items.length) { narrItems = []; status(''); return; }
    if (!force && sig === lastSig) { items.forEach(it => { it.clip = memCache.get(it.voice.pitch.toFixed(2) + '|' + it.text); }); if (items.some(i => i.clip)) apply(items); return; }
    const myGen = ++gen;
    busy = true;
    const ac = getAC(); if (!ac) { busy = false; return; }
    let done = 0, failed = 0;
    status(`🎙️ অটোমেটিক ভয়েস তৈরি হচ্ছে… ০/${bn(items.length)}`);
    const queue = items.slice();
    const worker = async () => {
      while (queue.length) {
        if (myGen !== gen) return;
        const it = queue.shift();
        try { it.clip = await fetchClip(ac, it.text, it.voice.pitch); }
        catch (e) { failed++; }
        done++;
        if (myGen === gen) status(`🎙️ অটোমেটিক ভয়েস তৈরি হচ্ছে… ${bn(done)}/${bn(items.length)}`);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (myGen !== gen) return;
    busy = false;
    lastSig = sig;
    apply(items);
    if (failed && failed === items.length)
      status('⚠️ অটোমেটিক ভয়েস তৈরি হয়নি — ইন্টারনেট সংযোগ দেখে "আবার তৈরি করুন" চাপুন');
    else
      status(`✅ অটোমেটিক ভয়েস তৈরি (${bn(items.length - failed)}টি লাইন) — প্রিভিউ ও রেন্ডারে যাবে` + (failed ? ` · ${bn(failed)}টি হয়নি` : ''));
    if (window.csToast && !failed) csToast('🎙️ অটোমেটিক ভয়েস তৈরি ✅', true);
  }

  /* তৈরি ভয়েস প্রজেক্টে বসানো: শটের সময় ভয়েস অনুযায়ী মেলানো */
  function apply(items) {
    if (!window.App || !App.proj) return;
    narrItems = [];
    let durChanged = false;
    items.forEach(it => {
      if (!it.clip) return;
      const sh = App.proj.shots[it.si]; if (!sh) return;
      if (it.kind === 'narr') {
        sh.narrAt = 0.25; sh.narrDur = it.clip.dur;
        narrItems.push({ si: it.si, at: 0.25, dur: it.clip.dur, buffer: it.clip.buffer });
        const need = 0.25 + it.clip.dur + 0.45;
        if (sh.duration < need) { setRawDur(it.si, need); durChanged = true; }
      } else {
        const a = sh.actors[it.ai], l = a && a.lines[it.li]; if (!l) return;
        const name = 'auto:' + it.si + '-' + it.ai + '-' + it.li;
        Assets.audio[name] = it.clip;
        l.audio = name; l.dur = it.clip.dur;
        const need = l.start + it.clip.dur + 0.45;
        if (sh.duration < need) { setRawDur(it.si, need); durChanged = true; }
      }
    });
    if (durChanged && App.raw) {
      const keepT = App.T;
      loadProject(App.raw);
      /* ম্যানুয়াল দৈর্ঘ্য বসানো থাকলে ভয়েসের জন্য বাড়ানো আসল দৈর্ঘ্যটাই ম্যানুয়াল হিসেবে থাকবে */
      if (App.raw.meta && App.raw.meta.manualDuration) App.raw.meta.manualDuration = Math.round(App.proj.total * 10) / 10;
      App.T = Math.min(keepT, App.proj.total);
      /* loadProject-এর পর আবার বসানো (নতুন normalized শটে) — ক্যাশ থেকে, ফেচ নয় */
      const items2 = collect();
      items2.forEach(it => {
        const src = items.find(x => x.kind === it.kind && x.si === it.si && x.ai === it.ai && x.li === it.li);
        if (src && src.clip) it.clip = src.clip;
      });
      applyNoReload(items2);
    }
    draw(); updateUI();
    if (App.playing) startAudio(App.T);
  }
  function applyNoReload(items) {
    narrItems = [];
    items.forEach(it => {
      if (!it.clip) return;
      const sh = App.proj.shots[it.si]; if (!sh) return;
      if (it.kind === 'narr') {
        sh.narrAt = 0.25; sh.narrDur = it.clip.dur;
        narrItems.push({ si: it.si, at: 0.25, dur: it.clip.dur, buffer: it.clip.buffer });
      } else {
        const a = sh.actors[it.ai], l = a && a.lines[it.li]; if (!l) return;
        const name = 'auto:' + it.si + '-' + it.ai + '-' + it.li;
        Assets.audio[name] = it.clip;
        l.audio = name; l.dur = it.clip.dur;
      }
    });
  }
  function setRawDur(si, need) {
    if (!App.raw || !Array.isArray(App.raw.shots) || !App.raw.shots[si]) return;
    App.raw.shots[si].duration = Math.round(need * 10) / 10;
  }

  /* প্রিভিউ/রেন্ডারে বর্ণনার ভয়েস বাজানো (সংলাপ Assets পথেই যায়) */
  function scheduleNarr(T, t0, ctx, dest, srcs) {
    if (!enabled || !window.App || !App.proj) return;
    const A = App.audio, ac = ctx || A.ac; if (!ac) return;
    const out = dest || A.master, sink = srcs || A.srcs;
    narrItems.forEach(n => {
      const sh = App.proj.shots[n.si]; if (!sh) return;
      const abs = sh.start + n.at;
      if (abs + n.dur <= T) return;
      const s = ac.createBufferSource(); s.buffer = n.buffer;
      const g = ac.createGain(); g.gain.value = 1;
      s.connect(g); g.connect(out);
      try { s.start(t0 + Math.max(0, abs - T), Math.max(0, T - abs)); } catch (e) { }
      sink.push(s);
    });
  }
  const hasVoice = () => enabled && narrItems.length > 0;

  let debounce = 0;
  function onProject() {
    if (!enabled) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => build(false), 350);
  }
  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(LS, on ? '1' : '0'); } catch (e) { }
    const cb = document.getElementById('cAutoVoice'); if (cb) cb.checked = enabled;
    if (!enabled) {
      gen++; narrItems = []; lastSig = '';
      if (window.App && App.proj) App.proj.shots.forEach(sh => {
        delete sh.narrAt; delete sh.narrDur;
        sh.actors.forEach(a => (a.lines || []).forEach(l => { if (l.audio && String(l.audio).startsWith('auto:')) delete l.audio; }));
      });
      status('অটোমেটিক ভয়েস বন্ধ — নিজের ভয়েস ফাইল দিলে সেটাই চলবে');
      if (window.App && App.playing) startAudio(App.T);
    } else build(true);
  }

  function initUI() {
    const cb = document.getElementById('cAutoVoice');
    if (cb) { cb.checked = enabled; cb.onchange = () => setEnabled(cb.checked); }
    const btn = document.getElementById('bAutoVoice');
    if (btn) btn.onclick = () => { lastSig = ''; build(true); };
    if (enabled) status('🎙️ অটোমেটিক ভয়েস চালু — JSON লোড হলেই প্রতিটা লাইনের ভয়েস তৈরি হবে');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
  else initUI();

  return { build, onProject, scheduleNarr, hasVoice, setEnabled, voiceOf,
    get enabled() { return enabled; }, get busy() { return busy; } };
})();
