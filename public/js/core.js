'use strict';
/* Cartoon Studio — core helpers */
/* ভিডিওর সাইজ: 16:9 (YouTube) = 1280×720, 9:16 (Shorts/Reels) = 720×1280।
   W/H প্রজেক্টের সাইজ অনুযায়ী বদলায়; ব্যাকগ্রাউন্ড ছবি সবসময় 1280×720-তে
   আঁকা হয়, তারপর cover করে বসানো হয় (renderer.js)। */
let W = 1280, H = 720, ASPECT = '16:9';
const ASPECT_DIMS = { '16:9': [1280, 720], '9:16': [720, 1280] };
const isPortrait = () => ASPECT === '9:16';
/* প্রপস ফ্রেমের ভেতরে ফিট: প্রয়োজনে ছোট করে, দুই পাশ কাটবে না (রেশিও বদলালেও) */
function fitWorld(x, w, s) {
  if (w > 0 && w * s > W - 24) s = (W - 24) / w;
  const half = Math.min(W / 2 - 8, (w || 0) * s / 2 + 6);
  return [clamp(x, half, W - half), s];
}
function setAspect(a) {
  ASPECT = ASPECT_DIMS[a] ? a : '16:9';
  [W, H] = ASPECT_DIMS[ASPECT];
  return ASPECT;
}
const FONT = '"SolaimanLipi","Hind Siliguri","Noto Sans Bengali","Nirmala UI","Vrinda","Kalpurush",system-ui,sans-serif';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash01(n) { return mulberry(Math.floor(n) * 7919 + 13)(); }
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function parseHex(c) {
  if (!c || c[0] !== '#') return [128, 128, 128];
  if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function shade(hex, amt) {
  const [r, g, b] = parseHex(hex);
  const f = v => Math.round(clamp(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt), 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const BN = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const bn = n => String(n).replace(/[0-9]/g, d => BN[+d]);
function makeCanvas(w = 1280, h = 720) { /* ডিফল্ট ব্যাকগ্রাউন্ডের মাপ */
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function text(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 700} ${o.size || 40}px ${FONT}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 8; ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.color || '#fff'; ctx.fillText(str, x, y);
  ctx.restore();
}
function measure(ctx, str, size, weight = 700) {
  ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`; const w = ctx.measureText(str).width; ctx.restore(); return w;
}
