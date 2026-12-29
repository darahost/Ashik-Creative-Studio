'use strict';
/* Cartoon Studio — procedural backgrounds (cached offscreen canvases) */

function sky(ctx, stops, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
}
const SKY = {
  day: ['#8ccbe6', '#cfeaf0', '#f3f0d0'],
  sunset: ['#d86b7e', '#ef8d63', '#f7c26b'],
  night: ['#16265a', '#2b3f86', '#52609e'],
  sepia: ['#f2d9a0', '#f7e6b8', '#fbefcf']
};

function cloud(ctx, x, y, s, a = .8) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, 60 * s, 20 * s, 0, 0, Math.PI * 2); ctx.ellipse(x - 34 * s, y + 6 * s, 36 * s, 16 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 38 * s, y + 6 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
}
function palm(ctx, x, y, h, lean, seed = 1) {
  const r = mulberry(seed);
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = h * .045 + 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); const tx = x + lean, ty = y - h; ctx.quadraticCurveTo(x + lean * .1, y - h * .55, tx, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) { const t = i / 8, px = lerp(x, tx, t * t), py = lerp(y, ty, t); ctx.beginPath(); ctx.moveTo(px - h * .02, py); ctx.lineTo(px + h * .02, py); ctx.stroke(); }
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * .5 + (r() - .5) * .2, L = h * (.33 + r() * .1);
    ctx.fillStyle = i % 2 ? '#3f8f3f' : '#4aa04a';
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(a + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * .35, -L * .22, L * .08, -L); ctx.quadraticCurveTo(-L * .2, -L * .45, 0, 0); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.arc(tx - 6, ty + 8, 7, 0, Math.PI * 2); ctx.arc(tx + 7, ty + 9, 7, 0, Math.PI * 2); ctx.fill();
}
function bush(ctx, x, y, r, col = '#4c9a46', flowers = 0, seed = 3) {
  const rn = mulberry(seed);
  for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? col : shade(col, -.12); ctx.beginPath(); ctx.arc(x + (rn() - .5) * r * 1.6, y - rn() * r * .7, r * (.5 + rn() * .4), 0, Math.PI * 2); ctx.fill(); }
  const fc = ['#f4c430', '#ee5a7a', '#f08a2a', '#ffffff'];
  for (let i = 0; i < flowers; i++) { ctx.fillStyle = fc[i % 4]; ctx.beginPath(); ctx.arc(x + (rn() - .5) * r * 1.8, y - rn() * r * 1.1, 3.4, 0, Math.PI * 2); ctx.fill(); }
}
function tinHouse(ctx, x, y, w, h, wall = '#b9c0c4', roof = '#9aa3a8') {
  ctx.fillStyle = wall; ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 12, y - h + 4); ctx.lineTo(x + 20, y - h - h * .42); ctx.lineTo(x + w - 20, y - h - h * .42); ctx.lineTo(x + w + 12, y - h + 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(lerp(x + 20, x - 12, 0) + i * (w - 40) / 10, y - h - h * .42); ctx.lineTo(x - 12 + i * (w + 24) / 10, y - h + 4); ctx.stroke(); }
  ctx.fillStyle = '#2e8f8a'; rr(ctx, x + w * .12, y - h * .78, w * .22, h * .46, 3); ctx.fill(); rr(ctx, x + w * .66, y - h * .78, w * .22, h * .46, 3); ctx.fill();
  ctx.fillStyle = '#243a46'; rr(ctx, x + w * .42, y - h * .62, w * .16, h * .62, 3); ctx.fill();
}
function redHouse(ctx, x, y, w, h) {
  ctx.fillStyle = '#d8a56a'; ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = '#c4533a'; ctx.beginPath(); ctx.moveTo(x - 14, y - h + 6); ctx.lineTo(x + 26, y - h - h * .5); ctx.lineTo(x + w - 26, y - h - h * .5); ctx.lineTo(x + w + 14, y - h + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#35a0a0'; rr(ctx, x + w * .1, y - h * .8, w * .22, h * .5, 3); ctx.fill(); rr(ctx, x + w * .68, y - h * .8, w * .22, h * .5, 3); ctx.fill();
  ctx.fillStyle = '#7a4a2a'; rr(ctx, x + w * .4, y - h * .62, w * .2, h * .62, 3); ctx.fill();
}
function thatchHut(ctx, x, y, w, h) {
  ctx.fillStyle = '#c99a62'; ctx.fillRect(x, y - h * .55, w, h * .55);
  ctx.fillStyle = '#d4b24a'; ctx.beginPath(); ctx.moveTo(x - 10, y - h * .5); ctx.quadraticCurveTo(x + w / 2, y - h * 1.5, x + w + 10, y - h * .5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,20,.35)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(x + w / 2, y - h * 1.2); ctx.lineTo(x - 6 + i * (w + 12) / 8, y - h * .52); ctx.stroke(); }
  ctx.fillStyle = '#3a2a22'; rr(ctx, x + w * .36, y - h * .38, w * .28, h * .38, 18); ctx.fill();
}
function clothesline(ctx, x, y, w) {
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 110); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y - 110); ctx.stroke();
  ctx.strokeStyle = '#444'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 104); ctx.lineTo(x + w, y - 104); ctx.stroke();
  const cols = ['#e85c6a', '#f4c430', '#4aa3df', '#7bc96f', '#f08a2a', '#b66ad9', '#ee5a9a', '#3fb5a3'];
  const n = 8, cw = w / n;
  for (let i = 0; i < n; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(x + i * cw + 3, y - 104, cw - 6, 62 + (i % 3) * 8); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + i * cw + 3, y - 104, 6, 62 + (i % 3) * 8); }
}
function ground(ctx, y, mood) {
  ctx.fillStyle = '#5ea34c'; ctx.fillRect(0, y - 40, W, 60);
  const g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#c9935c'); g.addColorStop(1, '#a8703f');
  ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
  const r = mulberry(9); ctx.fillStyle = 'rgba(90,50,20,.12)'; for (let i = 0; i < 50; i++) { ctx.beginPath(); ctx.ellipse(r() * W, y + 20 + r() * (H - y), 24 + r() * 30, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#4a8f3d'; for (let i = 0; i < 70; i++) { const x = r() * W; ctx.fillRect(x, y - 6 + r() * 6, 2, 9); }
}
function skyFor(ctx, mood, h = 470) {
  sky(ctx, SKY[mood] || SKY.day, h);
  if (mood === 'night') {
    const r = mulberry(4); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * 250, 1 + r() * 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f7f2cf'; ctx.beginPath(); ctx.arc(1040, 120, 48, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(1040, 120, 40, 1040, 120, 170); g.addColorStop(0, 'rgba(247,242,207,.35)'); g.addColorStop(1, 'rgba(247,242,207,0)'); ctx.fillStyle = g; ctx.fillRect(840, 0, 400, 320);
  } else if (mood === 'sunset') {
    const g = ctx.createRadialGradient(640, 430, 20, 640, 430, 520); g.addColorStop(0, 'rgba(255,230,150,.7)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
    cloud(ctx, 260, 120, 1.4, .35); cloud(ctx, 980, 170, 1.1, .3);
  } else { cloud(ctx, 220, 110, 1.3, .85); cloud(ctx, 760, 80, 1, .8); cloud(ctx, 1080, 150, 1.2, .8); }
  const r = mulberry(21); ctx.fillStyle = mood === 'night' ? '#223b55' : '#4d8f58';
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(i * 80 + r() * 30, h + 10, 40 + r() * 20, Math.PI, 0); ctx.fill(); }
}

/* ---- village yard & variants ---- */
function bgVillage(ctx, mood) {
  skyFor(ctx, mood, 450);
  palm(ctx, 120, 470, 300, 22, 2); palm(ctx, 1170, 470, 320, -18, 5); palm(ctx, 640, 470, 250, 10, 8); palm(ctx, 430, 470, 210, -10, 11);
  redHouse(ctx, 20, 520, 220, 110); tinHouse(ctx, 1000, 520, 250, 120, '#b9bec2', '#8f979c');
  thatchHut(ctx, 880, 520, 130, 90);
  ground(ctx, 500, mood);
  bush(ctx, 360, 520, 55, '#3f9a45', 10, 3); bush(ctx, 910, 525, 58, '#3b9a50', 12, 6); bush(ctx, 120, 540, 60, '#4aa04a', 8, 9); bush(ctx, 1180, 540, 55, '#4aa04a', 8, 12);
  bush(ctx, 560, 505, 70, '#3a9244', 14, 14); bush(ctx, 720, 505, 70, '#3a9244', 14, 15);
  clothesline(ctx, 490, 530, 300);
  if (mood === 'night') { const r = mulberry(31); for (let i = 0; i < 30; i++) { ctx.fillStyle = ['#ffd24a', '#ff6b6b', '#6bd6ff'][i % 3]; ctx.beginPath(); ctx.arc(60 + i * 40, 372 + Math.sin(i) * 12, 4, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.moveTo(0, 372); ctx.quadraticCurveTo(640, 410, W, 372); ctx.stroke(); }
}
function bgTinFront(ctx, mood) {
  skyFor(ctx, mood, 400);
  palm(ctx, 90, 470, 300, 14, 3); palm(ctx, 1220, 470, 280, -16, 6);
  tinHouse(ctx, 250, 520, 780, 300, '#c1c6c9', '#8f979c');
  ground(ctx, 520, mood);
  ctx.fillStyle = '#3b9a50'; bush(ctx, 180, 560, 60, '#3b9a50', 12, 5); bush(ctx, 1110, 560, 60, '#3b9a50', 12, 7);
}
function bgPond(ctx, mood) {
  skyFor(ctx, mood, 330);
  palm(ctx, 160, 360, 260, 16, 3); palm(ctx, 1140, 360, 280, -14, 7);
  redHouse(ctx, 40, 350, 160, 80); tinHouse(ctx, 1010, 350, 200, 90, '#b9bec2', '#8f979c');
  ctx.fillStyle = '#4e9a4a'; ctx.fillRect(0, 340, W, 60);
  const g = ctx.createLinearGradient(0, 380, 0, 600); g.addColorStop(0, mood === 'sunset' ? '#e59a80' : '#6bbcd6'); g.addColorStop(1, mood === 'sunset' ? '#b9647a' : '#3e8fb5');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(640, 500, 760, 140, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 14; i++) ctx.fillRect(180 + i * 70, 440 + (i % 4) * 28, 40, 3);
  ctx.fillStyle = '#3d9a4e'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(220 + i * 110, 470 + (i * 37) % 70, 20, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#d8d2c6'; ctx.fillRect(0, 600, W, 120); ctx.fillStyle = '#bdb6a8'; for (let i = 0; i < 4; i++) ctx.fillRect(0, 600 + i * 30, W, 4);
  ctx.fillStyle = '#9d9788'; ctx.fillRect(0, 596, W, 8);
}
function bgField(ctx, mood) {
  skyFor(ctx, mood, 300);
  palm(ctx, 140, 330, 240, 12, 3); palm(ctx, 1160, 330, 260, -12, 9);
  tinHouse(ctx, 520, 330, 160, 70, '#c9b89a', '#9a8668');
  const g = ctx.createLinearGradient(0, 320, 0, H); g.addColorStop(0, '#e9c25a'); g.addColorStop(1, '#c79a2e'); ctx.fillStyle = g; ctx.fillRect(0, 320, W, H - 320);
  ctx.strokeStyle = 'rgba(150,100,20,.35)'; ctx.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = (i * 97) % W, y = 340 + (i * 53) % 380; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 20 - (y - 340) * .05); ctx.stroke(); }
  ctx.fillStyle = '#c99a62'; ctx.beginPath(); ctx.moveTo(560, 340); ctx.lineTo(720, 340); ctx.lineTo(1000, H); ctx.lineTo(300, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; const rn = mulberry(5); for (let i = 0; i < 40; i++) { const t = rn(), y = lerp(350, H - 10, t), xl = lerp(560, 300, t) - 14, xr = lerp(720, 1000, t) + 14; ctx.beginPath(); ctx.arc(rn() < .5 ? xl : xr, y, 3 + t * 3, 0, Math.PI * 2); ctx.fill(); }
}

/* ---- interiors ---- */
function wickerWall(ctx, light) {
  ctx.fillStyle = light ? '#e0c08a' : '#d4b078'; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 22) { ctx.fillStyle = (x / 22) % 2 ? 'rgba(255,255,255,.12)' : 'rgba(120,80,30,.12)'; ctx.fillRect(x, 0, 11, H); }
  ctx.fillStyle = '#8a5a38'; ctx.fillRect(0, 560, W, 160); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 556, W, 8);
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 590 + i * 26); ctx.lineTo(W, 590 + i * 26); ctx.stroke(); }
}
function roomWindow(ctx, x, y, night) {
  ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - 8, y - 8, 196, 236);
  const g = ctx.createLinearGradient(0, y, 0, y + 220); if (night) { g.addColorStop(0, '#16265a'); g.addColorStop(1, '#31478f'); } else { g.addColorStop(0, '#9fd5ea'); g.addColorStop(1, '#8ac07a'); }
  ctx.fillStyle = g; ctx.fillRect(x, y, 180, 220);
  ctx.strokeStyle = '#2a2a2f'; ctx.lineWidth = 5; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 36, y); ctx.lineTo(x + i * 36, y + 220); ctx.stroke(); } for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.moveTo(x, y + j * 55); ctx.lineTo(x + 180, y + j * 55); ctx.stroke(); }
  ctx.fillStyle = '#e8923a'; ctx.beginPath(); ctx.moveTo(x - 30, y - 10); ctx.lineTo(x + 26, y - 10); ctx.quadraticCurveTo(x + 40, y + 110, x + 6, y + 230); ctx.lineTo(x - 30, y + 230); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 210, y - 10); ctx.lineTo(x + 154, y - 10); ctx.quadraticCurveTo(x + 140, y + 110, x + 174, y + 230); ctx.lineTo(x + 210, y + 230); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(x - 20 + (i % 3) * 14, y + 20 + Math.floor(i / 3) * 50, 4, 0, Math.PI * 2); ctx.arc(x + 160 + (i % 3) * 14, y + 20 + Math.floor(i / 3) * 50, 4, 0, Math.PI * 2); ctx.fill(); }
}
function wallClock(ctx, x, y) { ctx.fillStyle = '#6a4a30'; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fbf6e8'; ctx.beginPath(); ctx.arc(x, y, 29, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 20); ctx.moveTo(x, y); ctx.lineTo(x + 14, y + 6); ctx.stroke(); }
function wallCalendar(ctx, x, y) { ctx.fillStyle = '#fafafa'; ctx.fillRect(x, y, 50, 62); ctx.fillStyle = '#2f9a5a'; ctx.fillRect(x, y, 50, 16); ctx.fillStyle = '#bbb'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) ctx.fillRect(x + 6 + c * 10, y + 22 + r * 9, 7, 5); }
function shelf(ctx, x, y) { ctx.fillStyle = '#7a5030'; ctx.fillRect(x, y, 300, 12); const cols = ['#c8553a', '#3d8f9a', '#e0a83a', '#7a5ac0', '#4a9a5a']; cols.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + 40 + i * 55, y - 20, 22, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = shade(c, -.25); ctx.fillRect(x + 28 + i * 55, y - 48, 24, 8); }); }
function bed(ctx, x, y) {
  ctx.fillStyle = '#6a4228'; ctx.fillRect(x, y, 380, 18); ctx.fillRect(x + 6, y + 18, 18, 80); ctx.fillRect(x + 356, y + 18, 18, 80);
  ctx.fillStyle = '#2f8f8f'; rr(ctx, x - 6, y - 40, 392, 52, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(x + 14 + i * 27, y - 22 + (i % 2) * 18, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#f4efe4'; rr(ctx, x + 14, y - 62, 120, 30, 15); ctx.fill();
}
function bgRoom(ctx, night) {
  wickerWall(ctx, !night);
  ctx.fillStyle = night ? '#0b1030' : '#a9d3e0'; ctx.fillRect(0, 70, 110, 490);
  ctx.fillStyle = '#b53b3b'; ctx.beginPath(); ctx.moveTo(100, 60); ctx.lineTo(150, 60); ctx.quadraticCurveTo(130, 300, 150, 560); ctx.lineTo(100, 560); ctx.closePath(); ctx.fill();
  roomWindow(ctx, 880, 130, night); wallClock(ctx, 300, 120); wallCalendar(ctx, 520, 90); shelf(ctx, 230, 232);
  bed(ctx, 420, 585);
}
function bgDining(ctx, night) {
  bgRoom(ctx, night);
  ctx.fillStyle = '#d4b078'; ctx.fillRect(380, 560, 520, 160); // hide bed
  ctx.fillStyle = '#8a5a38'; ctx.fillRect(0, 560, W, 160);
}
function fgDining(ctx) {
  ctx.fillStyle = '#9a6a3c'; rr(ctx, 360, 520, 560, 24, 6); ctx.fill();
  ctx.fillStyle = '#7a4f2a'; ctx.fillRect(390, 544, 16, 176); ctx.fillRect(874, 544, 16, 176);
  ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(520, 516, 48, 10, 0, 0, Math.PI * 2); ctx.ellipse(760, 516, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0703a'; ctx.beginPath(); ctx.ellipse(520, 512, 22, 6, 0, 0, Math.PI * 2); ctx.ellipse(760, 512, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
}
function bgKitchen(ctx) {
  wickerWall(ctx, false); shelf(ctx, 120, 250); shelf(ctx, 700, 210);
  ctx.strokeStyle = '#555'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(W, 150); ctx.stroke();
  [['#8a8a8a', 320], ['#a9a9a9', 480], ['#7a7a7a', 640]].forEach(([c, x], i) => { ctx.fillStyle = c; rr(ctx, x, 150, 14, 70 + i * 10, 6); ctx.fill(); ctx.beginPath(); ctx.arc(x + 7, 236 + i * 10, 16, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = '#9a6a4a'; rr(ctx, 40, 470, 260, 100, 30); ctx.fill(); ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.ellipse(170, 480, 70, 18, 0, 0, Math.PI * 2); ctx.fill();
}
function fgKitchen(ctx) {
  const g = ctx.createRadialGradient(170, 520, 8, 170, 520, 70); g.addColorStop(0, 'rgba(255,200,60,.9)'); g.addColorStop(1, 'rgba(255,100,0,0)'); ctx.fillStyle = g; ctx.fillRect(60, 430, 220, 140);
  ctx.fillStyle = '#f2a23a'; ctx.beginPath(); ctx.moveTo(150, 540); ctx.quadraticCurveTo(160, 480, 175, 440); ctx.quadraticCurveTo(190, 480, 200, 540); ctx.fill();
}
function bgOffice(ctx) {
  ctx.fillStyle = '#cfe0e6'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#e8f0f2'; ctx.fillRect(0, 0, W, 420);
  ctx.fillStyle = '#8f9aa0'; ctx.fillRect(0, 560, W, 160); ctx.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 12; i++) ctx.fillRect(i * 110, 560, 4, 160);
  for (const x of [70, 880]) { ctx.fillStyle = '#e8eef0'; ctx.fillRect(x, 120, 300, 230); const g = ctx.createLinearGradient(0, 130, 0, 340); g.addColorStop(0, '#8cc4e6'); g.addColorStop(1, '#8fc47c'); ctx.fillStyle = g; ctx.fillRect(x + 10, 130, 280, 210); ctx.fillStyle = '#e8eef0'; ctx.fillRect(x + 148, 130, 4, 210); palm(ctx, x + 70, 340, 110, 8, 2); }
  ctx.fillStyle = '#d9c46a'; ctx.fillRect(470, 110, 240, 150); ctx.fillStyle = '#fff'; ctx.fillRect(478, 118, 224, 134); ['#f6a8a8', '#a8d8f6', '#b8e8a8', '#f6e0a8'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(490 + (i % 2) * 106, 130 + Math.floor(i / 2) * 58, 94, 46); });
  wallClock(ctx, 600, 70);
  ctx.fillStyle = '#7d8a92'; ctx.fillRect(1120, 300, 130, 260); ctx.fillStyle = '#6a767d'; for (let i = 0; i < 3; i++) ctx.fillRect(1130, 316 + i * 82, 110, 4);
}
function fgOffice(ctx) {
  ctx.fillStyle = '#b07a48'; rr(ctx, 120, 470, 300, 20, 4); ctx.fill(); ctx.fillStyle = '#8a5a34'; ctx.fillRect(130, 490, 280, 100);
  ctx.fillStyle = '#2b3138'; rr(ctx, 215, 395, 90, 62, 5); ctx.fill(); ctx.fillStyle = '#6ac0e6'; ctx.fillRect(221, 401, 78, 48); ctx.fillStyle = '#2b3138'; ctx.fillRect(252, 456, 16, 14);
}
function bgWedding(ctx) {
  ctx.fillStyle = '#b32a3a'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#fdfdf5' : '#2f9a5a'; ctx.beginPath(); ctx.moveTo(i * 80, 0); ctx.lineTo(i * 80 + 80, 0); ctx.lineTo(i * 80 + 70, 110); ctx.lineTo(i * 80 - 10, 110); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#f2b83a'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(i * 33 + 10, 118 + Math.sin(i) * 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = i % 3 ? '#f2b83a' : '#f08a2a'; }
  ctx.fillStyle = '#8f1f2f'; for (let i = 0; i < 8; i++) ctx.fillRect(i * 170, 130, 8, 430);
  ctx.fillStyle = '#7a1620'; ctx.fillRect(0, 560, W, 160); ctx.fillStyle = '#e8c250'; ctx.fillRect(0, 556, W, 6);
  ctx.fillStyle = 'rgba(255,230,120,.5)'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(30 + i * 50, 160 + (i % 3) * 14, 3, 0, Math.PI * 2); ctx.fill(); }
}
function bgPlain(ctx, color) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color || '#f1e4c4'); g.addColorStop(1, shade(color || '#f1e4c4', -.12)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

const BACKGROUNDS = {
  village_day:    { label: 'গ্রামের উঠান (দিন)', grade: 'none', draw: c => bgVillage(c, 'day') },
  village_sunset: { label: 'গ্রামের উঠান (সন্ধ্যা)', grade: 'sunset', draw: c => bgVillage(c, 'sunset') },
  village_night:  { label: 'গ্রামের উঠান (রাত, চাঁদ)', grade: 'night', draw: c => bgVillage(c, 'night') },
  tin_house_day:  { label: 'টিনের ঘরের সামনে (দিন)', grade: 'none', draw: c => bgTinFront(c, 'day') },
  tin_house_sunset: { label: 'টিনের ঘরের সামনে (সন্ধ্যা)', grade: 'sunset', draw: c => bgTinFront(c, 'sunset') },
  pond_day:       { label: 'পুকুরঘাট (দিন)', grade: 'none', draw: c => bgPond(c, 'day') },
  pond_sunset:    { label: 'পুকুরঘাট (সন্ধ্যা)', grade: 'sunset', draw: c => bgPond(c, 'sunset') },
  paddy_field:    { label: 'সোনালি ধানক্ষেত', grade: 'sepia', draw: c => bgField(c, 'sepia') },
  room_night:     { label: 'ঘরের ভেতর (রাত)', grade: 'roomnight', draw: c => bgRoom(c, true) },
  room_day:       { label: 'ঘরের ভেতর (দিন)', grade: 'none', draw: c => bgRoom(c, false) },
  dining_room:    { label: 'খাবার টেবিল (সামনে টেবিল)', grade: 'none', draw: c => bgDining(c, false), fg: fgDining },
  kitchen:        { label: 'রান্নাঘর (চুলা)', grade: 'none', draw: bgKitchen, fg: fgKitchen },
  office:         { label: 'অফিস/ব্যাংক (ঢাকা)', grade: 'cool', draw: bgOffice, fg: fgOffice },
  wedding_tent:   { label: 'বিয়ের ছাউনি', grade: 'none', draw: bgWedding },
  plain:          { label: 'সাদা-ক্রিম প্লেইন (color দিন)', grade: 'none', draw: (c, o) => bgPlain(c, o && o.color) }
};

const _bgCache = {};
function getBG(id, color) {
  const key = id + '|' + (color || '');
  if (_bgCache[key]) return _bgCache[key];
  const def = BACKGROUNDS[id] || BACKGROUNDS.village_day;
  /* ব্যাকগ্রাউন্ড সবসময় 1280×720 জগতে আঁকা — চলতি রেশিও (9:16) দিয়ে আঁকলে
     ছবি কেটে/সরে যেত আর ক্যাশে থেকে যেত */
  const _W = W, _H = H; W = 1280; H = 720;
  const bg = makeCanvas(); def.draw(bg.getContext('2d'), { color });
  let fg = null; if (def.fg) { fg = makeCanvas(); def.fg(fg.getContext('2d')); }
  W = _W; H = _H;
  return (_bgCache[key] = { bg, fg, grade: def.grade });
}

/* colour grading applied over characters + background */
const GRADES = ['none', 'night', 'sunset', 'sepia', 'roomnight', 'cool'];
function applyGrade(ctx, grade, w, h, tmp) {
  if (!grade || grade === 'none') return;
  ctx.save();
  if (grade === 'sepia') {
    tmp.getContext('2d').clearRect(0, 0, tmp.width, tmp.height);
    const t = tmp.getContext('2d'); t.drawImage(ctx.canvas, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'sepia(.85) saturate(1.1) contrast(1.05)'; ctx.drawImage(tmp, 0, 0); ctx.restore();
  } else {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = { night: 'rgb(120,138,215)', sunset: 'rgb(255,190,150)', roomnight: 'rgb(235,205,170)', cool: 'rgb(225,238,255)' }[grade] || '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    if (grade === 'night') { ctx.fillStyle = 'rgba(5,10,40,.22)'; ctx.fillRect(0, 0, w, h); }
    if (grade === 'roomnight') { ctx.fillStyle = 'rgba(20,10,40,.18)'; ctx.fillRect(0, 0, w, h); }
  }
  ctx.restore();
}
