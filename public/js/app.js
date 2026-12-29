'use strict';
/* Cartoon Studio — UI, playback, audio, recording, library, script→JSON */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const App = { raw: null, proj: null, T: 0, playing: false, S: 1, lastTs: 0, recording: false, caps: {}, ttsShot: -1, spoken: new Set(), vidBlob: null,
  audio: { ac: null, master: null, dest: null, srcs: [], narr: null, bgm: null, bgmGain: null }, lib: { visible: [] } };
const canvas = $('#stage'), ctx = canvas.getContext('2d');
const LS_KEY = 'cartoon-studio-project-v1';

/* ---------------- helpers ---------------- */
const fmt = s => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
function msg(el, t, kind) { el.textContent = t; el.className = 'msg ' + (kind || ''); }
function extractJSON(str) {
  str = String(str).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = str.indexOf('{'), b = str.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('JSON পাওয়া যায়নি');
  return JSON.parse(str.slice(a, b + 1));
}
async function saveFile(name, blob) {
  try {
    if (window.claude && claude.use) { const d = App.caps.dl || await claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return 'saved'; } }
  } catch (e) { if (e && e.code === 'declined') return 'declined'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'anchor';
}
async function copyText(t, btn) {
  try { await navigator.clipboard.writeText(t); if (btn) { const o = btn.textContent; btn.textContent = '✓ কপি হয়েছে'; setTimeout(() => btn.textContent = o, 1400); } return true; } catch (e) { return false; }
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
function loadProject(raw, opts = {}) {
  raw = canonical(raw);
  const { proj, warn } = normalizeProject(raw);
  App.raw = raw; App.proj = proj;
  const wm = $('#wmText'); if (opts.fresh || !wm.dataset.touched) wm.value = proj.meta.watermark || ''; else proj.meta.watermark = wm.value;
  if ($('#cSubs').checked) proj.meta.subtitles = true;
  if (opts.fresh) { App.T = 0; $('#cSubs').checked = !!proj.meta.subtitles; }
  App.T = Math.min(App.T, proj.total);
  $('#projTitle').textContent = proj.meta.title ? '· ' + proj.meta.title : '';
  const w = $('#warns'); w.hidden = !warn.length; w.innerHTML = ''; warn.forEach(t => { const d = document.createElement('div'); d.textContent = '⚠ ' + t; w.appendChild(d); });
  const ol = $('#shotList'); ol.innerHTML = '';
  proj.shots.forEach((s, i) => {
    const li = document.createElement('li'); li.dataset.i = i;
    const b = document.createElement('b'); b.textContent = `শট ${s.id}`; const sp = document.createElement('span');
    sp.textContent = `${fmt(s.start)} · ${s.duration.toFixed(1)}s · ${s.bg}` + (s.transition.type !== 'cut' ? ` → ${s.transition.type}` : '') + (s.narration ? ' · ' + s.narration.slice(0, 40) : '');
    li.append(b, sp); li.onclick = () => seek(s.start); ol.appendChild(li);
  });
  try { localStorage.setItem(LS_KEY, JSON.stringify(raw)); } catch (e) { }
  $('#jsonBox').value = JSON.stringify(raw, null, 1);
  if (App.playing) startAudio(App.T);
  draw(); updateUI();
  if (window.onProjectLoaded) window.onProjectLoaded(opts);
  return warn;
}
function reloadProject() { if (App.raw) loadProject(App.raw); }

/* ---------------- playback ---------------- */
function draw() { if (App.proj && App.proj.shots.length) renderFrame(ctx, App.proj, App.T, App.S); }
function updateUI() {
  const p = App.proj; if (!p) return;
  $('#timeLbl').textContent = `${fmt(App.T)} / ${fmt(p.total)}`;
  if (document.activeElement !== $('#seek')) $('#seek').value = p.total ? Math.round(App.T / p.total * 1000) : 0;
  const i = shotIndexAt(p, App.T); $('#shotLbl').textContent = `শট ${p.shots[i] ? p.shots[i].id : '–'} / ${p.shots.length}`;
  $$('#shotList li').forEach(li => { const on = +li.dataset.i === i; if (on !== li.classList.contains('on')) { li.classList.toggle('on', on); if (on && App.playing) li.scrollIntoView({ block: 'nearest' }); } });
  $('#bPlay').textContent = App.playing ? '⏸ থামান' : '▶ চালান';
}
function play() {
  if (!App.proj || !App.proj.shots.length) return;
  if (App.T >= App.proj.total - .05) App.T = 0;
  App.playing = true; App.lastTs = performance.now(); App.ttsShot = -1; startAudio(App.T); updateUI();
}
function pause() { App.playing = false; stopAudio(); if (window.speechSynthesis) speechSynthesis.cancel(); updateUI(); }
function seek(t) { App.T = clamp(t, 0, App.proj.total); App.ttsShot = -1; if (App.playing) startAudio(App.T); draw(); updateUI(); }
function tick(ts) {
  if (App.playing) {
    App.T += (ts - App.lastTs) / 1000 * (App.recording ? 1 : +$('#rate').value);
    const end = App.proj.total + (App.recording ? .35 : 0);
    if (App.T >= end) { if (App.recording) finishRecording(); else { App.T = App.proj.total; pause(); } }
    ttsTick();
  }
  App.lastTs = ts; draw(); if (App.playing || !tick.idle) updateUI();
  if (App.recording) { const pct = clamp(App.T / App.proj.total) * 100; $('#rBar').style.width = pct + '%'; $('#rStat').textContent = `রেন্ডার হচ্ছে… ${Math.round(pct)}%`; }
  requestAnimationFrame(tick);
}
$('#bPlay').onclick = () => App.playing ? pause() : play();
$('#bRestart').onclick = () => seek(0);
canvas.onclick = () => $('#bPlay').click();
$('#seek').oninput = e => seek(+e.target.value / 1000 * App.proj.total);
$('#cSubs').onchange = e => { if (App.proj) { App.proj.meta.subtitles = e.target.checked; if (App.raw) { App.raw.meta = App.raw.meta || {}; App.raw.meta.subtitles = e.target.checked; } draw(); } };
$('#wmText').oninput = e => { e.target.dataset.touched = 1; if (App.proj) { App.proj.meta.watermark = e.target.value; if (App.raw) { App.raw.meta = App.raw.meta || {}; App.raw.meta.watermark = e.target.value; } draw(); } };
$('#bPng').onclick = () => canvas.toBlob(b => saveFile('frame-' + fmt(App.T).replace(':', '_') + '.png', b), 'image/png');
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
  const t0 = ac.currentTime + .05;
  const src = (buf, when, off, gain, loop) => {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = !!loop; const g = ac.createGain(); g.gain.value = gain; s.connect(g); g.connect(A.master);
    try { s.start(t0 + Math.max(0, when), Math.max(0, off)); } catch (e) { } A.srcs.push(s); return g;
  };
  if (A.narr && T < A.narr.duration) src(A.narr, 0, T, 1);
  if (A.bgm) A.bgmGain = src(A.bgm, 0, T % A.bgm.duration, +$('#bgmVol').value / 100, true);
  Sound.schedule(T, t0);
  App.proj.shots.forEach(sh => sh.actors.forEach(a => a.lines.forEach(l => {
    const au = l.audio && Assets.audio[l.audio]; if (!au) return;
    const abs = sh.start + l.start; if (abs + au.dur <= T) return;
    src(au.buffer, abs - T, T - abs, 1);
  })));
}
Object.entries(DIALECTS).forEach(([v, d]) => { const o = document.createElement('option'); o.value = v; o.textContent = d[0]; $('#optDialect').appendChild(o); });
$('#ambVol').oninput = e => Sound.setVolume('amb', +e.target.value / 100);
$('#musVol').oninput = e => Sound.setVolume('mus', +e.target.value / 100);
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
  if (!window.MediaRecorder) { $('#rStat').textContent = 'এই ব্রাউজারে MediaRecorder নেই — Chrome/Edge ব্যবহার করুন'; return; }
  pause(); App.S = +$('#qSel').value; canvas.width = Math.round(W * App.S); canvas.height = Math.round(H * App.S); App.T = 0; draw();
  const stream = canvas.captureStream(App.proj.meta.fps || 30);
  const hasAudio = Sound.enabled() || App.audio.narr || App.audio.bgm || App.proj.shots.some(s => s.actors.some(a => a.lines.some(l => l.audio && Assets.audio[l.audio])));
  if (hasAudio && getAC()) App.audio.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
  const mime = pickMime(), chunks = [];
  let rec; try { rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: App.S > 1 ? 12e6 : 8e6 }); } catch (e) { rec = new MediaRecorder(stream); }
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const type = rec.mimeType || mime || 'video/webm'; const blob = new Blob(chunks, { type }); App.vidBlob = blob; App.vidExt = /mp4/.test(type) ? 'mp4' : 'webm';
    const v = $('#rVideo'); if (v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(blob); $('#rOut').hidden = false;
    $('#rInfo').textContent = `${App.vidExt.toUpperCase()} · ${(blob.size / 1048576).toFixed(1)} MB · ${Math.round(W * App.S)}×${Math.round(H * App.S)}`;
    $('#rStat').textContent = 'শেষ ✓'; $('#rBar').style.width = '100%';
    App.recording = false; App.S = 1; canvas.width = W; canvas.height = H; $('#bRender').disabled = false; draw(); updateUI();
  };
  App.rec = rec; App.recording = true; $('#bRender').disabled = true; $('#rOut').hidden = true; $('#rBar').style.width = '0%';
  rec.start(500); play();
}
function finishRecording() { pause(); try { App.rec.stop(); } catch (e) { } }
$('#bRender').onclick = startRecording;
$('#bSaveVid').onclick = async () => { if (!App.vidBlob) return; const r = await saveFile(((App.proj.meta.title || 'cartoon').replace(/[^\p{L}\p{N} ._-]/gu, '') || 'cartoon') + '.' + App.vidExt, App.vidBlob); $('#rInfo').textContent += r === 'declined' ? ' · সেভ বাতিল' : ''; };
document.addEventListener('visibilitychange', () => { if (document.hidden && App.recording) $('#rStat').textContent = '⚠ ট্যাব লুকানো — রেন্ডার ধীর/ভুল হতে পারে, ট্যাবে ফিরুন'; });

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
function buildChars() {
  const grid = $('#charGrid');
  Object.entries(CHAR_PRESETS).forEach(([id, sp]) => {
    const { card, g } = mkCard(grid, 300, 380, sp.label, id);
    const grad = g.createLinearGradient(0, 0, 0, 380); grad.addColorStop(0, '#cfeaf0'); grad.addColorStop(1, '#e8dcc0'); g.fillStyle = grad; g.fillRect(0, 0, 300, 380);
    drawCharacter(g, sp, { x: 150, y: 360, scale: .72 * Math.min(1.25, sp.scale * 1.25), t: 1, expr: 'neutral', blink: 1, mouth: 0, look: 'front', headRot: 0, pose: GESTURES.idle.f(1) });
    card.onclick = () => { libState.sel = id; libState.over = {}; $$('#charGrid .card').forEach(x => x.classList.toggle('on', x === card)); syncCharForm(); };
    if (id === libState.sel) card.classList.add('on');
  });
  $('#ceExpr').innerHTML = EXPRESSIONS.map(e => `<option value="${e}">${EXPR_DESC[e]} (${e})</option>`).join('');
  $('#ceGest').innerHTML = Object.entries(GESTURES).map(([id, g]) => `<option value="${id}">${id} — ${g.desc}</option>`).join('');
  $('#ceGest').value = 'auto' in GESTURES ? 'auto' : 'talk'; if (!$('#ceGest').value) $('#ceGest').value = 'talk';
  $('#ceSkin').innerHTML = Object.keys(SKINS).map(k => `<option value="${k}">${k}</option>`).join('');
  ['ceExpr', 'ceGest', 'ceTalk', 'ceSkin', 'ceTop', 'ceBottom', 'ceHair', 'ceBeard', 'ceHead', 'ceGlass'].forEach(id => $('#' + id).oninput = readCharForm);
  $('#ceCopy').onclick = e => copyText($('#ceJson').value, e.target);
  syncCharForm(); startLibLoop();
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
  const grid = $('#bgGrid');
  Object.entries(BACKGROUNDS).forEach(([id, b]) => {
    const { g, cv } = mkCard(grid, 480, 270, b.label, id, 'grade: ' + b.grade);
    const B = getBG(id); g.drawImage(B.bg, 0, 0, 480, 270); if (B.fg) g.drawImage(B.fg, 0, 0, 480, 270);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); applyGrade(g, b.grade, 480, 270, scratchFor(480, 270)); g.restore();
  });
}
const UI_CAT = 'ui';
function buildEls() {
  const grid = $('#elGrid');
  Object.entries(ELEMENTS).forEach(([id, e]) => {
    const { card, g } = mkCard(grid, 320, 180, e.label, id);
    card.dataset.cat = e.cat || UI_CAT;
    const b = document.createElement('button'); b.textContent = '＋ শটে যোগ করুন'; b.onclick = () => window.addElementToShot && window.addElementToShot(id, b); card.appendChild(b);
    libState.anim.push({ kind: 'el', g, id, e, el: Object.assign({}, e.example, { at: 0.1 }) });
  });
  const cats = $('#elCats');
  [['all', 'সব'], [UI_CAT, 'লেখা ও UI']].concat(Object.entries(PROP_CATS)).forEach(([k, label], i) => {
    const b = document.createElement('button'); b.textContent = label; b.dataset.cat = k; if (!i) b.className = 'on';
    b.onclick = () => { $$('#elCats button').forEach(x => x.classList.toggle('on', x === b)); filterLib(); }; cats.appendChild(b);
  });
  startLibLoop();
}
function filterLib() {
  const q = $('#libSearch').value.trim().toLowerCase(), cur = $$('#libNav button.on')[0].dataset.lib;
  const cat = ($$('#elCats button.on')[0] || {}).dataset?.cat || 'all';
  let n = 0;
  $$('#lib-' + cur + ' .card').forEach(c => { const ok = (!q || c.textContent.toLowerCase().includes(q)) && (cur !== 'els' || cat === 'all' || c.dataset.cat === cat); c.hidden = !ok; if (ok) n++; });
  $('#libCount').textContent = n + 'টি';
}
$('#libSearch').oninput = filterLib;
function buildActs() {
  const gg = $('#gestGrid');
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
  if (!$('#tab-library').classList.contains('on')) return;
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
    if (!visible(a.g.canvas)) return; const g = a.g, cw = g.canvas.width, chh = g.canvas.height;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, chh);
    if (a.kind === 'el') {
      if (a.e.prop) {
        const gr = g.createLinearGradient(0, 0, 0, chh); gr.addColorStop(0, '#d6ebf2'); gr.addColorStop(.8, '#eef3e6'); gr.addColorStop(.8, '#cdb58a'); gr.addColorStop(1, '#b99a6a'); g.fillStyle = gr; g.fillRect(0, 0, cw, chh);
        const s = Math.min(cw * .86 / a.e.w, chh * .76 / a.e.h); g.translate(cw / 2, chh * .86); g.scale(s, s); drawProp(g, a.id, a.el, t, 0, false);
      } else {
        const k = cw / W; g.scale(k, k); g.drawImage(getBG('village_day').bg, 0, 0);
        const dur = a.el.dur || a.e.dur, u = t % (dur + .9);
        drawElement(g, Object.assign({}, a.el, { anchor: undefined }), u, { anchors: {}, chars: {} });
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
  L.push('### transition'); L.push(Object.entries(TRANSITIONS).map(([k, v]) => `${k} (${v})`).join('; '));
  return L.join('\n');
}
function buildPrompt() {
  const story = $('#story').value.trim(), len = $('#optLen').value, wm = $('#optWm').value.trim(), dlg = $('#optDlg').checked, nar = $('#optNarr').checked;
  const mins = { '২ মিনিট': 2, '৩ মিনিট': 3, '৪ মিনিট': 4, '৫ মিনিট': 5 }[len] || 3, shots = Math.round(mins * 60 / 4.4);
  const ex = { meta: SAMPLE_PROJECT.meta, characters: { ami: 'ami_adult', amma: 'amma_old' }, shots: SAMPLE_PROJECT.shots.slice(1, 3) };
  return `তুমি একজন অভিজ্ঞ বাংলা কার্টুন-ভিডিও ডিরেক্টর। নিচের গল্প থেকে "Cartoon Studio" নামের ওয়েবসাইটের জন্য একটি JSON প্রজেক্ট ফাইল বানাও।
শুধু একটিই বৈধ JSON অবজেক্ট দেবে। কোনো ব্যাখ্যা, মার্কডাউন, কোড-ফেন্স (\`\`\`) বা মন্তব্য থাকবে না। সব বাংলা লেখা নির্ভুল বানানে হবে।

## ভিডিওর স্টাইল
১৬:৯ 2.5D বাংলাদেশি কার্টুন স্টোরি ভিডিও, প্রায় ${len} (আনুমানিক ${shots}টি শট, গড় ৪–৫ সেকেন্ড; মাঝে ২–৩টি ৬–৯ সেকেন্ডের লম্বা শট)।
কাঠামো: হুক (গল্পের নাটকীয় মুহূর্ত দিয়ে শুরু) → "X বছর আগে" ফ্ল্যাশব্যাক (glitch_rewind ট্রানজিশন + pill লেবেল) → চরিত্র/সম্পর্ক ইনফোগ্রাফিক (familytree/calendar) → ঘটনা বাড়তে থাকা (ছোট ছোট সংকেত: pill ও keyword) → সময়-লাফ (glitch_ff + "X বছর পর" pill) → স্মৃতি (paddy_field/সেপিয়া) → বর্তমানে ইমোশনাল সমাপ্তি।
${wm ? `ওয়াটারমার্ক: meta.watermark = "${wm}"।\n` : ''}
## নিয়ম
- প্রতিটি শটে অন্তত একটি নড়াচড়া/এলিমেন্ট (zoom রেঞ্জ, gesture, pill/icon ইত্যাদি) রাখবে। ডায়লগের শটে shot:"medium", আবেগের ক্লোজআপে shot:"closeup", পরিস্থিতি বোঝাতে shot:"wide"।
- সময়-স্থান-আবেগ বোঝাতে pill; পাঞ্চলাইনে keyword; ভাবনায় thought; ঝগড়ায় dust/anger icon; দূরত্বে brickwall ব্যবহার করবে।
${dlg ? '- চরিত্ররা নিজে সংলাপ বলবে: actor-এ "gesture":"auto" ও "lines":[{"text":"...","start":0.3}] দাও (মোট শটের ২০–৩০%, প্রতি সংলাপ ২–১০ শব্দ)। বক্তা ছাড়া অন্য চরিত্র শ্রোতা (idle), মুখে expression দাও।\n' : '- সংলাপ রাখবে না (শুধু বর্ণনা)।\n'}${nar ? '- প্রতিটি শটে "narration" এ প্রথম-পুরুষ ("আমি") গল্পকথকের এক-দুই লাইন বর্ণনা লিখবে।\n' : ''}- x মান ০.১৫–০.৮৫ এর মধ্যে, একই শটে একাধিক চরিত্র হলে আলাদা x।
- নিচের তালিকার বাইরের কোনো id ব্যবহার করবে না। characters এ প্রতিটি চরিত্রের একটি ছোট id (ইংরেজি) দিয়ে প্রিসেট ম্যাপ করবে; পোশাকের রং বদলাতে চাইলে {"preset":"..","top":"#hex"} লিখবে।
- ট্রানজিশন শটের শেষে সেট হয় ("transition" ফিল্ড ওই শট থেকে পরের শটে যাওয়া বোঝায়)।

## কাঠামো
${SCHEMA_DOC}${extraRules($('#optDialect').value)}
## উপলব্ধ আইডি
${catalogText()}

## উদাহরণ (২টি শট; এই ফরম্যাট ঠিক মেনে চলবে)
${JSON.stringify(ex)}

## গল্প
${story || '(এখানে গল্প আসবে)'}
`;
}
$('#bPrompt').onclick = async e => {
  const p = buildPrompt(); $('#promptBox').value = p; const ok = await copyText(p, e.target);
  if (!ok) { $('#promptBox').parentElement.open = true; $('#promptBox').select(); msg($('#jsonMsg'), 'কপি আটকে গেলে নিচের বাক্স থেকে হাতে কপি করুন', ''); }
};
$('#bGen').onclick = async () => {
  const s = App.caps.sample; if (!s) return; const story = $('#story').value.trim(); if (!story) { msg($('#jsonMsg'), 'আগে গল্প লিখুন', 'err'); return; }
  const btn = $('#bGen'); btn.disabled = true; msg($('#jsonMsg'), 'Claude JSON বানাচ্ছে… (১–২ মিনিট লাগতে পারে)', '');
  try {
    const val = await s.json(buildPrompt(), { modelTier: 'complex', onText: ({ text }) => msg($('#jsonMsg'), `Claude লিখছে… ${text.length} অক্ষর`, '') });
    $('#jsonBox').value = JSON.stringify(val, null, 1); loadFromBox();
  } catch (er) { msg($('#jsonMsg'), 'তৈরি হয়নি: ' + (er && er.message || er) + ' — প্রম্পট কপি করে Claude চ্যাটে চেষ্টা করুন', 'err'); }
  btn.disabled = false;
};
function loadFromBox() {
  try {
    const raw = extractJSON($('#jsonBox').value); const warn = loadProject(raw, { fresh: true });
    if (!App.proj.shots.length) throw new Error('"shots" তালিকায় কোনো শট নেই');
    msg($('#jsonMsg'), `লোড হয়েছে ✓ — ${App.proj.shots.length}টি শট, ${fmt(App.proj.total)}` + (warn.length ? ` · ${warn.length}টি সতর্কতা (স্টুডিওতে দেখুন)` : ''), 'ok');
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
  try { const s = await claude.use('sample'); if (s) { App.caps.sample = s; $('#bGen').hidden = false; } } catch (e) { }
  try { const d = await claude.use('downloads'); if (d) App.caps.dl = d; } catch (e) { }
})();
function boot() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { }
  try { loadProject(raw && raw.shots && JSON.stringify(raw) !== OLD_SAMPLE_JSON ? raw : SAMPLE_PROJECT, { fresh: true }); } catch (e) { loadProject(SAMPLE_PROJECT, { fresh: true }); }
  $('#loading').hidden = true; requestAnimationFrame(tick);
}
const fontReady = (document.fonts && document.fonts.load) ? Promise.race([document.fonts.load('700 40px "Hind Siliguri"').catch(() => { }), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(boot);
window.__App = App;
