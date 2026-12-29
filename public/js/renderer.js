'use strict';
/* Cartoon Studio — project normalisation, timeline, actor animation, transitions, frame renderer */

const Assets = { audio: {} /* filename -> {buffer, env, dur} */ };
const SHOT_TYPES = {
  wide:    { scale: 1.0, feetY: .96 },
  medium:  { scale: 1.7, headY: 250 },
  closeup: { scale: 2.7, headY: 340 }
};
const TRANSITIONS = {
  cut: 'সরাসরি কাট',
  fade: 'ক্রস-ফেড',
  fadewhite: 'সাদা ফ্ল্যাশ ফেড (স্মৃতি/ওয়াশ)',
  fadeblack: 'কালো ফেড',
  glitch_rewind: '⏪ রিওয়াইন্ড গ্লিচ (অতীতে যাওয়া)',
  glitch_ff: '⏩ ফাস্ট-ফরওয়ার্ড গ্লিচ (সময় লাফ)',
  wipe: 'তির্যক ওয়াইপ (স্প্লিট/ফোনকল)',
  zoom: 'জুম-থ্রু'
};

const _n=(v,d)=>{const x=parseFloat(v);return isFinite(x)?x:d;};
function normalizeProject(raw) {
  const warn = [];
  if (raw && Array.isArray(raw)) raw = { shots: raw };
  if (raw && raw.project && typeof raw.project === 'object') raw = raw.project;
  if (!raw || typeof raw !== 'object') throw new Error('JSON একটি অবজেক্ট হতে হবে');
  const meta = Object.assign({ title: 'Untitled', fps: 30, watermark: 'Cartoon Studio Bangla', subtitles: true, aspect: '16:9' }, raw.meta || {});
  if (raw.aspect && !raw.meta?.aspect) meta.aspect = raw.aspect;
  meta.aspect = ASPECT_DIMS[meta.aspect] ? meta.aspect : '16:9';
  const chars = {};
  for (const [id, v] of Object.entries(raw.characters || {})) chars[id] = typeof v === 'string' ? { preset: v } : Object.assign({}, v);
  const shots = []; let start = 0;
  (Array.isArray(raw.shots) ? raw.shots : []).forEach((s, i) => {
    s = s || {};
    const sh = {
      id: s.id || i + 1, bg: s.bg || 'village_day', bgColor: s.bgColor, grade: s.grade, shotType: s.shot || 'wide', blur: _n(s.blur, 0),
      narration: s.narration || '', ambience: s.ambience, music: s.music, sfx: Array.isArray(s.sfx) ? s.sfx : [],
      camera: Object.assign({ zoom: [1, 1.08], focus: [.5, .5], pan: [0, 0], shake: [] }, s.camera || {}),
      actors: [], elements: [], transition: { type: 'cut', dur: .6 }
    };
    if (!BACKGROUNDS[sh.bg]) { warn.push(`শট ${sh.id}: অজানা bg "${sh.bg}" → village_day`); sh.bg = 'village_day'; }
    if (typeof sh.camera.zoom === 'number') sh.camera.zoom = [sh.camera.zoom, sh.camera.zoom];
    sh.camera.zoom = sh.camera.zoom.map(z => Math.max(1, z));
    const tr = s.transition;
    if (typeof tr === 'string') sh.transition.type = tr; else if (tr) Object.assign(sh.transition, tr);
    if (!TRANSITIONS[sh.transition.type]) { warn.push(`শট ${sh.id}: অজানা transition "${sh.transition.type}" → cut`); sh.transition.type = 'cut'; }
    let maxEnd = 0;
    (Array.isArray(s.actors) ? s.actors : []).forEach((a, ai, arr) => {
      const act = Object.assign({}, a);
      if (act.char == null) act.char = act.character || act.id || act.name;
      if (act.x != null) act.x = _n(act.x, .5); if (act.y != null) act.y = _n(act.y, .9);
      if (!chars[act.char]) {
        if (CHAR_PRESETS[act.char]) chars[act.char] = { preset: act.char };
        else { warn.push(`শট ${sh.id}: অজানা ক্যারেক্টার "${act.char}" → ami_adult`); chars[act.char] = { preset: 'ami_adult' }; }
      }
      if (act.x == null) act.x = (ai + 1) / (arr.length + 1);
      const lines = []; let cursor = .2;
      let src = act.lines || (act.dialogue ? [act.dialogue] : []); if (!Array.isArray(src)) src = [src];
      src.forEach(l => {
        if (typeof l === 'string') l = { text: l };
        const ln = Object.assign({}, l); ln.start = l.start != null ? _n(l.start, cursor) : cursor;
        const au = ln.audio && Assets.audio[ln.audio];
        ln.dur = l.dur != null ? _n(l.dur, 1) : (au ? au.dur : Math.max(1, String(l.text || '').length * .075 + .4));
        cursor = ln.start + ln.dur + .25; lines.push(ln); maxEnd = Math.max(maxEnd, ln.start + ln.dur);
      });
      act.lines = lines; sh.actors.push(act);
    });
    (Array.isArray(s.elements) ? s.elements : []).forEach(e => {
      if (!e || !ELEMENTS[e.type]) { warn.push(`শট ${sh.id}: অজানা element "${e.type}"`); return; }
      sh.elements.push(Object.assign({}, e)); maxEnd = Math.max(maxEnd, _n(e.at, 0) + _n(e.dur, ELEMENTS[e.type].dur));
    });
    sh.duration = _n(s.duration, 0) || Math.max(2.5, maxEnd + .6, String(sh.narration).length * .06);
    sh.start = start; start += sh.duration; shots.push(sh);
  });
  if (!shots.length) warn.push('কোনো শট নেই');
  return { proj: { meta, chars, shots, total: start }, warn };
}

function shotIndexAt(proj, T) {
  for (let i = proj.shots.length - 1; i >= 0; i--) if (T >= proj.shots[i].start) return i;
  return 0;
}

/* ---------- lip-sync ---------- */
function lineAmp(line, tt) {
  if (tt < 0 || tt > line.dur) return 0;
  const au = line.audio && Assets.audio[line.audio];
  if (au && au.env) { const x = tt / .04, i = Math.floor(x), f = x - i; return (au.env[i] || 0) * (1 - f) + (au.env[i + 1] || 0) * f; }
  const s = tt * 6.2, i = Math.floor(s), fr = s - i;
  if (hash01(i * 3 + String(line.text || '').length) < .12) return 0;
  return (.3 + .7 * Math.abs(Math.sin(fr * Math.PI))) * (.55 + .45 * hash01(i + 99));
}
function mouthFrom(amp, tt) {
  if (amp < .07) return 0;
  const r = hash01(Math.floor(tt * 11) + 5);
  if (amp < .28) return r < .2 ? 4 : 1;
  if (amp < .55) return [2, 3, 1, 2][Math.floor(r * 4)];
  return [2, 5, 2, 3, 5][Math.floor(r * 5)];
}
const AUTO_GESTURES = {
  angry: ['point', 'raise_hand', 'fist_up', 'hip_one'], sad: ['cheek', 'wipe_tears', 'chest', 'plead'], cry: ['wipe_tears', 'cheek', 'plead'],
  happy: ['wave', 'shrug', 'chest', 'plead'], surprised: ['raise_hand', 'shrug', 'hold_head'], shy: ['cheek', 'chest'],
  thinking: ['chest', 'shrug', 'cheek'], neutral: ['plead', 'shrug', 'hip_one', 'point']
};

function actorState(proj, shot, a, u, S0) {
  const sp = resolveChar(a.char, proj.chars[a.char]);
  const type = SHOT_TYPES[shot.shotType] || SHOT_TYPES.wide;
  /* 9:16-তে চরিত্র বড় ও মাঝখানে ঘেঁষা, পা নিচের নিরাপদ জায়গার ওপরে */
  const nAct = S0 || 1;
  const scale = (a.scale || 1) * type.scale * sp.scale * (isPortrait() ? (nAct >= 3 ? .86 : nAct === 2 ? 1.0 : 1.14) : 1);
  let x = a.x * W, feetY;
  if (isPortrait()) x = W / 2 + (x - W / 2) * .74; /* পাশের চরিত্র মাঝের দিকে ঘেঁষে — কাটবে না */
  const halfW = Math.min(W / 2 - 10, 122 * scale);
  x = clamp(x, halfW, W - halfW);
  if (a.y != null) feetY = isPortrait() ? H * (.60 + .32 * a.y) : a.y * H;
  else if (isPortrait()) feetY = H * (shot.shotType === 'closeup' ? 1.16 : shot.shotType === 'medium' ? .93 : .905);
  else if (type.feetY) feetY = type.feetY * H; else feetY = type.headY + 316 * scale;
  if (a.walk) { const w = a.walk, k = easeInOut(clamp((u - (w.at || 0)) / (w.dur || 2)));
    const fitX = v => { let vx = v * W; if (isPortrait()) vx = W / 2 + (vx - W / 2) * .74; return clamp(vx, halfW, W - halfW); };
    x = lerp(fitX(a.x), fitX(w.to[0]), k); if (w.to[1] != null) feetY = lerp(feetY, w.to[1] * H, k); }
  const walking = a.walk && u >= (a.walk.at || 0) && u <= (a.walk.at || 0) + (a.walk.dur || 2);
  let alpha = 1, sMul = 1;
  if (a.enter) {
    const ea = a.enterAt || 0, ed = a.enterDur || .55, k = clamp((u - ea) / ed);
    if (u < ea) alpha = 0;
    else if (a.enter === 'fade') alpha = k; else if (a.enter === 'pop') { sMul = easeOutBack(k); alpha = clamp(k * 3); }
    else if (a.enter === 'left') x = lerp(-200, x, easeOut(k)); else if (a.enter === 'right') x = lerp(W + 200, x, easeOut(k));
  }
  if (a.exit && u > a.exit.at) { const k = clamp((u - a.exit.at) / (a.exit.dur || .5)); alpha *= 1 - k; }
  // expression
  let expr = a.expression || 'neutral';
  (a.expressions || []).forEach(e => { if (u >= e.at) expr = e.name; });
  // active dialogue
  let line = null, li = -1;
  a.lines.forEach((l, i) => { if (u >= l.start && u <= l.start + l.dur) { line = l; li = i; } });
  const tt = line ? u - line.start : 0;
  const amp = line ? (lineAmp(line, tt) + lineAmp(line, tt - .05) + lineAmp(line, tt + .05)) / 3 : 0;
  const mouth = line ? mouthFrom(amp, tt) : 0; /* শুধু বক্তার মুখ, মসৃণ এনভেলপে; ন্যারেশনে কারো মুখ নয় */
  // gesture
  const seed = hash01(a.char.length * 31 + a.char.charCodeAt(0)) * 10;
  const t = u + seed;
  const evs = [{ at: 0, name: a.gesture || 'auto' }].concat(a.gestures || []).sort((p, q) => p.at - q.at);
  let ci = 0; evs.forEach((e, i) => { if (u >= e.at) ci = i; });
  const poseOf = (name, tm) => {
    if (name === 'auto') {
      if (!line) return GESTURES.idle.f(tm);
      const ph = tt / 1.7, k = Math.floor(ph), f = ph - k;
      const list = AUTO_GESTURES[expr] || AUTO_GESTURES.neutral;
      const g = list[Math.floor(hash01(k * 5 + li * 17 + seed * 3) * list.length)];
      const w = clamp(Math.min(f / .18, (1 - f) / .18)) * (hash01(k + li * 9) < .8 ? 1 : 0);
      const base = GESTURES.idle.f(tm); base.R.a += amp * 22; base.R.e += amp * 14; base.L.a += amp * 9;
      return poseBlend(base, GESTURES[g].f(tm), w);
    }
    return (GESTURES[name] || GESTURES.idle).f(tm);
  };
  let pose = poseOf(evs[ci].name, t);
  if (walking && (evs[ci].name === 'auto' || evs[ci].name === 'idle')) pose = GESTURES.walk.f(t);
  if (ci > 0) { const k = clamp((u - evs[ci].at) / .3); if (k < 1) pose = poseBlend(poseOf(evs[ci - 1].name, t), pose, easeInOut(k)); }
  if (evs[ci].name !== 'auto' && line) { pose.R.a += amp * 8; }
  // blink
  const period = 3.4 + hash01(seed * 7) * 1.4, tb = (u + seed) % period; const blink = tb < .14 ? Math.abs(tb - .07) / .07 : 1;
  const sway = line ? 1 : .35;
  const st = {
    x, y: feetY, scale: scale * sMul, flip: !!a.flip, t, expr, blink: expr === 'shy' ? Math.min(blink, .8) : blink, mouth, look: a.look || 'front',
    headRot: Math.sin(t * (line ? 3.4 : .9)) * (line ? 2 : 1.2) + amp * 3.5 * (li % 2 ? -1 : 1) + (expr === 'sad' || expr === 'cry' ? 4 : 0),
    lean: Math.sin(t * (line ? 2.2 : .8)) * 1.2 * sway + amp * 1.6, browBoost: amp * .9,
    walk: u * 9, walking, pose, sit: a.pose === 'sit', alpha, noShadow: a.pose === 'sit'
  };
  if (a.shake) st.x += Math.sin(u * 55) * 4;
  return { st, sp, head: { x, y: feetY - 372 * scale * sMul }, speaking: !!line };
}

/* ---------- shot renderer ---------- */
const _soft = new WeakMap();
function softBG(img, r) {
  let m = _soft.get(img); if (!m) _soft.set(img, m = {});
  if (!m[r]) { const c = makeCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.filter = `blur(${r}px)`; g.drawImage(img, 0, 0); m[r] = c; }
  return m[r];
}
let _scratch = null;
function scratchFor(w, h) { if (!_scratch || _scratch.width !== w || _scratch.height !== h) _scratch = makeCanvas(w, h); return _scratch; }

/* ব্যাকগ্রাউন্ড (1280×720) ফ্রেমে ফিট করে বসানো — রেশিও বদলালে দুই পাশ কাটবে না।
   9:16-তে: পেছনে ঝাপসা cover ভরাট, সামনে প্রায় পুরো প্রস্থের স্পষ্ট ছবি
   (মাত্র ~১৮% পাশ ছাঁটা, আগের cover-এ ~৬৮% কেটে যেত), ওপর-নিচ নরম মিশে যায়।
   fg (সামনের স্তর) শুধু স্পষ্ট ছবির মাপেই বসে, ঝাপসা ভরাট ছাড়া। */
let _fitScratch = null;
function drawCover(ctx, img, fg) {
  if (!isPortrait()) {
    const sc = Math.max(W / img.width, H / img.height);
    const dw = img.width * sc, dh = img.height * sc;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return;
  }
  const dw = Math.round(W * 1.22), dh = Math.round(dw * img.height / img.width);
  const dx = (W - dw) / 2, dy = Math.round(H * .47 - dh / 2);
  if (!fg) {
    const sc = Math.max(W / img.width, H / img.height) * 1.06;
    ctx.save(); ctx.filter = 'blur(16px) brightness(.82)';
    ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);
    ctx.restore();
  }
  if (!_fitScratch) _fitScratch = makeCanvas(dw, dh);
  if (_fitScratch.width !== dw || _fitScratch.height !== dh) { _fitScratch.width = dw; _fitScratch.height = dh; }
  const g = _fitScratch.getContext('2d');
  g.clearRect(0, 0, dw, dh); g.globalCompositeOperation = 'source-over';
  g.drawImage(img, 0, 0, dw, dh);
  if (!fg) { /* ওপর-নিচের ধার ঝাপসা ভরাটে মিশিয়ে দেওয়া */
    g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(0, 0, 0, dh), f = Math.min(.3, 130 / dh);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(f, 'rgba(0,0,0,1)');
    gr.addColorStop(1 - f, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, dw, dh); g.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(_fitScratch, dx, dy);
}
function renderShot(ctx, proj, shot, u, S) {
  CUR_CHARS = proj.chars;
  const B = getBG(shot.bg, shot.bgColor);
  const cam = shot.camera, k = clamp(u / shot.duration), z = lerp(cam.zoom[0], cam.zoom[1], easeInOut(k));
  const fx = cam.focus[0] * W, fy = cam.focus[1] * H;
  const lim = (z - 1) * .5;
  let px = clamp(cam.pan[0] * k, -lim, lim) * W, py = clamp(cam.pan[1] * k, -lim, lim) * H;
  (cam.shake || []).forEach(s => { if (u >= s.at && u <= s.at + s.dur) { const a = (s.amp || 8) * (1 - (u - s.at) / s.dur); px += Math.sin(u * 83) * a; py += Math.cos(u * 71) * a; } });
  const anchors = {}, env = { anchors, chars: proj.chars };
  /* 2.5D: পেছনের দৃশ্য চরিত্রের চেয়ে কম নড়ে, কাছের শটে হালকা ঝাপসা */
  const cd = typeof document !== 'undefined' && document.getElementById('cDepth');
  const depth = proj.meta.depth !== false && (!cd || cd.checked);
  let zc = z, zb = z, bx = px, by = py, bgImg = B.bg;
  if (depth) {
    zc = Math.max(z, 1.035); zb = 1 + (zc - 1) * .4;
    const sway = Math.sin((shot.start + u) * .55) * (zc - 1) * .34 * W;
    px = clamp(px + sway, -(zc - 1) * .5 * W, (zc - 1) * .5 * W);
    bx = clamp(px * .35, -(zb - 1) * .5 * W, (zb - 1) * .5 * W); by = clamp(py * .4, -(zb - 1) * .5 * H, (zb - 1) * .5 * H);
    if (shot.shotType !== 'wide' && !shot.blur) bgImg = softBG(B.bg, shot.shotType === 'closeup' ? 3 : 1.6);
  }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.save(); ctx.translate(fx + bx, fy + by); ctx.scale(zb, zb); ctx.translate(-fx, -fy);
  if (shot.blur) ctx.filter = `blur(${shot.blur}px)`;
  drawCover(ctx, bgImg); ctx.filter = 'none'; ctx.restore();
  ctx.translate(fx + px, fy + py); ctx.scale(zc, zc); ctx.translate(-fx, -fy);
  if (shot.shotType !== 'wide') { ctx.fillStyle = 'rgba(255,244,222,.24)'; ctx.fillRect(0, 0, W, H); }
  const states = shot.actors.map(a => actorState(proj, shot, a, u, shot.actors.length)).map((s, i) => ({ s, a: shot.actors[i] }));
  states.forEach(({ s, a }) => { if (!anchors[a.char]) anchors[a.char] = s.head; });
  shot.elements.forEach(e => { if (ELEMENTS[e.type].space === 'world' && !e.front) drawElement(ctx, e, u, env); });
  states.slice().sort((p, q) => p.s.st.y - q.s.st.y).forEach(({ s }) => {
    if (depth && !s.st.noShadow && !s.st.lie && !s.sp.ghost && s.st.alpha > .5) { ctx.fillStyle = 'rgba(30,15,5,.15)'; ctx.beginPath(); ctx.ellipse(s.st.x + 46 * s.st.scale, s.st.y + 2, 112 * s.st.scale, 17 * s.st.scale, -.04, 0, Math.PI * 2); ctx.fill(); }
    drawCharacter(ctx, s.sp, s.st);
  });
  if (B.fg) drawCover(ctx, B.fg, true);
  shot.elements.forEach(e => { if (ELEMENTS[e.type].space === 'world' && e.front) drawElement(ctx, e, u, env); });
  ctx.restore();
  // grade & vignette (identity camera)
  const grade = shot.grade || B.grade;
  if (grade && grade !== 'none') {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cw = ctx.canvas.width, ch = ctx.canvas.height; applyGrade(ctx, grade, cw, ch, scratchFor(cw, ch)); ctx.restore();
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${grade === 'night' ? .38 : .22})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  shot.elements.forEach(e => { if (ELEMENTS[e.type].space !== 'world') drawElement(ctx, e, u, env); });
  if (proj.meta.bubbles !== false) states.forEach(({ s, a }) => {
    const l = a.lines.find(l => u >= l.start && u <= l.start + l.dur); if (!l || shot.elements.some(e => e.type === 'speech' && e.text === l.text)) return;
    bubble(ctx, l.text, (s.head.x - fx) * zc + fx + px, (s.head.y - 34 * s.st.scale - fy) * zc + fy + py, clamp((u - l.start) / .15));
  });
  if (proj.meta.subtitles) { /* সাবটাইটেল = চলমান ডায়ালগ লাইন, না থাকলে ন্যারেশন — হুবহু লেখা ও সময় */
    let sub = null;
    shot.actors.forEach(a => (a.lines || []).forEach(l => { if (l.text && u >= l.start && u <= l.start + l.dur) sub = { text: l.text, at: l.start, dur: l.dur }; }));
    if (!sub && shot.narration) sub = { text: shot.narration, at: shot.narrAt || 0, dur: shot.narrDur || shot.duration };
    if (sub) drawElement(ctx, { type: 'subtitle', text: sub.text, at: sub.at, dur: sub.dur }, u, env);
  }
}

/* ---------- transitions ---------- */
function composeTransition(ctx, A, Bc, type, p, T, S) {
  const w = A.width, h = A.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (type === 'fade') { ctx.drawImage(A, 0, 0); ctx.globalAlpha = p; ctx.drawImage(Bc, 0, 0); }
  else if (type === 'fadewhite' || type === 'fadeblack') {
    const col = type === 'fadewhite' ? '#fff' : '#000';
    ctx.drawImage(p < .5 ? A : Bc, 0, 0); ctx.globalAlpha = p < .5 ? p * 2 : (1 - p) * 2; ctx.fillStyle = col; ctx.fillRect(0, 0, w, h);
  } else if (type === 'wipe') {
    ctx.drawImage(A, 0, 0); ctx.beginPath(); const sk = h * .3, x = lerp(-sk, w + sk, easeInOut(p)); ctx.moveTo(0, 0); ctx.lineTo(x + sk, 0); ctx.lineTo(x - sk, h); ctx.lineTo(0, h); ctx.closePath(); ctx.clip(); ctx.drawImage(Bc, 0, 0);
  } else if (type === 'zoom') {
    const z = 1 + p * .6; ctx.drawImage(A, 0, 0); ctx.globalAlpha = p; ctx.translate(w / 2, h / 2); ctx.scale(lerp(1.5, 1, p), lerp(1.5, 1, p)); ctx.translate(-w / 2, -h / 2); ctx.drawImage(Bc, 0, 0);
  } else { // glitch
    const src = p < .5 ? A : Bc, rnd = mulberry(Math.floor(T * 14) + 3), amp = Math.sin(p * Math.PI), n = 18, sh = h / n;
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const off = (rnd() - .5) * 2 * amp * w * .16 * (type === 'glitch_rewind' ? -1 : 1); ctx.drawImage(src, 0, i * sh, w, sh, off, i * sh, w, sh); }
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .35 * amp; ctx.drawImage(src, -12 * amp * w / 1280, 0); ctx.fillStyle = type === 'glitch_rewind' ? '#2a4a9a' : '#9a4a2a'; ctx.globalAlpha = .18 * amp; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
    ctx.setTransform(w / W, 0, 0, w / W, 0, 0); ctx.globalAlpha = clamp(amp * 1.6);
    drawIconAt(ctx, type === 'glitch_rewind' ? 'rewind' : 'ff', W / 2, H / 2, 150);
  }
  ctx.restore();
}

let _A = null, _B = null;
function drawWatermark(ctx, proj) {
  const wm = proj.meta.watermark; if (!wm) return;
  ctx.save(); ctx.font = `700 19px ${FONT}`; const tw = ctx.measureText(wm).width, w = tw + 54, h = 38, x = W - 27 - w, y = 96; /* প্রিভিউ ব্যাজ/ফুলস্ক্রিনের নিচে, ঢাকা পড়বে না */
  ctx.globalAlpha = .92; ctx.fillStyle = '#1e1223'; rr(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#eb4138'; ctx.beginPath(); ctx.arc(x + 20, y + h / 2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 17, y + h / 2 - 4.5); ctx.lineTo(x + 24, y + h / 2); ctx.lineTo(x + 17, y + h / 2 + 4.5); ctx.closePath(); ctx.fill();
  ctx.textBaseline = 'middle'; ctx.fillText(wm, x + 36, y + h / 2 + 1); ctx.restore();
}

function renderFrame(ctx, proj, T, S = 1) {
  const cw = Math.round(W * S), ch = Math.round(H * S);
  ctx.setTransform(S, 0, 0, S, 0, 0);
  if (!proj.shots.length) { ctx.fillStyle = '#1b1624'; ctx.fillRect(0, 0, W, H); text(ctx, 'শট নেই — JSON লোড করুন', W / 2, H / 2, { size: 48, color: '#ffd21f' }); return; }
  T = clamp(T, 0, Math.max(0, proj.total - .001));
  const i = shotIndexAt(proj, T), sh = proj.shots[i], u = T - sh.start, nxt = proj.shots[i + 1];
  const tr = sh.transition, td = nxt && tr.type !== 'cut' ? Math.min(tr.dur, sh.duration * .6) : 0;
  if (td && u > sh.duration - td) {
    if (!_A || _A.width !== cw || _A.height !== ch) { _A = makeCanvas(cw, ch); _B = makeCanvas(cw, ch); }
    const ca = _A.getContext('2d'), cb = _B.getContext('2d');
    ca.setTransform(S, 0, 0, S, 0, 0); cb.setTransform(S, 0, 0, S, 0, 0);
    renderShot(ca, proj, sh, u, S); renderShot(cb, proj, nxt, 0, S);
    composeTransition(ctx, _A, _B, tr.type, clamp((u - (sh.duration - td)) / td), T, S);
    ctx.setTransform(S, 0, 0, S, 0, 0);
  } else renderShot(ctx, proj, sh, u, S);
  drawWatermark(ctx, proj);
}

/* ---------- audio envelope for lip-sync ---------- */
function envelopeFromBuffer(buf) {
  const ch = buf.getChannelData(0), step = Math.max(1, Math.floor(buf.sampleRate * .04)), env = []; let mx = 0;
  for (let i = 0; i < ch.length; i += step) { let s = 0, n = 0; for (let j = i; j < Math.min(i + step, ch.length); j += 8) { s += ch[j] * ch[j]; n++; } const r = Math.sqrt(s / Math.max(1, n)); env.push(r); if (r > mx) mx = r; }
  const sorted = [...env].sort((a, b) => a - b), peak = sorted[Math.floor(sorted.length * .98)] || mx;
  const k = peak > 0 ? 1 / (peak * .8) : 1; return env.map(v => Math.max(0, Math.min(1, v * k - .06))); /* নয়েজ গেট: বিরতিতে মুখ বন্ধ */
}
