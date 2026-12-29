'use strict';
/* Cartoon Studio — UI elements (pills, bubbles, icons, infographics) and world props.
   Every element: {type, at, dur, pos:[x,y] (0..1), ...}. draw(ctx, el, p, env)
   p = {u: seconds since element start, dur, k: pop-in 0..1, f: fade-out 1..0}   env = {anchors, chars} */

const PILL_COLORS = { maroon: '#8c222d', blue: '#3f6f8f', green: '#3b8f6a', pink: '#e0527f', brown: '#a96b3a', black: '#15121a', white: '#ffffff', purple: '#6a4a9a', orange: '#d9772a' };
const POS_PRESETS = { top: [.5, .1], bottom: [.5, .88], center: [.5, .5], topleft: [.2, .1], topright: [.8, .1], bottomleft: [.2, .88], bottomright: [.8, .88], left: [.2, .5], right: [.8, .5] };

function elPos(el, def, env) {
  if (el.anchor && env.anchors && env.anchors[el.anchor]) { const a = env.anchors[el.anchor]; return [a.x + (el.dx || 0), a.y - (el.dy == null ? 20 : el.dy)]; }
  let p = el.pos;
  if (typeof p === 'string') p = POS_PRESETS[p];
  if (!p) p = def;
  return [p[0] * W, p[1] * H];
}
function popScale(p) { return p.k < 1 ? easeOutBack(clamp(p.k)) : 1; }

/* ---- icons (centered at 0,0, size s) ---- */
const ICONS = {
  check: (c, s) => { c.strokeStyle = '#2fb35a'; c.lineWidth = s * .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * .4, 0); c.lineTo(-s * .1, s * .3); c.lineTo(s * .45, -s * .32); c.stroke(); },
  cross: (c, s) => { c.strokeStyle = '#e03030'; c.lineWidth = s * .17; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .38, -s * .38); c.lineTo(s * .38, s * .38); c.moveTo(s * .38, -s * .38); c.lineTo(-s * .38, s * .38); c.stroke(); },
  question: (c, s) => { text(c, '?', 0, 0, { size: s * 1.2, color: '#ffd21f', stroke: '#2a1a00', strokeW: s * .14 }); },
  anger: (c, s) => { c.strokeStyle = '#e02a2a'; c.lineWidth = s * .13; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(Math.cos(a) * s * .28, Math.sin(a) * s * .28, s * .24, a - Math.PI * .32 + Math.PI, a + Math.PI * .32 + Math.PI); c.stroke(); } },
  heart: (c, s) => { c.fillStyle = '#e8344f'; c.beginPath(); c.moveTo(0, s * .38); c.bezierCurveTo(-s * .62, -s * .05, -s * .32, -s * .5, 0, -s * .2); c.bezierCurveTo(s * .32, -s * .5, s * .62, -s * .05, 0, s * .38); c.fill(); },
  star: (c, s) => { c.fillStyle = '#ffd21f'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .2 : s * .5, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); },
  impact: (c, s, t) => { c.fillStyle = '#ffd21f'; c.strokeStyle = '#e8541f'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? s * .32 : s * .62, a = i * Math.PI / 8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); },
  gavel: (c, s) => { c.save(); c.rotate(-.6); c.fillStyle = '#7a4a2a'; rr(c, -s * .08, -s * .1, s * .16, s * .7, 4); c.fill(); c.fillStyle = '#4a2c18'; rr(c, -s * .34, -s * .34, s * .68, s * .3, 6); c.fill(); c.restore(); },
  fire: (c, s) => { c.fillStyle = '#f2761f'; c.beginPath(); c.moveTo(0, -s * .5); c.quadraticCurveTo(s * .5, -s * .05, s * .3, s * .32); c.quadraticCurveTo(0, s * .55, -s * .3, s * .32); c.quadraticCurveTo(-s * .45, 0, -s * .1, -s * .2); c.quadraticCurveTo(-s * .05, -s * .35, 0, -s * .5); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -s * .05); c.quadraticCurveTo(s * .22, s * .15, s * .1, s * .32); c.quadraticCurveTo(0, s * .42, -s * .12, s * .3); c.quadraticCurveTo(-s * .18, s * .1, 0, -s * .05); c.fill(); },
  shirt: (c, s) => { c.fillStyle = '#4a8fdf'; c.beginPath(); c.moveTo(-s * .22, -s * .42); c.lineTo(-s * .55, -s * .2); c.lineTo(-s * .4, 0); c.lineTo(-s * .26, -s * .08); c.lineTo(-s * .26, s * .42); c.lineTo(s * .26, s * .42); c.lineTo(s * .26, -s * .08); c.lineTo(s * .4, 0); c.lineTo(s * .55, -s * .2); c.lineTo(s * .22, -s * .42); c.quadraticCurveTo(0, -s * .3, -s * .22, -s * .42); c.fill(); },
  office: (c, s) => { c.fillStyle = '#6f8fa8'; c.fillRect(-s * .3, -s * .45, s * .6, s * .9); c.fillStyle = '#d8ecf8'; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) c.fillRect(-s * .22 + q * s * .17, -s * .36 + r * s * .2, s * .1, s * .12); },
  phone: (c, s) => { c.fillStyle = '#25262c'; rr(c, -s * .2, -s * .38, s * .4, s * .76, s * .08); c.fill(); c.fillStyle = '#7ad0ff'; rr(c, -s * .16, -s * .3, s * .32, s * .56, s * .04); c.fill(); },
  bowl: (c, s) => { c.fillStyle = '#f4f1e8'; c.beginPath(); c.ellipse(0, -s * .05, s * .5, s * .14, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(-s * .5, -s * .05); c.quadraticCurveTo(-s * .4, s * .42, 0, s * .42); c.quadraticCurveTo(s * .4, s * .42, s * .5, -s * .05); c.fill(); c.strokeStyle = '#4a8fbf'; c.lineWidth = s * .05; c.beginPath(); c.moveTo(-s * .44, s * .12); c.quadraticCurveTo(0, s * .3, s * .44, s * .12); c.stroke(); },
  rewind: (c, s) => { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 6; c.lineJoin = 'round'; for (const o of [-.28, .28]) { c.beginPath(); c.moveTo(o * s + s * .26, -s * .3); c.lineTo(o * s - s * .26, 0); c.lineTo(o * s + s * .26, s * .3); c.closePath(); c.stroke(); c.fill(); } },
  ff: (c, s) => { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 6; c.lineJoin = 'round'; for (const o of [-.28, .28]) { c.beginPath(); c.moveTo(o * s - s * .26, -s * .3); c.lineTo(o * s + s * .26, 0); c.lineTo(o * s - s * .26, s * .3); c.closePath(); c.stroke(); c.fill(); } }
};
const ICON_IDS = Object.keys(ICONS);

function drawIconAt(ctx, name, x, y, s, extra) {
  const f = ICONS[name]; if (!f) return;
  ctx.save(); ctx.translate(x, y); f(ctx, s, extra); ctx.restore();
}

/* ---- the element library ---- */
const ELEMENTS = {
  pill: {
    label: 'লেবেল পিল (নাম/সময়/স্থান)', space: 'screen', dur: 2.6, defPos: [.5, .1],
    example: { type: 'pill', text: '১৭ বছর আগে', color: 'blue', pos: 'top', at: 0.3, dur: 2.5 },
    draw(ctx, el, p, env) {
      let size = el.size || 40; const str = String(el.text || '');
      while (size > 22 && measure(ctx, str, size) + size * 1.1 > W - 36) size -= 3;
      const col = PILL_COLORS[el.color] || el.color || PILL_COLORS.maroon;
      const w = measure(ctx, str, size) + size * 1.1, h = size * 1.5;
      let [x, y] = elPos(el, this.defPos, env); x = clamp(x, w / 2 + 10, W - w / 2 - 10);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p); ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.fillStyle = col; rr(ctx, -w / 2, -h / 2, w, h, size * .42); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; rr(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, size * .4); ctx.stroke();
      text(ctx, str, 0, 2, { size, color: el.color === 'white' ? '#222' : '#fff' });
      ctx.restore();
    }
  },
  keyword: {
    label: 'কীওয়ার্ড (হলুদ + কালো আউটলাইন)', space: 'screen', dur: 2.4, defPos: [.5, .86],
    example: { type: 'keyword', text: 'মামা আসে নাই', pos: 'bottom', at: 0.2, dur: 2.2 },
    draw(ctx, el, p, env) {
      let [x, y] = elPos(el, this.defPos, env);
      let ksize = el.size || 64;
      while (ksize > 26 && measure(ctx, String(el.text || ''), ksize) > W - 48) ksize -= 4;
      const kw = measure(ctx, String(el.text || ''), ksize) / 2 + 12; x = clamp(x, kw, W - kw);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y - (1 - p.f) * 10); const s = popScale(p); ctx.scale(s, s);
      text(ctx, String(el.text || ''), 3, 5, { size: ksize, color: 'rgba(0,0,0,.35)', stroke: 'rgba(0,0,0,.35)', strokeW: 12 });
      text(ctx, String(el.text || ''), 0, 0, { size: ksize, color: el.color || '#ffd21f', stroke: '#111', strokeW: 12 });
      ctx.restore();
    }
  },
  speech: {
    label: 'স্পিচ বাবল (সাদা পিল)', space: 'screen', dur: 2.4, defPos: [.5, .22],
    example: { type: 'speech', text: 'লবণটা দাও', anchor: 'amma', at: 0.3, dur: 2 },
    draw(ctx, el, p, env) {
      let size = el.size || 38; const str = String(el.text || '');
      while (size > 20 && measure(ctx, str, size) + size * 1.2 > W - 24) size -= 2;
      const w = measure(ctx, str, size) + size * 1.2, h = size * 1.6;
      let [x, y] = elPos(el, this.defPos, env); if (el.anchor) y -= 30;
      x = clamp(x, w / 2 + 10, W - w / 2 - 10);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p); ctx.scale(s, s);
      ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#fff'; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
      if (el.anchor) { ctx.beginPath(); ctx.moveTo(-10, h / 2 - 2); ctx.lineTo(0, h / 2 + 16); ctx.lineTo(12, h / 2 - 2); ctx.fill(); }
      ctx.shadowColor = 'transparent';
      text(ctx, str, 0, 2, { size, color: el.color && !PILL_COLORS[el.color] ? el.color : '#3a3a42' });
      ctx.restore();
    }
  },
  thought: {
    label: 'থট বাবল (আইকন/টেক্সট/চরিত্রের মুখ)', space: 'screen', dur: 3, defPos: [.7, .2],
    example: { type: 'thought', icon: 'fire', anchor: 'dadi', at: 0.3, dur: 2.6 },
    draw(ctx, el, p, env) {
      let [x, y] = elPos(el, this.defPos, env); if (el.anchor) { y -= 90; x += 60; }
      const faces = el.chars || [], str = el.text ? String(el.text) : '';
      const w = Math.min(W - 30, str ? Math.max(150, measure(ctx, str, 36) + 70) : (faces.length > 1 ? 210 : 150)), h = 110;
      x = clamp(x, w / 2 + 46, W - w / 2 - 16);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p); ctx.scale(s, s);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8;
      ctx.beginPath(); const n = 9; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.moveTo(Math.cos(a) * w / 2 * .78 + 36, Math.sin(a) * h / 2 * .82); ctx.arc(Math.cos(a) * w / 2 * .78, Math.sin(a) * h / 2 * .8, 34, 0, Math.PI * 2); }
      ctx.ellipse(0, 0, w / 2 * .9, h / 2 * .9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-w / 2 + 6, h / 2 + 12, 11, 0, Math.PI * 2); ctx.arc(-w / 2 - 14, h / 2 + 36, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowColor = 'transparent';
      if (str) text(ctx, str, 0, 2, { size: 36, color: '#3a3a42' });
      else if (faces.length) faces.forEach((id, i) => { const sp = resolveChar(id, env.chars && env.chars[id]); drawPortrait(ctx, sp, (i - (faces.length - 1) / 2) * 76, 0, 34, 'neutral'); });
      else if (el.icon) drawIconAt(ctx, el.icon, 0, 0, 70);
      ctx.restore();
    }
  },
  icon: {
    label: 'আইকন (check, cross, anger, heart, impact...)', space: 'screen', dur: 1.8, defPos: [.5, .4],
    example: { type: 'icon', name: 'anger', pos: [.7, .25], size: 90, at: 0.5, dur: 1.6 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env); const sz = el.size || 100;
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p) * (1 + Math.sin(p.u * 12) * (el.name === 'anger' ? .06 : 0)); ctx.scale(s, s);
      if (el.name === 'hearts') { for (let i = 0; i < 6; i++) { const t = ((p.u * .5 + i / 6) % 1); ctx.save(); ctx.globalAlpha *= 1 - t; ctx.translate(Math.sin(i * 2.3 + t * 5) * sz * .6, -t * sz * 1.6); drawIconAt(ctx, 'heart', 0, 0, sz * (.35 + (i % 3) * .1)); ctx.restore(); } }
      else drawIconAt(ctx, el.name, 0, 0, sz, p.u);
      ctx.restore();
    }
  },
  flash: {
    label: 'ফ্ল্যাশ/ঝাঁকুনি (সাদা ঝলক)', space: 'screen', dur: .25, defPos: [.5, .5],
    example: { type: 'flash', at: 0, dur: 0.2 },
    draw(ctx, el, p) { ctx.save(); ctx.globalAlpha = (1 - p.u / p.dur) * .85; ctx.fillStyle = el.color || '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
  dust: {
    label: 'ঝগড়ার ধুলো-মেঘ (কমিক)', space: 'screen', dur: 2, defPos: [.5, .6],
    example: { type: 'dust', pos: [.5, .6], size: 1.3, at: 0.5, dur: 1.6 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env); const sz = el.size || 1;
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p) * sz; ctx.scale(s, s);
      const r = mulberry(7);
      for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = 40 + r() * 90, rad = 50 + r() * 50, wob = Math.sin(p.u * 9 + i) * 6; ctx.fillStyle = i % 2 ? '#f1ece4' : '#d9d2c6'; ctx.beginPath(); ctx.arc(Math.cos(a) * d + wob, Math.sin(a) * d * .7, rad, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + p.u * 4; drawIconAt(ctx, 'star', Math.cos(a) * 130, Math.sin(a) * 80, 34); }
      ctx.restore();
    }
  },
  ribbons: {
    label: 'রঙিন ফিতা (আত্মীয়তার বাঁধন)', space: 'screen', dur: 3, defPos: [.62, .38],
    example: { type: 'ribbons', pos: [.62, .38], at: 0.8, dur: 2.6 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.lineCap = 'round';
      ['#e8344f', '#ffd21f', '#3fb5a3', '#b66ad9'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.beginPath(); for (let k = 0; k <= 30; k++) { const t = k / 30 * clamp(p.k + .1); const px = x + t * 150, py = y + Math.sin(t * 9 + p.u * 4 + i) * 22 - i * 8 - t * 30; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); });
      ctx.restore();
    }
  },
  familytree: {
    label: 'ফ্যামিলি ট্রি ইনফোগ্রাফিক', space: 'screen', dur: 8, defPos: [.5, .5],
    example: { type: 'familytree', at: 0.5, dur: 8, people: { tl: { name: 'আম্মা', char: 'amma_young' }, tr: { name: 'আব্বা', char: 'abba' }, bl: { name: 'মামা', char: 'mama' }, br: { name: 'ফুফু', char: 'fufu' } }, siblingLabel: 'ভাই-বোন', marriageLabel: 'বিয়া' },
    draw(ctx, el, p, env) {
      const P = el.people || {}; const pos = { tl: [W * .2, H * .24], tr: [W * .8, H * .24], bl: [W * .2, H * .65], br: [W * .8, H * .65] };
      ctx.save(); ctx.globalAlpha *= p.f;
      const line = (a, b, prog, col = '#d63a3a') => { ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], prog), lerp(a[1], b[1], prog)); ctx.stroke(); };
      const sib = el.siblingLabel || 'ভাই-বোন', mar = el.marriageLabel || 'বিয়া';
      const t1 = clamp((p.u - 1.6) / .8), t2 = clamp((p.u - 2.2) / .8), t3 = clamp((p.u - 3.2) / 1.0);
      line([pos.tl[0], pos.tl[1] + 60], [pos.bl[0], pos.bl[1] - 60], t1); line([pos.tr[0], pos.tr[1] + 60], [pos.br[0], pos.br[1] - 60], t2); line([pos.bl[0] + 60, pos.bl[1]], [pos.br[0] - 60, pos.br[1]], t3);
      if (t1 > .9) text(ctx, sib, pos.tl[0] - 60, H * .44, { size: 26, color: '#c92a2a', stroke: '#fff', strokeW: 6 });
      if (t2 > .9) text(ctx, sib, pos.tr[0] + 60, H * .44, { size: 26, color: '#c92a2a', stroke: '#fff', strokeW: 6 });
      if (t3 > .9) { drawIconAt(ctx, 'heart', W / 2, pos.bl[1], 70 + Math.sin(p.u * 6) * 6); text(ctx, mar, W / 2, pos.bl[1] - 60, { size: 44, color: '#c92a2a', stroke: '#fff', strokeW: 8 }); }
      ['tl', 'tr', 'bl', 'br'].forEach((k, i) => {
        const info = P[k]; if (!info) return;
        const t = clamp((p.u - i * .4) / .5); if (t <= 0) return; const s = easeOutBack(t);
        ctx.save(); ctx.translate(pos[k][0], pos[k][1]); ctx.scale(s, s);
        ctx.fillStyle = '#f4d98a'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill();
        drawPortrait(ctx, resolveChar(info.char, env.chars && env.chars[info.char]), 0, 0, 63, 'neutral');
        ctx.fillStyle = PILL_COLORS.maroon; rr(ctx, -62, 54, 124, 42, 21); ctx.fill(); text(ctx, info.name || '', 0, 76, { size: 30 });
        ctx.restore();
      });
      ctx.restore();
    }
  },
  calendar: {
    label: 'ক্যালেন্ডার কার্ড (তারিখে লাল বৃত্ত)', space: 'screen', dur: 5, defPos: [.5, .5],
    example: { type: 'calendar', title: 'অফিস ক্যালেন্ডার', circles: [3, 6, 9], at: 0.2, dur: 4.5 },
    draw(ctx, el, p) {
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(W / 2, H * .5); const s = popScale(p) * Math.min(1, (W - 24) / 660); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, -330, -210, 660, 440, 18); ctx.fill();
      ctx.fillStyle = '#f7f0df'; rr(ctx, -330, -230, 660, 440, 18); ctx.fill();
      ctx.fillStyle = '#2f8f5a'; ctx.beginPath(); ctx.moveTo(-330, -170); ctx.lineTo(-330, -212); ctx.quadraticCurveTo(-330, -230, -312, -230); ctx.lineTo(312, -230); ctx.quadraticCurveTo(330, -230, 330, -212); ctx.lineTo(330, -170); ctx.closePath(); ctx.fill();
      text(ctx, el.title || 'ক্যালেন্ডার', 0, -200, { size: 40 });
      const days = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র'];
      days.forEach((d, i) => text(ctx, d, -270 + i * 90, -140, { size: 28, color: i === 6 ? '#d33' : '#444' }));
      const circ = el.circles || [];
      for (let n = 0; n < 28; n++) { const c = n % 7, r = Math.floor(n / 7); const x = -270 + c * 90, y = -85 + r * 72; text(ctx, bn(n + 1), x, y, { size: 34, color: c === 6 ? '#d33' : '#333' }); }
      circ.forEach((d, i) => { const n = d - 1, c = n % 7, r = Math.floor(n / 7); const x = -270 + c * 90, y = -85 + r * 72; const t = clamp((p.u - 1 - i * .7) / .6); if (t <= 0) return; ctx.strokeStyle = '#d93030'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, 30, 26, -.2, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2.1); ctx.stroke(); });
      ctx.restore();
    }
  },
  monthcounter: {
    label: 'মাস কাউন্টার (সংখ্যা ফ্লিপ)', space: 'screen', dur: 3, defPos: [.78, .3],
    example: { type: 'monthcounter', from: 1, to: 3, label: 'মাস', pos: [.78, .3], at: 0.3, dur: 2.8 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env); const from = el.from || 1, to = el.to || 3;
      const n = Math.min(to, from + Math.floor(p.u / (Math.max(.6, (p.dur - .8) / Math.max(1, to - from + 1)))));
      ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x, y); const s = popScale(p); ctx.scale(s, s);
      ctx.fillStyle = '#7a4a2a'; rr(ctx, -90, -70, 180, 140, 14); ctx.fill(); ctx.fillStyle = '#f3e3b8'; rr(ctx, -80, -60, 160, 120, 10); ctx.fill();
      text(ctx, bn(n), 0, -6, { size: 84, color: '#c42f2f' }); text(ctx, el.label || 'মাস', 0, 40, { size: 30, color: '#5a3a1a' });
      ctx.restore();
    }
  },
  brickwall: {
    label: 'ইটের দেয়াল (নিচ থেকে ওঠে)', space: 'screen', dur: 6, defPos: [.5, 1],
    example: { type: 'brickwall', pos: [.5, 1], width: 170, height: 440, label: 'দেয়াল', at: 0.3, dur: 6 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env); const w = el.width || 170, h = el.height || 440;
      const rise = easeInOut(clamp(p.u / 1.6)), hh = h * rise, bh = 28;
      ctx.save(); ctx.globalAlpha *= p.f; ctx.beginPath(); ctx.rect(x - w, y - hh - 30, 2 * w, hh + 30); ctx.clip();
      for (let r = 0; r * bh < h; r++) { const yy = y - (r + 1) * bh; for (let c = -1; c < w / 60 + 1; c++) { const xx = x - w / 2 + c * 60 + (r % 2 ? 30 : 0); ctx.fillStyle = (r + c) % 3 ? '#b6513a' : '#a3452f'; ctx.fillRect(xx, yy, 57, bh - 3); } }
      ctx.restore();
      if (el.label && rise > .9) { const k = clamp((p.u - 1.5) / .4); ctx.save(); ctx.globalAlpha *= p.f * k; ctx.translate(x, y - h - 30); ctx.fillStyle = '#fff'; rr(ctx, -70, -26, 140, 52, 14); ctx.fill(); text(ctx, el.label, 0, 2, { size: 36, color: '#b6322a' }); ctx.restore(); }
    }
  },
  title: {
    label: 'টাইটেল কার্ড (পুরো স্ক্রিন)', space: 'screen', dur: 3, defPos: [.5, .5],
    example: { type: 'title', text: 'গল্পের নাম', sub: 'উপশিরোনাম', at: 0, dur: 3 },
    draw(ctx, el, p) {
      ctx.save(); ctx.globalAlpha *= p.f; ctx.fillStyle = el.bg || 'rgba(15,12,25,.82)'; ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H * .46); const s = popScale(p); ctx.scale(s, s);
      let tsize = el.size || 96;
      while (tsize > 34 && measure(ctx, String(el.text || ''), tsize) > W - 64) tsize -= 6;
      text(ctx, String(el.text || ''), 0, 0, { size: tsize, color: '#ffd21f', stroke: '#000', strokeW: 14 });
      if (el.sub) text(ctx, String(el.sub), 0, 100, { size: 44, color: '#fff' });
      ctx.restore();
    }
  },
  subtitle: {
    label: 'সাবটাইটেল বার (কালো ক্যাপশন)', space: 'screen', dur: 3, defPos: [.5, .93],
    example: { type: 'subtitle', text: 'এখানে সংলাপ', at: 0, dur: 3 },
    draw(ctx, el, p, env) {
      /* 9:16-তে সাবটাইটেল Shorts/Reels-এর নিচের UI এড়িয়ে নিরাপদ জায়গায়, লম্বা লাইন ভেঙে */
      const str = String(el.text || ''), maxW = W - 70;
      const wrap = size => { const words = str.trim().split(/\s+/).filter(Boolean), ls = []; let c = '';
        words.forEach(wd => { const t = c ? c + ' ' + wd : wd; if (measure(ctx, t, size) > maxW && c) { ls.push(c); c = wd; } else c = t; });
        if (c) ls.push(c); return ls; };
      const port = isPortrait();
      let size = port ? 56 : 22, shown = wrap(size); /* Shorts 9:16: বড় স্টাইলিশ রঙিন সাবটাইটেল ডিফল্ট; 16:9: ছোট SolaimanLipi */
      while (shown.length > (port ? 3 : 2) && size > (port ? 36 : 16)) { size -= port ? 4 : 2; shown = wrap(size); }
      const lh = size * 1.25, bh = shown.length * lh + 12;
      const bw = Math.min(W - 28, Math.max(...shown.map(l => measure(ctx, l, size)), 0) + 28);
      let [x, y] = elPos(el, this.defPos, env);
      if (!el.pos && port) y = H * .885 - bh / 2;
      y = clamp(y, bh / 2 + 10, H - bh / 2 - 10); /* নিচে কেটে যাবে না */
      x = clamp(x, bw / 2 + 12, W - bw / 2 - 12);
      ctx.save(); ctx.globalAlpha *= p.f; ctx.fillStyle = port ? 'rgba(120,0,10,.55)' : 'rgba(0,0,0,.72)'; rr(ctx, x - bw / 2, y - bh / 2, bw, bh, port ? 18 : 10); ctx.fill();
      if (port) { const cols = ['#ffd21f', '#ffffff', '#ff3b30', '#ffe95e', '#7CFC9A', '#5ec8ff']; let wi = 0;
        ctx.font = `700 ${size}px "SolaimanLipi","Hind Siliguri","Noto Sans Bengali",sans-serif`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        shown.forEach((l, i) => { const yy = y - bh / 2 + 6 + lh * (i + .5), words = l.split(/\s+/).filter(Boolean);
          const widths = words.map(w => ctx.measureText(w).width), gap = ctx.measureText(' ').width;
          let xx = x - (widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1)) / 2; ctx.textAlign = 'left';
          words.forEach((w, k) => { ctx.shadowColor = 'rgba(255,180,0,.85)'; ctx.shadowBlur = 16;
            ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(7, size * .16); ctx.strokeText(w, xx, yy);
            ctx.shadowBlur = 0; ctx.fillStyle = cols[wi++ % cols.length]; ctx.fillText(w, xx, yy); xx += widths[k] + gap; }); });
      } else shown.forEach((l, i) => text(ctx, l, x, y - bh / 2 + 6 + lh * (i + .5), { size }));
      ctx.restore();
    }
  },
  /* world props (drawn inside camera space, behind UI) */
  bowl: { label: 'প্রপ: ফাঁকা বাটি', space: 'world', dur: 3, defPos: [.5, .75], example: { type: 'bowl', pos: [.35, .72], at: 0, dur: 3 },
    draw(ctx, el, p, env) { const [x, y] = elPos(el, this.defPos, env); ctx.save(); ctx.globalAlpha *= p.f; drawIconAt(ctx, 'bowl', x, y, el.size || 150); ctx.restore(); } },
  phone: { label: 'প্রপ: ফোন', space: 'world', dur: 3, defPos: [.5, .5], example: { type: 'phone', pos: [.4, .35], at: 0, dur: 3 },
    draw(ctx, el, p, env) { const [x, y] = elPos(el, this.defPos, env); ctx.save(); ctx.globalAlpha *= p.f; drawIconAt(ctx, 'phone', x, y, el.size || 90); ctx.restore(); } },
  kite: { label: 'প্রপ: লাল ঘুড়ি (দোলে)', space: 'world', dur: 4, defPos: [.5, .2], example: { type: 'kite', pos: [.55, .18], at: 0, dur: 4 },
    draw(ctx, el, p, env) {
      const [x, y] = elPos(el, this.defPos, env); ctx.save(); ctx.globalAlpha *= p.f; ctx.translate(x + Math.sin(p.u * 1.5) * 14, y + Math.cos(p.u * 1.2) * 8); ctx.rotate(Math.sin(p.u * 1.5) * .12);
      ctx.fillStyle = '#e02f3f'; ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(34, 0); ctx.lineTo(0, 58); ctx.lineTo(-34, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(0, 58); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 58); ctx.quadraticCurveTo(-30, 180, -120, 420); ctx.stroke(); ctx.restore();
    } }
};
const ELEMENT_IDS = Object.keys(ELEMENTS);

function drawElement(ctx, el, u, env) {
  const def = ELEMENTS[el.type]; if (!def) return;
  const at = el.at || 0, dur = el.dur || def.dur, lu = u - at;
  if (lu < 0 || lu > dur) return;
  const k = clamp(lu / .28), fOut = clamp((dur - lu) / .3);
  def.draw(ctx, el, { u: lu, dur, k, f: Math.min(1, clamp(lu / .12) + .0) * fOut }, env);
}
