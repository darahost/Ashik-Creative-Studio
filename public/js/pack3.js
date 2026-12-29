'use strict';
/* Cartoon Studio — গ্রাম, হাসপাতাল, বিয়েবাড়ি, ভূতের গল্প, ইতিহাস/বিজ্ঞান, নতুন চরিত্র, ব্যাগ, শোয়া, 2.5D */

/* cloud না আঁকা হোক কালো আউটলাইনে */
const _cloud = cloud;
cloud = function (ctx, ...a) {
  const own = ['fill', 'stroke'].filter(k => Object.prototype.hasOwnProperty.call(ctx, k)).map(k => [k, ctx[k]]);
  own.forEach(([k]) => delete ctx[k]); _cloud(ctx, ...a); own.forEach(([k, f]) => ctx[k] = f);
};

/* ---------------- ছোট সহায়ক ---------------- */
const _grad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const _fillBand = (c, y0, y1, a, b) => { c.fillStyle = _grad(c, y0, y1, a, b); c.fillRect(0, y0, W, y1 - y0); };
function _glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function _moon(c, x, y, r = 46) { _glow(c, x, y, r * 4, 'rgba(230,240,255,.35)'); pC(c, x, y, r, '#f8f5da'); pC(c, x - 12, y - 8, r * .16, 'rgba(180,170,130,.35)'); pC(c, x + 14, y + 12, r * .11, 'rgba(180,170,130,.35)'); }
function _taal(c, x, y, h) {
  pL(c, [[x, y], [x + 6, y - h]], '#6a4a30', 20);
  for (let i = 1; i < 12; i++) pL(c, [[x - 8 + i * .5, y - h * i / 12], [x + 10 + i * .5, y - h * i / 12]], '#4a3220', 3);
  const tx = x + 6, ty = y - h;
  for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; const ex = tx + Math.cos(a) * 95, ey = ty + Math.sin(a) * 80; pP(c, [[tx, ty], [ex - 16, ey + 4], [ex + Math.cos(a) * 22, ey + Math.sin(a) * 18], [ex + 14, ey + 14]], i % 2 ? '#3d7f3a' : '#4a9243'); }
  for (let i = 0; i < 4; i++) pC(c, tx - 18 + i * 12, ty + 12, 9, '#2f2016');
}
function _kashTuft(c, x, y, s, seed) {
  const r = mulberry(seed);
  for (let i = 0; i < 11; i++) { const dx = (r() - .5) * 80 * s, h = (80 + r() * 70) * s; pL(c, [[x + dx * .35, y], [x + dx, y - h]], '#8fae5a', 2.5); c.fillStyle = 'rgba(255,253,244,.96)'; c.beginPath(); c.ellipse(x + dx + 7 * s, y - h - 9 * s, 6 * s, 21 * s, .5, 0, Math.PI * 2); c.fill(); }
}
function _jute(c, x, y, h, seed) {
  const r = mulberry(seed);
  pL(c, [[x, y], [x + (r() - .5) * 12, y - h]], '#5c8f34', 4);
  for (let i = 0; i < 7; i++) { const yy = y - h * (.4 + r() * .6), d = i % 2 ? 1 : -1; pE(c, x + d * 12, yy, 15, 5, i % 3 ? '#57a03c' : '#6fb648', d * -.5); }
}
function _mudHouse(c, x, y, w, h) {
  pR(c, x, y - h, w, h, '#b9834f', 8); pR(c, x - 8, y - 18, w + 16, 22, '#9a6a3e', 6);
  pP(c, [[x - 36, y - h + 8], [x + w * .5, y - h - 120], [x + w + 36, y - h + 8]], '#c9a14a');
  for (let i = 1; i < 16; i++) pL(c, [[x + w * .5, y - h - 116], [x - 32 + i * (w + 64) / 16, y - h + 4]], '#a5802f', 2);
  pR(c, x + w * .42, y - h * .72, w * .17, h * .72, '#4a2e1c', 4); pR(c, x + w * .12, y - h * .66, w * .16, h * .28, '#3a2616', 4); pR(c, x + w * .72, y - h * .66, w * .16, h * .28, '#3a2616', 4);
  for (let i = 1; i < 4; i++) { pL(c, [[x + w * (.12 + i * .04), y - h * .66], [x + w * (.12 + i * .04), y - h * .38]], '#8a6a44', 3); pL(c, [[x + w * (.72 + i * .04), y - h * .66], [x + w * (.72 + i * .04), y - h * .38]], '#8a6a44', 3); }
}
function _ghute(c, x, y, cols, rows) { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const gx = x + i * 30 + (j % 2) * 12, gy = y + j * 30; pC(c, gx, gy, 13, '#6e5232'); pL(c, [[gx - 5, gy - 4], [gx - 2, gy + 5]], '#4f3820', 2); pL(c, [[gx + 1, gy - 5], [gx + 4, gy + 4]], '#4f3820', 2); } }
function _pigeonHouse(c, x, y) {
  pL(c, [[x, y], [x, y - 150]], '#7a5030', 12);
  pR(c, x - 56, y - 240, 112, 92, '#c9925a', 6); pP(c, [[x - 70, y - 236], [x, y - 292], [x + 70, y - 236]], '#8f4a34');
  for (const [dx, dy] of [[-28, -215], [28, -215], [-28, -175], [28, -175]]) { pE(c, x + dx, y + dy, 13, 16, '#35231a'); pR(c, x + dx - 17, y + dy + 14, 34, 5, '#7a5030', 2); }
  for (const [dx, dy] of [[-28, -166], [30, -206], [0, -300]]) { pE(c, x + dx, y + dy, 15, 10, '#d8dbe4'); pC(c, x + dx + 12, y + dy - 9, 7, '#c4c8d4'); pC(c, x + dx + 14, y + dy - 10, 1.8, '#222'); }
}
function _tree(c, x, y, s, leaf = '#3b8a42') { pL(c, [[x, y], [x, y - 190 * s]], '#6a4a30', 34 * s); pL(c, [[x, y - 130 * s], [x - 80 * s, y - 220 * s]], '#6a4a30', 16 * s); pL(c, [[x, y - 150 * s], [x + 90 * s, y - 225 * s]], '#6a4a30', 16 * s); leaves(c, x, y - 265 * s, 125 * s, leaf, 26, (x | 0) + 7); }
function _deadTree(c, x, y, s) { pL(c, [[x, y], [x + 8, y - 230 * s]], '#2a1e22', 30 * s); [[-110, -270, -150], [100, -300, -170], [-70, -340, -220], [60, -240, -110]].forEach(([dx, dy, from]) => { pL(c, [[x + 6, y + from * s], [x + dx * s, y + dy * s]], '#2a1e22', 11 * s); pL(c, [[x + dx * .6 * s, y + (from + dy) / 2 * s], [x + dx * .7 * s, y + (dy - 50) * s]], '#2a1e22', 5 * s); }); }
function _bed(c, x, y, w, sheet = '#eef4f6', frame = '#8d99a6') {
  pL(c, [[x, y], [x, y - 140]], frame, 10); pL(c, [[x + w, y], [x + w, y - 112]], frame, 10);
  pR(c, x, y - 82, w, 30, sheet, 8); pR(c, x, y - 56, w, 14, frame, 3); pR(c, x + 10, y - 104, 70, 26, '#fff', 10); pR(c, x + w * .42, y - 90, w * .56, 36, '#6fb4c8', 8);
}
function _monitor(c, x, y) { pR(c, x - 52, y - 42, 104, 78, '#3a414c', 8); pR(c, x - 44, y - 34, 88, 60, '#0f231c', 4); pL(c, [[x - 42, y - 2], [x - 20, y - 2], [x - 12, y - 24], [x - 2, y + 18], [x + 6, y - 2], [x + 42, y - 2]], '#4cf08a', 3); pL(c, [[x, y + 36], [x, y + 130]], '#8d99a6', 7); }
function _saline(c, x, y) { pL(c, [[x, y], [x, y - 270]], '#9aa4ae', 7); pL(c, [[x - 30, y - 268], [x + 30, y - 268]], '#9aa4ae', 6); pL(c, [[x - 30, y], [x + 30, y]], '#9aa4ae', 8); pR(c, x + 14, y - 262, 34, 54, 'rgba(190,230,255,.95)', 9); pL(c, [[x + 31, y - 208], [x + 40, y - 120], [x + 70, y - 100]], '#cfd8dc', 3); }
function _o2(c, x, y) { pR(c, x - 24, y - 170, 48, 170, '#2f8a5a', 20); pR(c, x - 9, y - 190, 18, 24, '#9aa4ae', 4); pC(c, x + 16, y - 182, 10, '#e8e8e8'); pR(c, x - 24, y - 120, 48, 34, '#f4f4f0', 2); text(c, 'O₂', x, y - 103, { size: 22, color: '#1f5a3f' }); }
function _sign(c, x, y, w, str, col = '#1f6a7a', size = 34) { pR(c, x - w / 2, y - 28, w, 56, col, 10); text(c, str, x, y, { size }); }
function _wards(c, wall = '#e6f1f1', floor = '#b9ccd0') { _room(c, wall, floor); pR(c, 0, 430, W, 14, '#9ec4c4', 0); for (let i = 0; i < 12; i++) pR(c, i * 112, 544, 4, 176, 'rgba(255,255,255,.55)', 0); }
function _garland(c, x1, x2, y, sag, cols = ['#f4a21f', '#ffd21f', '#e8344f']) { for (let i = 0; i <= 30; i++) { const k = i / 30; pC(c, lerp(x1, x2, k), y + Math.sin(k * Math.PI) * sag, 9, cols[i % cols.length]); } }
function _lights(c, y) { pL(c, [[0, y], [640, y + 34], [W, y]], 'rgba(60,40,30,.5)', 2); for (let i = 0; i < 26; i++) { const x = 25 + i * 49, yy = y + Math.sin(i / 25 * Math.PI) * 30 + 7; _glow(c, x, yy, 18, 'rgba(255,220,120,.5)'); pC(c, x, yy, 5, ['#ffd24a', '#ff6b6b', '#6bd6ff', '#8dff9a'][i % 4]); } }
function _arabHouse(c, x, y, w, h, col) { pR(c, x, y - h, w, h, col, 6); for (let i = 0; i < w / 34; i++) pR(c, x + i * 34 + 4, y - h - 16, 20, 18, col, 2); pE(c, x + w * .5, y - h * .28, w * .13, h * .2, '#5a3a24'); pR(c, x + w * .37, y - h * .28, w * .26, h * .28, '#5a3a24', 0); pE(c, x + w * .2, y - h * .7, 12, 20, '#5a3a24'); pE(c, x + w * .8, y - h * .7, 12, 20, '#5a3a24'); }
function _dome(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r * 1.15, y - r * .9, x - r * .2, y - r * .95, x, y - r * 1.35); c.bezierCurveTo(x + r * .2, y - r * .95, x + r * 1.15, y - r * .9, x + r, y); c.closePath(); c.fill(); pL(c, [[x, y - r * 1.35], [x, y - r * 1.6]], '#d9a92f', 4); pC(c, x, y - r * 1.65, 6, '#f4c430'); }
const _desert = c => { _fillBand(c, 0, 430, '#f2b866', '#fbe6b0'); pC(c, 1060, 130, 55, '#fff2b8'); c.fillStyle = '#e2a95c'; c.beginPath(); c.moveTo(0, 450); c.quadraticCurveTo(280, 320, 620, 440); c.quadraticCurveTo(930, 340, W, 420); c.lineTo(W, H); c.lineTo(0, H); c.fill(); _fillBand(c, 500, H, '#e9bd72', '#d49a52'); for (let i = 0; i < 9; i++) pL(c, [[60 + i * 140, 560 + (i % 3) * 45], [130 + i * 140, 553 + (i % 3) * 45]], 'rgba(150,95,40,.35)', 4); };

/* ---------------- নতুন ব্যাকগ্রাউন্ড ---------------- */
const PACK_BG = {
  mud_yard: ['মাটির ঘর, উঠান, কবুতরের ঘর, ঘুঁটে', 'none', c => { skyFor(c, 'day', 470); hills(c, 470); _taal(c, 1170, 490, 330); ground(c, 490, 'day'); _mudHouse(c, 150, 540, 470, 190); pR(c, 650, 400, 210, 140, '#b9834f', 6); _ghute(c, 668, 418, 6, 4); _pigeonHouse(c, 960, 560); gourds(c, 1010, 390, 230); _at(c, 'kolshi', 120, 590, .75); }],
  lau_macha: ['লাউয়ের মাচা', 'none', c => { skyFor(c, 'day', 470); hills(c, 470); palm(c, 90, 480, 270, 14, 4); ground(c, 490, 'day'); _mudHouse(c, 30, 520, 250, 130); gourds(c, 330, 250, 800); }],
  jute_field: ['পাটক্ষেত', 'none', c => { skyFor(c, 'day', 360); hills(c, 390); _taal(c, 1120, 400, 250); _fillBand(c, 370, H, '#6f9c3c', '#a8703f'); for (let i = 0; i < 260; i++) _jute(c, (i * 83) % W, 400 + Math.floor(i / 52) * 30, 150 + (i % 5) * 12, i + 1); pP(c, [[560, 540], [720, 540], [930, H], [350, H]], '#c99a62'); pR(c, 0, 560, 300, 160, '#8a6a3a', 0); pR(c, 980, 560, 300, 160, '#8a6a3a', 0); for (let i = 0; i < 26; i++) _jute(c, i < 13 ? i * 24 : 990 + (i - 13) * 24, 640 + (i % 3) * 22, 210, i + 400); }],
  kash_river: ['কাশবন, তালগাছ ও নদী', 'none', c => { skyFor(c, 'day', 360); hills(c, 370); _fillBand(c, 360, 500, '#8fd0e4', '#4597bd'); for (let i = 0; i < 16; i++) pR(c, (i * 191) % W, 380 + (i * 29) % 100, 60, 3, 'rgba(255,255,255,.45)', 1); _at(c, 'boat', 500, 440, .6); ground(c, 540, 'day'); _taal(c, 1130, 540, 340); _taal(c, 1210, 540, 260); for (let i = 0; i < 8; i++) _kashTuft(c, i < 4 ? 40 + i * 80 : 850 + (i - 4) * 80, 560 + (i % 2) * 26, 1.05, i + 3); }],
  shallow_field: ['শ্যালো মেশিন ও ধানক্ষেত', 'none', c => { skyFor(c, 'day', 340); hills(c, 360); _taal(c, 140, 370, 230); _fillBand(c, 350, H, '#9ecb4a', '#5f9234'); for (let i = 0; i < 420; i++) { const x = (i * 97) % W, y = 370 + (i * 53) % 340; pL(c, [[x, y], [x + 4, y - 18]], '#3f7a2a', 2.5); } pP(c, [[1010, 520], [1090, 520], [760, H], [520, H]], '#6bbcd6'); tinHouse(c, 990, 500, 190, 90, '#c1c6c9', '#8f979c'); _at(c, 'shallow_pump', 940, 545, 1); }],
  pond_ghat: ['বাঁধানো পুকুরঘাট', 'none', c => { bgPond(c, 'day'); _taal(c, 90, 400, 250); for (let i = 0; i < 4; i++) pR(c, 440 - i * 30, 520 + i * 32, 400 + i * 60, 30, i % 2 ? '#bdb3a2' : '#d8d0c0', 3); pR(c, 250, 640, 780, 80, '#d8d0c0', 4); }],
  moon_yard: ['জোছনা রাতের উঠান', 'cool', c => { skyFor(c, 'night', 470); _moon(c, 1010, 130, 62); _taal(c, 1180, 500, 340); ground(c, 505, 'night'); _mudHouse(c, 130, 540, 440, 180); _glow(c, 370, 470, 130, 'rgba(255,190,90,.5)'); _pigeonHouse(c, 880, 560); _glow(c, 760, 620, 420, 'rgba(200,220,255,.22)'); }],
  rain_village: ['বৃষ্টিভেজা গ্রাম', 'cool', c => { _fillBand(c, 0, 470, '#4f5d70', '#96a4b2'); hills(c, 470); palm(c, 1150, 480, 300, -40, 6); ground(c, 490, 'day'); c.fillStyle = 'rgba(40,60,90,.28)'; c.fillRect(0, 450, W, 270); _mudHouse(c, 170, 540, 450, 180); gourds(c, 780, 360, 300); const r = mulberry(8); for (let i = 0; i < 18; i++) pE(c, r() * W, 570 + r() * 140, 30 + r() * 70, 7, 'rgba(180,205,235,.45)'); }],

  ward: ['হাসপাতাল: সাধারণ ওয়ার্ড', 'none', c => { _wards(c); _sign(c, 640, 70, 260, 'ওয়ার্ড ৩'); roomWindow(c, 70, 140, false); roomWindow(c, 1040, 140, false); for (const x of [150, 540, 930]) { _bed(c, x, 560, 230); _saline(c, x - 30, 560); } pR(c, 400, 200, 8, 360, '#7ab0b8', 2); pR(c, 870, 200, 8, 360, '#7ab0b8', 2); }],
  icu: ['হাসপাতাল: আইসিইউ', 'cool', c => { _wards(c, '#dce8f0', '#9fb4c4'); _sign(c, 640, 70, 220, 'আই সি ইউ', '#a8252f'); _bed(c, 470, 570, 340); _monitor(c, 260, 330); _monitor(c, 1010, 330); _saline(c, 400, 570); _o2(c, 880, 575); _o2(c, 940, 575); pR(c, 1090, 200, 150, 360, '#cfe0ea', 6); pL(c, [[1165, 200], [1165, 560]], '#8d99a6', 3); }],
  ot: ['হাসপাতাল: অপারেশন থিয়েটার', 'cool', c => { _wards(c, '#cfe6dd', '#8fb0a8'); _sign(c, 210, 80, 280, 'অপারেশন থিয়েটার', '#1f6a5a', 28); pL(c, [[640, 0], [640, 110]], '#8d99a6', 14); pE(c, 640, 140, 150, 44, '#aab6c0'); for (let i = -2; i <= 2; i++) pC(c, 640 + i * 52, 150, 18, '#fff8d8'); c.fillStyle = 'rgba(255,248,210,.2)'; c.beginPath(); c.moveTo(500, 160); c.lineTo(780, 160); c.lineTo(900, 540); c.lineTo(380, 540); c.fill(); _bed(c, 470, 575, 350, '#d8eee6'); _monitor(c, 1030, 310); _o2(c, 180, 575); pR(c, 930, 470, 150, 16, '#c4ccd4', 3); pL(c, [[945, 486], [945, 570]], '#8d99a6', 7); pL(c, [[1065, 486], [1065, 570]], '#8d99a6', 7); }],
  emergency: ['হাসপাতাল: জরুরি বিভাগ', 'none', c => { _wards(c, '#f4ece4', '#b8b0a8'); _sign(c, 640, 75, 340, 'জরুরি বিভাগ', '#c8282f', 42); pR(c, 500, 190, 280, 350, '#9fc4d8', 6); pL(c, [[640, 190], [640, 540]], '#6a8a9a', 6); _sign(c, 640, 160, 170, 'EMERGENCY', '#a8252f', 22); pR(c, 70, 230, 120, 120, '#fff', 8); pR(c, 118, 246, 24, 88, '#d3302f', 3); pR(c, 86, 278, 88, 24, '#d3302f', 3); _bed(c, 130, 600, 270, '#eef4f6'); _at(c, 'wheelchair', 1060, 600, 1); _o2(c, 920, 570); }],
  cabin: ['হাসপাতাল: কেবিন', 'none', c => { _wards(c, '#f0e6d8', '#c0a890'); roomWindow(c, 880, 130, false); _sign(c, 180, 110, 210, 'কেবিন ২০৫'); _bed(c, 330, 580, 360); _saline(c, 290, 580); _at(c, 'table', 850, 580, .8); _at(c, 'flower_pot', 850, 470, .5); _at(c, 'sofa', 1090, 620, .85); wallClock(c, 640, 90); }],
  pharmacy: ['হাসপাতাল: ফার্মেসি', 'none', c => { _room(c, '#e4f0e4', '#a8b4a0'); _sign(c, 640, 70, 260, 'ফার্মেসি', '#1f7a4a', 42); for (let j = 0; j < 4; j++) { pR(c, 140, 200 + j * 82, 1000, 10, '#8a6a4a', 2); for (let i = 0; i < 28; i++) pR(c, 156 + i * 35, 152 + j * 82 + (i % 3) * 8, 25, 48 - (i % 3) * 8, ['#d3432f', '#3f8fc0', '#f4c430', '#5aa84a', '#fff', '#c86ab0'][(i * 5 + j) % 6], 5); } pR(c, 120, 500, 1040, 100, '#8a6a4a', 8); pR(c, 120, 492, 1040, 18, '#c9a272', 4); }],

  pandal: ['বিয়ের প্যান্ডেল', 'none', c => { skyFor(c, 'sunset', 470); ground(c, 500, 'day'); const cols = ['#c8243a', '#f4c430']; for (let i = 0; i < 12; i++) pP(c, [[i * 107, 60], [(i + 1) * 107, 60], [(i + 1) * 107 - 4, 170], [i * 107 + 54, 205], [i * 107 + 4, 170]], cols[i % 2]); for (const x of [40, 330, 950, 1220]) { pR(c, x - 12, 150, 24, 420, '#a8252f', 4); _garland(c, x - 12, x + 12, 200, 0); } _garland(c, 40, 330, 190, 60); _garland(c, 330, 950, 190, 90); _garland(c, 950, 1220, 190, 60); _lights(c, 130); for (const x of [150, 1130]) _at(c, 'chair', x, 600, 1); }],
  wed_stage: ['বিয়ের মঞ্চ', 'none', c => { _room(c, '#6a1f4a', '#8a3a34'); for (let i = 0; i < 16; i++) pR(c, i * 82, 0, 40, 540, i % 2 ? '#7d2a58' : '#5c1a42', 0); _dome(c, 640, 250, 190, '#f4c430'); pR(c, 430, 250, 420, 250, '#fbe3c0', 10); for (const x of [420, 860]) { pR(c, x - 16, 180, 32, 340, '#f4c430', 6); _garland(c, x - 14, x + 14, 220, 0); _garland(c, x - 14, x + 14, 330, 0); } _garland(c, 420, 860, 260, 70, ['#fff', '#e8344f', '#f4a21f']); pR(c, 480, 430, 320, 130, '#c8243a', 24); pR(c, 500, 470, 280, 90, '#e8455a', 14); pR(c, 250, 556, 780, 40, '#f4c430', 6); _lights(c, 60); _text(c); }],
  holud: ['গায়ে হলুদ', 'none', c => { skyFor(c, 'day', 470); ground(c, 500, 'day'); pR(c, 0, 100, W, 36, '#f4a21f', 0); for (let i = 0; i < 17; i++) { _garland(c, i * 80, i * 80 + 2, 140, 0); for (let j = 0; j < 7 + (i % 3) * 2; j++) pC(c, i * 80, 140 + j * 22, 10, j % 2 ? '#ffd21f' : '#f4871f'); } _sign(c, 640, 265, 300, 'গায়ে হলুদ', '#c8571f', 46); pR(c, 380, 500, 520, 70, '#2f8a4a', 14); pR(c, 380, 494, 520, 18, '#f4c430', 6); for (const x of [200, 1080]) { pE(c, x, 610, 90, 24, '#d9a92f'); for (let i = 0; i < 9; i++) pC(c, x - 60 + i * 15, 600 - (i % 2) * 10, 14, i % 3 ? '#f4c430' : '#e8455a'); } }],
  basor: ['বাসর ঘর', 'roomnight', c => { _room(c, '#7a2442', '#5a2a2a'); for (let i = 0; i < 13; i++) { const x = 270 + i * 62; for (let j = 0; j < 13; j++) if (i < 3 || i > 9 || j < 3) pC(c, x, 90 + j * 34, 10, (i + j) % 2 ? '#e8344f' : '#fff3f0'); } pR(c, 280, 470, 720, 120, '#a8243a', 18); pR(c, 290, 440, 700, 60, '#d9455a', 20); for (let i = 0; i < 40; i++) pE(c, 320 + (i * 67) % 640, 450 + (i * 23) % 60, 9, 5, '#ffd6dc', i); for (const x of [130, 1150]) { _glow(c, x, 440, 130, 'rgba(255,200,110,.55)'); pR(c, x - 12, 440, 24, 90, '#f4ead0', 4); pE(c, x, 424, 9, 18, '#ffc23a'); pR(c, x - 45, 530, 90, 16, '#6a3f28', 3); } }],

  petni_tree: ['ভূতুড়ে গাছ (রাত)', 'cool', c => { skyFor(c, 'night', 470); _moon(c, 260, 130, 52); ground(c, 505, 'night'); _tree(c, 900, 570, 1.45, '#14301f'); for (let i = 0; i < 14; i++) pL(c, [[760 + i * 22, 280 + (i % 4) * 14], [756 + i * 22, 370 + (i % 5) * 18]], '#1a2a1c', 3); _deadTree(c, 120, 560, .9); _fillBand(c, 560, 640, 'rgba(180,200,230,0)', 'rgba(180,200,230,.2)'); }],
  graveyard: ['কবরস্থান', 'cool', c => { skyFor(c, 'night', 470); _moon(c, 1050, 120, 48); ground(c, 505, 'night'); _deadTree(c, 150, 540, 1.1); for (let i = 0; i < 9; i++) _at(c, 'grave', 260 + i * 120, 540 + (i % 3) * 50, .7 + (i % 3) * .12); for (let i = 0; i < 14; i++) pL(c, [[i * 100, 530], [i * 100, 470]], '#4a3a30', 6); pL(c, [[0, 485], [W, 485]], '#4a3a30', 5); _fillBand(c, 600, H, 'rgba(190,210,235,.05)', 'rgba(190,210,235,.3)'); }],
  shoshan: ['শ্মশান', 'cool', c => { skyFor(c, 'night', 380); _fillBand(c, 370, 500, '#1f3458', '#2b4a70'); ground(c, 520, 'night'); _deadTree(c, 1120, 540, 1.2); _at(c, 'pyre', 420, 590, 1.1); _at(c, 'pyre', 800, 545, .75); for (let i = 0; i < 12; i++) pE(c, 420 + Math.sin(i) * 40, 420 - i * 30, 26 + i * 4, 18 + i * 2, 'rgba(200,200,210,.09)'); }],
  haunted_house: ['ভুতুড়ে বাড়ি', 'cool', c => { skyFor(c, 'night', 470); _moon(c, 1060, 130, 56); ground(c, 505, 'night'); pR(c, 360, 230, 560, 320, '#4a4458', 4); pP(c, [[330, 240], [450, 130], [560, 215], [690, 90], [800, 210], [860, 150], [950, 240]], '#2a2438'); for (const [x, y, lit] of [[410, 290, 0], [540, 290, 1], [700, 290, 0], [830, 290, 0], [410, 420, 0], [830, 420, 1]]) { pR(c, x, y, 56, 78, lit ? '#e8c04a' : '#17131f', 24); pL(c, [[x + 28, y], [x + 28, y + 78]], '#2a2438', 4); pL(c, [[x, y + 40], [x + 56, y + 50]], '#2a2438', 4); } pR(c, 590, 420, 100, 130, '#17131f', 40); _deadTree(c, 150, 560, 1.1); _deadTree(c, 1180, 560, .9); for (const [x, y] of [[300, 120], [380, 80], [780, 60]]) pL(c, [[x - 26, y], [x - 12, y - 10], [x, y], [x + 12, y - 10], [x + 26, y]], '#0d0a14', 5); }],

  desert: ['মরুভূমি', 'none', c => { _desert(c); palm(c, 180, 500, 250, 22, 3); palm(c, 250, 505, 190, -14, 9); pE(c, 220, 520, 130, 18, '#5fb4cc'); _at(c, 'camel', 1010, 540, .75); }],
  arab_city: ['প্রাচীন আরব শহর', 'none', c => { _desert(c); [[0, 180, 210, '#d9b184'], [190, 150, 290, '#c99a6a'], [350, 190, 180, '#e2bf90'], [760, 170, 260, '#d4a874'], [940, 150, 190, '#c99a6a'], [1100, 190, 240, '#dcb486']].forEach(([x, w, h, col]) => _arabHouse(c, x, 505, w, h, col)); _dome(c, 440, 325, 60, '#b8864a'); palm(c, 700, 510, 300, 14, 5); _at(c, 'shop_stall', 620, 530, .7, '#8a3a2a'); _at(c, 'kolshi', 880, 560, .8); }],
  historic_mosque: ['ঐতিহাসিক মসজিদ', 'none', c => { skyFor(c, 'sunset', 470); ground(c, 500, 'day'); pR(c, 270, 300, 740, 230, '#c86a48', 6); for (let i = 0; i < 6; i++) _dome(c, 350 + i * 116, 302, 52, '#a9503a'); for (let i = 0; i < 7; i++) { const x = 300 + i * 100; pE(c, x + 38, 420, 30, 42, '#5a2a1c'); pR(c, x + 8, 420, 60, 110, '#5a2a1c', 0); } for (const x of [240, 1040]) { pR(c, x - 34, 200, 68, 330, '#b85c40', 8); _dome(c, x, 204, 40, '#a9503a'); for (let j = 0; j < 5; j++) pR(c, x - 34, 240 + j * 58, 68, 7, '#e0a080', 1); } pP(c, [[570, 535], [710, 535], [860, H], [420, H]], '#d9b884'); }],
  fort: ['প্রাচীন দুর্গ', 'none', c => { skyFor(c, 'day', 470); hills(c, 470); ground(c, 505, 'day'); pR(c, 180, 320, 920, 215, '#b8714a', 2); for (let i = 0; i < 23; i++) pR(c, 184 + i * 40, 296, 24, 28, '#b8714a', 2); for (const x of [180, 1100]) { pR(c, x - 80, 220, 160, 320, '#a9603c', 4); for (let i = 0; i < 4; i++) pR(c, x - 78 + i * 44, 195, 26, 28, '#a9603c', 2); pE(c, x, 290, 16, 26, '#3a2016'); pL(c, [[x, 196], [x, 110]], '#5a4030', 6); pP(c, [[x, 112], [x + 70, 130], [x, 150]], '#2f8a4a'); } pE(c, 640, 420, 90, 80, '#3a2016'); pR(c, 550, 420, 180, 115, '#3a2016', 0); for (let j = 0; j < 7; j++) for (let i = 0; i < 15; i++) pR(c, 270 + i * 50 + (j % 2) * 25, 335 + j * 28, 3, 20, 'rgba(80,35,15,.35)', 0); }],
  lab: ['বিজ্ঞান গবেষণাগার', 'none', c => { _room(c, '#dfe8f4', '#8a96a8'); pR(c, 90, 90, 300, 190, '#1f2f48', 10); text(c, 'E = mc²', 240, 150, { size: 46, color: '#8fe8ff' }); text(c, 'H₂O  CO₂', 240, 228, { size: 32, color: '#b8ffb0' }); for (const y of [180, 300]) { pR(c, 860, y, 340, 10, '#7a6a5a', 2); for (let i = 0; i < 6; i++) { const x = 885 + i * 52; pP(c, [[x - 8, y - 66], [x + 8, y - 66], [x + 8, y - 40], [x + 22, y - 2], [x - 22, y - 2], [x - 8, y - 40]], 'rgba(230,245,255,.9)'); pP(c, [[x - 15, y - 24], [x + 15, y - 24], [x + 20, y - 4], [x - 20, y - 4]], ['#e8455a', '#4ac86a', '#3f9ad9', '#f4c430'][i % 4]); } } pR(c, 100, 500, 1080, 26, '#5a6678', 4); for (const x of [130, 620, 1140]) pR(c, x, 524, 18, 80, '#4a5462', 2); _monitor(c, 540, 450); _at(c, 'globe', 760, 500, .8); _at(c, 'robot', 1020, 620, .8); }],
  space: ['মহাকাশ', 'none', c => { _fillBand(c, 0, H, '#070a1e', '#1c1448'); const r = mulberry(12); for (let i = 0; i < 260; i++) pC(c, r() * W, r() * H, r() * 2.2, '#fff'); _glow(c, 320, 260, 320, 'rgba(150,80,220,.3)'); pC(c, 1060, 170, 90, '#d98a4a'); c.strokeStyle = '#f4d77a'; c.lineWidth = 10; c.beginPath(); c.ellipse(1060, 170, 150, 34, -.3, 0, Math.PI * 2); c.stroke(); pC(c, 180, 130, 56, '#3f8fc0'); pE(c, 165, 115, 24, 15, '#5aa84a', .6); pE(c, 640, 830, 900, 260, '#9a98a8'); for (let i = 0; i < 12; i++) pE(c, 80 + i * 105, 640 + (i % 3) * 30, 34 - (i % 3) * 6, 9, '#7a788a'); }],
  library: ['লাইব্রেরি', 'none', c => { _room(c, '#d8c09a', '#8a5a3a'); for (const x of [40, 340, 760, 1060]) { pR(c, x, 80, 200, 460, '#6a4028', 6); for (let j = 0; j < 5; j++) { pR(c, x + 8, 164 + j * 88, 184, 8, '#a9703f', 1); for (let i = 0; i < 10; i++) pR(c, x + 12 + i * 18, 104 + j * 88 + (i * 7 + j) % 14, 14, 60 - (i * 7 + j) % 14, ['#a8352c', '#2f6a8a', '#d9a92f', '#2f6a52', '#6a3f7a'][(i + j * 3) % 5], 2); } } _sign(c, 650, 100, 180, 'পাঠাগার', '#5a3420'); _at(c, 'table', 650, 620, 1.1); _at(c, 'book', 620, 490, 1); _at(c, 'lamp', 730, 490, .6); }],
  bus_counter: ['বাস কাউন্টার', 'none', c => { skyFor(c, 'day', 470); ground(c, 500, 'day'); pR(c, 0, 520, W, 200, '#8a8880', 0); pR(c, 70, 230, 440, 320, '#e8dcc0', 8); pR(c, 50, 200, 480, 60, '#c8353a', 8); text(c, 'বাস কাউন্টার', 290, 231, { size: 36 }); pR(c, 140, 300, 300, 140, '#2a3a4a', 6); for (let i = 0; i < 6; i++) pL(c, [[140 + i * 60, 300], [140 + i * 60, 440]], '#c8ccd0', 4); pR(c, 120, 440, 340, 24, '#8a5a34', 4); _sign(c, 290, 500, 260, 'টিকিট বিক্রয়', '#1f5a3f', 28); _at(c, 'bus', 920, 560, .95); }],
  rail_station: ['রেলস্টেশন', 'none', c => { skyFor(c, 'day', 470); hills(c, 440); pR(c, 0, 420, W, 120, '#7a7068', 0); for (let i = 0; i < 24; i++) pR(c, i * 55, 470, 22, 58, '#5a4030', 2); pL(c, [[0, 480], [W, 480]], '#3a3a42', 9); pL(c, [[0, 515], [W, 515]], '#3a3a42', 9); _at(c, 'train', 760, 505, 1); pR(c, 0, 540, W, 180, '#b8b2a6', 0); pR(c, 0, 540, W, 12, '#f4d21f', 0); for (const x of [90, 1190]) pR(c, x - 9, 150, 18, 400, '#4a5a6a', 3); pP(c, [[20, 165], [70, 100], [1210, 100], [1260, 165]], '#9a4a3a'); _sign(c, 300, 205, 260, 'রেলওয়ে স্টেশন', '#f4c430', 30); wallClock(c, 640, 190); _at(c, 'bench', 230, 650, .9); }]
};
function _text(c) { text(c, 'শুভ বিবাহ', 640, 385, { size: 56, color: '#a8243a' }); }

/* ---------------- নতুন অবজেক্ট ---------------- */
const PACK_PROPS = {
  pigeon_house: ['কবুতরের ঘর', 'home', 150, 310, c => _pigeonHouse(c, 0, 0), '#c9925a'],
  ghute_wall: ['ঘুঁটে দেওয়া দেয়াল', 'home', 240, 180, c => { pR(c, -120, -180, 240, 180, '#b9834f', 6); _ghute(c, -96, -156, 7, 5); }, '#b9834f'],
  jute_bunch: ['পাটগাছ', 'nature', 160, 230, c => { for (let i = 0; i < 9; i++) _jute(c, -56 + i * 14, 0, 180 + (i % 3) * 25, i + 2); }, '#57a03c'],
  taal_tree: ['তালগাছ', 'nature', 200, 380, c => _taal(c, 0, 0, 320), '#3d7f3a'],
  kash: ['কাশফুল', 'nature', 170, 180, c => _kashTuft(c, 0, 0, 1.2, 9), '#ffffff'],
  shallow_pump: ['শ্যালো মেশিন', 'tool', 230, 140, (c, col, t) => { const j = Math.sin(t * 40) * 1.5; pR(c, -110, -22, 200, 22, '#7a5030', 3); pR(c, -86, -92 + j, 96, 70, col, 10); pC(c, -92, -58 + j, 30, '#3a3a42'); pC(c, -92, -58 + j, 9, '#c9cdd3'); pR(c, -60, -122 + j, 44, 30, '#3a414c', 6); pC(c, 40, -52, 30, '#2f6fb0'); pL(c, [[40, -82], [40, -118], [96, -118], [112, -92]], '#4a515a', 16); for (let i = 0; i < 6; i++) { const k = (t * 1.6 + i / 6) % 1; pE(c, 114 + k * 34, -86 + k * k * 82, 8, 11, '#9fdcf2'); } }, '#c8452f'],
  saline_stand: ['স্যালাইন স্ট্যান্ড', 'item', 120, 280, c => _saline(c, -10, 0), '#9aa4ae'],
  oxygen_cylinder: ['অক্সিজেন সিলিন্ডার', 'item', 60, 190, c => _o2(c, 0, 0), '#2f8a5a'],
  hospital_bed: ['হাসপাতালের বেড', 'furniture', 340, 140, c => _bed(c, -170, 0, 340), '#eef4f6'],
  patient_monitor: ['মনিটর', 'item', 110, 180, c => _monitor(c, 0, -130), '#3a414c'],
  flower_car: ['ফুলের গাড়ি', 'vehicle', 420, 220, (c, col, t, sp) => { pP(c, [[-200, -40], [-196, -108], [-120, -118], [-70, -180], [80, -180], [140, -116], [204, -100], [204, -40]], col); pP(c, [[-58, -168], [-4, -168], [-4, -122], [-96, -122]], '#9fd4ec'); pP(c, [[10, -168], [72, -168], [116, -122], [10, -122]], '#9fd4ec'); wheel(c, -120, -40, 40, sp); wheel(c, 126, -40, 40, sp); for (let i = 0; i < 17; i++) pC(c, -186 + i * 23, -100 + Math.sin(i * .8) * 14, 10, ['#e8344f', '#ffd21f', '#ff8ab0'][i % 3]); for (let i = 0; i < 9; i++) pC(c, -62 + i * 18, -188 - Math.sin(i / 8 * Math.PI) * 14, 11, i % 2 ? '#e8344f' : '#fff'); pC(c, 190, -84, 22, '#e8344f'); pC(c, 190, -84, 10, '#ffd21f'); }, '#f4f4f0'],
  camel: ['উট', 'animal', 330, 300, (c, col, t, sp, mv) => { legs4(c, [-90, -48, 56, 94], -130, shade(col, -.12), t, mv, 15); pE(c, 0, -150, 120, 56, col); pE(c, -10, -196, 52, 44, col); pL(c, [[96, -154], [138, -190], [134, -250]], col, 34); pE(c, 154, -260, 38, 23, col); pC(c, 160, -268, 4, '#222'); pE(c, 134, -282, 7, 14, shade(col, -.15)); pL(c, [[-118, -156], [-140, -96]], col, 9); pR(c, -48, -200, 84, 46, '#a8353a', 14); pR(c, -48, -168, 84, 8, '#f4c430', 2); }, '#c99a5c'],
  robot: ['রোবট', 'item', 160, 260, (c, col, t) => { const a = Math.sin(t * 3) * 14; pR(c, -44, -60, 30, 60, '#7a8494', 6); pR(c, 14, -60, 30, 60, '#7a8494', 6); pR(c, -60, -170, 120, 112, col, 20); pR(c, -34, -144, 68, 44, '#1f2f48', 8); pC(c, -16, -122, 8, '#4cf08a'); pC(c, 16, -122, 8, '#ffd21f'); pL(c, [[-60, -148], [-92, -100 + a]], '#7a8494', 17); pL(c, [[60, -148], [92, -100 - a]], '#7a8494', 17); pR(c, -48, -250, 96, 74, col, 22); pC(c, -20, -216, 13, '#3fd8ff'); pC(c, 20, -216, 13, '#3fd8ff'); pL(c, [[-18, -192], [18, -192]], '#1f2f48', 6); pL(c, [[0, -250], [0, -276]], '#7a8494', 6); pC(c, 0, -282, 9, '#e8344f'); }, '#c4ccd8'],
  rocket: ['রকেট', 'vehicle', 140, 340, (c, col, t, sp, mv) => { if (mv) for (let i = 0; i < 3; i++) pE(c, (i - 1) * 16, -10 + Math.sin(t * 30 + i) * 8, 15, 48, i === 1 ? '#ffd21f' : '#f4712f'); pP(c, [[-42, -120], [-78, -40], [-36, -66]], '#d3432f'); pP(c, [[42, -120], [78, -40], [36, -66]], '#d3432f'); c.fillStyle = col; c.beginPath(); c.moveTo(0, -330); c.bezierCurveTo(60, -270, 56, -140, 36, -55); c.lineTo(-36, -55); c.bezierCurveTo(-56, -140, -60, -270, 0, -330); c.fill(); pC(c, 0, -210, 24, '#3f8fc0'); pC(c, 0, -210, 14, '#bfe8ff'); pR(c, -36, -112, 72, 16, '#d3432f', 3); }, '#e8ecf2'],
  grave: ['কবর', 'street', 190, 120, c => { pE(c, 16, -12, 92, 26, '#7a5a40'); pR(c, -84, -110, 56, 104, '#c4c4bc', 26); pL(c, [[-72, -76], [-40, -76]], '#6a6a66', 4); pL(c, [[-72, -58], [-40, -58]], '#6a6a66', 4); for (let i = 0; i < 6; i++) pL(c, [[-4 + i * 18, -30], [-4 + i * 18, -52 - (i % 2) * 8]], '#4a8a3a', 4); }, '#c4c4bc'],
  pyre: ['চিতা', 'street', 230, 180, (c, col, t) => { _glow(c, 0, -80, 150, 'rgba(255,150,50,.45)'); for (let i = 0; i < 3; i++) { pL(c, [[-96 + i * 8, -16 - i * 24], [96 - i * 8, -16 - i * 24]], '#6a4028', 19); pC(c, 96 - i * 8, -16 - i * 24, 9, '#c99a62'); } for (let i = 0; i < 6; i++) { const x = -60 + i * 24, h = 56 + Math.sin(t * 9 + i * 2) * 18; pP(c, [[x - 18, -68], [x, -68 - h], [x + 18, -68]], i % 2 ? '#ffb02f' : '#f4632f'); } }, '#f4632f'],
  train: ['ট্রেন', 'vehicle', 760, 230, (c, col, t, sp) => { for (let k = 0; k < 2; k++) { const x = -380 + k * 390; pR(c, x, -200, 370, 160, col, 18); pR(c, x, -118, 370, 22, '#f4d21f', 0); for (let i = 0; i < 6; i++) pR(c, x + 20 + i * 57, -176, 42, 46, '#bfe4f4', 8); for (const wx of [50, 100, 270, 320]) wheel(c, x + wx, -28, 26, sp); } pR(c, -12, -130, 24, 18, '#3a3a42', 3); }, '#2f7a54']
};
Object.assign(PROPS, PACK_PROPS);
Object.entries(PACK_PROPS).forEach(([id, [label, cat, w, h]]) => {
  const example = { type: id, pos: [.5, .93], size: 1, at: 0, dur: 4 };
  ELEMENTS[id] = {
    label, cat, space: 'world', dur: 4, defPos: example.pos, example, prop: true, w, h,
    draw(ctx, el, p, env) {
      let [x, y] = elPos(el, this.defPos, env), moving = false;
      if (el.move && Array.isArray(el.move.to)) { const k = clamp((p.u - (el.move.at || 0)) / (el.move.dur || p.dur)); x = lerp(x, el.move.to[0] * W, k); y = lerp(y, el.move.to[1] * H, k); moving = k > 0 && k < 1; }
      let s = +el.size > 0 && +el.size < 8 ? +el.size : 1; [x, s] = fitWorld(x, w, s);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); ctx.scale(el.flip ? -s : s, s);
      drawProp(ctx, id, el, p.u, moving ? p.u * 7 * (el.flip ? -1 : 1) : 0, moving); ctx.restore();
    }
  };
  ELEMENT_IDS.push(id);
});
Object.entries(PACK_BG).forEach(([id, [label, grade, draw]]) => { BACKGROUNDS[id] = { label, grade, draw: (c, ...a) => inked(c, 2.1, () => draw(c, ...a)) }; });

/* ---------------- নতুন চরিত্র ---------------- */
const BAG_LABELS = { school: 'স্কুলব্যাগ (পিঠে)', college: 'কলেজের কাঁধের ব্যাগ', office: 'অফিস ব্যাগ', doctor: 'ডাক্তারের ব্যাগ' };
Object.assign(CHAR_PRESETS, {
  patient_man: _P('রোগী (পুরুষ)', { top: '#bfe0e4', accent: '#7fb4bc', bottom: 'pajama', bottomColor: '#a8ccd2', sleeve: 'short' }),
  patient_woman: _K('রোগী (নারী)', '#bfe0e4', { bottomColor: '#a8ccd2', scale: .94 }),
  college_boy: _P('কলেজ ছাত্র', { top: '#eef2f8', accent: '#2a4a8a', bottomColor: '#22304a', hair: 'quiff', scale: .95 }),
  college_girl: _K('কলেজ ছাত্রী', '#eef2f8', { accent: '#2a4a8a', bottomColor: '#22304a', scale: .9 }),
  dadi: _S('দাদি', '#e8e6da', '#8a8a7a', { accent: '#7a8a6a', headwear: 'ghomta', headColor: '#e8e6da', hairColor: '#c8c6c0', skin: 'old', age: 'old', glasses: true, scale: .88 }),
  fairy: _K('পরী', '#e88ac8', { accent: '#fff2a8', hair: 'braid', skin: 'light', scale: .86, fairy: true, jewel: true, bottomColor: '#f8c8e8' }),
  freedom_fighter: _P('মুক্তিযোদ্ধা', { top: '#6a7a3a', accent: '#4a5a28', bottom: 'lungi', bottomColor: '#3a4a5a', gamcha: '#d3432f', beard: 'moustache', fighter: true, sleeve: 'short' }),
  petni: _S('গাছের পেতনি', '#e8eef0', '#c4d0d4', { skin: '#c9ddd2', hairColor: '#0c0a10', hair: 'braid', accent: '#9ab0b4', ghost: 'petni', scale: .96 }),
  mecho_bhoot: _P('মেছো ভূত', { skin: '#5a7a84', top: '#3a4a54', accent: '#2a343c', bottom: 'lungi', bottomColor: '#24303a', hair: 'bald_sides', hairColor: '#111', ghost: 'mecho', sleeve: 'short', scale: .9 }),
  skeleton_ghost: _P('কঙ্কাল ভূত', { ghost: 'skeleton' })
});
const DEFAULT_BAG = { student_boy: 'school', student_girl: 'school', college_boy: 'college', college_girl: 'college', teacher: 'college', teacher_f: 'college', businessman: 'office', officer: 'office', banker: 'office', lawyer: 'office', doctor: 'doctor', doctor_f: 'doctor' };
const HOME_BG = /room|ghar|bedroom|drawing|kitchen|basor|cabin|ward|icu|^ot$/;
const WEDDING_BG = /pandal|wed|holud|basor|stage/;

function drawSkeleton(ctx, st) {
  const p = st.pose || { R: { a: 10 }, L: { a: 10 } }, bone = '#f2efe2', w = Math.sin(st.t * 2) * 4;
  ctx.save(); ctx.globalAlpha *= st.alpha == null ? 1 : st.alpha; ctx.translate(st.x, st.y + Math.sin(st.t * 1.8) * 9 - 14); ctx.scale(st.scale * (st.flip ? -1 : 1), st.scale);
  for (const s of [-1, 1]) { pL(ctx, [[s * 20, -130], [s * 30, -68], [s * 28, -6]], bone, 13); pE(ctx, s * 36, -4, 18, 8, bone); pC(ctx, s * 30, -68, 9, bone); }
  pL(ctx, [[0, -255], [0, -135]], bone, 13); pE(ctx, 0, -130, 34, 17, bone);
  for (let i = 0; i < 4; i++) pL(ctx, [[-40 + i * 3, -240 + i * 24], [0, -228 + i * 24], [40 - i * 3, -240 + i * 24]], bone, 9);
  for (const [s, arm] of [[-1, p.L], [1, p.R]]) { const a = (arm.a || 10) * Math.PI / 180, ex = s * (44 + Math.sin(a) * 60), ey = -246 + Math.cos(a) * 60, hx = ex + s * Math.sin(a) * 40, hy = ey + Math.cos(a) * 56 + w; pL(ctx, [[s * 44, -246], [ex, ey], [hx, hy]], bone, 11); pC(ctx, hx, hy, 11, bone); }
  pE(ctx, 0, -330, 56, 60, bone); pR(ctx, -28, -292, 56, 30, bone, 10);
  for (const s of [-1, 1]) { pE(ctx, s * 22, -332, 15, 18, '#1a1420'); _glow(ctx, s * 22, -332, 14, 'rgba(120,255,160,.95)'); }
  pP(ctx, [[0, -312], [-7, -298], [7, -298]], '#1a1420'); const open = (st.mouth || 0) * 3;
  pR(ctx, -22, -284, 44, 6 + open, '#1a1420', 3); for (let i = 0; i < 5; i++) pL(ctx, [[-18 + i * 9, -288], [-18 + i * 9, -278 + open]], bone, 3);
  ctx.restore();
}
function _charSpace(ctx, st, fn) { ctx.save(); ctx.globalAlpha *= st.alpha == null ? 1 : st.alpha; ctx.translate(st.x, st.y); ctx.scale(st.scale * (st.flip ? -1 : 1), st.scale); if (st.sit) ctx.translate(0, 40); inked(ctx, 2.2, fn); ctx.restore(); }
function bagBack(ctx, sp, st) {
  if (sp.fairy) _charSpace(ctx, st, () => { const f = Math.sin(st.t * 6) * .1; for (const s of [-1, 1]) { pE(ctx, s * 96, -262, 74, 40, 'rgba(210,235,255,.92)', s * (-.6 + f)); pE(ctx, s * 80, -188, 50, 27, 'rgba(255,215,240,.92)', s * (.5 - f)); } });
  if (sp.fighter) _charSpace(ctx, st, () => { pL(ctx, [[-58, -120], [-84, -430]], '#7a5030', 9); pP(ctx, [[-84, -430], [34 - 40, -412 + Math.sin(st.t * 4) * 8], [-78, -350]], '#006a4e'); pC(ctx, -54, -394, 16, '#f42a41'); });
  if (st.bag === 'school') _charSpace(ctx, st, () => pR(ctx, -68, -258, 136, 128, sp.bagColor || '#c8452f', 26));
}
function bagFront(ctx, sp, st) {
  if (sp.fairy) _charSpace(ctx, st, () => { pP(ctx, [[-34, -388], [-28, -424], [-12, -400], [0, -436], [12, -400], [28, -424], [34, -388]], '#f4c430'); _glow(ctx, 92, -250, 36, 'rgba(255,240,150,.9)'); pL(ctx, [[66, -160], [92, -250]], '#d9a92f', 6); pC(ctx, 92, -250, 10, '#fff2a8'); });
  if (sp.fighter) _charSpace(ctx, st, () => { pR(ctx, -54, -366, 108, 20, '#006a4e', 6); pC(ctx, 0, -356, 8, '#f42a41'); });
  const b = st.bag; if (!b) return;
  _charSpace(ctx, st, () => {
    if (b === 'school') { for (const s of [-1, 1]) pL(ctx, [[s * 24, -258], [s * 38, -170]], '#8a2a1e', 11); }
    else if (b === 'college') { pL(ctx, [[-32, -258], [50, -160]], '#4a3a2a', 9); pR(ctx, 34, -170, 62, 68, sp.bagColor || '#3f6a8a', 12); pR(ctx, 34, -170, 62, 22, shade(sp.bagColor || '#3f6a8a', -.2), 8); }
    else { const col = b === 'doctor' ? '#2a2a32' : '#6a3f22', y = st.walking ? -96 : -6; pL(ctx, [[82, y - 56], [82, y - 76], [112, y - 76], [112, y - 56]], col, 8); pR(ctx, 62, y - 58, 72, 58, col, 9); if (b === 'doctor') { pR(ctx, 92, y - 44, 12, 32, '#e8344f', 2); pR(ctx, 82, y - 34, 32, 12, '#e8344f', 2); } else pR(ctx, 90, y - 36, 16, 12, '#f4c430', 2); }
  });
}
function lieBed(ctx, st, charpai) {
  const s = st.scale, f = st.flip ? -1 : 1;
  ctx.save(); ctx.translate(st.x, st.y); ctx.scale(s * f, s);
  inked(ctx, 2.2, () => {
    const frame = charpai ? '#7a5030' : '#8d99a6';
    pL(ctx, [[-230, 110], [-230, -90]], frame, 14); pL(ctx, [[230, 110], [230, -60]], frame, 14);
    pR(ctx, -236, 4, 472, 46, charpai ? '#c8704a' : '#eef4f6', 14); pR(ctx, -236, 46, 472, 18, frame, 4); pR(ctx, -224, -34, 124, 52, '#ffffff', 22);
  });
  ctx.restore();
}
const _char3 = drawCharacter;
drawCharacter = function (ctx, sp, st) {
  if (st.lie) {
    const s = st.scale, f = st.flip ? -1 : 1;
    lieBed(ctx, st, st.charpai);
    ctx.save(); ctx.translate(st.x + f * 190 * s, st.y - 24 * s); ctx.rotate(-f * Math.PI / 2);
    _char3(ctx, sp, Object.assign({}, st, { x: 0, y: 0, lie: false, sit: false, noShadow: true, walking: false, flip: false, lean: 0, headRot: 0, pose: { R: { a: -3, e: 0 }, L: { a: -3, e: 0 } } }));
    ctx.restore();
    ctx.save(); ctx.translate(st.x, st.y); ctx.scale(s * f, s); inked(ctx, 2.2, () => { pR(ctx, -44, -92, 270, 116, st.charpai ? '#3f8a6a' : '#6fb4c8', 34); pL(ctx, [[-26, -86], [-26, 16]], 'rgba(255,255,255,.95)', 14); }); ctx.restore();
    return;
  }
  if (sp.ghost === 'skeleton') return inked(ctx, 2.4, () => drawSkeleton(ctx, st));
  if (sp.ghost) {
    const f = Object.assign({}, st, { y: st.y - 22 + Math.sin(st.t * 1.8) * 11, noShadow: true, alpha: (st.alpha == null ? 1 : st.alpha) * .9 });
    _glow(ctx, st.x, st.y - 230 * st.scale, 230 * st.scale, 'rgba(160,255,210,.22)');
    _char3(ctx, sp, f);
    _charSpace(ctx, f, () => { for (const x of [-19, 19]) _glow(ctx, x, -322, 16, sp.ghost === 'petni' ? 'rgba(255,60,60,.85)' : 'rgba(255,230,80,.9)'); if (sp.ghost === 'mecho') { pE(ctx, 92, -150, 20, 44, '#b8c8d8', .3); pP(ctx, [[104, -112], [86, -80], [122, -86]], '#8aa0b4'); pC(ctx, 86, -172, 5, '#222'); } });
    return;
  }
  bagBack(ctx, sp, st); _char3(ctx, sp, st); bagFront(ctx, sp, st);
};

/* বিয়ের সাজ, ব্যাগ, শোয়া, দূরত্ব অনুযায়ী আকার */
const _actor = actorState;
actorState = function (proj, shot, a, u) {
  const r = _actor(proj, shot, a, u), spec = proj.chars[a.char] || {};
  const preset = spec.preset || a.char;
  const role = a.role || spec.role || (/^(bride|groom)$/.test(preset) ? preset : null);
  if (WEDDING_BG.test(shot.bg) && (role === 'bride' || role === 'groom')) {
    const d = CHAR_PRESETS[role], sp = Object.assign({}, r.sp);
    ['outfit', 'top', 'blouse', 'accent', 'headwear', 'headColor', 'jewel', 'bottom', 'bottomColor', 'suit', 'tie', 'coat', 'apron', 'gamcha'].forEach(k => { if (d[k] == null) delete sp[k]; else sp[k] = d[k]; });
    if (shot.bg === 'holud') Object.assign(sp, { top: '#f4c430', headColor: '#f4c430', accent: '#2f8a4a' }, role === 'bride' ? { blouse: '#2f8a4a' } : null);
    r.sp = sp;
  }
  const st = r.st, pose = a.pose;
  if (pose === 'lie') {
    st.lie = true; st.sit = false; st.walking = false; st.charpai = !/ward|icu|^ot$|emergency|cabin|hospital/.test(shot.bg);
    if (a.y == null) st.y = .8 * H;
    r.head = { x: st.x - (st.flip ? -1 : 1) * 130 * st.scale, y: st.y - 115 * st.scale };
  } else if (a.y != null && !st.sit) {
    const k = clamp(1 + (a.y - .92) * .8, .75, 1.12); st.scale *= k; r.head = { x: st.x, y: st.y - 372 * st.scale };
  }
  const want = a.bag || spec.bag || (r.sp.bag) || DEFAULT_BAG[preset];
  if (want && want !== 'none' && BAG_LABELS[want] && !st.sit && !st.lie && (a.bag || !HOME_BG.test(shot.bg))) { st.bag = want; r.sp = Object.assign({}, r.sp, { nobag: true }); }
  return r;
};

/* বসা/শোয়া মানুষ পরের শটে (একই জায়গায়) হঠাৎ দাঁড়িয়ে যাবে না */
const _norm = normalizeProject;
normalizeProject = function (raw) {
  const res = _norm(raw), src = (Array.isArray(raw) ? raw : raw.shots || (raw.project && raw.project.shots) || []);
  res.proj.shots.forEach((sh, i) => {
    const s = src[i] || {}; sh.ambience = s.ambience; sh.music = s.music;
    if (sh.bg === 'rain_village' && !sh.elements.some(e => e.type === 'rain')) sh.elements.push({ type: 'rain', pos: [.5, 1], front: true, at: 0, dur: sh.duration });
    const prev = res.proj.shots[i - 1]; if (!prev || prev.bg !== sh.bg) return;
    sh.actors.forEach(a => {
      const p = prev.actors.find(q => q.char === a.char);
      if (p && (p.pose === 'sit' || p.pose === 'lie') && !a.pose && !a.walk && !a.enter) { a.pose = p.pose; if (a.y == null && p.y != null) a.y = p.y; }
    });
  });
  return res;
};

/* প্রম্পটে যোগ হওয়া নিয়ম ও আঞ্চলিক ভাষা */
const DIALECTS = {
  standard: ['প্রমিত বাংলা', ''], dhaka: ['ঢাকাইয়া', 'যেমন: "কই যাইতাছো?", "খাইছোনি?"'], chittagong: ['চট্টগ্রাম', 'যেমন: "অনে ক্যান আছন?", "কডে যাইবা?"'],
  noakhali: ['নোয়াখালী', 'যেমন: "আন্নে কেমন আছেন?", "কই যান?"'], barishal: ['বরিশাল', 'যেমন: "মনু, কই যাও?", "মোরা খাইছি"'], sylhet: ['সিলেট', 'যেমন: "কিতা খবর?", "কই যাইরায়?"'],
  rangpur: ['রংপুর', 'যেমন: "মুই যাম", "ক্যামন আছেন বাহে?"'], mymensingh: ['ময়মনসিংহ', 'যেমন: "কই যাইবাইন?", "ভালা আছুইন?"'], rajshahi: ['রাজশাহী', 'যেমন: "কুন্ঠে যাচ্ছ?"'], khulna: ['খুলনা', 'যেমন: "কনে যাচ্ছিস?"']
};
function extraRules(dialect) {
  const d = DIALECTS[dialect] || DIALECTS.standard;
  return `
## অতিরিক্ত নিয়ম
- ${dialect && dialect !== 'standard' ? `চরিত্রের সব সংলাপ (lines.text) ${d[0]} অঞ্চলের কথ্য ভাষায় লিখবে (${d[1]})। বর্ণনা সহজ বাংলায় থাকবে।` : 'সংলাপ সহজ কথ্য বাংলায় লিখবে।'}
- পর্দায় শুধু তাদেরই actors এ রাখবে যারা ওই দৃশ্যে সত্যিই উপস্থিত। সংলাপে কারো নাম এলেই তাকে আনবে না।
- কেউ বসে বা শুয়ে থাকলে পরের শটেও একই pose দেবে; উঠে দাঁড়ালে "pose":"stand" লিখবে।
- রোগী বা ঘুমন্ত মানুষ: "pose":"lie" (বিছানা নিজে থেকেই আসে), y ০.৭৮–০.৮৬, x ০.৩৫–০.৬৫।
- বিয়ের দৃশ্যে কনে/বরের actor এ "role":"bride" বা "role":"groom" দিলে সাজ নিজে থেকে হয়।
- ব্যাগ যেখানে মানায় সেখানে নিজে থেকে আসে; বদলাতে actor এ "bag":"school|college|office|doctor|none"।
- আবহ শব্দ ও সুর দৃশ্য দেখে নিজে বাজে; বদলাতে শটে "ambience":"birds|cuckoo|river|rain|night|market|haunted|none" এবং "music":"romantic|horror|flute|none"।
- ইসলামিক ইতিহাসের গল্পে কোনো নবী-রাসূল (আ./সা.) বা সাহাবি (রা.) কে চরিত্র হিসেবে দেখাবে না, তাঁদের সংলাপও বানাবে না; শুধু বর্ণনা, স্থান ও স্থাপনা দিয়ে বোঝাবে। নিশ্চিত না এমন তথ্য, হাদিস বা আয়াত বানাবে না।
`;
}
