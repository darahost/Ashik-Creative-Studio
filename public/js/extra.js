'use strict';
/* Cartoon Studio — additional characters and backgrounds */
const _P = (label, o) => Object.assign({ label, skin: 'tan', hairColor: '#1a1412', hair: 'short', outfit: 'shirt', top: '#dfe9f0', accent: '#7fa2b8', bottom: 'pants', bottomColor: '#2a3447', age: 'adult', scale: 1, sleeve: 'long' }, o);
const _S = (label, top, blouse, o) => _P(label, Object.assign({ outfit: 'saree', top, blouse, accent: '#f4d77a', hair: 'bun', scale: .94, sleeve: 'short' }, o));
const _J = (label, o) => _P(label, Object.assign({ outfit: 'panjabi', bottom: 'pajama', bottomColor: '#f1f1f1' }, o));
const _K = (label, top, o) => _P(label, Object.assign({ outfit: 'kameez', top, accent: '#ffffff', hair: 'braid', bottom: 'pajama', bottomColor: '#f2f2f2', scale: .92 }, o));

Object.assign(CHAR_PRESETS, {
  doctor: _P('ডাক্তার (পুরুষ)', { top: '#bcd6ea', coat: '#fbfbfb', steth: true, glasses: true }),
  doctor_f: _K('ডাক্তার (নারী)', '#5a9ab8', { coat: '#fbfbfb', steth: true, hair: 'bun', scale: .95 }),
  nurse: _K('নার্স', '#f4f8fb', { accent: '#7ab8d8', headwear: 'hijab', headColor: '#7ab8d8' }),
  police: _P('পুলিশ', { top: '#3a5070', accent: '#22324a', outfit: 'uniform', nobag: true, bottomColor: '#22293a', headwear: 'cap', headColor: '#22324a', beard: 'moustache', sleeve: 'short' }),
  soldier: _P('সৈনিক', { top: '#5d7044', accent: '#3f4d2e', outfit: 'uniform', nobag: true, bottomColor: '#4a5836', headwear: 'helmet', headColor: '#4a5836' }),
  teacher: _J('শিক্ষক', { top: '#d9d2bc', accent: '#8a8060', glasses: true, beard: 'short' }),
  teacher_f: _S('শিক্ষিকা', '#e8e0f4', '#6a4a9a', { glasses: true, accent: '#6a4a9a' }),
  student_boy: _P('ছাত্র (স্কুল ড্রেস)', { top: '#f8f8f6', accent: '#1f3a6a', tie: '#1f3a6a', bottomColor: '#1f2f55', age: 'kid', hair: 'kid', scale: .72, sleeve: 'short' }),
  student_girl: _K('ছাত্রী (স্কুল ড্রেস)', '#2f4a8a', { age: 'kid', scale: .7, sleeve: 'short' }),
  farmer: _P('কৃষক', { top: '#c8d8b0', accent: '#8a9a6a', bottom: 'lungi', bottomColor: '#4a6a8a', headwear: 'gamchapagri', headColor: '#c8353a', beard: 'short', skin: 'brown', sleeve: 'short' }),
  fisherman: _P('জেলে', { top: '#b9c4cc', bottom: 'lungi', bottomColor: '#3f7a54', gamcha: '#d3432f', skin: 'brown', sleeve: 'short' }),
  rickshaw_puller: _P('রিকশাচালক', { top: '#d9b47a', accent: '#a9844a', bottom: 'lungi', bottomColor: '#6a5a8a', gamcha: '#2f8f6a', skin: 'brown', beard: 'moustache', sleeve: 'short' }),
  shopkeeper: _P('দোকানদার', { top: '#4f9aa0', bottom: 'lungi', bottomColor: '#8a5a6a', beard: 'moustache', sleeve: 'short' }),
  teaseller: _P('চা-ওয়ালা', { top: '#e8c85a', apron: '#6a4a30', headwear: 'topi', beard: 'short', sleeve: 'short' }),
  chef: _P('রাঁধুনি', { top: '#f8f8f6', apron: '#d3432f', headwear: 'chefhat', beard: 'moustache' }),
  engineer: _P('ইঞ্জিনিয়ার', { top: '#e8842a', accent: '#a85a1a', headwear: 'helmet', headColor: '#f4c430' }),
  businessman: _P('ব্যবসায়ী (স্যুট)', { top: '#f4f6f8', suit: '#2b3552', tie: '#a8252f', bottomColor: '#2b3552' }),
  lawyer: _P('উকিল', { top: '#ffffff', suit: '#1c1c22', tie: '#ffffff', bottomColor: '#1c1c22', glasses: true }),
  chairman: _J('চেয়ারম্যান', { top: '#f6f4ee', accent: '#c9b47a', suit: '#4a4238', hair: 'bald_sides', beard: 'moustache', hairColor: '#8a8580', age: 'old' }),
  imam: _J('ইমাম সাহেব', { top: '#f4f4ee', accent: '#9ab09a', headwear: 'pagri', headColor: '#f6f6f2', beard: 'full', hairColor: '#2a2220' }),
  groom: _J('বর', { top: '#f2e2b8', accent: '#b8862a', headwear: 'pagri', headColor: '#c8353a', beard: 'short' }),
  bride: _S('কনে', '#c81f34', '#8c1224', { headwear: 'ghomta', headColor: '#c81f34', accent: '#f4c430', jewel: true }),
  burka: _S('বোরকা পরা নারী', '#2f2f3a', '#2f2f3a', { accent: '#55555f', headwear: 'hijab', headColor: '#2f2f3a' }),
  hijab_girl: _K('হিজাব পরা তরুণী', '#3f8a7a', { headwear: 'hijab', headColor: '#e8a0a8', hair: 'bun' }),
  mother_young: _S('তরুণী মা (হলুদ শাড়ি)', '#f0b429', '#b8452f', { accent: '#fff4c0' }),
  aunty: _S('চাচি/খালা', '#5a7a4a', '#c8a24a', { headwear: 'ghomta', headColor: '#5a7a4a', age: 'adult', scale: .93 }),
  chacha: _J('চাচা', { top: '#c8d4c0', accent: '#7a8a70', bottom: 'lungi', bottomColor: '#7a4a5a', beard: 'full', headwear: 'topi', skin: 'brown' }),
  uncle_city: _P('খালু (ভেস্ট)', { outfit: 'vest', top: '#f1ead8', accent: '#6a3f2a', hair: 'bald_sides', beard: 'moustache', glasses: true }),
  youth: _P('তরুণ (টি-শার্ট)', { top: '#2fa36a', accent: '#1f7a4a', hair: 'quiff', bottomColor: '#3a5a8a', sleeve: 'short', scale: .97 }),
  youth_f: _K('তরুণী (নীল কামিজ)', '#3a6ab0', { hair: 'ponytail', bottomColor: '#e8e8e8' }),
  freelancer: _P('ফ্রিল্যান্সার', { top: '#6a4a9a', accent: '#4a2f70', glasses: true, beard: 'short', hair: 'quiff', bottomColor: '#3a5a8a', sleeve: 'short' }),
  child_boy: _P('ছোট ছেলে (৫ বছর)', { top: '#4aa3df', age: 'kid', hair: 'kid', scale: .52, sleeve: 'short', bottomColor: '#b8452f' }),
  child_girl: _K('ছোট মেয়ে (৫ বছর)', '#f4c430', { age: 'kid', scale: .5, sleeve: 'short' }),
  beggar: _J('ফকির (বৃদ্ধ)', { top: '#b8a888', accent: '#8a7a5a', bottom: 'lungi', bottomColor: '#6a6458', beard: 'full', hairColor: '#cfcac0', hair: 'bald_sides', age: 'old', skin: 'brown', gamcha: '#8a6a4a', scale: .93 }),
  thief: _P('চোর', { top: '#33333d', accent: '#e8e8e8', bottomColor: '#1f1f28', headwear: 'cap', headColor: '#22222a', beard: 'short', sleeve: 'short' })
});

/* extra clothing layers, drawn over the base torso */
const _torso = drawTorso;
drawTorso = function (ctx, sp, skin, st) {
  _torso(ctx, sp, skin, st);
  ctx.save();
  if (sp.suit || sp.coat) {
    const c = sp.coat || sp.suit, low = sp.coat ? -92 : -136;
    for (const s of [-1, 1]) { pP(ctx, [[s * 43, -256], [s * 12, -264], [s * 7, -205], [s * 9, low], [s * 46, low + 2], [s * 41, -160]], c); pL(ctx, [[s * 12, -262], [s * 24, -228], [s * 7, -205]], shade(c, -.2), 3); }
  }
  if (sp.tie) pP(ctx, [[-6, -258], [6, -258], [9, -190], [0, -176], [-9, -190]], sp.tie);
  if (sp.apron) { pP(ctx, [[-26, -214], [26, -214], [38, -100], [-38, -100]], sp.apron); pL(ctx, [[-24, -212], [-12, -262]], sp.apron, 5); pL(ctx, [[24, -212], [12, -262]], sp.apron, 5); }
  if (sp.gamcha) { pP(ctx, [[-46, -258], [-22, -266], [-14, -160], [-38, -158]], sp.gamcha); for (let i = 0; i < 4; i++) pL(ctx, [[-42, -238 + i * 22], [-18, -240 + i * 22]], '#fff', 2); }
  if (sp.steth) { pL(ctx, [[-15, -262], [-18, -214], [0, -196], [18, -214], [15, -262]], '#33333d', 4); pC(ctx, 0, -194, 7, '#b9bec6'); }
  if (sp.jewel) { pL(ctx, [[-20, -260], [0, -232], [20, -260]], '#f4c430', 4); pC(ctx, 0, -228, 7, '#f4c430'); }
  ctx.restore();
};
const _hwBack = drawHeadwearBack;
drawHeadwearBack = function (ctx, sp, fy, rx, ry) {
  if (sp.headwear !== 'hijab') return _hwBack(ctx, sp, fy, rx, ry);
  const c = sp.headColor || sp.top; pE(ctx, 0, fy - 2, rx + 14, ry + 13, c); pP(ctx, [[-rx - 13, fy], [-52, fy + 98], [52, fy + 98], [rx + 13, fy]], c);
};
const _hwFront = drawHeadwearFront;
drawHeadwearFront = function (ctx, sp, fy, rx, ry) {
  const hw = sp.headwear, c = sp.headColor || sp.top, top = fy - ry;
  if (hw === 'hijab') {
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, fy, rx + 12, ry + 11, 0, 0, Math.PI * 2); ctx.ellipse(0, fy + 6, rx - 4, ry - 7, 0, 0, Math.PI * 2, true); ctx.fill('evenodd');
    pP(ctx, [[-rx + 6, fy + 36], [0, fy + 48], [rx - 6, fy + 36], [40, fy + 80], [-40, fy + 80]], c);
  } else if (hw === 'helmet') { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, top + 17, rx + 7, 36, 0, Math.PI, 0); ctx.fill(); pR(ctx, -rx - 12, top + 14, 2 * rx + 24, 9, shade(c, -.2), 4); }
  else if (hw === 'pagri' || hw === 'gamchapagri') { pE(ctx, 0, top + 6, rx + 7, 23, c); pL(ctx, [[-rx - 2, top + 12], [8, top - 10]], shade(c, -.2), 4); pL(ctx, [[-rx + 16, top + 18], [rx - 2, top - 2]], shade(c, -.2), 4); if (hw === 'gamchapagri') pL(ctx, [[rx, top + 12], [rx + 14, top + 44]], c, 12); }
  else if (hw === 'chefhat') { pR(ctx, -rx + 8, top - 30, 2 * rx - 16, 44, '#fbfbf8', 6); pC(ctx, -20, top - 32, 20, '#fbfbf8'); pC(ctx, 2, top - 42, 24, '#fbfbf8'); pC(ctx, 24, top - 30, 19, '#fbfbf8'); }
  else _hwFront(ctx, sp, fy, rx, ry);
};

/* ---------- extra backgrounds ---------- */
function _room(c, wall, floor) { c.fillStyle = wall; c.fillRect(0, 0, W, 540); c.fillStyle = floor; c.fillRect(0, 540, W, 180); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, 536, W, 7); }
function _at(c, id, x, y, s = 1, color, el = {}) { c.save(); c.translate(x, y); c.scale(s, s); drawProp(c, id, Object.assign({ color }, el), 1, 0, false); c.restore(); }

Object.assign(BACKGROUNDS, {
  bazaar: { label: 'গ্রামের বাজার', grade: 'none', draw: c => { skyFor(c, 'day', 420); palm(c, 640, 440, 250, 12, 4); ground(c, 500, 'day'); _at(c, 'shop_stall', 200, 520, 1, '#d3432f'); _at(c, 'shop_stall', 640, 505, .85, '#2f8a5a'); _at(c, 'shop_stall', 1080, 520, 1, '#2f6fb0'); _at(c, 'bag', 420, 560); _at(c, 'kolshi', 880, 560, .8); } },
  school: { label: 'স্কুলের শ্রেণিকক্ষ', grade: 'none', draw: c => { _room(c, '#e8dfc4', '#a98a5a'); roomWindow(c, 70, 150, false); roomWindow(c, 1030, 150, false); _at(c, 'blackboard', 640, 480, 1.15); wallClock(c, 640, 60); _at(c, 'bench', 230, 660, .9); _at(c, 'bench', 1050, 660, .9); } },
  hospital: { label: 'হাসপাতাল', grade: 'cool', draw: c => { _room(c, '#e6f2f2', '#b9ccd0'); for (let i = 0; i < 12; i++) pR(c, i * 112, 542, 4, 180, 'rgba(255,255,255,.5)', 0); roomWindow(c, 870, 120, false); pC(c, 640, 110, 46, '#fff'); pR(c, 629, 82, 22, 56, '#d3302f', 3); pR(c, 612, 99, 56, 22, '#d3302f', 3); _at(c, 'cot', 280, 610, .95, '#7ab8d8'); pL(c, [[60, 560], [60, 250], [100, 250]], '#8d9298', 8); pR(c, 80, 256, 40, 60, 'rgba(180,220,255,.85)', 10); } },
  city_road: { label: 'শহরের রাস্তা', grade: 'none', draw: c => { skyFor(c, 'day', 470); const r = mulberry(44); for (let x = 0; x < W; x += 150) { const h = 180 + r() * 200; pR(c, x + 6, 490 - h, 136, h, ['#d9c4a4', '#a9c0cc', '#c9a0a0', '#b8c4a0', '#c4b0d0'][Math.floor(r() * 5)], 4); for (let y = 510 - h; y < 440; y += 46) for (let k = 0; k < 3; k++) pR(c, x + 20 + k * 40, y, 24, 28, '#5a7a94', 2); } pR(c, 0, 486, W, 44, '#b9b4aa', 0); pR(c, 0, 530, W, 190, '#55565e', 0); for (let i = 0; i < 9; i++) pR(c, 40 + i * 150, 622, 80, 9, '#f4e9a0', 2); _at(c, 'lamp_post', 150, 528, .8); _at(c, 'traffic_light', 1150, 528, .8); } },
  tea_stall: { label: 'চায়ের দোকান', grade: 'none', draw: c => { skyFor(c, 'day', 420); palm(c, 120, 470, 300, 20, 6); palm(c, 1180, 470, 280, -18, 9); ground(c, 500, 'day'); _at(c, 'shop_stall', 640, 525, 1.35, '#2f8a5a'); _at(c, 'kettle', 560, 345, .8); _at(c, 'cup', 640, 345, .8); _at(c, 'cup', 700, 345, .8); _at(c, 'bench', 230, 620); _at(c, 'bench', 1050, 620); } },
  mosque_yard: { label: 'মসজিদ প্রাঙ্গণ', grade: 'none', draw: c => { skyFor(c, 'day', 460); palm(c, 110, 480, 300, 18, 2); palm(c, 1180, 480, 300, -20, 3); ground(c, 500, 'day'); _at(c, 'minar', 660, 525, 1.15); _at(c, 'fence', 180, 560, .8); _at(c, 'fence', 1110, 560, .8); } },
  river_bank: { label: 'নদীর ঘাট (নৌকা)', grade: 'none', draw: c => { skyFor(c, 'day', 330); const g = c.createLinearGradient(0, 320, 0, 560); g.addColorStop(0, '#7cc4dc'); g.addColorStop(1, '#3e8fb5'); c.fillStyle = g; c.fillRect(0, 320, W, 260); pR(c, 0, 306, W, 26, '#4e9a4a', 0); palm(c, 200, 320, 140, 8, 2); palm(c, 960, 320, 160, -8, 8); _at(c, 'boat', 380, 440, .7); _at(c, 'boat', 960, 500, .9, '#5a3a6a'); ground(c, 590, 'day'); } },
  forest: { label: 'বন/জঙ্গল', grade: 'none', draw: c => { skyFor(c, 'day', 470); for (let i = 0; i < 9; i++) _at(c, 'mango_tree', i * 170 - 20, 510, .7 + (i % 3) * .08, i % 2 ? '#2f7a3a' : '#3f8a3f'); ground(c, 505, 'day'); for (let i = 0; i < 10; i++) bush(c, i * 140 + 30, 540, 38, '#3b9a50', 5, i + 3); _at(c, 'mango_tree', 60, 640, 1.15); _at(c, 'banana_tree', 1210, 640, 1.2); } },
  police_station: { label: 'থানা', grade: 'cool', draw: c => { _room(c, '#d8d4c0', '#8f8778'); pR(c, 0, 330, W, 210, '#8a3a32', 0); _at(c, 'signboard', 640, 290, 1, '#22324a', { text: 'থানা' }); roomWindow(c, 100, 90, false); _at(c, 'almirah', 1130, 555, .9, '#55606a'); _at(c, 'table', 250, 640, 1.2); _at(c, 'book', 250, 484); } },
  home_yard_night: { label: 'উঠান ও টিউবওয়েল (রাত)', grade: 'night', draw: c => { skyFor(c, 'night', 440); palm(c, 1150, 470, 300, -20, 5); tinHouse(c, 120, 520, 520, 220, '#b9bec2', '#8f979c'); ground(c, 505, 'night'); _at(c, 'tubewell', 950, 575); _at(c, 'haystack', 790, 540, .9); _at(c, 'lamp', 660, 560, .8); } },
  drawing_room: { label: 'বসার ঘর (সোফা, টিভি)', grade: 'none', draw: c => { _room(c, '#dcc7b0', '#8a6a52'); roomWindow(c, 90, 120, false); wallClock(c, 640, 100); wallCalendar(c, 820, 110); _at(c, 'sofa', 390, 600, 1.2); _at(c, 'table', 920, 575, .9); _at(c, 'tv', 920, 458, .9); _at(c, 'flower_pot', 1190, 590); _at(c, 'fan', 700, 570, .8); } }
});
