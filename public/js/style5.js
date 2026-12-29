'use strict';
/* Cartoon Studio — গল্পের বই ধাঁচ: মসৃণ হাত, বাদামি সরু রেখা, বাদাম-আকৃতির চোখ, ছায়া-আলো, খুঁটিনাটি গ্রাম */

/* কালো আউটলাইন ছাড়া আঁকা (ছায়া, বুনট, সূক্ষ্ম রেখা) */
function noInk(ctx, fn) {
  const own = ['fill', 'stroke'].filter(k => Object.prototype.hasOwnProperty.call(ctx, k)).map(k => [k, ctx[k]]);
  own.forEach(([k]) => delete ctx[k]); ctx.save(); fn(); ctx.restore(); own.forEach(([k, f]) => ctx[k] = f);
}
SHOT_TYPES.wide.scale = 1.14;

/* ---------------- মসৃণ হাত ---------------- */
drawArm = function (ctx, sp, skin, side, ang, shape) {
  const a = ang.a * Math.PI / 180, b = a + ang.e * Math.PI / 180;
  const S = [side * 37, -240], E = [S[0] + side * Math.sin(a) * 60, S[1] + Math.cos(a) * 60], Hn = [E[0] + side * Math.sin(b) * 52, E[1] + Math.cos(b) * 52];
  const long = sp.sleeve === 'long', sleeve = sp.top;
  const path = pts => { ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach((p, i) => i === 0 && pts.length === 3 ? ctx.quadraticCurveTo(p[0], p[1], pts[2][0], pts[2][1]) : (pts.length !== 3 && ctx.lineTo(...p))); ctx.stroke(); };
  const mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  noInk(ctx, () => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 24; path([S, E, Hn]);
    ctx.strokeStyle = skin; ctx.lineWidth = 19; path([S, E, Hn]);
    const end = long ? mix(E, Hn, .72) : mix(S, E, .78);
    ctx.lineCap = 'butt';
    const cloth = () => { ctx.beginPath(); ctx.moveTo(...S); if (long) ctx.quadraticCurveTo(E[0], E[1], end[0], end[1]); else ctx.lineTo(...end); ctx.stroke(); };
    ctx.strokeStyle = INK; ctx.lineWidth = 29; cloth(); ctx.strokeStyle = sleeve; ctx.lineWidth = 24; cloth();
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...S); ctx.lineTo(...mix(S, E, .2)); ctx.stroke();
    ctx.strokeStyle = shade(sleeve, -.18); ctx.lineWidth = 3; const d = long ? b : a, nx = Math.cos(d) * 12, ny = -side * Math.sin(d) * 12;
    ctx.beginPath(); ctx.moveTo(end[0] - nx, end[1] - ny); ctx.lineTo(end[0] + nx, end[1] + ny); ctx.stroke();
  });
  /* হাতের পাতা ও আঙুল */
  ctx.save(); ctx.translate(...Hn); ctx.rotate(-side * b); ctx.fillStyle = skin;
  if (shape === 'fist') { rr(ctx, -11, -3, 22, 21, 9); ctx.fill(); }
  else if (shape === 'point') { rr(ctx, -10, -3, 20, 17, 8); ctx.fill(); rr(ctx, -4, 8, 8, 26, 4); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-13, 16, -6, 20); ctx.lineTo(-2, 16); ctx.lineTo(1, 22); ctx.lineTo(5, 16); ctx.lineTo(8, 19); ctx.quadraticCurveTo(13, 14, 10, -2); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.ellipse(-side * 11, 5, 4, 9, side * .45, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
};

/* ---------------- জামার ভাঁজ, পকেট ---------------- */
const _torso5 = drawTorso;
drawTorso = function (ctx, sp, skin, st) {
  _torso5(ctx, sp, skin, st);
  if (sp.coat || sp.suit) return;
  noInk(ctx, () => {
    ctx.fillStyle = 'rgba(60,25,10,.10)'; ctx.beginPath(); ctx.moveTo(18, -258); ctx.quadraticCurveTo(46, -250, 42, -200); ctx.lineTo(38, -146); ctx.lineTo(20, -146); ctx.quadraticCurveTo(30, -200, 18, -258); ctx.fill();
    if (!sp.outfit || sp.outfit === 'shirt' || sp.outfit === 'panjabi') { ctx.strokeStyle = shade(sp.top, -.25); ctx.lineWidth = 2.4; rr(ctx, 13, -222, 23, 24, 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(13, -215); ctx.lineTo(36, -215); ctx.stroke(); }
  });
};

/* ---------------- মুখ ---------------- */
drawHead = function (ctx, sp, skin, st) {
  const kid = sp.age === 'kid', rx = kid ? 45 : 42, ry = kid ? 45 : 48, fy = -48, chin = fy + ry + 2;
  ctx.save(); ctx.translate(0, -262); ctx.scale(1.18, 1.18); ctx.translate(0, 262);
  ctx.fillStyle = shade(skin, -.14); rr(ctx, -12, -280, 24, 30, 6); ctx.fill();
  ctx.translate(0, -268); ctx.rotate((st.headRot || 0) * Math.PI / 180);
  drawHairBack(ctx, sp, fy, rx, ry); drawHeadwearBack(ctx, sp, fy, rx, ry);
  for (const s of [-1, 1]) { ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(s * (rx - 1), fy + 5, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); noInk(ctx, () => { ctx.strokeStyle = shade(skin, -.3); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s * (rx + 1), fy + 5, 4.5, -1.6, 1.6, s < 0); ctx.stroke(); }); }
  const face = () => { ctx.beginPath(); ctx.moveTo(-rx, fy - 4); ctx.bezierCurveTo(-rx, fy - ry * 1.3, rx, fy - ry * 1.3, rx, fy - 4); ctx.bezierCurveTo(rx, fy + ry * .62, rx * .46, chin, 0, chin); ctx.bezierCurveTo(-rx * .46, chin, -rx, fy + ry * .62, -rx, fy - 4); ctx.closePath(); };
  ctx.fillStyle = skin; face(); ctx.fill();
  noInk(ctx, () => {
    face(); ctx.clip();
    const g = ctx.createRadialGradient(-12, fy - 12, 8, 0, fy, rx * 1.45); g.addColorStop(0, 'rgba(255,225,190,.28)'); g.addColorStop(.55, 'rgba(255,225,190,0)'); g.addColorStop(1, 'rgba(90,35,10,.24)'); ctx.fillStyle = g; ctx.fillRect(-rx - 4, fy - ry - 14, rx * 2 + 8, ry * 2 + 28);
    ctx.fillStyle = `rgba(220,80,70,${st.expr === 'shy' || st.expr === 'happy' ? .3 : .16})`; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 26, fy + 15, 10, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    if (sp.age === 'old') { ctx.strokeStyle = 'rgba(90,45,25,.35)'; ctx.lineWidth = 1.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, fy - 27); ctx.quadraticCurveTo(s * 18, fy - 31, s * 29, fy - 25); ctx.moveTo(s * 11, fy + 14); ctx.quadraticCurveTo(s * 17, fy + 24, s * 14, fy + 32); ctx.stroke(); } }
  });
  drawHairFront(ctx, sp, fy, rx, ry);
  sp._skin = skin;
  drawEyes(ctx, sp, fy, st.expr, st.blink, st.look, st.t);
  drawBrows(ctx, sp, fy, st.expr, st.browBoost || 0);
  noInk(ctx, () => { ctx.strokeStyle = shade(skin, -.3); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, fy + 2); ctx.quadraticCurveTo(7, fy + 13, -1, fy + 13); ctx.stroke(); });
  drawBeard(ctx, sp, fy, rx, ry);
  drawMouth(ctx, sp, fy + 27, st.mouth || 0, st.expr, skin);
  if (sp.glasses) noInk(ctx, () => { ctx.strokeStyle = '#2e2420'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-17, fy - 2, 13.5, 0, Math.PI * 2); ctx.moveTo(30.5, fy - 2); ctx.arc(17, fy - 2, 13.5, 0, Math.PI * 2); ctx.moveTo(-4, fy - 4); ctx.lineTo(4, fy - 4); ctx.stroke(); });
  drawHeadwearFront(ctx, sp, fy, rx, ry);
  ctx.restore();
};
const _eyes5 = drawEyes;
drawEyes = function (ctx, sp, fy, expr, open, look, t) {
  if (/^(laugh|love|dizzy|wink|sleepy|tired|scared)$/.test(expr) || open < .18) return _eyes5(ctx, sp, fy, expr, open, look, t);
  const ox = look === 'left' ? -3 : look === 'right' ? 3 : 0, oy = look === 'down' ? 2.5 : 0, y = fy - 1;
  const fem = sp.outfit === 'saree' || sp.outfit === 'kameez', big = expr === 'surprised' ? 1.22 : 1;
  const h = 7.6 * big * open * (expr === 'angry' || expr === 'evil' || expr === 'proud' ? .76 : 1);
  noInk(ctx, () => {
    for (const s of [-1, 1]) {
      const x = s * 17, eye = () => { ctx.beginPath(); ctx.moveTo(x - 10 * big, y + 1); ctx.quadraticCurveTo(x, y - h * 1.75, x + 10 * big, y + 1); ctx.quadraticCurveTo(x, y + h * 1.35, x - 10 * big, y + 1); ctx.closePath(); };
      ctx.save(); eye(); ctx.fillStyle = '#fffaf4'; ctx.fill(); ctx.clip();
      pC(ctx, x + ox, y + oy, 6 * big, '#5a3018'); pC(ctx, x + ox, y + oy, 3.2 * big, '#1c0d06'); pC(ctx, x + ox + 2.2, y + oy - 2.4, 1.8, '#fff'); ctx.restore();
      ctx.strokeStyle = '#2a140c'; ctx.lineCap = 'round'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(x - 10.5 * big, y + 1); ctx.quadraticCurveTo(x, y - h * 1.8, x + 10.5 * big, y + 1); ctx.stroke();
      if (fem) { ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x + s * 9, y - 1); ctx.lineTo(x + s * 14, y - 5); ctx.stroke(); }
      if (expr === 'sad' || expr === 'cry') { ctx.fillStyle = sp._skin; ctx.beginPath(); ctx.moveTo(x - 12, y - 14); ctx.lineTo(x + 12, y - 14); ctx.lineTo(x + (s < 0 ? -12 : 12), y - 2); ctx.fill(); }
    }
    if (expr === 'cry') for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const p = (t * .9 + k * .5) % 1; pE(ctx, s * 21 + s * p * 2, fy + 7 + p * 34, 3, 5, 'rgba(120,190,240,.9)'); }
  });
};

/* ---------------- লাল গামছার পাগড়ি, সোনালি পাড়ের ঘোমটা ---------------- */
const _hw5 = drawHeadwearFront;
drawHeadwearFront = function (ctx, sp, fy, rx, ry) {
  if (sp.headwear === 'gamchapagri') {
    const col = sp.headColor || '#c23a32';
    const wrap = () => { ctx.beginPath(); ctx.moveTo(-rx - 3, fy - ry * .36); ctx.bezierCurveTo(-rx - 8, fy - ry - 26, rx + 8, fy - ry - 26, rx + 3, fy - ry * .36); ctx.quadraticCurveTo(0, fy - ry * .8, -rx - 3, fy - ry * .36); ctx.closePath(); };
    ctx.fillStyle = col; wrap(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(rx, fy - ry * .56); ctx.quadraticCurveTo(rx + 26, fy - 22, rx + 17, fy + 6); ctx.lineTo(rx + 4, fy - 4); ctx.closePath(); ctx.fill(); pC(ctx, rx + 3, fy - ry * .55, 9, col);
    noInk(ctx, () => { wrap(); ctx.clip(); ctx.strokeStyle = 'rgba(255,240,230,.55)'; ctx.lineWidth = 1.8; for (let i = -7; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(i * 9 - 8, fy - ry - 30); ctx.lineTo(i * 9 + 8, fy - ry * .4); ctx.stroke(); } for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-rx - 8, fy - ry - 14 + j * 9); ctx.quadraticCurveTo(0, fy - ry - 26 + j * 9, rx + 8, fy - ry - 14 + j * 9); ctx.stroke(); } });
    return;
  }
  _hw5(ctx, sp, fy, rx, ry);
  if (sp.headwear === 'ghomta' || sp.headwear === 'hijab') noInk(ctx, () => { ctx.strokeStyle = '#e8b43a'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-rx - 5, fy + 20); ctx.bezierCurveTo(-rx - 6, fy - ry - 6, rx + 6, fy - ry - 6, rx + 5, fy + 20); ctx.stroke(); });
};

/* ---------------- দৃশ্যের উপকরণ ---------------- */
function softCloud(c, x, y, s) { noInk(c, () => { for (const [dx, dy, r] of [[0, 0, 30], [-34, 10, 22], [36, 9, 24], [10, -14, 22], [-14, -8, 20]]) pC(c, x + dx * s, y + dy * s, r * s, 'rgba(255,253,246,.85)'); }); }
function hazeSky(c, top = '#9cc8e4', low = '#f6ecca') { c.fillStyle = _grad(c, 0, 480, top, low); c.fillRect(0, 0, W, H); softCloud(c, 190, 80, 1.1); softCloud(c, 800, 55, .9); softCloud(c, 1100, 150, .7); noInk(c, () => { for (const [y, col, amp, seed] of [[430, '#b4c8b4', 110, 3], [478, '#86a882', 70, 9]]) { const r = mulberry(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, 520); for (let x = 0; x <= W + 80; x += 80) c.lineTo(x, y - r() * amp); c.lineTo(W, 520); c.fill(); } const r = mulberry(17); for (let i = 0; i < 40; i++) pC(c, i * 34, 490 - r() * 18, 22 + r() * 14, i % 2 ? '#6f9a58' : '#7fa964'); }); }
function dirtYard(c, y = 500) {
  c.fillStyle = _grad(c, y, H, '#dcbb80', '#b8874e'); c.fillRect(0, y, W, H - y);
  noInk(c, () => { const r = mulberry(33); c.fillStyle = 'rgba(245,220,170,.5)'; c.beginPath(); c.moveTo(560, y + 30); c.bezierCurveTo(760, y + 70, 420, y + 130, 520, H); c.lineTo(830, H); c.bezierCurveTo(690, y + 130, 900, y + 80, 660, y + 30); c.fill(); for (let i = 0; i < 260; i++) pE(c, r() * W, y + r() * (H - y), 1.5 + r() * 4, 1 + r() * 2, r() < .5 ? 'rgba(110,70,30,.28)' : 'rgba(255,235,195,.4)'); for (let i = 0; i < 46; i++) { const x = r() * W, yy = y + r() * (i < 30 ? 26 : 200); for (let k = -2; k <= 2; k++) pL(c, [[x + k * 3, yy], [x + k * 7, yy - 9 - r() * 9]], '#6f9440', 2); } });
}
function rustyTin(c, x, y, w, h) {
  const roof = () => { c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x + 30, y - h); c.lineTo(x + w - 30, y - h); c.lineTo(x + w + 34, y); c.closePath(); };
  c.fillStyle = _grad(c, y - h, y, '#a9b2ba', '#7d8890'); roof(); c.fill();
  noInk(c, () => { roof(); c.clip(); for (let i = 0; i <= w / 18 + 4; i++) { pL(c, [[x - 34 + i * 18, y], [x + 4 + i * 17, y - h]], 'rgba(60,70,80,.35)', 3); pL(c, [[x - 28 + i * 18, y], [x + 10 + i * 17, y - h]], 'rgba(255,255,255,.22)', 2); } const r = mulberry(x | 0); for (let i = 0; i < 16; i++) pE(c, x + r() * w, y - r() * h, 8 + r() * 28, 4 + r() * 12, 'rgba(150,80,40,.32)'); });
}
function plankWall(c, x, y, w, h, col = '#c89c66') {
  c.fillStyle = col; rr(c, x, y - h, w, h, 3); c.fill();
  noInk(c, () => { for (let i = 1; i < w / 24; i++) { pL(c, [[x + i * 24, y - h], [x + i * 24, y]], 'rgba(90,50,20,.35)', 2); pL(c, [[x + i * 24 - 12, y - h + 14 + (i * 37) % (h - 40)], [x + i * 24 - 12, y - h + 34 + (i * 37) % (h - 40)]], 'rgba(90,50,20,.22)', 2); } c.fillStyle = 'rgba(60,30,10,.22)'; c.fillRect(x, y - h, w, 16); });
}
function villageHouse(c, x, y, w, h) {
  pR(c, x - 16, y - 14, w + 32, 26, '#a97a4a', 5); plankWall(c, x, y - 12, w, h); rustyTin(c, x, y - h - 8, w, h * .52);
  pR(c, x + w * .44, y - h * .78, w * .17, h * .78 - 12, '#6e4526', 3); noInk(c, () => pL(c, [[x + w * .525, y - h * .76], [x + w * .525, y - 14]], '#48291a', 3));
  pR(c, x + w * .13, y - h * .72, w * .18, h * .34, '#4a2c18', 3); for (let i = 1; i < 4; i++) pR(c, x + w * (.13 + i * .045), y - h * .72, 5, h * .34, '#a9794a', 1);
}
function richPalm(c, x, y, h, lean) {
  const tx = x + lean, ty = y - h;
  pL(c, [[x, y], [x + lean * .25, y - h * .5], [tx, ty]], '#8a6842', 17);
  noInk(c, () => { for (let i = 1; i < 13; i++) { const k = i / 13, px = lerp(x, tx, k * k * .5 + k * .5), py = lerp(y, ty, k); pL(c, [[px - 9, py], [px + 9, py + 3]], 'rgba(60,35,15,.45)', 2.5); } });
  for (let i = 0; i < 8; i++) { const a = -Math.PI + .1 + i * .42, ex = tx + Math.cos(a) * h * .36, ey = ty + Math.sin(a) * h * .2 + h * .1, mx = tx + Math.cos(a) * h * .22, my = ty + Math.sin(a) * h * .22 - 18; c.fillStyle = i % 2 ? '#4f8f3c' : '#3f7d34'; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my - 26, ex, ey); c.quadraticCurveTo(mx, my + 8, tx, ty); c.fill(); noInk(c, () => { c.strokeStyle = 'rgba(215,235,150,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my - 9, ex, ey); c.stroke(); }); }
  for (let i = 0; i < 4; i++) pC(c, tx - 15 + i * 10, ty + 10, 8, '#8a5a2a');
}
function gourdTrellis(c, x, y, w) {
  for (const px of [x + 8, x + w * .5, x + w - 8]) pL(c, [[px, y + 210], [px, y]], '#9a6d3e', 10);
  pL(c, [[x - 12, y + 4], [x + w + 12, y + 4]], '#9a6d3e', 9);
  noInk(c, () => { const r = mulberry((x | 0) + 7); const leaf = (lx, ly, s, col) => { pC(c, lx - s * .45, ly, s * .62, col); pC(c, lx + s * .45, ly, s * .62, col); pC(c, lx, ly - s * .42, s * .66, col); pL(c, [[lx, ly - s * .5], [lx, ly + s * .3]], 'rgba(220,240,160,.4)', 1.6); };
    for (let i = 0; i < w / 4.6; i++) { const lx = x + r() * w, ly = y + (r() - .45) * 62; leaf(lx + 2, ly + 4, 15 + r() * 6, '#2f6428'); leaf(lx, ly, 13 + r() * 6, ['#4c8f36', '#5da03e', '#3f7f30'][i % 3]); }
    for (let i = 0; i < 5; i++) { const gx = x + 34 + i * (w - 68) / 4, len = 34 + r() * 24, ty = y + 36 + r() * 12; pL(c, [[gx, y + 14], [gx, ty]], '#4c8f36', 3); c.fillStyle = _grad(c, ty, ty + len * 2, '#c3df8c', '#8fb85c'); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(gx - 6, ty); c.bezierCurveTo(gx - 6, ty + len, gx - 20, ty + len * 2, gx, ty + len * 2); c.bezierCurveTo(gx + 20, ty + len * 2, gx + 6, ty + len, gx + 6, ty); c.closePath(); c.fill(); c.stroke(); }
    for (let i = 0; i < 16; i++) { const fx = x + r() * w, fy = y + (r() - .5) * 48; for (let k = 0; k < 5; k++) pC(c, fx + Math.cos(k * 1.257) * 4.5, fy + Math.sin(k * 1.257) * 4.5, 3.8, '#fffdf2'); pC(c, fx, fy, 2.6, '#f4c430'); } });
}
function clayOven(c, x, y) { c.fillStyle = '#a9673c'; c.beginPath(); c.moveTo(x - 58, y); c.quadraticCurveTo(x - 50, y - 54, x, y - 54); c.quadraticCurveTo(x + 50, y - 54, x + 58, y); c.closePath(); c.fill(); pE(c, x, y - 16, 23, 16, '#3a1a0e'); }
function pots(c, x, y) { for (const [dx, r] of [[0, 26], [42, 19]]) { pE(c, x + dx, y - r, r, r * .92, '#b4603a'); pR(c, x + dx - r * .42, y - r * 2.15, r * .84, r * .42, '#9a4c2c', 4); noInk(c, () => pE(c, x + dx - r * .35, y - r * 1.25, r * .2, r * .34, 'rgba(255,215,180,.45)', .4)); } }
const _fg = (c, y) => noInk(c, () => { const r = mulberry(88); for (let i = 0; i < 60; i++) { const x = i < 30 ? r() * 190 : W - r() * 190; pL(c, [[x, H], [x + (r() - .5) * 44, H - 24 - r() * (y || 52)]], r() < .5 ? '#5c8434' : '#79a246', 4); } });

/* ---------------- নতুন করে আঁকা দৃশ্য ---------------- */
const REDRAW = {
  gourd_yard: c => { hazeSky(c); richPalm(c, 90, 505, 340, 34); richPalm(c, 1215, 500, 290, -30); dirtYard(c); villageHouse(c, 190, 540, 520, 215); gourdTrellis(c, 800, 355, 420); pots(c, 735, 578); clayOven(c, 112, 596); _at(c, 'haystack', 1262, 566, .8); _fg(c); },
  village_day: c => { hazeSky(c); richPalm(c, 130, 505, 320, 26); richPalm(c, 560, 470, 230, -12); richPalm(c, 1170, 505, 340, -36); dirtYard(c); villageHouse(c, 40, 535, 330, 160); villageHouse(c, 880, 535, 340, 170); gourdTrellis(c, 450, 385, 330); pots(c, 400, 575); clayOven(c, 850, 590); _fg(c); },
  primary_school: c => { hazeSky(c); _at(c, 'mango_tree', 80, 520, .95); dirtYard(c, 500); noInk(c, () => { c.fillStyle = _grad(c, 500, 590, '#93bd58', '#c9b070'); c.fillRect(0, 498, W, 70); }); pR(c, 165, 250, 950, 290, '#f2dfab', 4); noInk(c, () => { c.fillStyle = 'rgba(120,70,20,.16)'; c.fillRect(165, 250, 950, 22); c.fillRect(165, 505, 950, 35); });
    pP(c, [[120, 256], [205, 155], [1075, 155], [1160, 256]], '#ad4836'); noInk(c, () => { for (let i = 0; i < 44; i++) pL(c, [[210 + i * 20, 160], [135 + i * 23.4, 252]], 'rgba(90,25,15,.35)', 3); });
    for (const x of [222, 337, 452, 760, 875, 990]) { pR(c, x - 6, 312, 86, 122, '#e8cf94', 3); pR(c, x, 318, 74, 108, '#2f6e54', 3); noInk(c, () => { pL(c, [[x + 37, 320], [x + 37, 424]], '#1c4634', 4); for (let j = 1; j < 6; j++) pL(c, [[x + 6, 318 + j * 18], [x + 68, 318 + j * 18]], 'rgba(15,50,35,.55)', 2); }); }
    pR(c, 586, 340, 118, 200, '#74462a', 4); noInk(c, () => pL(c, [[645, 342], [645, 538]], '#48291a', 4)); pR(c, 425, 182, 430, 66, '#1f5c40', 6); text(c, 'প্রাথমিক বিদ্যালয়', 640, 216, { size: 38 }); pP(c, [[570, 540], [720, 540], [860, H], [400, H]], '#dcbc85');
    pR(c, 1140, 440, 150, 130, '#ad5a3e', 2); noInk(c, () => { for (let j = 0; j < 6; j++) { pL(c, [[1140, 440 + j * 22], [1290, 440 + j * 22]], '#e8b490', 2.5); for (let i = 0; i < 4; i++) pL(c, [[1160 + i * 40 + (j % 2) * 20, 440 + j * 22], [1160 + i * 40 + (j % 2) * 20, 462 + j * 22]], '#e8b490', 2.5); } }); _fg(c); },
  shop_row: c => { hazeSky(c); _at(c, 'mango_tree', 60, 500, .9); dirtYard(c, 505);
    [['মুদি দোকান', '#2f6a52', 20], ['ধানের আড়ত', '#a8352c', 440], ['চায়ের দোকান', '#2f6a8a', 860]].forEach(([n, col, x]) => { plankWall(c, x, 535, 400, 295, '#9a6a3e'); rustyTin(c, x + 6, 245, 388, 85); pR(c, x + 38, 252, 324, 48, col, 4); text(c, n, x + 200, 277, { size: 32 }); pR(c, x + 24, 312, 352, 178, '#3c2414', 3);
      noInk(c, () => { const r = mulberry(x + 1); for (let j = 0; j < 3; j++) { let px = x + 32; while (px < x + 360) { const bw = 14 + r() * 18, bh = 24 + r() * 22; pR(c, px, 362 + j * 56 - bh, bw, bh, ['#c8503a', '#e0b040', '#3f80a8', '#5a9a4a', '#c87098', '#e8dcc0'][Math.floor(r() * 6)], 3); pR(c, px + 3, 366 + j * 56 - bh, 3, bh - 8, 'rgba(255,255,255,.35)', 1); px += bw + 3; } pR(c, x + 24, 362 + j * 56, 352, 8, '#b4804a', 1); } });
      pR(c, x + 8, 488, 384, 46, '#b4804a', 4); for (let i = 0; i < 3; i++) { pE(c, x + 80 + i * 110, 486, 34, 12, '#c9a46a'); noInk(c, () => pE(c, x + 80 + i * 110, 482, 26, 7, ['#f0d080', '#e8c070', '#c87040'][i])); } }); _fg(c, 30); },
  rain_city: c => { c.fillStyle = _grad(c, 0, 480, '#46506a', '#8e98a8'); c.fillRect(0, 0, W, H); const r = mulberry(71);
    for (let x = -10; x < W; x += 158) { const h = 210 + r() * 190, col = ['#a8aeb8', '#b4a698', '#94a4b2', '#a89ca8'][Math.floor(r() * 4)]; pR(c, x, 480 - h, 148, h, col, 3); pR(c, x - 4, 476 - h, 156, 12, shade(col, -.2), 2); noInk(c, () => { for (let y = 500 - h; y < 404; y += 40) for (let k = 0; k < 4; k++) { const lit = r() < .14; pR(c, x + 14 + k * 33, y, 21, 27, lit ? '#e8c878' : '#54667c', 2); pL(c, [[x + 24 + k * 33, y], [x + 24 + k * 33, y + 27]], 'rgba(230,240,255,.3)', 1.5); } }); pR(c, x + 8, 420, 132, 60, '#6e483c', 3); noInk(c, () => pP(c, [[x + 4, 420], [x + 144, 420], [x + 152, 438], [x - 4, 438]], ['#a84438', '#3f6a8a', '#5a7a4a'][Math.floor(r() * 3)])); }
    pR(c, 0, 478, W, 40, '#968f86', 0); noInk(c, () => { c.fillStyle = _grad(c, 518, H, '#4a4c60', '#33344a'); c.fillRect(0, 518, W, 202); for (let i = 0; i < 26; i++) pE(c, r() * W, 540 + r() * 165, 34 + r() * 80, 3 + r() * 5, 'rgba(180,200,235,.3)'); for (let i = 0; i < 9; i++) pR(c, 30 + i * 150, 640, 80, 9, 'rgba(235,232,220,.75)', 2); });
    pL(c, [[1150, 500], [1150, 300]], '#4a515a', 10); pR(c, 1064, 262, 172, 92, '#2f5a8a', 6); text(c, 'বাস স্ট্যান্ড', 1150, 294, { size: 27 }); text(c, 'জেলা শহর', 1150, 330, { size: 20 }); }
};
Object.entries(REDRAW).forEach(([id, draw]) => { if (BACKGROUNDS[id]) BACKGROUNDS[id].draw = c => inked(c, 1.5, () => draw(c)); });

/* ---------------- ফুল-ছাপা হুড ও নীল পলিথিনওয়ালা রিকশা ---------------- */
const _rick = PROPS.rickshaw[4];
PROPS.rickshaw[4] = (c, ...args) => {
  _rick(c, ...args);
  const hood = () => { c.beginPath(); c.moveTo(-188, -138); c.bezierCurveTo(-214, -276, -84, -306, -14, -240); c.quadraticCurveTo(-60, -252, -100, -232); c.quadraticCurveTo(-158, -218, -164, -138); c.closePath(); };
  c.fillStyle = '#2f4f8a'; hood(); c.fill();
  noInk(c, () => { hood(); c.clip(); const r = mulberry(14); for (let i = 0; i < 26; i++) { const x = -200 + r() * 190, y = -285 + r() * 140; for (let k = 0; k < 5; k++) pC(c, x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 4.6, i % 2 ? '#e8556a' : '#f4f0e8'); pC(c, x, y, 3.2, '#f4c430'); } });
  pL(c, [[-186, -146], [-206, -236], [-120, -290], [-16, -240]], '#c8353a', 7);
};
const _drawProp5 = drawProp;
drawProp = function (ctx, id, el, t, spin, moving) {
  _drawProp5(ctx, id, el, t, spin, moving);
  if (id !== 'rickshaw') return;
  inked(ctx, 1.8, () => {
    if (el.passengers) noInk(ctx, () => { const sheet = () => { ctx.beginPath(); ctx.moveTo(-170, -176); ctx.quadraticCurveTo(-108, -196, -48, -180); ctx.quadraticCurveTo(-30, -130, -40, -84); ctx.quadraticCurveTo(-106, -70, -176, -88); ctx.closePath(); }; ctx.fillStyle = 'rgba(60,140,210,.62)'; sheet(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); for (let i = 0; i < 4; i++) pL(ctx, [[-150 + i * 30, -174], [-156 + i * 32, -90]], 'rgba(220,240,255,.45)', 3); });
  });
};

/* মেলা ও আমতলা */
Object.entries({
  fair: c => { hazeSky(c); richPalm(c, 620, 480, 240, 14); dirtYard(c, 505);
    pL(c, [[950, 540], [1040, 255], [1130, 540]], '#8a5c34', 15); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pL(c, [[1040, 255], [1040 + Math.cos(a) * 196, 255 + Math.sin(a) * 196]], '#b4804a', 5); }
    c.strokeStyle = '#9a6a3e'; c.lineWidth = 12; for (const r of [196, 150]) { c.beginPath(); c.arc(1040, 255, r, 0, Math.PI * 2); c.stroke(); } pC(c, 1040, 255, 22, '#c8453a');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = 1040 + Math.cos(a) * 196, y = 255 + Math.sin(a) * 196, col = ['#c8453a', '#e8b030', '#3f80a8', '#4f9a5a'][i % 4]; pL(c, [[x, y], [x, y + 16]], '#5a3a20', 4); pR(c, x - 28, y + 12, 56, 36, col, 10); pR(c, x - 32, y + 8, 64, 9, shade(col, -.2), 4); }
    [['#c8453a', 30, 'খেলনা'], ['#3f70a8', 290, 'মিষ্টি'], ['#3f8a5a', 550, 'চুড়ি']].forEach(([col, x, label]) => { plankWall(c, x + 8, 540, 224, 80, '#b4804a'); pL(c, [[x + 18, 460], [x + 18, 370]], '#7a5030', 9); pL(c, [[x + 222, 460], [x + 222, 370]], '#7a5030', 9);
      pP(c, [[x - 8, 392], [x + 26, 326], [x + 214, 326], [x + 248, 392]], col); noInk(c, () => { for (let k = 0; k < 8; k++) pC(c, x + 8 + k * 32, 392, 16, k % 2 ? col : '#f4ead0'); }); for (let k = 0; k < 7; k++) pC(c, x + 32 + k * 30, 456, 13, ['#f4ead0', '#e8b030', '#d8583a', '#3f80a8'][k % 4]); text(c, label, x + 120, 505, { size: 28 }); });
    for (let i = 0; i < 16; i++) { const x = 790 + (i % 4) * 30 - (Math.floor(i / 4) % 2) * 6, y = 300 + Math.floor(i / 4) * 34; pL(c, [[x, y + 18], [835, 500]], 'rgba(90,60,40,.5)', 1.5); pE(c, x, y, 15, 19, ['#e8455a', '#f4c430', '#4aa0d8', '#e87aa8'][(i + Math.floor(i / 4)) % 4]); noInk(c, () => pE(c, x - 5, y - 6, 3, 6, 'rgba(255,255,255,.55)', .4)); }
    _fg(c); },
  mango_yard: c => { hazeSky(c, '#e8a878', '#fbe6b0'); richPalm(c, 1220, 505, 310, -30); dirtYard(c, 500); villageHouse(c, 40, 535, 300, 150); villageHouse(c, 930, 535, 290, 145); _at(c, 'haystack', 330, 565, .85); _at(c, 'mango_tree', 700, 550, 1.2); _at(c, 'tubewell', 1020, 578, .85); pots(c, 390, 590); clayOven(c, 160, 605); _fg(c); }
}).forEach(([id, draw]) => { BACKGROUNDS[id].draw = c => inked(c, 1.5, () => draw(c)); });

/* নমুনা গল্পের আব্বার মাথায় লাল গামছা */
SAMPLE_PROJECT.characters.abba = { preset: 'rickshaw_puller', headwear: 'gamchapagri', headColor: '#c23a32', top: '#e9eef2' };
SAMPLE_PROJECT.shots.forEach(s => (s.elements || []).forEach(e => { if (e.type === 'rickshaw') e.size = 1.35; }));
