'use strict';
/* Cartoon Studio — UI, playback, audio, recording, library, script→JSON */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/* প্রিভিউ হালকা (Dark 2026-12-27): 854×480, ধীর ফোনে নিজে 640×360 → 480×270; রেন্ডার আগের 720p/1080p-ই */
const PV_STEPS=[854/1280,640/1280,480/1280];
const App = { raw: null, proj: null, T: 0, playing: false, S: PV_STEPS[0], pvStep: 0, lastTs: 0, recording: false, caps: {}, ttsShot: -1, spoken: new Set(), vidBlob: null,
  audio: { ac: null, master: null, dest: null, srcs: [], narr: null, bgm: null, bgmGain: null }, lib: { visible: [] } };
const canvas = $('#stage'), ctx = canvas.getContext('2d');
const LS_KEY = 'cartoon-studio-project-v1';

/* ---------------- helpers ---------------- */
const fmt = s => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
function msg(el, t, kind) { el.textContent = t; el.className = 'msg ' + (kind || ''); }
function extractJSON(str) {
  /* AI-এর পুরো উত্তর (অংশ ১ JSON + অংশ ২ অডিও স্ক্রিপ্ট) বসালেও চলবে:
     প্রথম { থেকে মিলিয়ে বন্ধ হওয়া } পর্যন্ত শুধু JSON অংশটাই নেওয়া হয় */
  str = String(str);
  const a = str.indexOf('{');
  if (a < 0) throw new Error('JSON পাওয়া যায়নি');
  let depth = 0, inStr = false, esc = false;
  for (let i = a; i < str.length; i++) {
    const c = str[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(str.slice(a, i + 1));
  }
  throw new Error('JSON পাওয়া যায়নি');
}
async function saveFile(name, blob) {
  // Android app (WebView) bridge: save into Downloads via native code
  if (window.AndroidBridge && AndroidBridge.saveFile) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = ''; const CH = 0x8000;
      for (let i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
      AndroidBridge.saveFile(name, btoa(bin), blob.type || 'application/octet-stream');
      return 'android';
    } catch (e) { }
  }
  try {
    if (window.claude && claude.use) { const d = App.caps.dl || await claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return 'saved'; } }
  } catch (e) { if (e && e.code === 'declined') return 'declined'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'anchor';
}
async function copyText(t, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e2) { }
    ta.remove();
  }
  if (ok && btn) { const o = btn.textContent; btn.textContent = '✅ কপি হয়েছে'; setTimeout(() => btn.textContent = o, 1400); }
  return ok;
}

/* ---------------- tabs ---------------- */
$$('#tabs button').forEach(b => b.onclick = () => {
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + b.dataset.tab));
  if (b.dataset.tab === 'library') initLibrary();
  if (b.dataset.tab !== 'studio' && App.playing && !App.recording) pause();
});
$$('#libNav button').forEach(b => b.onclick = () => {
  $$('#libNav button').forEach(x => x.classList.toggle('on', x === b));
  $$('.lib').forEach(t => t.classList.toggle('on', t.id === 'lib-' + b.dataset.lib));
  initLibrary(b.dataset.lib);
});

/* ---------------- project ---------------- */
function canonical(raw) {
  if (Array.isArray(raw)) raw = { shots: raw };
  if (raw && raw.project && typeof raw.project === 'object') raw = raw.project;
  return JSON.parse(JSON.stringify(raw || {}));
}
/* অটোসেভ/JSON বাক্স ডিবাউন্স: বড় প্রজেক্টে প্রতিটা এডিটে পুরো JSON লিখলে পেজ হ্যাং হয় */
let _persistT = 0;
function persistNow() {
  clearTimeout(_persistT); _persistT = 0;
  if (!App.raw) return;
  try { localStorage.setItem(LS_KEY, JSON.stringify(App.raw)); } catch (e) { }
  const jb = $('#jsonBox'); if (jb && document.activeElement !== jb) jb.value = JSON.stringify(App.raw, null, 1);
}
function schedulePersist() { clearTimeout(_persistT); _persistT = setTimeout(persistNow, 700); }
window.addEventListener('beforeunload', persistNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) { persistNow(); if (App.playing && !App.recording) pause(); } });
function loadProject(raw, opts = {}) {
  raw = canonical(raw);
  const { proj, warn } = normalizeProject(raw);
  App.raw = raw; App.proj = proj;
  setAspect(proj.meta.aspect); syncAspectUI();
  const wm = $('#wmText'); if (opts.fresh || !wm.dataset.touched) wm.value = proj.meta.watermark || ''; else proj.meta.watermark = wm.value;
  if ($('#cSubs').checked) proj.meta.subtitles = true;
  if (opts.fresh) { App.T = 0; $('#cSubs').checked = !!proj.meta.subtitles; }
  App.T = Math.min(App.T, proj.total);
  $('#projTitle').textContent = proj.meta.title ? '· ' + proj.meta.title : '';
  const dlStat = $('#dlenStat');
  if (dlStat) {
    dlStat.textContent = 'বর্তমান দৈর্ঘ্য: ' + fmt(proj.total) + (proj.meta.manualDuration ? ' (ম্যানুয়াল)' : '');
    const dm = $('#dlenMin'), ds = $('#dlenSec');
    if (dm && document.activeElement !== dm) dm.value = Math.floor(proj.total / 60);
    if (ds && document.activeElement !== ds) ds.value = Math.round(proj.total % 60);
  }
  const w = $('#warns'); w.hidden = !warn.length; w.innerHTML = ''; warn.forEach(t => { const d = document.createElement('div'); d.textContent = '⚠️ ' + t; w.appendChild(d); });
  const ol = $('#shotList');
  const shotTxt = s => `${fmt(s.start)} · ${s.duration.toFixed(1)}s · ${s.bg}` + (s.transition.type !== 'cut' ? ` → ${s.transition.type}` : '') + (s.narration ? ' · ' + s.narration.slice(0, 40) : '');
  if (ol.children.length === proj.shots.length) {
    proj.shots.forEach((s, i) => { const li = ol.children[i]; li.children[0].textContent = `শট ${s.id}`; li.children[1].textContent = shotTxt(s); li.onclick = () => seek(s.start); });
  } else {
    ol.innerHTML = '';
    const frag = document.createDocumentFragment();
    proj.shots.forEach((s, i) => {
      const li = document.createElement('li'); li.dataset.i = i;
      const b = document.createElement('b'); b.textContent = `শট ${s.id}`; const sp = document.createElement('span');
      sp.textContent = shotTxt(s);
      li.append(b, sp); li.onclick = () => seek(s.start); frag.appendChild(li);
    });
    ol.appendChild(frag);
  }
  schedulePersist();
  if (App.playing) startAudio(App.T);
  draw(); updateUI();
  if (window.onProjectLoaded) window.onProjectLoaded(opts);
  if (window.AutoVoice) AutoVoice.onProject();
  return warn;
}
function reloadProject() { if (App.raw) loadProject(App.raw); }

/* ---------------- playback ---------------- */
function setPreviewScale(step){ App.pvStep=Math.max(0,Math.min(PV_STEPS.length-1,step)); App.S=PV_STEPS[App.pvStep];
  const w=Math.round(W*App.S),h=Math.round(H*App.S); if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;} draw(); }
window.__restorePreview=()=>setPreviewScale(App.pvStep);
/* ---------- ভিডিওর সাইজ: 16:9 YouTube / 9:16 Shorts-Reels ---------- */
function syncAspectUI() {
  const port = isPortrait();
  const stage = canvas.parentElement;
  if (stage) stage.classList.toggle('portrait', port);
  const badge = $('#aspectBadge'); if (badge) badge.textContent = ASPECT;
  const b1 = $('#asp169'), b2 = $('#asp916');
  if (b1) b1.classList.toggle('on', !port);
  if (b2) b2.classList.toggle('on', port);
  const q = $('#qSel');
  if (q && q.options.length >= 2) {
    q.options[0].textContent = port ? '720p (720×1280)' : '720p (1280×720)';
    q.options[1].textContent = port ? '1080p (1080×1920)' : '1080p (1920×1080)';
  }
  const tl = $('#thumbSizeLbl');
  if (tl) tl.textContent = port ? '1080×1920 PNG — Shorts/Reels-এর জন্য' : '1280×720 PNG — YouTube-এর জন্য';
  if (!App.recording && !App.offlineRendering) setPreviewScale(App.pvStep);
}
function chooseAspect(a) {
  if (!App.proj || App.recording || App.offlineRendering) return;
  if (ASPECT === a) return;
  setAspect(a);
  App.proj.meta.aspect = a;
  if (App.raw) { App.raw.meta = App.raw.meta || {}; App.raw.meta.aspect = a; }
  syncAspectUI(); draw(); updateUI(); schedulePersist();
  if (window.csToast) csToast(a === '9:16' ? '📱 সাইজ 9:16 — Shorts/Reels (720×1280 / 1080×1920)' : '📺 সাইজ 16:9 — YouTube (1280×720 / 1920×1080)', true);
}
window.chooseAspect = chooseAspect;
{ const b1 = $('#asp169'), b2 = $('#asp916');
  if (b1) b1.onclick = () => chooseAspect('16:9');
  if (b2) b2.onclick = () => chooseAspect('9:16'); }

function draw() { if (App.proj && App.proj.shots.length) renderFrame(ctx, App.proj, App.T, App.S); }
function updateUI() {
  const p = App.proj; if (!p) return;
  $('#timeLbl').textContent = `${fmt(App.T)} / ${fmt(p.total)}`;
  if (document.activeElement !== $('#seek')) $('#seek').value = p.total ? Math.round(App.T / p.total * 1000) : 0;
  const i = shotIndexAt(p, App.T); $('#shotLbl').textContent = `শট ${p.shots[i] ? p.shots[i].id : '–'} / ${p.shots.length}`;
  if (updateUI._shot !== i) { updateUI._shot = i;
    $$('#shotList li').forEach(li => { const on = +li.dataset.i === i; if (on !== li.classList.contains('on')) { li.classList.toggle('on', on); if (on && App.playing) li.scrollIntoView({ block: 'nearest' }); } });
  }
  $('#bPlay').textContent = App.playing ? '⏸️ থামান' : '▶️ চালান';
}
function play() {
  if (!App.proj || !App.proj.shots.length) return;
  if (App.T >= App.proj.total - .05) App.T = 0;
  App.playing = true; App.lastTs = performance.now(); App.ttsShot = -1; startAudio(App.T); updateUI();
}
function pause() { App.playing = false; stopAudio(); if (window.speechSynthesis) speechSynthesis.cancel(); updateUI(); }
function seek(t) { if (!App.proj) return; App.T = clamp(t, 0, App.proj.total); App.ttsShot = -1; if (App.playing) startAudio(App.T); draw(); updateUI(); }
function tick(ts) {
  if (App.offlineRendering) { App.lastTs = ts; requestAnimationFrame(tick); return; } // অফলাইন রেন্ডার নিজেই ফ্রেম আঁকে
  if (App.playing) {
    /* অডিও ঘড়িই মাস্টার — ফ্রেম ড্রপ হলেও ডায়ালগ/মুখ/সাবটাইটেল ড্রিফট হবে না */
    if (App.audio.ac && App.audio.t0) App.T = App.audio.from + Math.max(0, App.audio.ac.currentTime - App.audio.t0) * (App.recording ? 1 : +$('#rate').value);
    else App.T += (ts - App.lastTs) / 1000 * (App.recording ? 1 : +$('#rate').value);
    const end = App.proj.total + (App.recording ? .35 : 0);
    if (App.T >= end) { if (App.recording) finishRecording(); else { App.T = App.proj.total; pause(); } }
    ttsTick();
  }
  App.lastTs = ts;
  const studioOn = $('#tab-studio').classList.contains('on');
  if (App.playing || App.recording) {
    /* প্রিভিউ ~30fps-এ আঁকা (60/90/120Hz ফোনে বাড়তি কাজ বাঁচে); রেন্ডারে আগের মতোই প্রতি ফ্রেম */
    if (App.recording || ts-(tick._drawTs||0)>=32) { tick._drawTs=ts; const _t0=performance.now(); draw(); updateUI();
      if (!App.recording) { tick._ms=(tick._ms||0)*.85+(performance.now()-_t0)*.15; tick._n=(tick._n||0)+1;
        if (tick._ms>24 && tick._n>90 && App.pvStep<PV_STEPS.length-1) { tick._n=0; tick._ms=0; setPreviewScale(App.pvStep+1); } } }
  }
  else if (studioOn && (tick._T !== App.T || tick._proj !== App.proj)) { tick._T = App.T; tick._proj = App.proj; draw(); updateUI(); }
  if (App.recording) { const pct = clamp(App.T / App.proj.total) * 100; $('#rBar').style.width = pct + '%'; $('#rStat').textContent = `রেন্ডার হচ্ছে… ${Math.round(pct)}%`; if (window.onRenderProgress) window.onRenderProgress(pct, App.T, App.proj.total); }
  requestAnimationFrame(tick);
}
$('#bPlay').onclick = () => App.playing ? pause() : play();
$('#bRestart').onclick = () => seek(0);
canvas.onclick = () => $('#bPlay').click();
$('#seek').oninput = e => { if (App.proj) seek(+e.target.value / 1000 * App.proj.total); };
$('#cSubs').onchange = e => { if (App.proj) { App.proj.meta.subtitles = e.target.checked; if (App.raw) { App.raw.meta = App.raw.meta || {}; App.raw.meta.subtitles = e.target.checked; } draw(); } };
$('#wmText').oninput = e => { e.target.dataset.touched = 1; if (App.proj) { App.proj.meta.watermark = e.target.value; if (App.raw) { App.raw.meta = App.raw.meta || {}; App.raw.meta.watermark = e.target.value; } draw(); } };
$('#bPng').onclick = () => { const c=document.createElement('canvas'); c.width=W; c.height=H; if(App.proj) renderFrame(c.getContext('2d'),App.proj,App.T,1); c.toBlob(b => saveFile('frame-' + fmt(App.T).replace(':', '_') + '.png', b), 'image/png'); }; /* প্রিভিউ হালকা হলেও PNG পুরো 1280×720 */
document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Space' && $('#tab-studio').classList.contains('on')) { e.preventDefault(); $('#bPlay').click(); } });

/* ---------------- audio ---------------- */
function getAC() {
  const A = App.audio; if (A.ac) return A.ac;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  A.ac = new AC(); A.master = A.ac.createGain(); A.master.connect(A.ac.destination);
  A.dest = A.ac.createMediaStreamDestination(); A.master.connect(A.dest); return A.ac;
}
function stopAudio() { App.audio.srcs.forEach(s => { try { s.stop(); } catch (e) { } }); App.audio.srcs = []; }
function startAudio(T) {
  const A = App.audio, ac = getAC(); if (!ac) return; if (ac.state === 'suspended') ac.resume(); stopAudio();
  const t0 = ac.currentTime + .05; A.from = T; A.t0 = t0;
  const src = (buf, when, off, gain, loop) => {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = !!loop; const g = ac.createGain(); g.gain.value = gain; s.connect(g); g.connect(A.master);
    try { s.start(t0 + Math.max(0, when), Math.max(0, off)); } catch (e) { } A.srcs.push(s); return g;
  };
  if (A.narr && T < A.narr.duration) src(A.narr, 0, T, 1);
  if (A.bgm) A.bgmGain = src(A.bgm, 0, T % A.bgm.duration, +$('#bgmVol').value / 100, true);
  Sound.schedule(T, t0);
  if (window.AutoVoice) AutoVoice.scheduleNarr(T, t0);
  App.proj.shots.forEach(sh => sh.actors.forEach(a => a.lines.forEach(l => {
    const au = l.audio && Assets.audio[l.audio]; if (!au) return;
    const abs = sh.start + l.start; if (abs + au.dur <= T) return;
    src(au.buffer, abs - T, T - abs, 1);
  })));
}
Object.entries(DIALECTS).forEach(([v, d]) => { const o = document.createElement('option'); o.value = v; o.textContent = d[0]; $('#optDialect').appendChild(o); });
$('#ambVol').oninput = e => Sound.setVolume('amb', +e.target.value / 100);
$('#musVol').oninput = e => Sound.setVolume('mus', +e.target.value / 100);
$('#rate').onchange = () => { if (App.playing && !App.recording) startAudio(App.T); };
$('#sndOn').onchange = () => { if (App.playing) startAudio(App.T); };
$('#cDepth').onchange = () => draw();
$('#bgmVol').oninput = e => { if (App.audio.bgmGain) App.audio.bgmGain.gain.value = +e.target.value / 100; };
async function decodeFile(file) { const ac = getAC(); if (!ac) throw new Error('অডিও সাপোর্ট নেই'); return await ac.decodeAudioData(await file.arrayBuffer()); }
$('#fNarr').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { App.audio.narr = await decodeFile(f); $('#nNarr').textContent = `${f.name} · ${fmt(App.audio.narr.duration)}`; } catch (er) { $('#nNarr').textContent = 'পড়া যায়নি: ' + er.message; } };
$('#fBgm').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { App.audio.bgm = await decodeFile(f); $('#nBgm').textContent = `${f.name} · ${fmt(App.audio.bgm.duration)}`; } catch (er) { $('#nBgm').textContent = 'পড়া যায়নি: ' + er.message; } };
$('#fLines').onchange = async e => {
  const names = [];
  for (const f of e.target.files) { try { const b = await decodeFile(f); Assets.audio[f.name] = { buffer: b, env: envelopeFromBuffer(b), dur: b.duration }; names.push(f.name); } catch (er) { names.push(f.name + ' (পড়া যায়নি)'); } }
  $('#nLines').textContent = Object.keys(Assets.audio).join(', '); reloadProject();
};
/* browser TTS preview (not recorded) */
function voiceFor(a) { const sp = resolveChar(a.char, App.proj.chars[a.char]); const fem = ['saree', 'kameez'].includes(sp.outfit); return { pitch: sp.age === 'kid' ? 1.6 : sp.age === 'old' ? .8 : fem ? 1.35 : .95, rate: sp.age === 'old' ? .85 : 1 }; }
function speak(t, o = {}) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'bn-BD'; const v = speechSynthesis.getVoices().find(v => /^bn/i.test(v.lang)); if (v) u.voice = v; u.pitch = o.pitch || 1; u.rate = o.rate || 1; speechSynthesis.speak(u); } catch (e) { } }
function ttsTick() {
  if (!window.speechSynthesis || !$('#cTts').checked || App.recording) return;
  if (window.AutoVoice && AutoVoice.enabled) return; /* অটো ভয়েসই বাজবে, দ্বিগুণ নয় */
  const i = shotIndexAt(App.proj, App.T), sh = App.proj.shots[i], u = App.T - sh.start;
  if (App.ttsShot !== i) { App.ttsShot = i; speechSynthesis.cancel(); App.spoken.clear(); if (sh.narration) speak(sh.narration); }
  sh.actors.forEach((a, ai) => a.lines.forEach((l, li) => { const k = i + '-' + ai + '-' + li; if (u >= l.start && u < l.start + .5 && !App.spoken.has(k) && !l.audio) { App.spoken.add(k); speak(l.text, voiceFor(a)); } }));
}

/* ---------------- recording ---------------- */
function pickMime() {
  const c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
async function startRecording() {
  if (App.recording || !App.proj || !App.proj.shots.length) return;
  /* প্রথম পছন্দ: অফলাইন ফ্রেম-বাই-ফ্রেম রেন্ডার — ধীর ফোনেও অডিও/সাবটাইটেল/ভিডিও সিঙ্ক ভাঙে না */
  if (window.OfflineRender && OfflineRender.supported()) {
    try { if (await OfflineRender.start()) return; } catch (e) { console.error(e); }
  }
  startRecordingLegacy();
}
/* ফলব্যাক: আগের রিয়েল-টাইম রেকর্ডিং (WebCodecs নেই এমন ব্রাউজার/WebView) */
async function startRecordingLegacy() {
  if (!window.MediaRecorder || !canvas.captureStream) { $('#rStat').textContent = 'এই ব্রাউজার/অ্যাপে ভিডিও রেন্ডার সাপোর্ট নেই — ওয়েবসাইট Chrome/Edge-এ খুলে রেন্ডার করুন'; return; }
  pause(); App.S = +$('#qSel').value; canvas.width = Math.round(W * App.S); canvas.height = Math.round(H * App.S); App.T = 0; draw();
  const stream = canvas.captureStream(App.proj.meta.fps || 30);
  const hasAudio = Sound.enabled() || App.audio.narr || App.audio.bgm || (window.AutoVoice && AutoVoice.hasVoice()) || App.proj.shots.some(s => s.actors.some(a => a.lines.some(l => l.audio && Assets.audio[l.audio])));
  if (hasAudio && getAC()) App.audio.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
  const mime = pickMime(), chunks = [];
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: App.S > 1 ? 12e6 : 8e6 }); }
  catch (e) {
    try { rec = new MediaRecorder(stream); }
    catch (e2) {
      window.__restorePreview(); draw();
      $('#rStat').textContent = 'রেন্ডার শুরু করা গেল না — ওয়েবসাইট Chrome/Edge-এ খুলে চেষ্টা করুন';
      return;
    }
  }
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    if (App.renderCancelled) {
      App.renderCancelled = false; App.recording = false; window.__restorePreview();
      $('#bRender').disabled = false; $('#rStat').textContent = 'রেন্ডার বাতিল করা হয়েছে'; $('#rBar').style.width = '0%';
      draw(); updateUI(); if (window.onRenderCancelled) window.onRenderCancelled(); return;
    }
    const type = rec.mimeType || mime || 'video/webm'; const blob = new Blob(chunks, { type }); App.vidBlob = blob; App.vidExt = /mp4/.test(type) ? 'mp4' : 'webm'; App.vidRes = Math.round(W * App.S) + '×' + Math.round(H * App.S);
    const v = $('#rVideo'); if (v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(blob); $('#rOut').hidden = false;
    $('#rInfo').textContent = `${App.vidExt.toUpperCase()} · ${(blob.size / 1048576).toFixed(1)} MB · ${Math.round(W * App.S)}×${Math.round(H * App.S)}`;
    $('#rStat').textContent = 'শেষ ✅'; $('#rBar').style.width = '100%';
    App.recording = false; window.__restorePreview(); $('#bRender').disabled = false; draw(); updateUI(); if (window.onRenderDone) window.onRenderDone(App.vidBlob, App.vidExt); autoSaveRenderedVideo();
  };
  App.rec = rec; App.recording = true; App.renderCancelled = false; $('#bRender').disabled = true; $('#rOut').hidden = true; $('#rBar').style.width = '0%';
  if (window.onRenderStart) window.onRenderStart(App.proj.total, '⚠️ এই ব্রাউজারে নতুন ফ্রেম-বাই-ফ্রেম রেন্ডার নেই, পুরোনো রিয়েল-টাইম পদ্ধতিতে হচ্ছে — ধীর ফোনে অডিও/ভিডিও আগপিছ হতে পারে। সিঙ্ক ঠিক রাখতে Chrome ব্রাউজারে ওয়েবসাইট খুলে রেন্ডার করুন, বা 720p বেছে নিন। ট্যাব সামনে রাখুন।');
  rec.start(500); play();
}
function finishRecording() { pause(); try { App.rec.stop(); } catch (e) { } }
function cancelRecording() {
  if (!App.recording) return;
  if (App.offlineRendering && window.OfflineRender) { OfflineRender.cancel(); return; }
  App.renderCancelled = true; pause(); try { App.rec.stop(); } catch (e) { }
}
window.cancelRecording = cancelRecording;
$('#bRender').onclick = startRecording;
function videoFileName() { return (((App.proj && App.proj.meta.title) || 'cartoon').replace(/[^\p{L}\p{N} ._-]/gu, '') || 'cartoon') + '.' + (App.vidExt || 'mp4'); }
$('#bSaveVid').onclick = async () => { if (!App.vidBlob) return; const r = await saveFile(videoFileName(), App.vidBlob); $('#rInfo').textContent += r === 'declined' ? ' · সেভ বাতিল' : ''; };
/* রেন্ডার শেষ হলেই অটোমেটিক ডাউনলোড/সেভ (Dark-এর নির্দেশ 2026-12-26)।
   একই ভিডিওতে একবারই চলবে; ব্যর্থ/বাতিল হলে ম্যানুয়াল বাটন দিয়ে আবার নামানো যাবে। */
let autoSavedBlob = null;
async function autoSaveRenderedVideo() {
  if (!App.vidBlob || autoSavedBlob === App.vidBlob) return;
  autoSavedBlob = App.vidBlob;
  addRenderHistory(); /* হিস্টোরিতে রাখা — ব্যর্থ হলেও অটো-ডাউনলোড আটকাবে না */
  const stat = $('#rStat');
  try {
    const r = await saveFile(videoFileName(), App.vidBlob);
    if (r === 'declined') {
      autoSavedBlob = null;
      stat.textContent = 'শেষ ✅ অটো-ডাউনলোড বাতিল হয়েছে — ডাউনলোড বাটনে চাপ দিন';
      if (window.onAutoSaveResult) window.onAutoSaveResult(false);
    } else if (r === 'android' || r === 'saved') {
      stat.textContent = 'শেষ ✅ ডাউনলোড হয়ে গেছে (Downloads-এ সেভ হয়েছে)';
      if (window.onAutoSaveResult) window.onAutoSaveResult(true);
    } else {
      /* anchor ডাউনলোড: ব্রাউজার আটকেছে কিনা জানা যায় না, তাই দুটোই জানানো হয় */
      stat.textContent = 'শেষ ✅ ডাউনলোড শুরু হয়েছে — না নামলে ডাউনলোড বাটনে চাপ দিন';
      if (window.onAutoSaveResult) window.onAutoSaveResult(true);
    }
  } catch (e) {
    autoSavedBlob = null;
    stat.textContent = 'শেষ ✅ অটো-ডাউনলোড হয়নি — ডাউনলোড বাটনে চাপ দিন';
    if (window.onAutoSaveResult) window.onAutoSaveResult(false);
  }
}
window.autoSaveRenderedVideo = autoSaveRenderedVideo;

/* ---------------- render history (IndexedDB, শেষ ১০টা) ---------------- */
const HIST_MAX = 10;
let histBlob = null;
function histDB() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB নেই'));
    const rq = indexedDB.open('cartoon-studio', 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore('videos', { keyPath: 'id' }); };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
function histTx(mode, fn) {
  return histDB().then(db => new Promise((res, rej) => {
    const tx = db.transaction('videos', mode), store = tx.objectStore('videos');
    let out; try { out = fn(store); } catch (e) { return rej(e); }
    tx.oncomplete = () => { db.close(); res(out && out._v); };
    tx.onerror = () => { db.close(); rej(tx.error); };
    tx.onabort = () => { db.close(); rej(tx.error || new Error('বাতিল')); };
    if (out && out.addEventListener) out.addEventListener('success', () => { out._v = out.result; });
  }));
}
const histAll = () => histTx('readonly', s => s.getAll()).then(a => (a || []).sort((x, y) => y.ts - x.ts));
function histThumb() {
  try {
    const c = document.createElement('canvas');
    if (isPortrait()) { c.width = 180; c.height = 320; } else { c.width = 320; c.height = 180; }
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .72);
  } catch (e) { return ''; }
}
async function addRenderHistory() {
  if (!App.vidBlob || histBlob === App.vidBlob) return;
  histBlob = App.vidBlob;
  let totalMade = 0;
  try { totalMade = (+localStorage.getItem('cs-render-count') || 0) + 1; localStorage.setItem('cs-render-count', totalMade); } catch (e) { }
  const entry = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    ts: Date.now(),
    title: (App.proj && App.proj.meta.title) || 'কার্টুন ভিডিও',
    name: videoFileName(),
    duration: App.proj ? App.proj.total : 0,
    res: App.vidRes || '',
    aspect: ASPECT,
    size: App.vidBlob.size,
    ext: App.vidExt || 'mp4',
    thumb: histThumb(),
    blob: App.vidBlob
  };
  try {
    await histTx('readwrite', s => s.put(entry));
    const all = await histAll();
    for (const old of all.slice(HIST_MAX)) await histTx('readwrite', s => s.delete(old.id));
    renderHistory();
  } catch (e) {
    const el = $('#histStat');
    if (el) el.textContent = '⚠️ হিস্টোরিতে রাখা যায়নি (স্টোরেজ ভরা থাকতে পারে) — ডাউনলোড করা ফাইলটাই রাখুন';
    renderHistory();
  }
}
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function renderHistory() {
  const list = $('#histList'); if (!list) return;
  let all = [];
  try { all = await histAll(); } catch (e) { }
  let totalMade = 0;
  try { totalMade = +localStorage.getItem('cs-render-count') || 0; } catch (e) { }
  const cnt = $('#histCount');
  if (cnt) cnt.textContent = `মোট বানানো ${totalMade}টি · হিস্টোরিতে ${all.length}টি`;
  const clearBtn = $('#histClear'); if (clearBtn) clearBtn.disabled = !all.length;
  if (!all.length) { list.innerHTML = '<div class="hist-empty">এখনো কোনো ভিডিও রেন্ডার হয়নি — রেন্ডার শেষ হলে ভিডিও এখানে থাকবে, চাইলে আবার ডাউনলোড করতে পারবেন।</div>'; return; }
  list.innerHTML = '';
  all.forEach(en => {
    const d = document.createElement('div'); d.className = 'hist-item';
    const when = new Date(en.ts).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    d.innerHTML = `${en.thumb ? `<img alt="" src="${en.thumb}">` : ''}
      <div class="hist-meta"><b>${escHtml(en.title)}</b>
      <span>${when} · ${fmt(en.duration || 0)} · ${escHtml(en.aspect || (String(en.res || '').split('×')[0] > String(en.res || '').split('×')[1] ? '16:9' : '9:16'))} · ${escHtml(en.res || '')} · ${(en.size / 1048576).toFixed(1)} MB · ${escHtml((en.ext || 'mp4').toUpperCase())}</span></div>
      <div class="hist-btns"><button class="primary" data-act="dl">📥 আবার ডাউনলোড</button><button class="danger" data-act="del">❌ মুছে ফেলুন</button></div>`;
    d.querySelector('[data-act="dl"]').onclick = async () => {
      const r = await saveFile(en.name || ('cartoon.' + (en.ext || 'mp4')), en.blob);
      if (window.csToast) csToast(r === 'declined' ? 'সেভ বাতিল হয়েছে' : 'ভিডিও ডাউনলোড হচ্ছে ✅', r !== 'declined');
    };
    d.querySelector('[data-act="del"]').onclick = async () => {
      if (!confirm('এই ভিডিওটা হিস্টোরি থেকে মুছে ফেলবেন?')) return;
      try { await histTx('readwrite', s => s.delete(en.id)); } catch (e) { }
      renderHistory();
    };
    list.appendChild(d);
  });
}
window.renderHistory = renderHistory;
function histInit() {
  renderHistory();
  const cb = $('#histClear');
  if (cb) cb.onclick = async () => {
    if (!confirm('হিস্টোরির সব ভিডিও মুছে ফেলবেন? ডাউনলোড করা ফাইলগুলো থাকবে।')) return;
    try { await histTx('readwrite', s => s.clear()); } catch (e) { }
    renderHistory();
  };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', histInit); else histInit();
document.addEventListener('visibilitychange', () => { if (document.hidden && App.recording && !App.offlineRendering) $('#rStat').textContent = '⚠️ ট্যাব লুকানো — রেন্ডার ধীর/ভুল হতে পারে, ট্যাবে ফিরুন'; });

/* ---------------- library ---------------- */
const libState = { done: {}, sel: 'ami_adult', over: {}, anim: [] };
function initLibrary(which) {
  const cur = which || ($$('#libNav button.on')[0] || {}).dataset?.lib || 'chars';
  if (!libState.done[cur]) { libState.done[cur] = true; ({ chars: buildChars, bgs: buildBgs, els: buildEls, acts: buildActs })[cur](); }
  filterLib();
}
function mkCard(parent, canvasW, canvasH, name, code, desc, extra) {
  const c = document.createElement('div'); c.className = 'card';
  const cv = document.createElement('canvas'); cv.width = canvasW; cv.height = canvasH; c.appendChild(cv);
  if (name) { const n = document.createElement('div'); n.className = 'nm'; n.textContent = name; c.appendChild(n); }
  if (code) { const k = document.createElement('code'); k.textContent = code; c.appendChild(k); }
  if (desc) { const d = document.createElement('div'); d.className = 'ds'; d.textContent = desc; c.appendChild(d); }
  if (extra) { const p = document.createElement('pre'); p.textContent = extra; c.appendChild(p); }
  parent.appendChild(c); return { card: c, cv, g: cv.getContext('2d') };
}
function chunked(items, fn, done) {
  let i = 0;
  const step = () => { const end = Math.min(items.length, i + 14); for (; i < end; i++) fn(items[i]); if (i < items.length) requestAnimationFrame(step); else if (done) done(); };
  step();
}
function buildChars() {
  const grid = $('#charGrid'); if (grid.children.length) return;
  chunked(Object.entries(CHAR_PRESETS), ([id, sp]) => {
    const { card, g } = mkCard(grid, 300, 380, sp.label, id);
    const grad = g.createLinearGradient(0, 0, 0, 380); grad.addColorStop(0, '#cfeaf0'); grad.addColorStop(1, '#e8dcc0'); g.fillStyle = grad; g.fillRect(0, 0, 300, 380);
    drawCharacter(g, sp, { x: 150, y: 362, scale: .68 * Math.min(1.2, sp.scale * 1.2), t: 1, expr: 'neutral', blink: 1, mouth: 0, look: 'front', headRot: 0, pose: GESTURES.idle.f(1) });
    card.onclick = () => { libState.sel = id; libState.over = {}; $$('#charGrid .card').forEach(x => x.classList.toggle('on', x === card)); syncCharForm(); };
    if (id === libState.sel) card.classList.add('on');
  }, () => {
  $('#ceExpr').innerHTML = EXPRESSIONS.map(e => `<option value="${e}">${EXPR_DESC[e]} (${e})</option>`).join('');
  $('#ceGest').innerHTML = Object.entries(GESTURES).map(([id, g]) => `<option value="${id}">${id} — ${g.desc}</option>`).join('');
  $('#ceGest').value = 'auto' in GESTURES ? 'auto' : 'talk'; if (!$('#ceGest').value) $('#ceGest').value = 'talk';
  $('#ceSkin').innerHTML = Object.keys(SKINS).map(k => `<option value="${k}">${k}</option>`).join('');
  ['ceExpr', 'ceGest', 'ceTalk', 'ceSkin', 'ceTop', 'ceBottom', 'ceHair', 'ceBeard', 'ceHead', 'ceGlass'].forEach(id => $('#' + id).oninput = readCharForm);
  $('#ceCopy').onclick = e => copyText($('#ceJson').value, e.target);
  syncCharForm(); startLibLoop(); filterLib();
  });
}
function curSpec() { return Object.assign({}, CHAR_PRESETS[libState.sel], libState.over); }
function syncCharForm() {
  const sp = curSpec(); $('#ceTitle').textContent = sp.label + ' · ' + libState.sel;
  $('#ceSkin').value = SKINS[sp.skin] ? sp.skin : 'tan'; $('#ceTop').value = toHex(sp.top); $('#ceBottom').value = toHex(sp.bottomColor || '#333333'); $('#ceHair').value = toHex(sp.hairColor);
  $('#ceBeard').value = sp.beard || ''; $('#ceHead').value = sp.headwear || ''; $('#ceGlass').checked = !!sp.glasses; writeCharJson();
}
function toHex(c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888'; }
function readCharForm() {
  const base = CHAR_PRESETS[libState.sel], o = {};
  const set = (k, v) => { if (v !== (base[k] || '') && !(k === 'glasses' && !v && !base.glasses)) o[k] = v; };
  set('skin', $('#ceSkin').value); set('top', $('#ceTop').value); set('bottomColor', $('#ceBottom').value); set('hairColor', $('#ceHair').value);
  set('beard', $('#ceBeard').value); set('headwear', $('#ceHead').value); set('glasses', $('#ceGlass').checked);
  Object.keys(o).forEach(k => { if (o[k] === '' || o[k] === base[k]) delete o[k]; }); if ($('#ceBeard').value === '' && base.beard) o.beard = ''; if ($('#ceHead').value === '' && base.headwear) o.headwear = 'none';
  libState.over = o; writeCharJson();
}
function writeCharJson() {
  const keys = Object.keys(libState.over); const body = keys.length ? Object.assign({ preset: libState.sel }, libState.over) : libState.sel;
  $('#ceJson').value = `"characters": { "${libState.sel.split('_')[0]}": ${JSON.stringify(body)} }`;
}
function buildBgs() {
  const grid = $('#bgGrid'); if (grid.children.length) return;
  chunked(Object.entries(BACKGROUNDS), ([id, b]) => {
    const { g, cv } = mkCard(grid, 480, 270, b.label, id, 'grade: ' + b.grade);
    const B = getBG(id); g.drawImage(B.bg, 0, 0, 480, 270); if (B.fg) g.drawImage(B.fg, 0, 0, 480, 270);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); applyGrade(g, b.grade, 480, 270, scratchFor(480, 270)); g.restore();
  });
}
const UI_CAT = 'ui';
function buildEls() {
  const grid = $('#elGrid'); if (grid.children.length) return;
  chunked(Object.entries(ELEMENTS), ([id, e]) => {
    const { card, g } = mkCard(grid, 320, 180, e.label, id);
    card.dataset.cat = e.cat || UI_CAT;
    const b = document.createElement('button'); b.textContent = '➕ শটে যোগ করুন'; b.onclick = () => window.addElementToShot && window.addElementToShot(id, b); card.appendChild(b);
    libState.anim.push({ kind: 'el', g, id, e, el: Object.assign({}, e.example, { at: 0.1 }) });
  });
  const cats = $('#elCats');
  [['all', 'সব'], [UI_CAT, 'লেখা ও UI']].concat(Object.entries(PROP_CATS)).forEach(([k, label], i) => {
    const b = document.createElement('button'); b.textContent = label; b.dataset.cat = k; if (!i) b.className = 'on';
    b.onclick = () => { $$('#elCats button').forEach(x => x.classList.toggle('on', x === b)); filterLib(); }; cats.appendChild(b);
  });
  startLibLoop();
}
const LIB_TOTALS = () => ({ chars: Object.keys(CHAR_PRESETS).length, bgs: Object.keys(BACKGROUNDS).length,
  els: Object.keys(ELEMENTS).length, acts: Object.keys(GESTURES).length + EXPRESSIONS.length });
function filterLib() {
  const q = $('#libSearch').value.trim().toLowerCase(), cur = $$('#libNav button.on')[0].dataset.lib;
  const cat = ($$('#elCats button.on')[0] || {}).dataset?.cat || 'all';
  let n = 0;
  $$('#lib-' + cur + ' .card').forEach(c => { const ok = (!q || c.textContent.toLowerCase().includes(q)) && (cur !== 'els' || cat === 'all' || c.dataset.cat === cat); c.hidden = !ok; if (ok) n++; });
  /* কার্ড আঁকা শেষ হওয়ার আগেই সঠিক মোট সংখ্যা */
  const built = $$('#lib-' + cur + ' .card').length;
  $('#libCount').textContent = (!q && (cur !== 'els' || cat === 'all') ? LIB_TOTALS()[cur] : n) + 'টি';
  let empty = $('#libEmpty');
  if (!empty) { empty = document.createElement('p'); empty.id = 'libEmpty'; empty.className = 'hint lib-empty';
    empty.textContent = '🔍 পাওয়া যায়নি — অন্য নামে খুঁজুন'; $('#libSearch').closest('.libbar').after(empty); }
  empty.hidden = !(built && n === 0);
}
$('#libSearch').oninput = filterLib;
function buildActs() {
  const gg = $('#gestGrid'); if (gg.children.length) return;
  Object.entries(GESTURES).forEach(([id, gd]) => {
    const { g } = mkCard(gg, 200, 250, id, null, gd.desc);
    libState.anim.push({ kind: 'gest', g, id });
  });
  const eg = $('#exprGrid');
  EXPRESSIONS.forEach(ex => { const { g } = mkCard(eg, 200, 200, EXPR_DESC[ex], ex); libState.anim.push({ kind: 'expr', g, id: ex }); });
  const tl = $('#trList'); tl.innerHTML = '';
  Object.entries(TRANSITIONS).forEach(([k, v]) => { const d = document.createElement('div'); d.innerHTML = '<code></code> '; d.firstChild.textContent = k; d.append(v); tl.appendChild(d); });
  GRADES.forEach(k => { const d = document.createElement('div'); d.innerHTML = '<code></code> '; d.firstChild.textContent = 'grade: ' + k; d.append({ none: 'কোনো রঙ-পরিবর্তন নয়', night: 'রাতের নীল', sunset: 'সন্ধ্যার কমলা', sepia: 'সেপিয়া (স্মৃতি)', roomnight: 'ঘরের রাত', cool: 'অফিসের ঠান্ডা নীল' }[k]); tl.appendChild(d); });
  startLibLoop();
}
let libLoopOn = false;
function startLibLoop() { if (libLoopOn) return; libLoopOn = true; requestAnimationFrame(libFrame); }
function visible(cv) { const r = cv.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }
function libFrame(ts) {
  requestAnimationFrame(libFrame);
  if (document.hidden) return; if (!$('#tab-library').classList.contains('on') && !document.querySelector('.desk-left-body #elGrid')) return;
  if (ts - (libFrame._last || 0) < 50) return; libFrame._last = ts;
  const t = ts / 1000;
  // character customizer preview
  if ($('#lib-chars').classList.contains('on') && libState.done.chars) {
    const cv = $('#cePrev'), g = cv.getContext('2d'), sp = curSpec(); g.clearRect(0, 0, cv.width, cv.height);
    const talk = $('#ceTalk').checked, expr = $('#ceExpr').value, gest = $('#ceGest').value;
    const line = { text: 'আআআআআআআআ', dur: 1e9 }, amp = talk ? lineAmp(line, t % 1e5) : 0, mouth = talk ? mouthFrom(lineAmp(line, t % 1e5), t) : 0;
    let pose = gest === 'talk' || gest === 'idle' ? GESTURES.idle.f(t) : GESTURES[gest].f(t);
    if (gest === 'talk') { const k = Math.floor(t / 1.7), f = t / 1.7 - k, lst = AUTO_GESTURES[expr] || AUTO_GESTURES.neutral; const gn = lst[Math.floor(hash01(k * 5) * lst.length)]; const w = clamp(Math.min(f / .18, (1 - f) / .18)); const base = GESTURES.idle.f(t); base.R.a += amp * 22; base.R.e += amp * 14; pose = talk ? poseBlend(base, GESTURES[gn].f(t), w) : base; }
    const sc = Math.min(.95, sp.scale * .92);
    drawCharacter(g, sp, { x: 180, y: 435, scale: sc, t, expr, blink: (t % 3.6) < .14 ? .1 : 1, mouth, look: 'front', headRot: Math.sin(t * (talk ? 3.4 : .9)) * 2 + amp * 3, lean: Math.sin(t * 2) * 1.2, browBoost: amp, pose });
  }
  libState.anim.forEach(a => {
    if (a.kind === 'expr' && a._done) return;
    if (!visible(a.g.canvas)) return;
    if (a.kind === 'expr') a._done = true; const g = a.g, cw = g.canvas.width, chh = g.canvas.height;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, chh);
    if (a.kind === 'el') {
      if (a.e.prop) {
        const gr = g.createLinearGradient(0, 0, 0, chh); gr.addColorStop(0, '#d6ebf2'); gr.addColorStop(.8, '#eef3e6'); gr.addColorStop(.8, '#cdb58a'); gr.addColorStop(1, '#b99a6a'); g.fillStyle = gr; g.fillRect(0, 0, cw, chh);
        const s = Math.min(cw * .86 / a.e.w, chh * .76 / a.e.h); g.translate(cw / 2, chh * .86); g.scale(s, s); drawProp(g, a.id, a.el, t, 0, false);
      } else {
        const k = cw / 1280; g.scale(k, k); g.drawImage(getBG('village_day').bg, 0, 0);
        /* এলিমেন্ট আঁকা প্রজেক্টের W/H ধরে — প্রিভিউতে 1280×720 ধরে আঁকতে সাময়িক বদল */
        const _pa = ASPECT; setAspect('16:9');
        const dur = a.el.dur || a.e.dur, u = t % (dur + .9);
        drawElement(g, Object.assign({}, a.el, { anchor: undefined }), u, { anchors: {}, chars: {} });
        setAspect(_pa);
      }
    } else if (a.kind === 'gest') {
      const gr = g.createLinearGradient(0, 0, 0, chh); gr.addColorStop(0, '#cfeaf0'); gr.addColorStop(1, '#e8dcc0'); g.fillStyle = gr; g.fillRect(0, 0, cw, chh);
      const sp = CHAR_PRESETS.ami_adult, rt = a.id === 'slap' ? t % 1.2 : t;
      drawCharacter(g, sp, { x: 100, y: 240, scale: .62, t, expr: a.id === 'point' || a.id === 'fist_up' ? 'angry' : 'neutral', blink: 1, mouth: 0, look: 'front', headRot: 0, pose: GESTURES[a.id].f(rt), walk: t * 9, walking: a.id === 'walk' });
    } else if (a.kind === 'expr') {
      g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, cw, chh);
      const talk = a.id !== 'neutral' && a.id !== 'cry' ? 0 : 0;
      drawPortrait(g, CHAR_PRESETS.ami_adult, cw / 2, chh / 2, 80, a.id);
    }
    g.restore();
  });
}

/* ---------------- script → JSON ---------------- */
function catalogText() {
  const L = [];
  L.push('### ক্যারেক্টার প্রিসেট (characters এ "id": "preset_id" লিখবে)');
  Object.entries(CHAR_PRESETS).forEach(([id, p]) => L.push(`- ${id}: ${p.label}`));
  L.push('### ব্যাকগ্রাউন্ড (bg)'); Object.entries(BACKGROUNDS).forEach(([id, b]) => L.push(`- ${id}: ${b.label}`));
  L.push('### লেখা/UI এলিমেন্ট (example দেখে ফিল্ড মিলিয়ে লিখবে)'); Object.entries(ELEMENTS).filter(([, e]) => !e.prop).forEach(([id, e]) => L.push(`- ${id}: ${e.label} — ${JSON.stringify(e.example)}`));
  L.push('### অবজেক্ট (elements এ {"type":"id","pos":[x,y],"size":1,"flip":false,"front":false,"at":0,"dur":4}; pos হলো অবজেক্টের নিচের-মাঝের বিন্দু; চলাতে "move":{"to":[x,y],"dur":3}; cycle/rickshaw/van/motorbike এ "rider":"<char id>"; signboard/blackboard/slate এ "text")');
  Object.entries(PROP_CATS).forEach(([k, label]) => L.push(`- ${label}: ` + Object.entries(ELEMENTS).filter(([, e]) => e.prop && e.cat === k).map(([id, e]) => `${id}(${e.label})`).join(', ')));
  L.push('### gesture'); L.push(Object.entries(GESTURES).map(([id, g]) => `${id} (${g.desc})`).join('; '));
  L.push('### expression'); L.push(EXPRESSIONS.map(e => `${e} (${EXPR_DESC[e]})`).join('; '));
  if (typeof ACTIONS !== 'undefined') { L.push('### action (পুরো শরীরের অভিনয়; actor এ "action" ও "actionAt": সেকেন্ড)'); L.push(Object.entries(ACTIONS).map(([k, v]) => `${k} (${v})`).join('; ')); }
  L.push('### transition'); L.push(Object.entries(TRANSITIONS).map(([k, v]) => `${k} (${v})`).join('; '));
  return L.join('\n');
}
function buildPrompt(withAudio = true) {
  const story = $('#story').value.trim(), len = $('#optLen').value, wm = $('#optWm').value.trim(), dlg = $('#optDlg').checked, nar = $('#optNarr').checked;
  const mins = { '২ মিনিট': 2, '৩ মিনিট': 3, '৪ মিনিট': 4, '৫ মিনিট': 5 }[len] || 3, lines = Math.round(mins * 60 / 4.5);
  /* উদাহরণ শটও এক লাইন = এক শট নিয়ম মেনে: সংলাপ থাকলে narration বাদ, প্রতি actor-এ সর্বোচ্চ এক লাইন */
  const exShots = JSON.parse(JSON.stringify(SAMPLE_PROJECT.shots.slice(1, 3))).map(sh => {
    let hasLine = false;
    (sh.actors || []).forEach(a => { if (a.lines && a.lines.length) { a.lines = a.lines.slice(0, 1); hasLine = true; } });
    if (hasLine) delete sh.narration;
    return sh;
  });
  const ex = { meta: SAMPLE_PROJECT.meta, characters: { ami: 'ami_adult', amma: 'amma_old' }, shots: exShots };
  const asp = ASPECT, portrait = asp === '9:16';
  const outRule = withAudio
    ? 'উত্তর ঠিক দুই অংশে দেবে — প্রথমে "=== অংশ ১: JSON ===" লিখে তার নিচে একটিই বৈধ JSON অবজেক্ট, তারপর "=== অংশ ২: অডিও স্ক্রিপ্ট ===" লিখে তার নিচে ভয়েসওভারের অডিও স্ক্রিপ্ট। JSON অংশে কোনো ব্যাখ্যা, মার্কডাউন, কোড-ফেন্স বা মন্তব্য থাকবে না — যাতে JSON অংশটা হুবহু কপি করে স্টুডিওতে বসানো যায়। দুই অংশের বাইরে আর কোনো লেখা নয়। সব বাংলা লেখা নির্ভুল বানানে হবে।'
    : 'শুধু একটিই বৈধ JSON অবজেক্ট দেবে। কোনো ব্যাখ্যা, মার্কডাউন, কোড-ফেন্স বা মন্তব্য থাকবে না। সব বাংলা লেখা নির্ভুল বানানে হবে।';
  const audioBlock = withAudio ? `
## অংশ ২: অডিও স্ক্রিপ্ট (ভয়েসওভার বানানোর জন্য)
JSON শেষ হওয়ার পর "=== অংশ ২: অডিও স্ক্রিপ্ট ===" লিখে নিচের নিয়মে অডিও স্ক্রিপ্ট দেবে:
- প্রতিটা শটের জন্য ঠিক একটা করে লাইন-এন্ট্রি, শটের ক্রম ও নম্বর হুবহু মিলবে (শট ১ = লাইন ১, শট ২ = লাইন ২, এভাবে শেষ পর্যন্ত)। কোনো লাইন বাদ, যোগ বা ক্রম বদল হবে না।
- বক্তা: বর্ণনার শটে "বর্ণনাকারী", সংলাপের শটে ওই চরিত্রের নাম (গল্পে যে নামে আছে সেই নাম)।
- বলার লেখা JSON-এর "narration" বা সংলাপের "text" থেকে হুবহু নেবে — একটা শব্দ/অক্ষরও বদলাবে না, নতুন কথা যোগ করবে না।
- কণ্ঠের ধরন: পুরুষ / মহিলা / শিশু / বৃদ্ধ / বৃদ্ধা — সঙ্গে বয়সের ভাব (যেমন: প্রাপ্তবয়স্ক পুরুষ, তরুণী, ৮ বছরের শিশু, বয়স্ক মহিলা)। একই চরিত্রের কণ্ঠ সব লাইনে একই থাকবে; বর্ণনাকারীর কণ্ঠও পুরোটা একই।
- আবেগ/বলার ভঙ্গি: শটের expression ও ঘটনা অনুযায়ী (যেমন: রাগী ও জোরে, কাঁদো কাঁদো ধীরে, আনন্দে হেসে, ভয়ে ফিসফিস করে, গম্ভীর, স্বাভাবিক)।
- বিরতি: লাইন শুরুর আগে ও শেষের পর কত সেকেন্ড বিরতি (০.৩–১.০ সেকেন্ড; দৃশ্য/সময় বদলালে একটু বেশি)।
- প্রতিটা এন্ট্রি ঠিক এই ফরম্যাটে, বলার লেখা আলাদা লাইনে উদ্ধৃতির ভেতরে:
লাইন ১ | বক্তা: বর্ণনাকারী | কণ্ঠ: প্রাপ্তবয়স্ক পুরুষ | আবেগ: গম্ভীর, ধীর | বিরতি: আগে ০.৫ সেকেন্ড, পরে ০.৫ সেকেন্ড
"বলার লেখা হুবহু এখানে"
- সব লাইন শেষে "কণ্ঠের তালিকা:" লিখে প্রতিটা চরিত্র ও বর্ণনাকারীর কণ্ঠের ধরন এক লাইনে করে সংক্ষেপে দেবে, যাতে ভয়েস বানানোর সময় প্রতিটা চরিত্রের কণ্ঠ ঠিক রাখা যায়।
- অডিও স্ক্রিপ্টের অংশে JSON-এর মতো কোঁকড়া বন্ধনী চিহ্ন ব্যবহার করবে না।
` : '';
  return `তুমি একজন অভিজ্ঞ বাংলা কার্টুন-ভিডিও ডিরেক্টর। নিচের গল্প থেকে "Cartoon Studio Bangla" নামের ওয়েবসাইটের জন্য একটি JSON প্রজেক্ট ফাইল বানাও।
${outRule}

## ভিডিওর স্টাইল
${portrait ? '৯:১৬ লম্বা (Shorts/Reels) 2.5D বাংলাদেশি কার্টুন স্টোরি ভিডিও' : '১৬:৯ 2.5D বাংলাদেশি কার্টুন স্টোরি ভিডিও'}, প্রায় ${len}। meta.aspect = "${asp}" অবশ্যই দেবে।
${portrait ? 'লম্বা পর্দার জন্য শট সাজানো: চরিত্র মাঝখানে ঘেঁষা (x ০.৩–০.৭), এক শটে সর্বোচ্চ ২ জন চরিত্র, medium/closeup শট বেশি, wide কম; সাবটাইটেল নিচের নিরাপদ জায়গায় নিজে বসবে।\n' : ''} মোট প্রায় ${lines}টি লাইন লিখবে (বর্ণনা + সংলাপ মিলিয়ে), আর প্রতিটা লাইনের জন্য আলাদা একটি করে শট/সিন হবে — অর্থাৎ শট সংখ্যা = মোট লাইন সংখ্যা (প্রায় ${lines}টি শট)। প্রতিটা শটের দৈর্ঘ্য ওই লাইনের শব্দ অনুযায়ী আনুমানিক ৩–৬ সেকেন্ড রাখবে, যাতে মোট দৈর্ঘ্য প্রায় ${len} হয়।
কাঠামো: হুক (গল্পের নাটকীয় মুহূর্ত দিয়ে শুরু) → "X বছর আগে" ফ্ল্যাশব্যাক (glitch_rewind ট্রানজিশন + pill লেবেল) → চরিত্র/সম্পর্ক ইনফোগ্রাফিক (familytree/calendar) → ঘটনা বাড়তে থাকা (ছোট ছোট সংকেত: pill ও keyword) → সময়-লাফ (glitch_ff + "X বছর পর" pill) → স্মৃতি (paddy_field/সেপিয়া) → বর্তমানে ইমোশনাল সমাপ্তি।
${wm ? `ওয়াটারমার্ক: meta.watermark = "${wm}"।\n` : ''}
## সবচেয়ে গুরুত্বপূর্ণ নিয়ম: প্রতিটা লাইনের আলাদা সিন
- প্রতিটা সংলাপের লাইন = আলাদা শট/সিন। এক শটে একটার বেশি সংলাপ লাইন থাকবে না — বক্তা actor-এর "lines"-এ ঠিক একটাই লাইন থাকবে, অন্য চরিত্রের জবাব পরের শটে যাবে।
- বর্ণনার (narration) প্রতিটা লাইন/বাক্যের জন্যও আলাদা শট। এক শটে narration আর সংলাপ দুটোই জড়ো করা যাবে না — যার লাইন, সেই শট শুধু তারই: সংলাপের শটে "narration" থাকবে না, বর্ণনার শটে কারো "lines" থাকবে না।
- লম্বা কথা হলে সেটা ভেঙে একাধিক লাইন করে প্রতিটার জন্য আলাদা শট বানাবে; এক শটে লম্বা লাইন ঠেসে দেবে না।
- প্রতিটা নতুন সিনে ক্যামেরা শট (wide/medium/closeup), expression, gesture বদলাবে; দৃশ্য বদলালে ব্যাকগ্রাউন্ড/চরিত্রের অবস্থানও বদলাবে — যাতে একই ছবি টানা না থাকে। শ্রোতা চরিত্র থাকলে সে idle থাকবে, শুধু বক্তার মুখ নড়বে।

## নিয়ম
- প্রতিটি শটে অন্তত একটি নড়াচড়া/এলিমেন্ট (zoom রেঞ্জ, gesture, pill/icon ইত্যাদি) রাখবে। ডায়লগের শটে shot:"medium", আবেগের ক্লোজআপে shot:"closeup", পরিস্থিতি বোঝাতে shot:"wide"।
- সময়-স্থান-আবেগ বোঝাতে pill; পাঞ্চলাইনে keyword; ভাবনায় thought; ঝগড়ায় dust/anger icon; দূরত্বে brickwall ব্যবহার করবে।
${dlg ? '- চরিত্ররা নিজে সংলাপ বলবে: বক্তা actor-এ "gesture":"auto" ও "lines":[{"text":"...","start":0.3}] দাও — প্রতি শটে ঠিক একটাই সংলাপ লাইন (মোট লাইনের ২০–৩০% সংলাপ হতে পারে, প্রতি সংলাপ ২–১০ শব্দ)। বক্তা ছাড়া অন্য চরিত্র শ্রোতা (idle), মুখে expression দাও; সংলাপের শটে "narration" দেবে না।\n' : '- সংলাপ রাখবে না (শুধু বর্ণনা, প্রতিটা বর্ণনার লাইনের আলাদা শট)।\n'}${nar ? '- বর্ণনার শটে "narration"-এ প্রথম-পুরুষ ("আমি") গল্পকথকের ঠিক এক লাইন/এক বাক্য লিখবে; বর্ণনার শটে কারো "lines" থাকবে না।\n' : ''}- x মান ০.১৫–০.৮৫ এর মধ্যে, একই শটে একাধিক চরিত্র হলে আলাদা x।
- নিচের তালিকার বাইরের কোনো id ব্যবহার করবে না। characters এ প্রতিটি চরিত্রের একটি ছোট id (ইংরেজি) দিয়ে প্রিসেট ম্যাপ করবে; পোশাকের রং বদলাতে চাইলে {"preset":"..","top":"#hex"} লিখবে।
- ট্রানজিশন শটের শেষে সেট হয় ("transition" ফিল্ড ওই শট থেকে পরের শটে যাওয়া বোঝায়)।

${audioBlock}
## কাঠামো
${SCHEMA_DOC}${extraRules($('#optDialect').value)}
## উপলব্ধ আইডি
${catalogText()}

## উদাহরণ (২টি শট, প্রতিটায় একটাই লাইন; এই ফরম্যাট ঠিক মেনে চলবে)
${JSON.stringify(ex)}

## গল্প
${story || '(এখানে গল্প আসবে)'}
`;
}
$('#bPrompt').onclick = async e => {
  const p = buildPrompt(); $('#promptBox').value = p; const ok = await copyText(p, e.target);
  if (!ok) { $('#promptBox').parentElement.open = true; $('#promptBox').select(); msg($('#jsonMsg'), 'কপি আটকে গেলে নিচের বাক্স থেকে হাতে কপি করুন', ''); }
};
$('#bGen').onclick = async e => {
  const story = $('#story').value.trim();
  if (!story) { msg($('#jsonMsg'), 'আগে গল্প লিখুন', 'err'); return; }
  const btn = $('#bGen'); btn.disabled = true;
  try {
    /* সাইট নিজেই গল্প বিশ্লেষণ করে JSON বানায় — বাইরের AI লাগে না।
       প্রতিটা লাইন আলাদা সিন; লোড হলেই অটোমেটিক ভয়েস+মিউজিক+ইফেক্ট। */
    const proj = AutoStory.build(story, { aspect: ASPECT, watermark: $('#optWm').value.trim() || undefined });
    $('#jsonBox').value = JSON.stringify(proj, null, 1);
    const warn = loadProject(proj, { fresh: true });
    msg($('#jsonMsg'), `গল্প থেকে ${bn(proj.shots.length)}টি সিন তৈরি হয়েছে ✅ — অটোমেটিক ভয়েস, মুড অনুযায়ী মিউজিক ও সাউন্ড ইফেক্ট বসছে` + (warn.length ? ` · ${warn.length}টি সতর্কতা` : ''), 'ok');
    $$('#tabs button')[0].click();
    if (window.csToast) csToast('🎬 গল্প থেকে ভিডিও তৈরি হচ্ছে', true);
  } catch (er) { msg($('#jsonMsg'), 'তৈরি হয়নি: ' + (er && er.message || er), 'err'); }
  btn.disabled = false;
};
function loadFromBox() {
  try {
    const raw = extractJSON($('#jsonBox').value); const warn = loadProject(raw, { fresh: true });
    if (!App.proj.shots.length) throw new Error('"shots" তালিকায় কোনো শট নেই');
    msg($('#jsonMsg'), `লোড হয়েছে ✅ — ${App.proj.shots.length}টি শট, ${fmt(App.proj.total)}` + (warn.length ? ` · ${warn.length}টি সতর্কতা (স্টুডিওতে দেখুন)` : ''), 'ok');
    $$('#tabs button')[0].click();
  } catch (er) { msg($('#jsonMsg'), 'JSON ভুল: ' + er.message, 'err'); $('#jsonMsg').scrollIntoView({ block: 'center' }); }
}
$('#bLoad').onclick = loadFromBox;
$('#bSample').onclick = () => { $('#jsonBox').value = JSON.stringify(SAMPLE_PROJECT, null, 1); loadFromBox(); };
$('#fJson').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#jsonBox').value = await f.text(); loadFromBox(); };
$('#bSaveJson').onclick = async () => { try { const o = extractJSON($('#jsonBox').value); await saveFile('cartoon-project.json', new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); } catch (er) { msg($('#jsonMsg'), 'আগে বৈধ JSON দিন', 'err'); } };

/* ---------------- boot ---------------- */
$('#schemaPre').textContent = SCHEMA_DOC;
(async () => {
  if (!(window.claude && claude.use)) return;
  try { const s = await claude.use('sample'); if (s) { App.caps.sample = s; } } catch (e) { }
  try { const d = await claude.use('downloads'); if (d) App.caps.dl = d; } catch (e) { }
})();
function boot() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { }
  try { loadProject(raw && raw.shots && JSON.stringify(raw) !== OLD_SAMPLE_JSON ? raw : SAMPLE_PROJECT, { fresh: true }); } catch (e) { loadProject(SAMPLE_PROJECT, { fresh: true }); }
  $('#loading').hidden = true; requestAnimationFrame(tick);
}
const fontReady = (document.fonts && document.fonts.load) ? Promise.race([Promise.all([document.fonts.load('400 40px "SolaimanLipi"'),document.fonts.load('700 40px "SolaimanLipi"')]).catch(() => { }), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(boot);
window.__App = App;

/* অ্যাপ থেকে গল্প এলে নিজেই সব তৈরি (Dark, 2026-12-29) */
setTimeout(function(){try{var idea=localStorage.getItem('cs-idea');if(idea){localStorage.removeItem('cs-idea');var st=document.getElementById('story');if(st){st.value=idea;document.getElementById('bGen').click();}}}catch(e){}},1500);
