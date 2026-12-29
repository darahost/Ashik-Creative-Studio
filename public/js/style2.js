'use strict';
/* Cartoon Studio — "outline cartoon" look: ink lines, big heads, word-highlight captions,
   speech bubbles, title card, story backgrounds, rickshaw/cycle passengers. */
const INK = '#4b2b1c';
const OLD_SAMPLE_JSON = JSON.stringify(SAMPLE_PROJECT);
let CUR_CHARS = {}, INK_ON = false;

/* every opaque shape gets a dark outline; thick strokes (arms, legs, poles) get a dark edge */
function inked(ctx, width, fn) {
  if (INK_ON) return fn();
  INK_ON = true;
  const fill = ctx.fill, stroke = ctx.stroke;
  const solid = s => typeof s === 'string' && !(s.startsWith('rgba') && parseFloat(s.split(',')[3]) < .8);
  const lw = () => { const m = ctx.getTransform(); return width / (Math.hypot(m.a, m.b) || 1); };
  const edge = (w, extra) => { const s = ctx.strokeStyle, l = ctx.lineWidth, j = ctx.lineJoin; ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineJoin = 'round'; stroke.apply(ctx, extra || []); ctx.strokeStyle = s; ctx.lineWidth = l; ctx.lineJoin = j; };
  ctx.fill = function (...a) { fill.apply(ctx, a); if (solid(ctx.fillStyle) && ctx.globalAlpha > .7) edge(lw()); };
  ctx.stroke = function (...a) { if (ctx.lineWidth >= 9 && solid(ctx.strokeStyle)) edge(ctx.lineWidth + lw() * 2, a); stroke.apply(ctx, a); };
  try { return fn(); } finally { delete ctx.fill; delete ctx.stroke; INK_ON = false; }
}
const _char = drawCharacter;
drawCharacter = function (ctx, sp, st) { return inked(ctx, 1.9, () => _char(ctx, sp, st)); };
const _prop = drawProp;
drawProp = function (ctx, id, el, t, spin, moving) {
  if (/^(rain|stars|smoke|rainbow|cloud|net|lightning|grass)$/.test(id)) return _prop(ctx, id, el, t, spin, moving);
  inked(ctx, 1.7, () => _prop(ctx, id, el, t, spin, moving));
  if (el.passengers && (id === 'rickshaw' || id === 'cycle' || id === 'van')) {
    const seats = id === 'rickshaw' ? [[-138, -140], [-84, -140]] : id === 'van' ? [[-140, -100], [-70, -100]] : [[-92, -112]];
    [].concat(el.passengers).slice(0, seats.length).forEach((cid, i) => {
      const sp = resolveChar(cid, CUR_CHARS[cid]), s = .92 * sp.scale, [x, y] = seats[i];
      drawCharacter(ctx, sp, { x, y: y + 108 * s, scale: s, t: t + i, expr: 'happy', blink: 1, mouth: 0, look: 'front', headRot: Math.sin(t * 2 + i) * 2, sit: true, noShadow: true, pose: GESTURES.idle.f(t) });
    });
    if (id === 'rickshaw') inked(ctx, 2.2, () => { pR(ctx, -176, -132, 136, 40, el.color || '#c8353a', 10); for (let i = 0; i < 6; i++) pC(ctx, -160 + i * 22, -112, 6, ['#ffd21f', '#35a0a0', '#fff'][i % 3]); });
  }
};
/* bigger, storybook-style heads */
const _head = drawHead;
drawHead = function (ctx, sp, skin, st) { ctx.save(); ctx.translate(0, -262); ctx.scale(1.2, 1.2); ctx.translate(0, 262); _head(ctx, sp, skin, st); ctx.restore(); };

/* ---------- captions, bubbles, title card ---------- */
function wrapWords(ctx, str, size, max) {
  const out = []; let line = '';
  String(str).split(/\s+/).filter(Boolean).forEach(w => { const t = line ? line + ' ' + w : w; if (line && measure(ctx, t, size) > max) { out.push(line); line = w; } else line = t; });
  if (line) out.push(line); return out;
}
ELEMENTS.subtitle.label = 'ক্যাপশন (হলুদ শব্দ হাইলাইট)';
ELEMENTS.subtitle.draw = function (ctx, el, p) {
  /* পুরো লাইনই দেখা যাবে: আগে ৭ শব্দের গ্রুপে ভাগ করে দেখানো হতো বলে
     শেষ শব্দ (যেমন "পড়ে") দেখা যেত না/কাটা পড়ত। এখন পুরো লেখা
     ফ্রেমের ভেতরে লাইন ভেঙে, দরকারে ফন্ট ছোট করে, সব শব্দ দেখায়;
     চলতি শব্দ হলুদ হাইলাইট থাকে। 16:9 ও 9:16 দুটোতেই। */
  const words = String(el.text || '').split(/\s+/).filter(Boolean); if (!words.length) return;
  const maxW = W - 70, maxLines = isPortrait() ? 3 : 2;
  let size = 22, lines = []; /* সবচেয়ে ছোট পড়া-যায় ডিফল্ট (720p-তে 22px), লম্বা লাইনে আরও ছোট */
  const wrap = sz => { const ls = []; let cur = [];
    words.forEach((w, i) => { const t = cur.concat(i);
      if (cur.length && measure(ctx, t.map(j => words[j]).join(' '), sz) > maxW) { ls.push(cur); cur = [i]; }
      else cur = t; });
    if (cur.length) ls.push(cur); return ls; };
  lines = wrap(size);
  while (lines.length > maxLines && size > 16) { size -= 2; lines = wrap(size); }
  /* একটা লাইনও যেন ফ্রেম ছাড়িয়ে না যায় (লম্বা এক শব্দ হলেও) */
  const widest = Math.max(...lines.map(l => measure(ctx, l.map(j => words[j]).join(' '), size)));
  if (widest > maxW) size = Math.max(14, size * maxW / widest);
  const at = clamp(p.u / Math.max(.1, p.dur * .92)) * (words.length - .01), wi = Math.floor(at);
  const lh = size * 1.25, bh = lines.length * lh + 12;
  const bw = Math.min(W - 24, Math.max(...lines.map(l => measure(ctx, l.map(j => words[j]).join(' '), size))) + 28);
  let y = isPortrait() ? H * .82 : H - 14 - bh / 2;
  y = clamp(y, bh / 2 + 12, H - bh / 2 - 12);
  ctx.save(); ctx.globalAlpha *= p.f; ctx.fillStyle = 'rgba(0,0,0,.66)';
  rr(ctx, W / 2 - bw / 2, y - bh / 2, bw, bh, 10); ctx.fill(); ctx.restore();
  const space = measure(ctx, 'ক ক', size) - measure(ctx, 'কক', size);
  lines.forEach((l, li) => {
    const full = l.map(j => words[j]).join(' ');
    let x = W / 2 - measure(ctx, full, size) / 2;
    const ly = y - bh / 2 + 6 + lh * (li + .5);
    l.forEach(j => { const ww = measure(ctx, words[j], size);
      text(ctx, words[j], x, ly, { size, align: 'left', color: j === wi ? '#ffd32a' : '#fff', stroke: '#1c0f08', strokeW: size * .14 });
      x += ww + space; });
  });
};
function bubble(ctx, str, x, y, a = 1) {
  const size = 30, lines = wrapWords(ctx, str, size, 290), w = Math.max(...lines.map(l => measure(ctx, l, size))) + 40, h = lines.length * size * 1.3 + 22;
  const cx = clamp(x, w / 2 + 12, W - w / 2 - 12), top = clamp(y - h - 22, 70, H - h - 120);
  ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.fillStyle = '#fff';
  rr(ctx, cx - w / 2, top, w, h, 18); ctx.fill(); ctx.stroke();
  const tx = clamp(x, cx - w / 2 + 26, cx + w / 2 - 26);
  ctx.beginPath(); ctx.moveTo(tx - 13, top + h - 2); ctx.lineTo(tx, top + h + 20); ctx.lineTo(tx + 13, top + h - 2); ctx.fill(); ctx.stroke(); ctx.fillRect(tx - 11, top + h - 6, 22, 6);
  lines.forEach((l, i) => text(ctx, l, cx, top + 11 + size * .65 + i * size * 1.3, { size, color: '#241710' }));
  ctx.restore();
}
ELEMENTS.speech.label = 'স্পিচ বাবল';
ELEMENTS.speech.draw = function (ctx, el, p, env) { let [x, y] = elPos(el, this.defPos, env); bubble(ctx, String(el.text || ''), x, y + 20, p.f); };

ELEMENTS.titlecard = {
  label: 'টাইটেল কার্ড (বাম-উপরে)', space: 'screen', dur: 3.5, defPos: [.02, .05], example: { type: 'titlecard', text: 'রিকশার ঘণ্টি', sub: 'পরিবারের গল্প', at: 0, dur: 3.5 },
  draw(ctx, el, p) {
    const title = String(el.text || ''), sub = String(el.sub || ''), w = Math.max(measure(ctx, title, 52), measure(ctx, sub, 26)) + 56;
    ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(26 - (1 - easeOut(p.k)) * 260, 28);
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, 0, 0, w, sub ? 112 : 78, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d3352c'; rr(ctx, 9, 11, 9, sub ? 90 : 56, 4); ctx.fill();
    if (sub) text(ctx, sub, 32, 28, { size: 26, color: '#c4352c', align: 'left' });
    text(ctx, title, 32, sub ? 75 : 41, { size: 52, color: '#241710', align: 'left' }); ctx.restore();
  }
};
ELEMENT_IDS.push('titlecard');

/* ---------- story backgrounds ---------- */
const _b = (c, x, y, w, h, col, r = 4) => pR(c, x, y, w, h, col, r);
function hills(c, y) { c.fillStyle = '#8fae8a'; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 80) c.lineTo(x, y - 50 - hash01(x + 3) * 70); c.lineTo(W, y); c.fill(); }
function gourds(c, x, y, w) {
  pL(c, [[x, y + 200], [x, y]], '#8a5a34', 11); pL(c, [[x + w, y + 200], [x + w, y]], '#8a5a34', 11); pL(c, [[x - 10, y], [x + w + 10, y]], '#8a5a34', 11);
  const r = mulberry(x | 0); for (let i = 0; i < w / 9; i++) pC(c, x + r() * w, y + (r() - .5) * 46, 14 + r() * 9, i % 2 ? '#4f9a3f' : '#3f8436');
  for (let i = 0; i < 5; i++) { const gx = x + 25 + i * (w - 50) / 4, l = 30 + r() * 26; pL(c, [[gx, y + 12], [gx, y + 40]], '#3f8436', 3); pE(c, gx, y + 42 + l, 15, l, '#a9d67a'); }
  for (let i = 0; i < 6; i++) pC(c, x + r() * w, y + (r() - .5) * 30, 6, '#fffdf2');
}
Object.assign(BACKGROUNDS, {
  primary_school: { label: 'প্রাথমিক বিদ্যালয়', grade: 'none', draw: c => {
    skyFor(c, 'day', 430); ground(c, 500, 'day'); _b(c, 0, 498, W, 70, '#8fbf5a', 0);
    _b(c, 170, 235, 940, 300, '#f4e0ac'); pP(c, [[120, 240], [200, 150], [1080, 150], [1160, 240]], '#b4483a');
    for (const x of [225, 340, 455, 760, 875, 990]) { _b(c, x, 310, 74, 110, '#2f6a52'); _b(c, x + 35, 310, 5, 110, '#1f4a38'); }
    _b(c, 590, 345, 110, 190, '#6a3f28'); _b(c, 643, 345, 5, 190, '#452818');
    _b(c, 430, 180, 420, 62, '#1f5a3f', 8); text(c, 'প্রাথমিক বিদ্যালয়', 640, 212, { size: 38 });
    pP(c, [[560, 535], [730, 535], [830, 720], [430, 720]], '#d9b47a'); _b(c, 1160, 420, 130, 150, '#a9503a'); } },
  shop_row: { label: 'হাটের দোকানপাট', grade: 'none', draw: c => {
    skyFor(c, 'day', 420); ground(c, 505, 'day');
    [['মুদি দোকান', '#2f6a52', 20], ['ধানের আড়ত', '#a8352c', 440], ['চায়ের দোকান', '#2f6a8a', 860]].forEach(([n, col, x]) => {
      _b(c, x, 240, 400, 290, '#8a5a34'); pP(c, [[x - 16, 245], [x + 30, 160], [x + 370, 160], [x + 416, 245]], '#9aa4aa');
      for (let k = 0; k < 9; k++) pL(c, [[x + 46 + k * 39, 166], [x + 24 + k * 44, 240]], '#7a848a', 2);
      _b(c, x + 40, 252, 320, 46, col, 6); text(c, n, x + 200, 276, { size: 32 });
      _b(c, x + 24, 310, 352, 180, '#3a2416');
      for (let r = 0; r < 3; r++) { for (let k = 0; k < 11; k++) _b(c, x + 34 + k * 31, 322 + r * 56, 24, 40, ['#d3432f', '#f4c430', '#3f8fc0', '#5aa84a', '#d96aa5'][(k + r * 2) % 5], 5); _b(c, x + 24, 362 + r * 56, 352, 8, '#a9703f', 1); }
      _b(c, x + 10, 488, 380, 42, '#a9703f'); }); } },
  fair: { label: 'মেলা (নাগরদোলা)', grade: 'none', draw: c => {
    skyFor(c, 'day', 430); ground(c, 505, 'day');
    pL(c, [[950, 530], [1040, 260], [1130, 530]], '#7a5030', 14);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; pL(c, [[1040, 260], [1040 + Math.cos(a) * 190, 260 + Math.sin(a) * 190]], '#a9703f', 7); }
    c.strokeStyle = '#8a5a34'; c.lineWidth = 12; c.beginPath(); c.arc(1040, 260, 190, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; _b(c, 1040 + Math.cos(a) * 190 - 27, 260 + Math.sin(a) * 190 - 6, 54, 42, ['#d3432f', '#f4c430', '#3f8fc0', '#5aa84a'][i % 4], 10); }
    [['#c8453a', 30], ['#3f70a8', 290], ['#3f8a5a', 550]].forEach(([col, x]) => { _b(c, x + 14, 380, 10, 160, '#7a5030'); _b(c, x + 216, 380, 10, 160, '#7a5030'); pP(c, [[x - 6, 395], [x + 30, 335], [x + 210, 335], [x + 246, 395]], col); _b(c, x + 8, 465, 224, 75, '#a9703f'); for (let k = 0; k < 7; k++) pC(c, x + 32 + k * 30, 458, 13, ['#fff', '#f4c430', '#e8552f', '#3f8fc0'][k % 4]); });
    for (let i = 0; i < 16; i++) pE(c, 745 + (i % 4) * 34, 190 + Math.floor(i / 4) * 40, 16, 20, ['#e8344f', '#ffd21f', '#3f9ad9', '#e96aa8'][(i + Math.floor(i / 4)) % 4]); } },
  rain_city: { label: 'বৃষ্টিভেজা শহরের রাস্তা', grade: 'cool', draw: c => {
    const g = c.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#4a5468'); g.addColorStop(1, '#8b95a6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = mulberry(71); for (let x = -10; x < W; x += 170) { const h = 200 + r() * 180; _b(c, x, 480 - h, 156, h, ['#aab0b8', '#b8aca0', '#9aa8b4'][Math.floor(r() * 3)]); for (let y = 500 - h; y < 420; y += 44) for (let k = 0; k < 4; k++) _b(c, x + 14 + k * 36, y, 22, 26, '#56687c', 2); _b(c, x + 8, 420, 140, 60, '#7a4a3a'); }
    _b(c, 0, 478, W, 40, '#8f8a82', 0); _b(c, 0, 518, W, 202, '#45485a', 0); for (let i = 0; i < 9; i++) _b(c, 30 + i * 150, 640, 80, 9, '#e8e4d8', 2);
    for (let i = 0; i < 14; i++) pE(c, r() * W, 550 + r() * 150, 40 + r() * 70, 6, 'rgba(170,190,220,.35)');
    pL(c, [[1150, 500], [1150, 300]], '#4a515a', 10); _b(c, 1070, 270, 160, 80, '#2f5a8a', 8); text(c, 'বাস স্ট্যান্ড', 1150, 310, { size: 27 }); } },
  gourd_yard: { label: 'টিনের ঘর ও লাউয়ের মাচা', grade: 'none', draw: c => {
    skyFor(c, 'day', 420); hills(c, 470); palm(c, 90, 480, 300, 22, 6); ground(c, 490, 'day');
    tinHouse(c, 190, 520, 540, 235, '#d9b07a', '#8f9aa2'); gourds(c, 820, 340, 400);
    _at(c, 'stove', 110, 590, .8); _at(c, 'kolshi', 690, 570, .75); _at(c, 'kolshi', 750, 578, .55); _at(c, 'haystack', 1250, 560, .9); } },
  mango_yard: { label: 'আমতলা (কুঁড়েঘর, খড়ের গাদা)', grade: 'none', draw: c => {
    skyFor(c, 'sunset', 420); hills(c, 470); ground(c, 490, 'day');
    thatchHut(c, 60, 505, 300, 200); thatchHut(c, 930, 505, 300, 200); _at(c, 'haystack', 300, 560, .85); _at(c, 'mango_tree', 700, 545, 1.15); _at(c, 'tubewell', 1010, 565, .85); _at(c, 'kolshi', 380, 575, .6); } }
});
Object.keys(BACKGROUNDS).forEach(k => { const d = BACKGROUNDS[k].draw; BACKGROUNDS[k].draw = (c, ...a) => inked(c, 1.5, () => d(c, ...a)); });

/* ---------- new sample story in this style ---------- */
(() => {
  const A = (char, x, o = {}) => Object.assign({ char, x }, o);
  const S = (bg, narration, actors, o = {}) => Object.assign({ bg, narration, actors, duration: 4.5 }, o);
  const fam = x => [A('abba', x[0], { expression: 'happy' }), A('amma', x[1], { expression: 'happy' })];
  Object.assign(SAMPLE_PROJECT, {
    meta: { title: 'রিকশার ঘণ্টি', fps: 30, watermark: 'Cartoon Studio Bangla', subtitles: true },
    characters: { ami: 'ami_kid', abba: { preset: 'rickshaw_puller' }, amma: 'hijab_girl', mitu: 'child_girl', friend: 'student_boy' },
    shots: [
      S('rain_city', 'রিকশার ঘণ্টি শুনলেই আমার আব্বার কথা মনে পড়ে।', [], { elements: [{ type: 'rickshaw', pos: [.1, .95], rider: 'abba', passengers: ['ami', 'mitu'], move: { to: [.62, .95], dur: 5 }, dur: 5 }, { type: 'rain', pos: [.5, 1], front: true, dur: 5 }, { type: 'titlecard', text: 'রিকশার ঘণ্টি', sub: 'পরিবারের গল্প', dur: 4 }], duration: 5 }),
      S('gourd_yard', 'আমাগো বাড়ি গ্রামে, সামনে ছোট্ট একটা উঠান।', [A('ami', .42, { expression: 'happy' })]),
      S('gourd_yard', 'আব্বা, আম্মা, আমি আর ছোট বোন মিতু।', fam([.3, .45]).concat([A('ami', .6, { expression: 'happy' }), A('mitu', .72, { expression: 'happy' })])),
      S('shop_row', 'আব্বা হাটে ধান মাপার কাজ করত।', [A('abba', .45, { gesture: 'auto' }), A('ami', .3)], { shot: 'medium' }),
      S('primary_school', 'স্কুলে আমি সবাইরে কইতাম আব্বা অফিসে চাকরি করে।', [A('ami', .4, { gesture: 'auto', lines: [{ text: 'আমার আব্বা অফিসার!', start: .6 }] }), A('friend', .62, { expression: 'surprised' })], { duration: 5 }),
      S('mango_yard', 'আব্বা হাসে, কিন্তু কিছু কয় না।', [A('abba', .36, { expression: 'happy', gesture: 'auto', lines: [{ text: 'মন দিয়া পড়িস বাপ', start: .8 }] }), A('ami', .62, { expression: 'happy' })], { duration: 5 }),
      S('fair', 'সেই বছর শহরে একটা মেলা হইল।', [A('ami', .42, { expression: 'happy' }), A('friend', .56, { expression: 'happy' })]),
      S('rain_city', 'ফেরার পথে রিকশাওয়ালারে দেইখা আমি থমকে গেলাম।', [A('ami', .24, { expression: 'surprised' })], { elements: [{ type: 'rickshaw', pos: [.66, .95], rider: 'abba' }, { type: 'rain', pos: [.5, 1], front: true }], duration: 5 })
    ]
  });
  SAMPLE_PROJECT.shots.forEach(s => (s.elements || []).forEach(e => { if (e.at == null) e.at = 0; if (e.dur == null) e.dur = s.duration; }));
})();
