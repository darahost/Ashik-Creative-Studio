'use strict';
/* Cartoon Studio — পুরনো দৃশ্যে নতুন ধাঁচ + আরও দৃশ্য, চরিত্র, অবজেক্ট, এলিমেন্ট, অভিনয় */

/* ---------- দিনের আকাশ, মাটি, টিনের ঘর, ঘরের দেয়াল: সব দৃশ্যে একই ধাঁচ ---------- */
const _sky6 = skyFor, _ground6 = ground, _room6 = _room;
skyFor = function (ctx, mood, h) { if (mood === 'day' || mood === 'sepia') return hazeSky(ctx); return _sky6(ctx, mood, h); };
ground = function (ctx, y, mood) { if (mood === 'night') return _ground6(ctx, y, mood); noInk(ctx, () => { ctx.fillStyle = '#7fa458'; ctx.fillRect(0, y - 40, W, 44); }); dirtYard(ctx, y); };
tinHouse = function (ctx, x, y, w, h) { villageHouse(ctx, x, y, w, h * .75); };
_room = function (c, wall, floor) {
  _room6(c, wall, floor);
  noInk(c, () => {
    for (let x = 0; x < W; x += 36) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x, 0, 12, 536); }
    const g = c.createLinearGradient(0, 0, 0, 536); g.addColorStop(0, 'rgba(60,35,15,.22)'); g.addColorStop(.3, 'rgba(60,35,15,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 536);
    c.fillStyle = shade(wall, -.22); c.fillRect(0, 516, W, 20);
    for (let i = 0; i < 9; i++) pL(c, [[0, 560 + i * 20 + i * i], [W, 560 + i * 20 + i * i]], 'rgba(70,40,20,.14)', 2);
  });
};

/* ---------- নতুন দৃশ্য ---------- */
const _win = (c, x, y, w, h) => { pR(c, x, y, w, h, '#bfe0ee', 4); noInk(c, () => { pE(c, x + w * .3, y + h * .8, w * .4, h * .3, '#7fa964'); pE(c, x + w * .75, y + h * .85, w * .4, h * .35, '#5d8c48'); }); for (let i = 1; i < 4; i++) pR(c, x + i * w / 4 - 3, y, 6, h, '#6e4526', 1); pR(c, x, y + h / 2 - 3, w, 6, '#6e4526', 1); };
const PACK6_BG = {
  village_road: ['গ্রামের কাঁচা রাস্তা', 'none', c => { hazeSky(c); richPalm(c, 120, 500, 340, 30); richPalm(c, 1180, 500, 300, -34); dirtYard(c, 500); noInk(c, () => { c.fillStyle = '#86ac52'; c.beginPath(); c.moveTo(0, 505); c.lineTo(560, 505); c.lineTo(160, H); c.lineTo(0, H); c.fill(); c.beginPath(); c.moveTo(W, 505); c.lineTo(720, 505); c.lineTo(1120, H); c.lineTo(W, H); c.fill(); }); villageHouse(c, 190, 505, 180, 80); villageHouse(c, 900, 505, 190, 85); _at(c, 'mango_tree', 1060, 540, .8); _at(c, 'bamboo_fence', 130, 590, .9); _fg(c); }],
  boat_ghat: ['নৌকা ঘাট (বাঁশের সাঁকো)', 'none', c => { hazeSky(c); richPalm(c, 90, 410, 260, 20); c.fillStyle = _grad(c, 400, H, '#8cc8dc', '#3f86a8'); c.fillRect(0, 400, W, 320); noInk(c, () => { for (let i = 0; i < 44; i++) pR(c, (i * 197) % W, 412 + (i * 43) % 290, 70, 3, 'rgba(255,255,255,.4)', 1); }); _at(c, 'boat', 880, 540, 1); _at(c, 'boat', 1100, 460, .55); for (let i = 0; i < 7; i++) pL(c, [[40 + i * 80, H], [40 + i * 80, 560]], '#7a5030', 12); pR(c, 0, 590, 540, 34, '#b4804a', 3); noInk(c, () => { for (let i = 1; i < 18; i++) pL(c, [[i * 30, 590], [i * 30, 624]], 'rgba(80,45,20,.45)', 2); }); }],
  mud_room: ['গ্রামের ঘরের ভেতর', 'none', c => { plankWall(c, 0, 540, W, 540, '#c49664'); c.fillStyle = '#9a6e46'; c.fillRect(0, 540, W, 180); _win(c, 850, 150, 230, 180); pR(c, 70, 250, 300, 14, '#7a5030', 2); pots(c, 130, 250); pots(c, 270, 250); _bed(c, 420, 610, 360, '#d9c4a0', '#7a5030'); _at(c, 'lantern', 1150, 600, .9); _at(c, 'hand_fan', 620, 250, 1); }],
  cook_yard: ['উঠানের রান্নার জায়গা', 'none', c => { hazeSky(c); richPalm(c, 1200, 500, 320, -28); dirtYard(c); villageHouse(c, 60, 535, 420, 180); gourdTrellis(c, 860, 370, 320); clayOven(c, 640, 600); _at(c, 'pot', 640, 548, 1); pots(c, 730, 600); _at(c, 'kula', 520, 600, 1); _fg(c); }],
  cow_shed: ['গোয়ালঘর ও খড়ের গাদা', 'none', c => { hazeSky(c); dirtYard(c); _at(c, 'haystack', 1030, 570, 1.25); plankWall(c, 130, 520, 560, 150, '#a97a4a'); rustyTin(c, 130, 372, 560, 90); for (const x of [150, 410, 670]) pL(c, [[x, 540], [x, 370]], '#7a5030', 14); _at(c, 'cow', 300, 560, .85); _at(c, 'cow', 540, 565, .75, '#8a5a3a'); _fg(c); }],
  class_room: ['শ্রেণিকক্ষ (বেঞ্চসহ)', 'none', c => { _room(c, '#e8d9b4', '#9a7a50'); _win(c, 50, 150, 190, 190); _win(c, 1040, 150, 190, 190); pR(c, 360, 140, 560, 250, '#6e4526', 6); pR(c, 378, 156, 524, 218, '#23503c', 2); text(c, 'অ  আ  ই  ঈ', 640, 225, { size: 54 }); text(c, '১ + ২ = ৩', 640, 315, { size: 40, color: '#ffe9a0' }); for (const x of [220, 640, 1060]) _at(c, 'bench', x, 690, .85); }],
  office_room: ['অফিস ঘর (টেবিল ও ফাইল)', 'none', c => { _room(c, '#dfd6c0', '#8a7558'); _win(c, 90, 140, 240, 200); wallClock(c, 640, 100); wallCalendar(c, 790, 110); for (const x of [1000, 1110]) { pR(c, x, 260, 100, 280, '#7a8088', 3); for (let j = 0; j < 4; j++) pR(c, x + 30, 296 + j * 68, 40, 9, '#d8dce0', 3); } _at(c, 'table', 620, 620, 1.3); _at(c, 'file_stack', 540, 456, 1); _at(c, 'file_stack', 720, 456, .7); }],
  city_footpath: ['শহরের ফুটপাত ও দোকান', 'none', c => { hazeSky(c, '#a8c8e0', '#e8e4d4'); const r = mulberry(52); for (let x = 0; x < W; x += 160) { const h = 230 + r() * 170; pR(c, x + 4, 500 - h, 150, h, ['#d8c4a4', '#b4c4cc', '#ccaaa4', '#bcc4a8'][Math.floor(r() * 4)], 3); noInk(c, () => { for (let y = 520 - h; y < 370; y += 46) for (let k = 0; k < 3; k++) pR(c, x + 22 + k * 42, y, 26, 30, '#5a7488', 2); }); pR(c, x + 16, 410, 126, 90, '#4a3020', 3); pR(c, x + 8, 386, 142, 28, ['#a84438', '#3f6a8a', '#4f8a5a'][Math.floor(r() * 3)], 4); } pR(c, 0, 498, W, 100, '#c4bcac', 0); noInk(c, () => { for (let i = 0; i < 20; i++) pL(c, [[i * 70, 500], [i * 70 - 40, 596]], 'rgba(90,80,60,.3)', 2); }); pR(c, 0, 596, W, 124, '#54545e', 0); _at(c, 'lamp_post', 160, 560, .9); }],
  bus_inside: ['বাসের ভেতর', 'none', c => { c.fillStyle = '#c8d0c4'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) _win(c, 60 + i * 300, 130, 260, 250); pL(c, [[0, 70], [W, 70]], '#8d99a6', 12); for (let i = 0; i < 12; i++) pL(c, [[50 + i * 110, 72], [50 + i * 110, 112]], '#c8a040', 5); c.fillStyle = '#6a6e76'; c.fillRect(0, 540, W, 180); for (let i = 0; i < 5; i++) { pR(c, 20 + i * 265, 420, 170, 190, '#2f6a8a', 26); pR(c, 36 + i * 265, 436, 138, 34, '#3f80a0', 12); } }],
  train_inside: ['ট্রেনের কামরা', 'none', c => { _room(c, '#c9b490', '#6a5a48'); for (const x of [90, 500, 910]) _win(c, x, 140, 280, 230); pR(c, 0, 80, W, 18, '#7a5030', 2); for (let i = 0; i < 5; i++) pR(c, 120 + i * 250, 40, 90, 40, ['#8a4a3a', '#3a5a7a', '#5a7a4a'][i % 3], 8); for (const x of [30, 440, 850]) { pR(c, x, 430, 390, 90, '#2f7a54', 18); pR(c, x, 520, 390, 60, '#3a8a62', 8); } }]
};

/* ---------- অবজেক্ট ---------- */
const PACK6_PROPS = {
  bamboo_fence: ['বাঁশের বেড়া', 'street', 260, 130, c => { for (let i = 0; i < 9; i++) pL(c, [[-120 + i * 30, 0], [-116 + i * 30, -120 + (i % 2) * 10]], '#b4904e', 10); pL(c, [[-130, -36], [130, -42]], '#8a6a34', 8); pL(c, [[-130, -86], [130, -92]], '#8a6a34', 8); }, '#b4904e'],
  hand_fan: ['তালপাখা', 'home', 140, 180, c => { pL(c, [[0, 0], [0, -92]], '#8a5a34', 11); pE(c, 0, -130, 66, 52, '#d9bc72'); for (let i = -3; i <= 3; i++) pL(c, [[0, -90], [i * 19, -172 + Math.abs(i) * 7]], '#a98a44', 3); }, '#d9bc72'],
  kula: ['কুলা', 'tool', 160, 80, c => { pP(c, [[-72, -4], [72, -4], [52, -66], [-52, -66]], '#d0ac66'); pL(c, [[-52, -66], [52, -66]], '#8a6a34', 9); for (let i = -4; i <= 4; i++) pL(c, [[i * 14, -8], [i * 11, -60]], '#a98a44', 2.5); }, '#d0ac66'],
  polo: ['পলো (মাছ ধরার)', 'tool', 150, 160, c => { for (let i = -4; i <= 4; i++) pL(c, [[i * 17, 0], [i * 6, -148]], '#a9844a', 5); for (const [y, w] of [[-10, 68], [-68, 48], [-138, 24]]) pL(c, [[-w, y], [w, y]], '#7a5a30', 6); }, '#a9844a'],
  jaanta: ['যাঁতা', 'tool', 150, 100, c => { pE(c, 0, -22, 70, 22, '#8a8880'); pE(c, 0, -46, 62, 20, '#b0ada4'); pL(c, [[34, -50], [34, -92]], '#7a5030', 11); pC(c, 0, -48, 9, '#5a5850'); }, '#b0ada4'],
  matka: ['মটকা', 'home', 130, 160, c => { pE(c, 0, -68, 62, 68, '#a9583a'); pR(c, -34, -160, 68, 28, '#8a4228', 8); noInk(c, () => { pE(c, -24, -92, 9, 26, 'rgba(255,215,180,.4)', .4); pL(c, [[-60, -66], [60, -66]], 'rgba(90,35,15,.5)', 4); }); }, '#a9583a'],
  clothes_line: ['কাপড় শুকানোর দড়ি', 'home', 320, 190, (c, col, t) => { for (const x of [-150, 150]) pL(c, [[x, 0], [x, -180]], '#7a5030', 9); pL(c, [[-150, -172], [0, -160], [150, -172]], '#4a3a2a', 3); ['#c8453a', '#3f80a8', '#e8b030', '#5a9a5a'].forEach((k, i) => { const x = -126 + i * 68, s = Math.sin(t * 2 + i) * 5; pP(c, [[x, -167], [x + 50, -165], [x + 48 + s, -72 - (i % 2) * 14], [x + 4 + s, -76 - (i % 2) * 14]], k); }); }, '#c8453a'],
  paddy_heap: ['ধানের স্তূপ', 'nature', 220, 100, c => { c.fillStyle = '#e0b84a'; c.beginPath(); c.moveTo(-105, 0); c.quadraticCurveTo(0, -180, 105, 0); c.closePath(); c.fill(); const r = mulberry(4); noInk(c, () => { for (let i = 0; i < 70; i++) { const x = (r() - .5) * 150; pE(c, x, -r() * (80 - Math.abs(x)) , 4, 2, '#f8dc80', r() * 3); } }); }, '#e0b84a'],
  handcart: ['ঠেলাগাড়ি', 'vehicle', 320, 150, (c, col, t, sp) => { pR(c, -130, -92, 230, 24, col, 4); pL(c, [[96, -82], [164, -112]], '#7a5030', 10); for (let i = 0; i < 4; i++) pR(c, -122 + i * 54, -138, 50, 46, '#c9a46a', 10); wheel(c, -40, -44, 44, sp, true); }, '#8a5a34'],
  file_stack: ['ফাইলের স্তূপ', 'item', 130, 90, c => { ['#c8453a', '#3f80a8', '#e8dcc0', '#5a9a5a', '#e8b030'].forEach((k, i) => pR(c, -58 + (i % 2) * 8, -15 - i * 15, 112, 14, k, 2)); }, '#c8453a'],
  tea_set: ['চায়ের কেটলি ও কাপ', 'item', 190, 100, (c, col, t) => { pE(c, -40, -34, 36, 34, col); pL(c, [[-10, -40], [22, -66]], col, 9); c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(-40, -66, 22, Math.PI, 0); c.stroke(); for (const x of [34, 70]) pR(c, x, -34, 26, 34, 'rgba(230,200,150,.95)', 5); noInk(c, () => { for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; pC(c, 22 + Math.sin(k * 7) * 7, -74 - k * 46, 6 + k * 9, `rgba(255,255,255,${(1 - k) * .5})`); } }); }, '#b8c0c8'],
  letterbox: ['ডাকবাক্স', 'street', 100, 190, (c, col) => { pR(c, -11, -80, 22, 80, '#5a5f68', 3); pR(c, -42, -180, 84, 108, col, 30); pR(c, -26, -144, 52, 9, '#2a1a10', 3); text(c, 'ডাক', 0, -102, { size: 30 }); }, '#c8353a']
};
Object.assign(PROPS, PACK6_PROPS);
Object.entries(PACK6_PROPS).forEach(([id, [label, cat, w, h]]) => {
  const example = { type: id, pos: [.5, .93], size: 1, at: 0, dur: 4 };
  ELEMENTS[id] = { label, cat, space: 'world', dur: 4, defPos: example.pos, example, prop: true, w, h,
    draw(ctx, el, p, env) {
      let [x, y] = elPos(el, this.defPos, env), moving = false;
      if (el.move && Array.isArray(el.move.to)) { const k = clamp((p.u - (el.move.at || 0)) / (el.move.dur || p.dur)); x = lerp(x, el.move.to[0] * W, k); y = lerp(y, el.move.to[1] * H, k); moving = k > 0 && k < 1; }
      let s = +el.size > 0 && +el.size < 8 ? +el.size : 1; [x, s] = fitWorld(x, w, s);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); ctx.scale(el.flip ? -s : s, s);
      drawProp(ctx, id, el, p.u, moving ? p.u * 7 * (el.flip ? -1 : 1) : 0, moving); ctx.restore();
    } };
  ELEMENT_IDS.push(id);
});
Object.entries(PACK6_BG).forEach(([id, [label, grade, draw]]) => { BACKGROUNDS[id] = { label, grade, draw: c => inked(c, 1.5, () => draw(c)) }; });

/* ---------- পর্দার এলিমেন্ট ---------- */
_screen('lightning_flash', 'বিদ্যুৎ চমক', 3, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const k = p.u % 1.4; if (k > .22) return; ctx.fillStyle = `rgba(235,240,255,${(.22 - k) * 3.4})`; ctx.fillRect(0, 0, W, H); pL(ctx, [[820, 0], [770, 130], [830, 140], [740, 320]], '#ffffff', 7); }));
_screen('petals', 'ফুল ঝরা', 5, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 44; i++) { const y = (hash01(i + 8) * H + p.u * (55 + hash01(i) * 70)) % (H + 30) - 15; pE(ctx, (hash01(i + 70) * W + Math.sin(p.u * 1.6 + i) * 36 + W) % W, y, 10, 6, ['#ff8ab0', '#ffd1dc', '#fff3f0', '#f4a21f'][i % 4], p.u * 1.5 + i); } }));
_screen('fireflies', 'জোনাকি', 5, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 30; i++) { const x = hash01(i + 1) * W + Math.sin(p.u * .8 + i) * 50, y = 180 + hash01(i + 33) * 460 + Math.cos(p.u * 1.1 + i * 2) * 36, a = .4 + .6 * Math.abs(Math.sin(p.u * 2.4 + i)); _glow(ctx, x, y, 16, `rgba(230,255,120,${a})`); pC(ctx, x, y, 2.6, '#f8ffb0'); } }));
_screen('shock_lines', 'চমকে ওঠার রেখা', 1.6, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20 + hash01(i) * .1, r0 = 330 + hash01(i + 5 + Math.floor(p.u * 12)) * 110; pP(ctx, [[W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * .6], [W / 2 + Math.cos(a - .025) * 900, H / 2 + Math.sin(a - .025) * 900], [W / 2 + Math.cos(a + .025) * 900, H / 2 + Math.sin(a + .025) * 900]], 'rgba(255,255,255,.75)'); } }));
_screen('name_tag', 'নাম ও পরিচয় পট্টি', 3.5, { text: 'রাশেদ', sub: 'দশম শ্রেণি' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const t = String(el.text || ''), s = String(el.sub || ''), w = Math.max(measure(ctx, t, 40), measure(ctx, s, 24)) + 60, x = W - w - 40 + (1 - easeOut(p.k)) * (w + 60); pR(ctx, x, 450, w, s ? 96 : 66, '#fffaf0', 12); pR(ctx, x + 10, 462, 8, s ? 72 : 42, '#d3352c', 4); text(ctx, t, x + 34, 482, { size: 40, align: 'left', color: '#241710' }); if (s) text(ctx, s, x + 34, 523, { size: 24, align: 'left', color: '#c4352c' }); }));
_screen('tears_rain', 'বিষণ্ন নীল আবহ', 4, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { ctx.fillStyle = 'rgba(30,50,100,.3)'; ctx.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const y = (hash01(i + 12) * H + p.u * 160) % H; pL(ctx, [[hash01(i + 50) * W, y], [hash01(i + 50) * W - 3, y + 24]], 'rgba(190,215,255,.45)', 2.5); } }));

/* ---------- অঙ্গভঙ্গি ---------- */
Object.assign(GESTURES, {
  hug: { desc: 'দুই হাত মেলে ডাকা (আলিঙ্গন)', f: t => _both(78 + Math.sin(t * 2) * 5, 8) },
  folded: { desc: 'করজোড়ে অনুরোধ', f: t => _both(25, -135 + Math.sin(t * 3) * 3) },
  bless: { desc: 'মাথায় হাত বুলানো/দোয়া দেওয়া', f: t => ({ R: { a: 82 + Math.sin(t * 4) * 8, e: 30 }, L: IDLE_L(t) }) },
  carry_head: { desc: 'মাথায় বোঝা ধরা', f: t => _both(132, 66) },
  hands_together: { desc: 'সামনে হাত বেঁধে দাঁড়ানো', f: t => _both(14, -70) },
  point_side: { desc: 'দূরে দেখানো', f: t => ({ R: { a: 90 + Math.sin(t * 3) * 3, e: 0, h: 'point' }, L: IDLE_L(t) }) },
  yawn: { desc: 'হাই তোলা/আড়মোড়া', f: t => _both(150 + Math.sin(t * 1.5) * 14, 34, 'fist') },
  count: { desc: 'আঙুলে গোনা', f: t => ({ R: { a: 34, e: 88 + Math.sin(t * 8) * 10, h: 'point' }, L: { a: 34, e: 82 } }) }
});

/* ---------- এক্সপ্রেশন ---------- */
const EXPR6 = { beaming: ['খুশিতে ঝলমল', 'laugh'], pout: ['অভিমান', 'sad'], determined: ['দৃঢ় সংকল্প', 'angry'], relieved: ['স্বস্তি', 'sleepy'], suspicious: ['সন্দেহ', 'proud'], pain: ['ব্যথা', 'cry'] };
Object.entries(EXPR6).forEach(([k, v]) => { EXPRESSIONS.push(k); EXPR_DESC[k] = v[0]; });
Object.assign(AUTO_GESTURES, { beaming: ['wave', 'clap', 'chest'], pout: ['cross', 'hands_together'], determined: ['fist_up', 'chest'], relieved: ['chest'], suspicious: ['think_chin', 'cross'], pain: ['chest', 'hold_head'] });
const _eyes6 = drawEyes, _brows6 = drawBrows, _mouth6 = drawMouth;
drawEyes = function (ctx, sp, fy, expr, open, look, t) {
  const line = (x, dir) => pL(ctx, dir ? [[x - 9 * dir, fy - 7], [x + 4 * dir, fy - 1], [x - 9 * dir, fy + 5]] : [[x - 9, fy - 2], [x, fy + 3], [x + 9, fy - 2]], '#2a140c', 3.6);
  if (expr === 'relieved') return noInk(ctx, () => { line(-17); line(17); });
  if (expr === 'pain') return noInk(ctx, () => { line(-17, 1); line(17, -1); pE(ctx, 27, fy + 14, 3.5, 6, '#8fd0f4'); });
  if (expr === 'suspicious') return _eyes6(ctx, sp, fy, 'neutral', Math.min(open, .48), 'right', t);
  return _eyes6(ctx, sp, fy, { beaming: 'laugh', pout: 'neutral', determined: 'angry' }[expr] || expr, open, look, t);
};
drawBrows = function (ctx, sp, fy, expr, boost) { return _brows6(ctx, sp, fy, { beaming: 'happy', pout: 'angry', determined: 'angry', relieved: 'happy', suspicious: 'thinking', pain: 'sad' }[expr] || expr, boost); };
drawMouth = function (ctx, sp, y, v, expr, skin) {
  if ((v === 0 || v === 4) && expr === 'pout') return noInk(ctx, () => pL(ctx, [[-6, y + 4], [0, y - 2], [6, y + 4]], '#8c3a34', 4));
  if ((v === 0 || v === 4) && expr === 'pain') return noInk(ctx, () => { pR(ctx, -12, y - 4, 24, 12, '#5a1f1f', 4); pR(ctx, -10, y - 2, 20, 6, '#fff', 1); });
  if ((v === 0 || v === 4) && (expr === 'determined' || expr === 'suspicious')) return noInk(ctx, () => pL(ctx, [[-9, y + 1], [9, expr === 'suspicious' ? y - 3 : y + 1]], '#7a3a30', 3.6));
  return _mouth6(ctx, sp, y, v, { beaming: 'laugh', relieved: 'happy' }[expr] || expr, skin);
};

/* ---------- পুরো শরীরের অভিনয় ---------- */
Object.assign(ACTIONS, { stagger: 'টলমল করা', hop: 'ছোট ছোট লাফ (খুশি)', sob: 'ফুঁপিয়ে কাঁদা', float: 'শূন্যে ভাসা' });
const _actor6 = actorState;
actorState = function (proj, shot, a, u) {
  const r = _actor6(proj, shot, a, u), st = r.st, k = u - (a.actionAt || 0);
  if (k < 0 || st.sit || st.lie) return r;
  if (a.action === 'stagger') { st.lean = Math.sin(k * 3) * 11; st.x += Math.sin(k * 1.5) * 24 * st.scale; }
  else if (a.action === 'hop') { const j = Math.abs(Math.sin(k * 9)) * 26 * st.scale; st.y -= j; r.head.y -= j; }
  else if (a.action === 'sob') { st.headRot += 8 + Math.sin(k * 14) * 3; st.lean += 4 + Math.sin(k * 14) * 1.5; }
  else if (a.action === 'float') { const j = (50 + Math.sin(k * 2) * 18) * st.scale; st.y -= j; r.head.y -= j; st.noShadow = true; }
  return r;
};

/* ---------- চরিত্র ---------- */
Object.assign(CHAR_PRESETS, {
  mahajan: _J('মহাজন', { top: '#f0e2bc', accent: '#a9843a', hairColor: '#b8b4ac', hair: 'bald_sides', beard: 'moustache', age: 'old', glasses: true }),
  ghatak: _J('ঘটক', { top: '#8a5aa0', accent: '#f4d77a', headwear: 'topi', beard: 'short', hold: 'stick' }),
  kabiraj: _J('কবিরাজ', { top: '#d9a04a', accent: '#8a5a2a', hairColor: '#d8d6d0', beard: 'full', age: 'old', headwear: 'pagri', headColor: '#f4f1e6' }),
  cobbler: _P('মুচি', { top: '#8a8478', bottom: 'lungi', bottomColor: '#5a4a3a', apron: '#6a4028', beard: 'moustache', skin: 'brown', sleeve: 'short' }),
  weaver: _P('তাঁতি', { top: '#3f8a9a', bottom: 'lungi', bottomColor: '#8a3a4a', gamcha: '#e8b030', sleeve: 'short' }),
  hawker: _P('পত্রিকা হকার', { top: '#d8583a', headwear: 'cap', headColor: '#2f5a8a', age: 'kid', hair: 'kid', scale: .74, sleeve: 'short', hold: 'tray' }),
  headmaster: _J('প্রধান শিক্ষক', { top: '#f6f4ee', accent: '#8a8a80', suit: '#3a3a48', glasses: true, hairColor: '#8a8680', beard: 'short', age: 'old' }),
  clerk: _P('অফিস কেরানি', { top: '#cfe0f0', tie: '#3a4a6a', glasses: true, beard: 'moustache' }),
  new_bride: _S('নতুন বউ', '#d8582f', '#8a2a1a', { headwear: 'ghomta', headColor: '#d8582f', accent: '#f4c430', jewel: true }),
  widow: _S('সাদা শাড়ির মা', '#f2efe8', '#d8d4c8', { headwear: 'ghomta', headColor: '#f2efe8', accent: '#a8a498' }),
  village_aunt: _S('পাশের বাড়ির চাচি', '#3f7a4a', '#8a3a5a', { accent: '#f4d77a', hair: 'bun' }),
  naughty_boy: _P('দুষ্টু ছেলে', { top: '#3fa06a', bottomColor: '#4a3a6a', age: 'kid', hair: 'quiff', scale: .6, sleeve: 'short' })
});

const _rules6 = extraRules;
extraRules = function (d) { return _rules6(d) + '- "name_tag" এলিমেন্টে "text" (নাম) ও "sub" (পরিচয়) গল্প অনুযায়ী লিখবে।\n'; };

/* ---------- ট্রানজিশন ---------- */
const TR6 = { diamond: 'হীরার আকারে খোলা', split: 'মাঝখান থেকে দুই ভাগ', wave: 'ঢেউ', tear: 'কাগজ ছেঁড়া', dissolve: 'টুকরো টুকরো মিশে যাওয়া', drop: 'উপর থেকে নেমে আসা' };
Object.assign(TRANSITIONS, TR6);
const _compose6 = composeTransition;
composeTransition = function (ctx, A, B, type, p, T, S) {
  if (!TR6[type]) return _compose6(ctx, A, B, type, p, T, S);
  const w = A.width, h = A.height, k = easeInOut(clamp(p));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A, 0, 0);
  const reveal = path => { ctx.beginPath(); path(); ctx.clip(); ctx.drawImage(B, 0, 0); };
  if (type === 'diamond') reveal(() => { const r = k * (w + h) / 2; ctx.moveTo(w / 2, h / 2 - r); ctx.lineTo(w / 2 + r, h / 2); ctx.lineTo(w / 2, h / 2 + r); ctx.lineTo(w / 2 - r, h / 2); ctx.closePath(); });
  else if (type === 'split') { ctx.drawImage(B, 0, 0); ctx.drawImage(A, 0, 0, w / 2, h, -k * w / 2, 0, w / 2, h); ctx.drawImage(A, w / 2, 0, w / 2, h, w / 2 + k * w / 2, 0, w / 2, h); }
  else if (type === 'wave') { const n = 36; for (let i = 0; i < n; i++) { const q = clamp(k * 1.6 - i / n * .6); ctx.drawImage(B, 0, i * h / n, w, h / n + 1, (1 - q) * w * (1 + Math.sin(i * .6) * .12), i * h / n, w, h / n + 1); } }
  else if (type === 'tear') reveal(() => { const x = -w * .1 + k * w * 1.2; ctx.moveTo(0, 0); for (let i = 0; i <= 18; i++) ctx.lineTo(x + (hash01(i + 3) - .5) * w * .07, i * h / 18); ctx.lineTo(0, h); ctx.closePath(); });
  else if (type === 'dissolve') reveal(() => { for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) if (hash01(i * 31 + j * 7 + 1) < k * 1.02) ctx.rect(i * w / 20, j * h / 12, w / 20 + 1, h / 12 + 1); });
  else ctx.drawImage(B, 0, -h * (1 - easeOutBack(clamp(p))));
  ctx.restore();
};
