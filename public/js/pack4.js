'use strict';
/* Cartoon Studio — আরও চরিত্র, দৃশ্য, অবজেক্ট, পর্দার এলিমেন্ট, অঙ্গভঙ্গি, এক্সপ্রেশন, অ্যাকশন, ট্রানজিশন */

const _inkBG = draw => (c, ...a) => inked(c, 2.1, () => draw(c, ...a));
const _stall = (c, x, y, col, label) => { pR(c, x - 95, y - 90, 190, 90, '#a9703f', 6); pL(c, [[x - 85, y - 90], [x - 85, y - 210]], '#7a5030', 9); pL(c, [[x + 85, y - 90], [x + 85, y - 210]], '#7a5030', 9); pP(c, [[x - 112, y - 205], [x - 80, y - 255], [x + 80, y - 255], [x + 112, y - 205]], col); if (label) text(c, label, x, y - 46, { size: 28 }); };
const _flagBD = (c, x, y, h) => { pL(c, [[x, y], [x, y - h]], '#8a8f98', 7); pR(c, x + 4, y - h, 92, 58, '#006a4e', 2); pC(c, x + 46, y - h + 29, 18, '#f42a41'); };
const _minar = (c, x, y, s) => { pC(c, x, y - 185 * s, 62 * s, '#d8282f'); [[0, 250, 30], [-78, 205, 24], [78, 205, 24], [-140, 160, 20], [140, 160, 20]].forEach(([dx, h, w]) => { const px = x + dx * s; pR(c, px - w * s, y - h * s, 9 * s, h * s, '#f4f4f0', 2); pR(c, px + (w - 9) * s, y - h * s, 9 * s, h * s, '#f4f4f0', 2); pR(c, px - w * s, y - h * s, 2 * w * s, 11 * s, '#f4f4f0', 2); pR(c, px - 3 * s, y - h * s, 6 * s, h * s, '#f4f4f0', 1); }); pR(c, x - 190 * s, y - 6, 380 * s, 18, '#c8c4bc', 3); };

const PACK4_BG = {
  shaheed_minar: ['শহীদ মিনার', 'none', c => { skyFor(c, 'day', 470); ground(c, 505, 'day'); pR(c, 0, 510, W, 210, '#c9b8a0', 0); _minar(c, 640, 510, 1.45); _flagBD(c, 140, 520, 280); for (let i = 0; i < 40; i++) pC(c, 420 + i * 11, 540 + (i % 3) * 8, 9, ['#e8344f', '#ffd21f', '#fff', '#f4871f'][i % 4]); }],
  eidgah: ['ঈদগাহ ময়দান', 'none', c => { skyFor(c, 'day', 470); palm(c, 90, 480, 280, 14, 2); palm(c, 1190, 480, 300, -18, 7); ground(c, 505, 'day'); pR(c, 270, 300, 740, 220, '#f1ead8', 8); for (const x of [380, 640, 900]) { pE(c, x, 420, 52, 70, '#2f6a52'); pR(c, x - 52, 420, 104, 100, '#2f6a52', 0); } for (const x of [270, 1010]) { pR(c, x - 24, 210, 48, 310, '#f1ead8', 4); _dome(c, x, 214, 30, '#2f6a52'); } _sign(c, 640, 325, 260, 'ঈদ মোবারক', '#2f6a52', 36); for (let j = 0; j < 3; j++) pR(c, 80, 570 + j * 48, 1120, 16, ['#c8353a', '#2f6a8a', '#c8353a'][j], 3); }],
  boishakhi_mela: ['বৈশাখী মেলা', 'none', c => { skyFor(c, 'day', 470); palm(c, 640, 470, 230, 12, 4); ground(c, 505, 'day'); _garland(c, 0, W, 110, 80, ['#e8344f', '#fff', '#f4a21f']); _stall(c, 200, 545, '#c8353a', 'মাটির খেলনা'); _stall(c, 640, 530, '#f4a21f', 'পিঠা-পুলি'); _stall(c, 1080, 545, '#2f8a5a', 'বাতাসা'); _sign(c, 640, 200, 320, 'শুভ নববর্ষ', '#c8243a', 46); for (let i = 0; i < 6; i++) pE(c, 150 + i * 22, 430 + (i % 2) * 14, 15, 17, ['#e8344f', '#ffd21f', '#3f9ad9'][i % 3]); }],
  sea_beach: ['সমুদ্র সৈকত', 'none', c => { skyFor(c, 'sunset', 340); pC(c, 640, 300, 66, '#ffd27a'); _fillBand(c, 320, 520, '#3f8fc0', '#7cc4dc'); for (let i = 0; i < 34; i++) pR(c, (i * 173) % W, 340 + (i * 31) % 160, 70, 4, 'rgba(255,255,255,.5)', 2); _fillBand(c, 500, H, '#f2d8a0', '#dcb070'); for (let i = 0; i < 16; i++) pE(c, i * 88, 505, 62, 13, '#ffffff'); palm(c, 90, 620, 330, 60, 5); _at(c, 'sandcastle', 1080, 640, .9); _at(c, 'boat', 920, 455, .5); }],
  tea_garden: ['চা বাগান', 'none', c => { skyFor(c, 'day', 420); hills(c, 400); _fillBand(c, 380, H, '#6fae45', '#3f7a2c'); for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) pE(c, i * 82 + (j % 2) * 40, 400 + j * 38, 32 + j * 1.6, 14 + j, j % 2 ? '#3f8a34' : '#4c9c3c'); pP(c, [[600, 390], [680, 390], [900, H], [420, H]], '#b98a5a'); _at(c, 'taal_tree', 140, 450, .7); }],
  hills: ['পাহাড় ও ঝরনা', 'none', c => { skyFor(c, 'day', 470); pP(c, [[-60, 520], [250, 140], [560, 520]], '#6a9a5a'); pP(c, [[330, 520], [720, 90], [1100, 520]], '#557f4a'); pP(c, [[820, 520], [1100, 200], [1360, 520]], '#6a9a5a'); pP(c, [[700, 180], [735, 180], [770, 520], [690, 520]], '#cfeefa'); pE(c, 730, 525, 110, 26, '#8fd0e4'); ground(c, 530, 'day'); }],
  mustard_field: ['সরিষা ক্ষেত', 'none', c => { skyFor(c, 'day', 400); hills(c, 420); _taal(c, 1130, 430, 260); _fillBand(c, 400, H, '#8fbf3a', '#5f8f2a'); const r = mulberry(61); for (let i = 0; i < 1100; i++) { const y = 405 + r() * 310; pC(c, r() * W, y, 3 + (y - 400) / 90, i % 5 ? '#ffd81f' : '#ffe96a'); } pP(c, [[590, 410], [690, 410], [860, H], [430, H]], '#c99a62'); }],
  winter_morning: ['শীতের কুয়াশা সকাল', 'none', c => { _fillBand(c, 0, 500, '#c4d2dc', '#e8ecea'); pC(c, 260, 180, 54, '#fff3c8'); _taal(c, 1100, 490, 300); ground(c, 490, 'day'); _mudHouse(c, 190, 540, 420, 180); _at(c, 'stove', 800, 600, 1); c.fillStyle = 'rgba(235,240,245,.45)'; c.fillRect(0, 300, W, 260); for (let i = 0; i < 16; i++) pE(c, i * 90, 440 + (i % 3) * 40, 130, 34, 'rgba(255,255,255,.3)'); }],
  flood: ['বন্যার পানি', 'cool', c => { _fillBand(c, 0, 440, '#6a7890', '#aab6c0'); hills(c, 420); tinHouse(c, 150, 520, 380, 190, '#c1c6c9', '#8f979c'); _taal(c, 1100, 520, 320); _fillBand(c, 430, H, '#9a8a62', '#6f6248'); for (let i = 0; i < 40; i++) pR(c, (i * 211) % W, 445 + (i * 47) % 260, 80, 4, 'rgba(255,255,255,.28)', 2); _at(c, 'boat', 900, 600, .9); }],
  construction: ['নির্মাণ সাইট', 'none', c => { skyFor(c, 'day', 470); ground(c, 505, 'day'); pR(c, 700, 150, 440, 390, '#b9b4aa', 2); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pR(c, 730 + i * 104, 180 + j * 92, 66, 58, '#5a5a62', 2); for (let i = 0; i < 6; i++) pL(c, [[690 + i * 92, 540], [690 + i * 92, 130]], '#8a6a3a', 6); pL(c, [[690, 240], [1150, 240]], '#8a6a3a', 6); pL(c, [[690, 390], [1150, 390]], '#8a6a3a', 6); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) pR(c, 80 + i * 58 + (j % 2) * 16, 500 + j * 26, 54, 23, '#b4553a', 2); pE(c, 540, 590, 110, 44, '#d9c48a'); }],
  playground: ['খেলার মাঠ', 'none', c => { skyFor(c, 'day', 470); for (let i = 0; i < 7; i++) _at(c, 'mango_tree', 40 + i * 210, 480, .6); ground(c, 505, 'day'); _fillBand(c, 500, H, '#7fbf4a', '#5a9a34'); _at(c, 'goal_post', 170, 560, 1); _at(c, 'swing', 1050, 560, .95); _at(c, 'slide', 790, 540, .8); }],
  restaurant: ['রেস্তোরাঁ', 'none', c => { _room(c, '#f0d9b8', '#8a5a3a'); _sign(c, 640, 80, 420, 'ভাতঘর রেস্তোরাঁ', '#a8352c', 40); for (const x of [150, 1000]) { pR(c, x, 160, 130, 170, '#2a3a2a', 8); ['ভাত  ৩০', 'ডাল  ২০', 'মাছ  ১২০'].forEach((s, i) => text(c, s, x + 65, 200 + i * 45, { size: 25 })); } for (const x of [240, 1040]) { _at(c, 'table', x, 640, 1.1); _at(c, 'biryani', x, 510, .5); } pR(c, 500, 430, 280, 110, '#6a3f28', 8); pR(c, 490, 420, 300, 20, '#c9a272', 4); }],
  shopping_mall: ['শপিং মল', 'none', c => { _room(c, '#eef0f6', '#c8ccd8'); for (let i = 0; i < 4; i++) { const x = 40 + i * 312; pR(c, x, 190, 270, 350, '#a8d4e8', 6); pR(c, x, 150, 270, 46, ['#a8352c', '#2f6a8a', '#6a3f7a', '#2f6a52'][i], 6); text(c, ['পোশাক', 'জুতা', 'গহনা', 'বই'][i], x + 135, 174, { size: 30 }); for (let k = 0; k < 3; k++) { pC(c, x + 55 + k * 80, 340, 18, '#e8c9a8'); pP(c, [[x + 35 + k * 80, 460], [x + 45 + k * 80, 362], [x + 65 + k * 80, 362], [x + 75 + k * 80, 460]], ['#e8455a', '#f4c430', '#3f8a7a'][(i + k) % 3]); } } pL(c, [[0, 90], [W, 90]], '#9aa4b4', 10); }],
  court: ['আদালত কক্ষ', 'none', c => { _room(c, '#d8c7a4', '#7a5a3a'); pR(c, 0, 330, W, 210, '#6a4028', 0); pR(c, 440, 250, 400, 290, '#8a5a34', 8); pR(c, 420, 240, 440, 28, '#c9a272', 4); _sign(c, 640, 110, 200, 'আদালত', '#4a2a18', 40); for (const x of [70, 1000]) { pR(c, x, 430, 210, 110, '#8a5a34', 6); for (let i = 0; i < 6; i++) pR(c, x + 14 + i * 33, 448, 14, 92, '#5a3420', 2); } }],
  airport: ['বিমানবন্দর', 'none', c => { _room(c, '#e4eaf2', '#aab4c4'); pR(c, 60, 130, 1160, 320, '#9fd0ee', 8); for (let i = 1; i < 6; i++) pL(c, [[60 + i * 193, 130], [60 + i * 193, 450]], '#8d99a6', 8); cloud(c, 260, 220, 1, .9); cloud(c, 1000, 200, .9, .9); _at(c, 'plane', 660, 390, .7); _sign(c, 640, 80, 340, 'বিমানবন্দর', '#1f3a6a', 40); _at(c, 'bench', 230, 650, .9); _at(c, 'suitcase', 1120, 620, 1); }]
};

/* ---------------- অবজেক্ট ---------------- */
const _cart = (c, col, label, sp) => { pR(c, -110, -150, 220, 90, col, 8); pR(c, -104, -206, 208, 56, 'rgba(210,235,250,.9)', 6); pP(c, [[-128, -250], [128, -250], [112, -276], [-112, -276]], '#f4c430'); pL(c, [[-104, -206], [-104, -250]], '#7a5030', 7); pL(c, [[104, -206], [104, -250]], '#7a5030', 7); text(c, label, 0, -104, { size: 30 }); wheel(c, -68, -36, 36, sp, true); wheel(c, 68, -36, 36, sp, true); };
const PACK4_PROPS = {
  shaheed_minar_small: ['শহীদ মিনার (ছোট)', 'street', 380, 270, c => _minar(c, 0, 0, 1), '#f4f4f0'],
  jhalmuri_cart: ['ঝালমুড়ির গাড়ি', 'vehicle', 260, 280, (c, col, t, sp) => _cart(c, col, 'ঝালমুড়ি', sp), '#c8353a'],
  phuchka_cart: ['ফুচকার গাড়ি', 'vehicle', 260, 280, (c, col, t, sp) => { _cart(c, col, 'ফুচকা', sp); for (let i = 0; i < 9; i++) pC(c, -80 + i * 20, -168 - (i % 2) * 14, 11, '#d9a04a'); }, '#2f8a5a'],
  icecream_van: ['আইসক্রিম ভ্যান', 'vehicle', 260, 280, (c, col, t, sp) => { _cart(c, col, 'আইসক্রিম', sp); for (let i = 0; i < 3; i++) { pP(c, [[-50 + i * 50, -166], [-64 + i * 50, -192], [-36 + i * 50, -192]], '#d9a04a'); pC(c, -50 + i * 50, -196, 15, ['#ff8ab0', '#fff3c8', '#8a5a3a'][i]); } }, '#3f9ad9'],
  palki: ['পালকি', 'vehicle', 380, 220, (c, col) => { pL(c, [[-190, -130], [190, -130]], '#6a4028', 14); pR(c, -92, -150, 184, 130, col, 26); pR(c, -40, -118, 80, 78, '#3a1a1a', 30); pR(c, -92, -40, 184, 14, '#f4c430', 3); for (let i = 0; i < 8; i++) pC(c, -80 + i * 23, -150, 7, '#f4c430'); pL(c, [[-70, -24], [-70, 0]], '#6a4028', 9); pL(c, [[70, -24], [70, 0]], '#6a4028', 9); }, '#a8243a'],
  swing: ['দোলনা', 'street', 220, 260, (c, col, t) => { pL(c, [[-105, 0], [-80, -250], [80, -250], [105, 0]], col, 11); const a = Math.sin(t * 2.2) * .35, x = Math.sin(a) * 180, y = -250 + Math.cos(a) * 180; pL(c, [[-32, -250], [x - 32, y]], '#6a6e76', 4); pL(c, [[32, -250], [x + 32, y]], '#6a6e76', 4); pR(c, x - 44, y - 5, 88, 14, '#8a5a34', 4); }, '#d3432f'],
  slide: ['স্লাইড', 'street', 260, 230, (c, col) => { pL(c, [[-100, 0], [-100, -210]], '#6a6e76', 9); pL(c, [[-54, 0], [-54, -210]], '#6a6e76', 9); for (let i = 1; i < 7; i++) pL(c, [[-100, -i * 30], [-54, -i * 30]], '#6a6e76', 6); pL(c, [[-54, -205], [20, -150], [70, -50], [128, -14]], col, 24); }, '#f4a21f'],
  goal_post: ['গোলপোস্ট', 'street', 260, 190, c => { for (let i = 1; i < 8; i++) pL(c, [[-120 + i * 30, -176], [-120 + i * 30, 0]], 'rgba(255,255,255,.55)', 2); for (let j = 1; j < 6; j++) pL(c, [[-120, -j * 30], [120, -j * 30]], 'rgba(255,255,255,.55)', 2); pL(c, [[-124, 0], [-124, -180], [124, -180], [124, 0]], '#f4f4f0', 11); }, '#f4f4f0'],
  stumps: ['উইকেট ও ব্যাট', 'item', 140, 140, c => { for (let i = -1; i <= 1; i++) pL(c, [[i * 17, 0], [i * 17, -118]], '#c9a272', 8); pR(c, -26, -126, 52, 7, '#8a5a34', 2); pL(c, [[40, 0], [66, -86]], '#d9b07a', 22); pL(c, [[66, -86], [78, -126]], '#3a3a42', 9); }, '#c9a272'],
  lantern: ['হারিকেন', 'home', 80, 150, (c, col, t) => { _glow(c, 0, -70, 110 + Math.sin(t * 9) * 8, 'rgba(255,200,90,.55)'); pR(c, -30, -26, 60, 26, col, 8); pE(c, 0, -68, 26, 42, 'rgba(255,240,190,.9)'); pE(c, 0, -62, 8, 17 + Math.sin(t * 11) * 3, '#ff9a1f'); pR(c, -24, -118, 48, 14, col, 5); c.strokeStyle = '#5a5f68'; c.lineWidth = 5; c.beginPath(); c.arc(0, -114, 34, Math.PI, 0); c.stroke(); }, '#4a6a5a'],
  mosquito_net: ['মশারি টাঙানো খাট', 'furniture', 380, 300, (c, col) => { _bed(c, -170, 0, 340, '#f4ead8', '#7a5030'); for (const x of [-180, 180]) pL(c, [[x, 0], [x, -290]], '#7a5030', 9); pR(c, -180, -290, 360, 190, col, 6); for (let i = 1; i < 12; i++) pL(c, [[-180 + i * 30, -290], [-180 + i * 30, -100]], 'rgba(255,255,255,.4)', 2); }, 'rgba(160,215,235,.35)'],
  hilsa: ['ইলিশ মাছ', 'item', 180, 90, c => { pP(c, [[58, -34], [98, -68], [86, -34], [98, -2]], '#8a9ab0'); pE(c, -8, -34, 76, 28, '#cdd8e4'); pE(c, -12, -46, 62, 13, '#8fa4bc'); pC(c, -58, -38, 7, '#fff'); pC(c, -58, -38, 3.5, '#222'); pL(c, [[-36, -52], [-30, -18]], '#8a9ab0', 3); }, '#cdd8e4'],
  pitha_plate: ['পিঠার থালা', 'item', 170, 70, c => { pE(c, 0, -12, 82, 14, '#c9d0d8'); for (let i = 0; i < 5; i++) { pE(c, -48 + i * 24, -26 - (i % 2) * 12, 19, 13, '#fbf6e8'); pE(c, -48 + i * 24, -29 - (i % 2) * 12, 7, 4, '#a9703f'); } }, '#fbf6e8'],
  biryani: ['বিরিয়ানির হাঁড়ি', 'item', 180, 160, (c, col, t) => { pE(c, 0, -56, 78, 56, col); pE(c, 0, -102, 68, 17, '#f4c46a'); for (let i = 0; i < 14; i++) pC(c, -48 + i * 7.4, -106 + (i % 3) * 5, 4, i % 2 ? '#fff0c8' : '#a9603c'); for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1; pE(c, -30 + i * 30 + Math.sin(k * 6) * 8, -122 - k * 60, 9 + k * 12, 6 + k * 8, `rgba(255,255,255,${(1 - k) * .5})`); } }, '#a9703f'],
  ektara: ['একতারা', 'item', 90, 210, c => { pE(c, 0, -34, 36, 34, '#b4643a'); pE(c, 0, -52, 30, 10, '#f4dcae'); pL(c, [[-22, -56], [-7, -196], [7, -196], [22, -56]], '#c9a272', 8); pL(c, [[0, -52], [0, -192]], '#ddd', 2); pC(c, 0, -200, 10, '#8a4a2a'); }, '#b4643a'],
  clock_tower: ['ঘড়িঘর', 'street', 180, 420, (c, col) => { pR(c, -60, -340, 120, 340, col, 4); pP(c, [[-76, -336], [0, -420], [76, -336]], '#8f4a34'); pC(c, 0, -280, 42, '#fff'); pL(c, [[0, -280], [0, -310]], '#222', 5); pL(c, [[0, -280], [22, -272]], '#222', 5); pR(c, -24, -74, 48, 74, '#4a2e1c', 20); }, '#d9c4a4'],
  windmill: ['বায়ুকল', 'street', 280, 400, (c, col, t) => { pP(c, [[-24, 0], [-8, -260], [8, -260], [24, 0]], col); for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * Math.PI * 2 / 3; pL(c, [[0, -264], [Math.cos(a) * 130, -264 + Math.sin(a) * 130]], '#f4f4f0', 17); } pC(c, 0, -264, 14, '#8d99a6'); }, '#d8dce4'],
  satellite: ['স্যাটেলাইট', 'vehicle', 320, 150, (c, col) => { for (const s of [-1, 1]) { pR(c, s * 50 - (s < 0 ? 100 : 0), -100, 100, 56, '#2a4a8a', 3); for (let i = 1; i < 4; i++) pL(c, [[s * 50 - (s < 0 ? 100 : 0) + i * 25, -100], [s * 50 - (s < 0 ? 100 : 0) + i * 25, -44]], '#8fb4e8', 2); } pR(c, -46, -112, 92, 80, col, 14); pE(c, 0, -122, 30, 13, '#c4ccd8'); pL(c, [[0, -122], [0, -148]], '#6a6e76', 4); }, '#d9a92f'],
  sandcastle: ['বালির দুর্গ', 'nature', 180, 130, (c, col) => { pR(c, -70, -58, 140, 58, col, 4); for (const x of [-70, 34]) { pR(c, x, -102, 36, 102, col, 3); pP(c, [[x - 4, -100], [x + 18, -130], [x + 40, -100]], shade(col, -.15)); } pE(c, 0, 0, 16, 28, shade(col, -.3)); }, '#dcb070']
};
Object.assign(PROPS, PACK4_PROPS);
Object.entries(PACK4_PROPS).forEach(([id, [label, cat, w, h]]) => {
  const example = { type: id, pos: [.5, .93], size: 1, at: 0, dur: 4 };
  ELEMENTS[id] = Object.assign({}, ELEMENTS.pigeon_house, { label, cat, w, h, example, defPos: example.pos,
    draw(ctx, el, p, env) {
      let [x, y] = elPos(el, this.defPos, env), moving = false;
      if (el.move && Array.isArray(el.move.to)) { const k = clamp((p.u - (el.move.at || 0)) / (el.move.dur || p.dur)); x = lerp(x, el.move.to[0] * W, k); y = lerp(y, el.move.to[1] * H, k); moving = k > 0 && k < 1; }
      let s = +el.size > 0 && +el.size < 8 ? +el.size : 1; [x, s] = fitWorld(x, w, s);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); ctx.scale(el.flip ? -s : s, s);
      drawProp(ctx, id, el, p.u, moving ? p.u * 7 * (el.flip ? -1 : 1) : 0, moving); ctx.restore();
    } });
  ELEMENT_IDS.push(id);
});
Object.entries(PACK4_BG).forEach(([id, [label, grade, draw]]) => { BACKGROUNDS[id] = { label, grade, draw: _inkBG(draw) }; });

/* ---------------- পর্দার এলিমেন্ট ---------------- */
function _screen(id, label, dur, example, draw) {
  ELEMENTS[id] = { label, space: 'screen', dur, defPos: [.5, .5], example: Object.assign({ type: id, at: 0, dur }, example), draw };
  ELEMENT_IDS.push(id);
}
const _wrapAlpha = (ctx, p, fn) => { ctx.save(); ctx.globalAlpha *= p.f; fn(); ctx.restore(); };
const _heart = (ctx, x, y, s, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s); ctx.bezierCurveTo(x - s * 2, y - s * .3, x - s * .7, y - s * 1.5, x, y - s * .45); ctx.bezierCurveTo(x + s * .7, y - s * 1.5, x + s * 2, y - s * .3, x, y + s); ctx.fill(); };
_screen('hearts', 'ভেসে ওঠা ভালোবাসার চিহ্ন', 4, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 18; i++) { const k = (p.u * .22 + hash01(i + 1)) % 1; _heart(ctx, hash01(i + 40) * W + Math.sin(k * 9 + i) * 24, H - k * (H + 60), 10 + hash01(i + 7) * 14, i % 3 ? '#ff5c7a' : '#ff9ab0'); } }));
_screen('confetti', 'রঙিন কাগজ ঝরা (উৎসব)', 4, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 90; i++) { const y = (hash01(i + 3) * H + p.u * (110 + hash01(i) * 150)) % (H + 30) - 15; ctx.save(); ctx.translate(hash01(i + 90) * W + Math.sin(p.u * 2 + i) * 20, y); ctx.rotate(p.u * 3 + i); ctx.fillStyle = ['#ff5c5c', '#ffd21f', '#4ac86a', '#3fa8ff', '#c86aff'][i % 5]; ctx.fillRect(-6, -3, 12, 7); ctx.restore(); } }));
_screen('fireworks', 'আতশবাজি', 4, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let b = 0; b < 4; b++) { const k = (p.u * .7 + b * .27) % 1, cx = 180 + hash01(b + 5) * 920, cy = 90 + hash01(b + 11) * 210; ctx.strokeStyle = ['#ffd21f', '#ff5c7a', '#5ce0ff', '#8dff7a'][b]; ctx.lineWidth = 4 * (1 - k) + 1; ctx.globalAlpha = p.f * (1 - k); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, r = 20 + k * 130; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * .65, cy + Math.sin(a) * r * .65); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r + k * k * 40); ctx.stroke(); } } }));
_screen('leaves_fall', 'ঝরা পাতা', 5, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 34; i++) { const y = (hash01(i + 2) * H + p.u * (60 + hash01(i) * 60)) % (H + 40) - 20; pE(ctx, (hash01(i + 60) * W + p.u * 40 + Math.sin(p.u * 2 + i) * 40) % W, y, 13, 6, ['#d98a2a', '#b8622a', '#c9a92f'][i % 3], p.u * 2 + i); } }));
_screen('fog', 'কুয়াশা', 5, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 14; i++) pE(ctx, ((i * 163 + p.u * (14 + i)) % (W + 500)) - 250, 250 + (i * 71) % 420, 260, 56, 'rgba(235,240,248,.17)'); }));
_screen('flashback_frame', 'স্মৃতির ঝাপসা ফ্রেম', 4, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85); g.addColorStop(0, 'rgba(255,240,205,0)'); g.addColorStop(1, 'rgba(255,240,205,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }));
_screen('location_card', 'স্থান ও সময় কার্ড', 3.5, { text: 'ঢাকা', sub: 'রাত ১০টা' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const t = String(el.text || ''), s = String(el.sub || ''), w = Math.max(measure(ctx, t, 40), measure(ctx, s, 24)) + 90; ctx.translate(-(1 - easeOut(p.k)) * w, 0); pR(ctx, 0, 500, w, 96, 'rgba(20,14,28,.86)', 8); pR(ctx, 0, 500, 12, 96, '#ffd21f', 2); text(ctx, t, 38, s ? 532 : 548, { size: 40, align: 'left' }); if (s) text(ctx, s, 38, 573, { size: 24, align: 'left', color: '#ffd21f' }); }));
_screen('chapter', 'পর্ব/অধ্যায় কার্ড', 2.5, { text: 'দ্বিতীয় পর্ব', sub: 'ফিরে আসা' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { ctx.fillStyle = 'rgba(8,5,14,.9)'; ctx.fillRect(0, 0, W, H); text(ctx, String(el.text || ''), W / 2, 320, { size: 74, color: '#ffd21f' }); pR(ctx, W / 2 - 150 * easeOut(p.k), 385, 300 * easeOut(p.k), 6, '#e8344f', 2); if (el.sub) text(ctx, String(el.sub), W / 2, 448, { size: 40 }); }));
_screen('the_end', 'সমাপ্ত কার্ড', 3, { text: 'সমাপ্ত', sub: 'দেখার জন্য ধন্যবাদ' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { ctx.fillStyle = 'rgba(8,5,14,.82)'; ctx.fillRect(0, 0, W, H); const s = .7 + .3 * easeOutBack(p.k); ctx.translate(W / 2, H / 2); ctx.scale(s, s); text(ctx, String(el.text || 'সমাপ্ত'), 0, -30, { size: 110, color: '#ffd21f' }); if (el.sub) text(ctx, String(el.sub), 0, 80, { size: 36 }); }));
_screen('news_ticker', 'ব্রেকিং নিউজ পট্টি', 5, { text: 'গ্রামে নতুন সেতুর উদ্বোধন' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const t = String(el.text || '') + '   •   ', tw = Math.max(1, measure(ctx, t, 30)); pR(ctx, 0, 556, W, 56, '#f4f4f0', 0); for (let x = 210 - (p.u * 130) % tw; x < W; x += tw) text(ctx, t, x, 585, { size: 30, align: 'left', color: '#1c1420' }); pR(ctx, 0, 556, 196, 56, '#d8282f', 0); text(ctx, 'ব্রেকিং', 98, 585, { size: 32 }); }));
_screen('chat', 'মোবাইল মেসেজ', 4, { text: 'তুমি কোথায়?', sub: 'আসছি, পাঁচ মিনিট' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { pR(ctx, 820, 90, 340, 470, '#17121f', 36); pR(ctx, 834, 116, 312, 418, '#eef1f6', 18); [[el.text, 140, false], [el.sub, 260, true]].forEach(([m, y, mine], i) => { if (!m || p.u < .3 + i * 1.1) return; const lines = wrapWords(ctx, String(m), 24, 220), w = Math.max(...lines.map(l => measure(ctx, l, 24))) + 30, x = mine ? 1132 - w : 848; pR(ctx, x, y, w, lines.length * 32 + 18, mine ? '#3a8a5a' : '#ffffff', 16); lines.forEach((l, k) => text(ctx, l, x + 15, y + 25 + k * 32, { size: 24, align: 'left', color: mine ? '#fff' : '#1c1420' })); }); }));
_screen('countdown', 'কাউন্টডাউন', 3, { text: '3' }, (ctx, el, p) => _wrapAlpha(ctx, p, () => { const n = Math.max(1, parseInt(el.text, 10) || 3) - Math.floor(p.u); if (n < 1) return; const k = p.u % 1; ctx.translate(W / 2, H / 2); ctx.scale(1.4 - k * .4, 1.4 - k * .4); pC(ctx, 0, 0, 110, 'rgba(20,14,28,.75)'); ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 110, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke(); text(ctx, String(n), 0, 8, { size: 130 }); }));
_screen('question_burst', 'প্রশ্নচিহ্নের ঝাঁক', 3, {}, (ctx, el, p) => _wrapAlpha(ctx, p, () => { for (let i = 0; i < 9; i++) { const x = 130 + i * 128, y = 140 + hash01(i + 4) * 160 + Math.sin(p.u * 4 + i) * 16; text(ctx, '?', x, y, { size: 56 + hash01(i) * 50, color: '#ffd21f', stroke: '#2a1a10', strokeW: 9 }); } }));

/* ---------------- অঙ্গভঙ্গি ---------------- */
const _both = (a, e, h) => ({ R: { a, e, h }, L: { a, e, h } });
Object.assign(GESTURES, {
  clap: { desc: 'হাততালি', f: t => _both(34 + Math.abs(Math.sin(t * 11)) * 16, 96) },
  salute: { desc: 'সালাম/স্যালুট', f: t => ({ R: { a: 112, e: 112 }, L: IDLE_L(t) }) },
  dua: { desc: 'দোয়ায় হাত তোলা', f: t => _both(34 + Math.sin(t) * 2, 104) },
  victory: { desc: 'দুই হাত উপরে (জয়)', f: t => _both(158 + Math.sin(t * 8) * 8, 8, 'fist') },
  dance: { desc: 'নাচ', f: t => ({ R: { a: 95 + Math.sin(t * 6) * 55, e: 40 + Math.cos(t * 6) * 30 }, L: { a: 95 - Math.sin(t * 6) * 55, e: 40 - Math.cos(t * 6) * 30 } }) },
  think_chin: { desc: 'থুতনিতে আঙুল', f: t => ({ R: { a: 20, e: 142, h: 'point' }, L: { a: 4, e: 108 } }) },
  facepalm: { desc: 'কপালে হাত (আফসোস)', f: t => ({ R: { a: 62, e: 138 }, L: IDLE_L(t) }) },
  eat: { desc: 'খাওয়া', f: t => ({ R: { a: 24, e: 95 + (Math.sin(t * 4) + 1) * 28 }, L: { a: 30, e: 80 } }) },
  drink: { desc: 'পানি/চা পান', f: t => ({ R: { a: 34, e: 132 + Math.sin(t * 2) * 8, h: 'fist' }, L: IDLE_L(t) }) },
  call_come: { desc: 'হাতের ইশারায় ডাকা', f: t => ({ R: { a: 100, e: 40 + Math.sin(t * 9) * 45 }, L: IDLE_L(t) }) },
  stop: { desc: 'থামো (হাত সামনে)', f: t => ({ R: { a: 92, e: 68 }, L: IDLE_L(t) }) },
  read: { desc: 'দুই হাতে কিছু পড়া', f: t => _both(26, 100 + Math.sin(t * 1.3) * 3) },
  throw: { desc: 'ছুড়ে মারা', f: t => { const k = (t % 1.4) / 1.4; return { R: { a: k < .5 ? 60 + k * 240 : 180 - (k - .5) * 260, e: k < .5 ? 70 : 10, h: 'fist' }, L: IDLE_L(t) }; } },
  row: { desc: 'বৈঠা বাওয়া/কাজ করা', f: t => _both(46 + Math.sin(t * 4) * 30, 60 + Math.cos(t * 4) * 34, 'fist') }
});

/* ---------------- এক্সপ্রেশন ---------------- */
const NEW_EXPR = { laugh: 'হো হো হাসি', wink: 'চোখ টিপ', sleepy: 'ঘুম ঘুম', scared: 'ভয়', proud: 'গর্ব', love: 'মুগ্ধ (চোখে ভালোবাসা)', dizzy: 'মাথা ঘোরা', evil: 'দুষ্টু/শয়তানি হাসি', confused: 'হতভম্ব', tired: 'ক্লান্ত (ঘাম)' };
Object.entries(NEW_EXPR).forEach(([k, v]) => { EXPRESSIONS.push(k); EXPR_DESC[k] = v; });
Object.assign(AUTO_GESTURES, { laugh: ['chest', 'clap', 'hip_one'], scared: ['hold_head', 'stop', 'chest'], proud: ['hip_one', 'chest', 'cross'], confused: ['shrug', 'think_chin'], tired: ['facepalm', 'chest'], evil: ['think_chin', 'cross'], love: ['chest', 'cheek'] });
const _eyes = drawEyes, _brows = drawBrows, _mouth = drawMouth;
drawEyes = function (ctx, sp, fy, expr, open, look, t) {
  const y = fy - 2, line = (x, up) => { ctx.strokeStyle = '#2a1c18'; ctx.lineWidth = 3.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 9, y + (up ? 3 : 0)); ctx.quadraticCurveTo(x, y + (up ? -8 : 5), x + 9, y + (up ? 3 : 0)); ctx.stroke(); };
  if (expr === 'laugh') { line(-17, true); line(17, true); return; }
  if (expr === 'love') { _heart(ctx, -17, y, 8, '#e8344f'); _heart(ctx, 17, y, 8, '#e8344f'); return; }
  if (expr === 'dizzy') { for (const x of [-17, 17]) { pC(ctx, x, y, 10, '#fff'); ctx.strokeStyle = '#2a1c18'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * .55 + t * 8, r = i * .36; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); } return; }
  if (expr === 'wink') { _eyes(ctx, sp, fy, 'happy', open, look, t); pR(ctx, 4, y - 13, 27, 26, sp._skin, 9); line(17, true); return; }
  if (expr === 'sleepy' || expr === 'tired') { _eyes(ctx, sp, fy, 'neutral', Math.min(open, .42), 'down', t); line(-17, false); line(17, false); if (expr === 'tired') pE(ctx, 34, fy - 16 + ((t * 14) % 12), 4, 7, '#8fd0f4'); return; }
  if (expr === 'scared') { for (const x of [-17, 17]) { pC(ctx, x, y, 13, '#fff'); pC(ctx, x + Math.sin(t * 30) * 1.4, y, 3.4, '#25160f'); } return; }
  _eyes(ctx, sp, fy, expr === 'evil' ? 'angry' : expr === 'proud' ? 'neutral' : expr, expr === 'proud' ? Math.min(open, .7) : open, look, t);
};
drawBrows = function (ctx, sp, fy, expr, boost) { return _brows(ctx, sp, fy, { evil: 'angry', scared: 'sad', tired: 'sad', laugh: 'happy', love: 'happy', proud: 'surprised', confused: 'thinking' }[expr] || expr, boost); };
drawMouth = function (ctx, sp, y, viseme, expr, skin) {
  if (viseme === 0 || viseme === 4) {
    if (expr === 'laugh') { pE(ctx, 0, y + 2, 13, 11, '#5a1f1f'); pR(ctx, -11, y - 8, 22, 7, '#fff', 2); pE(ctx, 0, y + 9, 7, 3.5, '#d9627a'); return; }
    if (expr === 'scared') { pE(ctx, 0, y + 3, 7 + Math.abs(Math.sin(performance.now() / 90)) * .01, 9, '#5a1f1f'); return; }
    if (expr === 'evil') { pP(ctx, [[-13, y - 4], [13, y - 4], [0, y + 8]], '#5a1f1f'); pR(ctx, -10, y - 4, 20, 4, '#fff', 1); return; }
    if (expr === 'confused') { pL(ctx, [[-9, y + 2], [-3, y - 2], [3, y + 2], [9, y - 2]], '#7a3a30', 3); return; }
    if (expr === 'sleepy' || expr === 'tired') { pE(ctx, 0, y + 1, 4.5, 4, '#5a1f1f'); return; }
  }
  return _mouth(ctx, sp, y, viseme, { laugh: 'happy', wink: 'happy', love: 'happy', proud: 'happy', evil: 'angry' }[expr] || expr, skin);
};

/* ---------------- অ্যাকশন (পুরো শরীরের অভিনয়) ---------------- */
const ACTIONS = { jump: 'লাফানো', tremble: 'ভয়ে কাঁপা', dance: 'নাচের দোলা', nod: 'মাথা নেড়ে হ্যাঁ', shake_head: 'মাথা নেড়ে না', bow: 'ঝুঁকে সম্মান', faint: 'অজ্ঞান হয়ে পড়া', spin: 'ঘুরে দাঁড়ানো' };
const _actor4 = actorState;
actorState = function (proj, shot, a, u) {
  const r = _actor4(proj, shot, a, u), st = r.st, act = a.action, k = u - (a.actionAt || 0);
  if (!act || k < 0 || st.sit || st.lie) return r;
  if (act === 'jump') { const j = Math.abs(Math.sin(k * 5)) * 70 * st.scale; st.y -= j; r.head.y -= j; }
  else if (act === 'tremble') { const d = Math.sin(k * 60) * 5; st.x += d; st.headRot += d * .5; }
  else if (act === 'dance') { st.x += Math.sin(k * 4) * 34 * st.scale; st.lean = Math.sin(k * 4) * 9; st.headRot = -Math.sin(k * 4) * 8; st.pose = GESTURES.dance.f(k); }
  else if (act === 'nod') { const d = Math.abs(Math.sin(k * 7)) * 9; st.headRot += d; }
  else if (act === 'shake_head') st.headRot += Math.sin(k * 11) * 13;
  else if (act === 'bow') { const d = Math.sin(clamp(k / 1.6) * Math.PI); st.lean += d * 24; st.headRot += d * 12; }
  else if (act === 'spin') { if (Math.floor(clamp(k / 1.2) * 4) % 2) st.flip = !st.flip; }
  else if (act === 'faint') { st.tip = easeInOut(clamp(k / .9)) * (st.flip ? -1 : 1); st.noShadow = true; r.head = { x: st.x - st.tip * 300 * st.scale, y: st.y - (372 - 300 * Math.abs(st.tip)) * st.scale }; }
  return r;
};
const _char4 = drawCharacter;
drawCharacter = function (ctx, sp, st) {
  if (st.tip) { ctx.save(); ctx.translate(st.x, st.y - 30 * st.scale * Math.abs(st.tip)); ctx.rotate(-st.tip * Math.PI / 2); ctx.translate(-st.x, -st.y); _char4(ctx, sp, Object.assign({}, st, { tip: 0 })); ctx.restore(); return; }
  _char4(ctx, sp, st);
  if (sp.hold) _charSpace(ctx, st, () => {
    const h = sp.hold;
    if (h === 'ektara' || h === 'lantern') _at(ctx, h, 88, -70, .8);
    else if (h === 'basket') { pE(ctx, 0, -138, 76, 34, '#c9a272'); for (let i = 0; i < 9; i++) pC(ctx, -52 + i * 13, -160 - (i % 2) * 9, 11, sp.holdColor || '#f4e0ac'); pL(ctx, [[-64, -150], [-32, -250]], '#8a5a34', 6); pL(ctx, [[64, -150], [32, -250]], '#8a5a34', 6); }
    else if (h === 'stick') pL(ctx, [[78, 0], [66, -176]], '#7a5030', 10);
    else if (h === 'broom') { pL(ctx, [[76, -40], [62, -190]], '#8a5a34', 8); pP(ctx, [[64, -52], [46, 4], [112, 4], [88, -52]], '#c9a14a'); }
    else if (h === 'tray') { pE(ctx, 82, -172, 52, 11, '#c9d0d8'); pR(ctx, 62, -202, 20, 28, '#f4f4f0', 5); pR(ctx, 90, -196, 20, 22, '#d9a04a', 5); }
  });
};

/* ---------------- চরিত্র ---------------- */
Object.assign(CHAR_PRESETS, {
  jhalmuri_wala: _P('ঝালমুড়িওয়ালা', { top: '#e8a04a', bottom: 'lungi', bottomColor: '#3a5a7a', gamcha: '#c8353a', beard: 'moustache', sleeve: 'short', hold: 'basket' }),
  fruit_seller: _P('ফল বিক্রেতা', { top: '#4a8a6a', bottom: 'lungi', bottomColor: '#6a4a3a', headwear: 'gamchapagri', headColor: '#c8353a', sleeve: 'short', hold: 'basket', holdColor: '#f4a21f' }),
  baul: _J('বাউল শিল্পী', { top: '#e8872a', accent: '#f4d77a', bottomColor: '#e8872a', headwear: 'pagri', headColor: '#e8872a', beard: 'full', hold: 'ektara' }),
  night_guard: _P('নৈশ প্রহরী', { top: '#4a5a7a', bottomColor: '#2a3040', headwear: 'cap', headColor: '#2a3040', beard: 'moustache', sleeve: 'long', hold: 'lantern' }),
  old_villager: _J('লাঠি হাতে মুরুব্বি', { top: '#f4f1e6', accent: '#b9b4a0', hairColor: '#d8d6d0', beard: 'full', age: 'old', headwear: 'topi', skin: 'old', hold: 'stick' }),
  cleaner: _S('পরিচ্ছন্নতাকর্মী', '#2f8a7a', '#1f5a52', { headwear: 'ghomta', headColor: '#2f8a7a', hold: 'broom' }),
  waiter: _P('ওয়েটার', { top: '#f6f6f2', accent: '#22222a', tie: '#22222a', bottomColor: '#22222a', hold: 'tray' }),
  barber: _P('নাপিত', { top: '#8ab4c8', apron: '#f4f4f0', bottomColor: '#3a3a44', beard: 'moustache', sleeve: 'short' }),
  tailor: _P('দর্জি', { top: '#c9b0d8', accent: '#8a6aa8', glasses: true, beard: 'short' }),
  mason: _P('রাজমিস্ত্রি', { top: '#c86a3a', bottom: 'lungi', bottomColor: '#4a5a4a', headwear: 'helmet', headColor: '#f4c430', skin: 'dark', sleeve: 'short' }),
  scientist: _P('বিজ্ঞানী', { top: '#dfe9f0', coat: '#f8f8f6', tie: '#3a4a6a', glasses: true, hair: 'bald_sides', hairColor: '#c8c6c0', age: 'old' }),
  astronaut: _P('মহাকাশচারী', { top: '#eef1f6', coat: '#eef1f6', accent: '#d3432f', bottomColor: '#dfe3ea', headwear: 'helmet', headColor: '#f4f4f8' }),
  detective: _P('গোয়েন্দা', { top: '#e8dcc0', coat: '#8a6a42', tie: '#3a2a22', headwear: 'cap', headColor: '#6a4a2a', beard: 'moustache' }),
  zamindar: _J('জমিদার', { top: '#f4ead0', accent: '#b8862a', suit: '#5a1f2a', headwear: 'pagri', headColor: '#5a1f2a', beard: 'moustache', jewel: true }),
  boishakhi_girl: _S('বৈশাখী সাজের তরুণী', '#f8f4ec', '#c8243a', { accent: '#c8243a', jewel: true, hair: 'bun' }),
  eid_boy: _J('ঈদের সাজে ছেলে', { top: '#2f8a8a', accent: '#f4d77a', headwear: 'topi', age: 'kid', hair: 'kid', scale: .66 }),
  eid_girl: _K('ঈদের সাজে মেয়ে', '#c83a8a', { accent: '#f4d77a', age: 'kid', scale: .64, jewel: true }),
  cricketer: _P('ক্রিকেটার', { top: '#00704e', accent: '#f42a41', bottomColor: '#00704e', headwear: 'helmet', headColor: '#00704e', sleeve: 'short' }),
  witch: _S('ডাইনি', '#2a1f3a', '#17101f', { skin: '#a8c49a', hairColor: '#4a4450', hair: 'braid', accent: '#6a3f8a', ghost: 'petni' }),
  jinn: _J('জিন (গল্পের)', { top: '#2a4a8a', accent: '#f4c430', skin: '#7a9ac8', beard: 'full', headwear: 'pagri', headColor: '#1f2f5a', ghost: 'mecho_plain', scale: 1.12 })
});

/* ---------------- ট্রানজিশন ---------------- */
const NEW_TR = { circle: 'বৃত্তাকার খোলা', heart: 'হৃদয় আকারে খোলা', slide_left: 'বামে স্লাইড', slide_up: 'উপরে ঠেলে', blinds: 'খড়খড়ি', checker: 'ছক কাটা', clock: 'ঘড়ির কাঁটা', curtain: 'পর্দা সরানো', flip: 'পাতা উল্টানো', blur: 'ঝাপসা হয়ে বদল', pixel: 'পিক্সেল' };
Object.assign(TRANSITIONS, NEW_TR);
const _compose = composeTransition;
composeTransition = function (ctx, A, B, type, p, T, S) {
  if (!NEW_TR[type]) return _compose(ctx, A, B, type, p, T, S);
  const w = A.width, h = A.height, k = easeInOut(clamp(p));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A, 0, 0);
  const reveal = path => { ctx.beginPath(); path(); ctx.clip(); ctx.drawImage(B, 0, 0); };
  if (type === 'circle') reveal(() => ctx.arc(w / 2, h / 2, k * Math.hypot(w, h) / 2 + .01, 0, Math.PI * 2));
  else if (type === 'heart') reveal(() => { const s = k * w * 1.25, x = w / 2, y = h * .46; ctx.moveTo(x, y + s); ctx.bezierCurveTo(x - s * 2, y - s * .3, x - s * .7, y - s * 1.5, x, y - s * .45); ctx.bezierCurveTo(x + s * .7, y - s * 1.5, x + s * 2, y - s * .3, x, y + s); });
  else if (type === 'slide_left') { ctx.drawImage(A, -k * w, 0); ctx.drawImage(B, w - k * w, 0); }
  else if (type === 'slide_up') { ctx.drawImage(A, 0, -k * h); ctx.drawImage(B, 0, h - k * h); }
  else if (type === 'blinds') reveal(() => { for (let i = 0; i < 10; i++) ctx.rect(0, i * h / 10, w, h / 10 * k); });
  else if (type === 'checker') reveal(() => { for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) { const q = clamp(k * 2 - ((i + j) % 2) * .9); if (q) ctx.rect(i * w / 10, j * h / 6, w / 10 * q + 1, h / 6 + 1); } });
  else if (type === 'clock') reveal(() => { ctx.moveTo(w / 2, h / 2); ctx.arc(w / 2, h / 2, Math.hypot(w, h), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.closePath(); });
  else if (type === 'curtain') reveal(() => ctx.rect(w / 2 - k * w / 2, 0, k * w, h));
  else if (type === 'flip') { const q = Math.abs(1 - 2 * k); ctx.fillStyle = '#0c0812'; ctx.fillRect(0, 0, w, h); ctx.drawImage(k < .5 ? A : B, w / 2 * (1 - q), 0, w * q, h); }
  else if (type === 'blur') { ctx.filter = `blur(${Math.sin(k * Math.PI) * 18 * w / W}px)`; ctx.drawImage(k < .5 ? A : B, 0, 0); ctx.filter = 'none'; }
  else if (type === 'pixel') { const n = Math.max(1, Math.round(Math.sin(k * Math.PI) * 40 * w / W)), c = makeCanvas(Math.ceil(w / n), Math.ceil(h / n)); c.getContext('2d').drawImage(k < .5 ? A : B, 0, 0, c.width, c.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, w, h); }
  ctx.restore();
};

const _rules = extraRules;
extraRules = function (d) {
  return _rules(d) + `- পুরো শরীরের অভিনয়: actor এ "action":"${Object.keys(ACTIONS).join('|')}" এবং "actionAt": সেকেন্ড।
- chapter, the_end, location_card, news_ticker, chat, countdown এলিমেন্টে "text" (ও "sub") নিজের গল্প অনুযায়ী লিখবে।
`;
};
