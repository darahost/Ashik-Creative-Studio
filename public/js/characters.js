'use strict';
/* Cartoon Studio — characters: presets, rig drawing, expressions, gestures */
const SKINS = { light: '#f0c294', tan: '#d99a62', brown: '#b9774a', dark: '#8d5a3b', old: '#c99a6e' };

const CHAR_PRESETS = {
  ami_adult:  { label: 'আমি (২৭, দাড়ি)', skin: 'tan', hairColor: '#1a1412', hair: 'short', beard: 'short', outfit: 'panjabi', top: '#bcd6ea', accent: '#5b86b5', bottom: 'pajama', bottomColor: '#f1f1f1', age: 'adult', scale: 1, sleeve: 'long' },
  ami_kid:    { label: 'আমি (১০ বছর, হলুদ শার্ট)', skin: 'tan', hairColor: '#1a1412', hair: 'kid', outfit: 'shirt', top: '#f2c53d', accent: '#c99a22', bottom: 'pants', bottomColor: '#33406b', age: 'kid', scale: .68, sleeve: 'short' },
  ami_kid_eid:{ label: 'ছেলে (সাদা পাঞ্জাবি)', skin: 'tan', hairColor: '#1a1412', hair: 'kid', outfit: 'panjabi', top: '#f4f4f0', accent: '#b9b9b0', bottom: 'pajama', bottomColor: '#f4f4f0', age: 'kid', scale: .68, sleeve: 'long' },
  ami_teen:   { label: 'কিশোর (লাল শার্ট)', skin: 'tan', hairColor: '#1a1412', hair: 'short', outfit: 'shirt', top: '#d14a3f', accent: '#a02f28', bottom: 'pants', bottomColor: '#2e3550', age: 'teen', scale: .88, sleeve: 'short' },
  amma_old:   { label: 'আম্মা (বর্তমান, নীল শাড়ি)', skin: 'old', hairColor: '#b9b6b4', hair: 'bun', outfit: 'saree', top: '#6c8cc4', blouse: '#6f5aa8', accent: '#e8e0f0', age: 'old', scale: .95, sleeve: 'short', headwear: 'none' },
  amma_young: { label: 'আম্মা (সবুজ শাড়ি, ঘোমটা)', skin: 'tan', hairColor: '#1a1412', hair: 'bun', outfit: 'saree', top: '#3d9a5c', blouse: '#2f7a4a', accent: '#f0cf5a', age: 'adult', scale: .95, sleeve: 'short', headwear: 'ghomta', headColor: '#3d9a5c' },
  amma_purple:{ label: 'নারী (বেগুনি শাড়ি)', skin: 'tan', hairColor: '#1a1412', hair: 'bun', outfit: 'saree', top: '#7a5aa8', blouse: '#c8a24a', accent: '#f0e0a0', age: 'adult', scale: .94, sleeve: 'short', headwear: 'ghomta', headColor: '#7a5aa8' },
  woman_navy: { label: 'নারী (নেভি শাড়ি)', skin: 'tan', hairColor: '#1a1412', hair: 'ponytail', outfit: 'saree', top: '#2f4a7a', blouse: '#d9a441', accent: '#e8d8a0', age: 'adult', scale: .94, sleeve: 'short' },
  woman_orange:{label: 'নারী (কমলা শাড়ি)', skin: 'tan', hairColor: '#1a1412', hair: 'bun', outfit: 'saree', top: '#e88a3a', blouse: '#8c2f3a', accent: '#fff0c0', age: 'adult', scale: .94, sleeve: 'short' },
  fufu:       { label: 'ফুফু (লাল-সবুজ শাড়ি)', skin: 'tan', hairColor: '#1a1412', hair: 'bun', outfit: 'saree', top: '#c8353a', blouse: '#2f8a5a', accent: '#f4d77a', age: 'adult', scale: .94, sleeve: 'short', headwear: 'ghomta', headColor: '#c8353a' },
  abba:       { label: 'আব্বা (ক্রিম পাঞ্জাবি, লুঙ্গি)', skin: 'tan', hairColor: '#17110f', hair: 'short', beard: 'moustache', outfit: 'panjabi', top: '#efe3c8', accent: '#b9a37a', bottom: 'lungi', bottomColor: '#5d6fa8', age: 'adult', scale: 1, sleeve: 'long' },
  abba_eid:   { label: 'আব্বা (সাদা পাঞ্জাবি)', skin: 'tan', hairColor: '#17110f', hair: 'short', beard: 'moustache', outfit: 'panjabi', top: '#f6f6f2', accent: '#bdbdb4', bottom: 'pajama', bottomColor: '#f6f6f2', age: 'adult', scale: 1, sleeve: 'long' },
  mama:       { label: 'মামা (হলুদ শার্ট)', skin: 'tan', hairColor: '#1a1412', hair: 'quiff', outfit: 'shirt', top: '#e6b93a', accent: '#b88a1c', bottom: 'pants', bottomColor: '#2e3a5c', age: 'adult', scale: .98, sleeve: 'short' },
  dadi:       { label: 'দাদি/নানি (সাদা শাড়ি)', skin: 'old', hairColor: '#e8e8e8', hair: 'bun', outfit: 'saree', top: '#f1efe9', blouse: '#f1efe9', accent: '#4f9a6a', age: 'old', scale: .88, sleeve: 'short', headwear: 'ghomta', headColor: '#f1efe9' },
  dada:       { label: 'দাদা (চশমা, নেভি ভেস্ট)', skin: 'old', hairColor: '#a9a6a2', hair: 'bald_sides', beard: 'moustache', glasses: true, outfit: 'vest', top: '#e9e4d8', accent: '#2b3a5c', bottom: 'pants', bottomColor: '#3a3f4f', age: 'old', scale: .95, sleeve: 'long' },
  bearded_old:{ label: 'বৃদ্ধ (সাদা দাড়ি, টুপি)', skin: 'old', hairColor: '#f0f0f0', hair: 'none', beard: 'full', headwear: 'topi', outfit: 'panjabi', top: '#e8ecef', accent: '#9aa5ad', bottom: 'pajama', bottomColor: '#e8ecef', age: 'old', scale: .95, sleeve: 'long' },
  mitu:       { label: 'মিতু (গোলাপি কামিজ)', skin: 'tan', hairColor: '#1a1412', hair: 'braid', outfit: 'kameez', top: '#d96aa5', accent: '#f6c6dd', bottom: 'pajama', bottomColor: '#f2f2f2', age: 'teen', scale: .9, sleeve: 'long' },
  mitu_kid:   { label: 'ছোট মিতু (গোলাপি জামা)', skin: 'tan', hairColor: '#1a1412', hair: 'braid', outfit: 'kameez', top: '#e07db0', accent: '#fbd3e6', bottom: 'pajama', bottomColor: '#f2f2f2', age: 'kid', scale: .66, sleeve: 'short' },
  girl_green: { label: 'মেয়ে (সবুজ জামা)', skin: 'tan', hairColor: '#1a1412', hair: 'braid', outfit: 'kameez', top: '#4fa06a', accent: '#bfe3c8', bottom: 'pajama', bottomColor: '#f2f2f2', age: 'kid', scale: .66, sleeve: 'short' },
  postman:    { label: 'ডাকপিয়ন (লাল ইউনিফর্ম)', skin: 'tan', hairColor: '#1a1412', hair: 'short', outfit: 'uniform', top: '#d3432f', accent: '#8a2a1e', bottom: 'pants', bottomColor: '#2f3b4a', age: 'adult', scale: .98, sleeve: 'short', headwear: 'cap', headColor: '#3f9a55' },
  banker:     { label: 'ব্যাংকার (শার্ট, চশমা)', skin: 'tan', hairColor: '#1a1412', hair: 'short', glasses: true, outfit: 'shirt', top: '#dfe9f0', accent: '#7fa2b8', bottom: 'pants', bottomColor: '#2a3447', age: 'adult', scale: 1, sleeve: 'long' }
};

const EXPRESSIONS = ['neutral', 'happy', 'angry', 'sad', 'cry', 'surprised', 'thinking', 'shy'];
const EXPR_DESC = { neutral: 'শান্ত', happy: 'হাসি', angry: 'রাগ', sad: 'দুঃখ', cry: 'কান্না (চোখে জল)', surprised: 'বিস্ময়', thinking: 'ভাবনা', shy: 'লজ্জা' };

/* ---------- gestures: return {R:{a,e,h},L:{a,e,h}} (a=shoulder angle, e=elbow bend, h=hand shape) ---------- */
const IDLE_L = t => ({ a: 7 + Math.sin(t * 1.7 + 1) * 1.6, e: 6 });
const IDLE_R = t => ({ a: 7 + Math.sin(t * 1.7) * 1.6, e: 6 });
const GESTURES = {
  idle:       { desc: 'স্বাভাবিক দাঁড়ানো', f: t => ({ R: IDLE_R(t), L: IDLE_L(t) }) },
  point:      { desc: 'আঙুল তুলে অভিযোগ/ইশারা', f: t => ({ R: { a: 108 + Math.sin(t * 9) * 5, e: -6, h: 'point' }, L: IDLE_L(t) }) },
  point_up:   { desc: 'আঙুল উপরে তোলা', f: t => ({ R: { a: 160 + Math.sin(t * 8) * 4, e: 8, h: 'point' }, L: IDLE_L(t) }) },
  raise_hand: { desc: 'হাত তোলা (রাগ/থামানো)', f: t => ({ R: { a: 150 + Math.sin(t * 5) * 4, e: 22 }, L: IDLE_L(t) }) },
  wave:       { desc: 'হাত নাড়া (ডাক/বিদায়)', f: t => ({ R: { a: 140, e: 35 + Math.sin(t * 10) * 28 }, L: IDLE_L(t) }) },
  hip:        { desc: 'দুই হাত কোমরে', f: t => ({ R: { a: 40, e: -105 }, L: { a: 40, e: -105 } }) },
  hip_one:    { desc: 'এক হাত কোমরে', f: t => ({ R: { a: 40, e: -105 }, L: IDLE_L(t) }) },
  cheek:      { desc: 'গালে হাত (লজ্জা/দুঃখ)', f: t => ({ R: { a: 28, e: 150 }, L: IDLE_L(t) }) },
  chest:      { desc: 'বুকে হাত', f: t => ({ R: { a: 12, e: 118 + Math.sin(t * 2) * 3 }, L: IDLE_L(t) }) },
  cross:      { desc: 'হাত ভাঁজ করা', f: t => ({ R: { a: 4, e: 128 }, L: { a: 4, e: 128 } }) },
  plead:      { desc: 'দুই হাত সামনে (অনুনয়)', f: t => ({ R: { a: 52 + Math.sin(t * 4) * 6, e: 48 }, L: { a: 52 + Math.sin(t * 4 + 1) * 6, e: 48 } }) },
  fist_up:    { desc: 'মুষ্টি তোলা (রাগ/জোর)', f: t => ({ R: { a: 140 + Math.sin(t * 7) * 5, e: 75, h: 'fist' }, L: IDLE_L(t) }) },
  wipe_tears: { desc: 'চোখ মোছা', f: t => ({ R: { a: 24, e: 158 + Math.sin(t * 8) * 6 }, L: IDLE_L(t) }) },
  shrug:      { desc: 'কাঁধ ঝাঁকানো/হাত ছড়ানো', f: t => ({ R: { a: 62, e: 58 }, L: { a: 62, e: 58 } }) },
  hold_head:  { desc: 'মাথায় হাত', f: t => ({ R: { a: 150, e: 120 }, L: IDLE_L(t) }) },
  phone:      { desc: 'ফোন কানে', f: t => ({ R: { a: 30, e: 150 }, L: IDLE_L(t) }) },
  slap:       { desc: 'চড় মারা (দ্রুত সুইং)', f: t => { const k = clamp((t % 1.2) / 0.5); const s = Math.sin(k * Math.PI); return { R: { a: 40 + s * 90, e: 20 - s * 20 }, L: IDLE_L(t) }; } },
  walk:       { desc: 'হাঁটার সময় হাত দোলানো', f: t => ({ R: { a: 8 + Math.sin(t * 9) * 16, e: 8 }, L: { a: 8 - Math.sin(t * 9) * 16, e: 8 } }) },
  hold_bowl:  { desc: 'দুই হাতে বাটি ধরা', f: t => ({ R: { a: 38, e: 82 }, L: { a: 38, e: 82 } }) },
  talk:       { desc: 'কথা বলার সময় স্বয়ংক্রিয় অঙ্গভঙ্গি (ডিফল্ট)', f: t => ({ R: IDLE_R(t), L: IDLE_L(t) }) }
};

function poseBlend(a, b, k) {
  const m = (p, q) => ({ a: lerp(p.a, q.a, k), e: lerp(p.e, q.e, k), h: k > .5 ? q.h : p.h });
  return { R: m(a.R, b.R), L: m(a.L, b.L) };
}

/* ---------- drawing ---------- */
function drawLegs(ctx, sp, skin, st) {
  const bc = sp.bottomColor || '#333', sw = Math.sin(st.walk || 0) * (st.walking ? 16 : 0);
  const shoe = '#2a2230';
  const leg = (x, ang) => {
    ctx.save(); ctx.translate(x, -152); ctx.rotate(ang * Math.PI / 180);
    ctx.fillStyle = bc; rr(ctx, -15, 0, 30, 140, 12); ctx.fill();
    ctx.fillStyle = shoe; ctx.beginPath(); ctx.ellipse(2, 146, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  if (sp.outfit === 'saree') {
    ctx.fillStyle = shade(skin, -.05);
    ctx.beginPath(); ctx.ellipse(-16, -4, 17, 8, 0, 0, Math.PI * 2); ctx.ellipse(16, -4, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (sp.bottom === 'lungi') {
    ctx.fillStyle = skin; rr(ctx, -26, -60, 18, 58, 8); ctx.fill(); rr(ctx, 8, -60, 18, 58, 8); ctx.fill();
    ctx.fillStyle = shoe; ctx.beginPath(); ctx.ellipse(-17, -2, 16, 7, 0, 0, Math.PI * 2); ctx.ellipse(17, -2, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(-42, -158); ctx.lineTo(42, -158); ctx.lineTo(50, -46); ctx.quadraticCurveTo(0, -38, -50, -46); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(bc, -.25); ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -156); ctx.lineTo(i * 15, -44); ctx.stroke(); }
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-46, -140 + j * 26); ctx.lineTo(46, -140 + j * 26); ctx.stroke(); }
    return;
  }
  leg(-17, sw); leg(17, -sw);
}

function drawTorso(ctx, sp, skin, st) {
  const top = sp.top, ac = sp.accent || shade(top, -.2);
  const o = sp.outfit;
  ctx.save();
  if (o === 'saree') {
    const bl = sp.blouse || ac;
    // skirt part of saree
    ctx.fillStyle = top; ctx.beginPath();
    ctx.moveTo(-40, -215); ctx.lineTo(40, -215); ctx.quadraticCurveTo(56, -100, 62, -10); ctx.quadraticCurveTo(0, 4, -62, -10); ctx.quadraticCurveTo(-56, -100, -40, -215); ctx.fill();
    ctx.fillStyle = shade(top, -.18);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14, -180); ctx.quadraticCurveTo(i * 20, -100, i * 24, -14); ctx.lineTo(i * 24 + 5, -14); ctx.quadraticCurveTo(i * 20 + 5, -100, i * 14 + 5, -180); ctx.fill(); }
    // border at hem
    ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(-61, -24); ctx.quadraticCurveTo(0, -12, 61, -24); ctx.lineTo(62, -10); ctx.quadraticCurveTo(0, 4, -62, -10); ctx.fill();
    // blouse
    ctx.fillStyle = bl; ctx.beginPath(); ctx.moveTo(-42, -256); ctx.quadraticCurveTo(0, -270, 42, -256); ctx.lineTo(38, -205); ctx.quadraticCurveTo(0, -196, -38, -205); ctx.closePath(); ctx.fill();
    // pallu across chest
    ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(-42, -256); ctx.lineTo(-12, -262); ctx.lineTo(46, -190); ctx.lineTo(40, -120); ctx.lineTo(8, -150); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ac; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-36, -252); ctx.lineTo(44, -184); ctx.lineTo(38, -122); ctx.stroke();
    ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(-44, -254); ctx.lineTo(-58, -170); ctx.lineTo(-30, -130); ctx.lineTo(-24, -240); ctx.closePath(); ctx.fill();
  } else if (o === 'kameez') {
    ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(-42, -256); ctx.quadraticCurveTo(0, -270, 42, -256); ctx.quadraticCurveTo(48, -190, 40, -150); ctx.lineTo(52, -92); ctx.quadraticCurveTo(0, -82, -52, -92); ctx.lineTo(-40, -150); ctx.quadraticCurveTo(-48, -190, -42, -256); ctx.fill();
    ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(-14, -266); ctx.quadraticCurveTo(0, -240, 14, -266); ctx.lineTo(8, -268); ctx.quadraticCurveTo(0, -250, -8, -268); ctx.fill();
    ctx.strokeStyle = ac; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-52, -96); ctx.quadraticCurveTo(0, -86, 52, -96); ctx.stroke();
    ctx.fillStyle = shade(top, .45); ctx.beginPath(); ctx.moveTo(-40, -256); ctx.quadraticCurveTo(0, -250, 40, -256); ctx.lineTo(46, -240); ctx.quadraticCurveTo(0, -226, -46, -240); ctx.fill();
  } else if (o === 'panjabi') {
    ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(-42, -256); ctx.quadraticCurveTo(0, -270, 42, -256); ctx.quadraticCurveTo(48, -200, 41, -150); ctx.lineTo(52, -104); ctx.quadraticCurveTo(0, -94, -52, -104); ctx.lineTo(-41, -150); ctx.quadraticCurveTo(-48, -200, -42, -256); ctx.fill();
    ctx.fillStyle = shade(top, -.12); rr(ctx, -9, -262, 18, 96, 4); ctx.fill();
    ctx.fillStyle = ac;
    for (let i = 0; i < 4; i++) { const y = -248 + i * 20; ctx.beginPath(); ctx.moveTo(0, y - 7); ctx.lineTo(6, y); ctx.lineTo(0, y + 7); ctx.lineTo(-6, y); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = shade(top, -.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -268); ctx.lineTo(0, -246); ctx.lineTo(14, -268); ctx.stroke();
  } else { // shirt, uniform, vest
    ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(-42, -256); ctx.quadraticCurveTo(0, -270, 42, -256); ctx.quadraticCurveTo(47, -200, 40, -140); ctx.quadraticCurveTo(0, -130, -40, -140); ctx.quadraticCurveTo(-47, -200, -42, -256); ctx.fill();
    ctx.fillStyle = shade(top, .25); ctx.beginPath(); ctx.moveTo(-16, -266); ctx.lineTo(0, -240); ctx.lineTo(16, -266); ctx.lineTo(8, -268); ctx.lineTo(0, -254); ctx.lineTo(-8, -268); ctx.fill();
    ctx.fillStyle = shade(top, -.2); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -232 + i * 22, 3, 0, Math.PI * 2); ctx.fill(); }
    if (o === 'uniform') {
      ctx.fillStyle = '#2a2a2a'; rr(ctx, -41, -168, 82, 12, 3); ctx.fill();
      ctx.fillStyle = '#d9b44a'; rr(ctx, -8, -170, 16, 16, 3); ctx.fill();
      if (!sp.nobag) {
      ctx.fillStyle = '#6a4a2a'; ctx.save(); ctx.rotate(.5); rr(ctx, -66, -262, 14, 140, 5); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#7a5530'; rr(ctx, 30, -190, 60, 50, 8); ctx.fill(); ctx.fillStyle = '#9a7040'; rr(ctx, 30, -190, 60, 16, 8); ctx.fill();
      }
    }
    if (o === 'vest') {
      ctx.fillStyle = sp.accent; ctx.beginPath(); ctx.moveTo(-40, -250); ctx.lineTo(-10, -258); ctx.lineTo(0, -180); ctx.lineTo(-6, -140); ctx.lineTo(-40, -144); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(40, -250); ctx.lineTo(10, -258); ctx.lineTo(0, -180); ctx.lineTo(6, -140); ctx.lineTo(40, -144); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawHairBack(ctx, sp, fy, rx, ry) {
  const hc = sp.hairColor || '#1a1412';
  if (sp.hair === 'bun') { ctx.fillStyle = hc; ctx.beginPath(); ctx.arc(0, fy - ry - 8, 16, 0, Math.PI * 2); ctx.fill(); }
  if (sp.hair === 'braid') { ctx.fillStyle = hc; rr(ctx, rx - 6, fy + 10, 16, 90, 8); ctx.fill(); ctx.fillStyle = '#e04a7a'; ctx.beginPath(); ctx.arc(rx + 2, fy + 96, 6, 0, Math.PI * 2); ctx.fill(); }
  if (sp.hair === 'ponytail') { ctx.fillStyle = hc; ctx.beginPath(); ctx.ellipse(rx + 14, fy + 8, 12, 30, -.3, 0, Math.PI * 2); ctx.fill(); }
}

function drawHairFront(ctx, sp, fy, rx, ry) {
  const hc = sp.hairColor || '#1a1412';
  ctx.fillStyle = hc;
  const cap = (h, side) => {
    ctx.beginPath(); ctx.ellipse(0, fy - 4, rx + 3, ry + 3, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath();
    ctx.moveTo(-rx - 3, fy - 8); ctx.quadraticCurveTo(-rx + 4, fy - ry + h, 0, fy - ry + h - 2); ctx.quadraticCurveTo(rx - 4, fy - ry + h, rx + 3, fy - 8);
    ctx.lineTo(rx + 3 - side, fy - 4); ctx.lineTo(-rx - 3 + side, fy - 4); ctx.closePath(); ctx.fill();
  };
  switch (sp.hair) {
    case 'none': break;
    case 'kid': cap(20, 4); break;
    case 'bald_sides': ctx.beginPath(); ctx.ellipse(-rx + 4, fy - 6, 8, 18, 0, 0, Math.PI * 2); ctx.ellipse(rx - 4, fy - 6, 8, 18, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'quiff': cap(18, 6); ctx.beginPath(); ctx.ellipse(6, fy - ry - 2, 26, 12, -.2, 0, Math.PI * 2); ctx.fill(); break;
    case 'bun': case 'braid': case 'ponytail': ctx.beginPath(); ctx.ellipse(0, fy - 4, rx + 2, ry + 2, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.quadraticCurveTo(rx - 8, fy - ry + 22, 0, fy - ry + 24); ctx.quadraticCurveTo(-rx + 8, fy - ry + 22, -rx - 2, fy - 12); ctx.closePath(); ctx.fill(); break;
    default: cap(16, 3);
  }
}

function drawBrows(ctx, sp, fy, expr, boost) {
  ctx.strokeStyle = sp.age === 'old' ? '#8a8582' : (sp.hairColor === '#e8e8e8' ? '#aaa' : (sp.hairColor || '#1a1412'));
  ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const set = {
    neutral: [-24, -22], happy: [-26, -25], angry: [-30, -17], sad: [-18, -29], cry: [-18, -29],
    surprised: [-32, -32], thinking: [-30, -22], shy: [-22, -26]
  }[expr] || [-24, -22];
  const up = boost * 4;
  for (const s of [-1, 1]) {
    let o = set[0], i = set[1];
    if (expr === 'thinking' && s === 1) { o = -24; i = -26; }
    ctx.beginPath(); ctx.moveTo(s * 28, fy + o - up); ctx.quadraticCurveTo(s * 18, fy + (o + i) / 2 - 3 - up, s * 8, fy + i - up); ctx.stroke();
  }
}

function drawEyes(ctx, sp, fy, expr, open, look, t) {
  const ox = look === 'left' ? -3 : look === 'right' ? 3 : 0, oy = look === 'down' ? 3 : 0;
  for (const s of [-1, 1]) {
    const x = s * 17, y = fy - 2;
    if (open < .18 || expr === 'shy' && false) {
      ctx.strokeStyle = '#2a1c18'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x, y + 4, x + 8, y); ctx.stroke(); continue;
    }
    const big = expr === 'surprised' ? 1.25 : 1;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, 10 * big, 11 * big * open, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#25160f'; ctx.beginPath(); ctx.arc(x + ox, y + oy, 5.6 * big, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ox + 2, y + oy - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    if (expr === 'angry') { ctx.fillStyle = sp._skin; ctx.beginPath(); ctx.moveTo(x - 12, y - 13); ctx.lineTo(x + 12, y - 13); ctx.lineTo(x + (s === -1 ? 12 : -12), y - 3); ctx.closePath(); ctx.fill(); }
    if (expr === 'sad' || expr === 'cry') { ctx.fillStyle = sp._skin; ctx.beginPath(); ctx.moveTo(x - 12, y - 13); ctx.lineTo(x + 12, y - 13); ctx.lineTo(x + (s === -1 ? -12 : 12), y - 3); ctx.closePath(); ctx.fill(); }
  }
  if (expr === 'cry') {
    ctx.fillStyle = 'rgba(120,190,240,.9)';
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const p = ((t * .9 + k * .5 + (s > 0 ? .25 : 0)) % 1);
      ctx.beginPath(); ctx.ellipse(s * 20 + s * p * 2, fy + 6 + p * 34, 3.2, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawMouth(ctx, sp, y, viseme, expr, skin) {
  const dark = '#5a1f1f';
  ctx.lineCap = 'round';
  if (viseme === 0 || viseme === 4) {
    ctx.strokeStyle = viseme === 4 ? '#8c3a34' : '#7a3a30'; ctx.lineWidth = viseme === 4 ? 5 : 3.5;
    ctx.beginPath();
    if (viseme === 4) { ctx.moveTo(-8, y); ctx.lineTo(8, y); }
    else if (expr === 'happy' || expr === 'shy') { ctx.moveTo(-10, y - 2); ctx.quadraticCurveTo(0, y + 9, 10, y - 2); }
    else if (expr === 'sad' || expr === 'cry') { ctx.moveTo(-9, y + 4); ctx.quadraticCurveTo(0, y - 5, 9, y + 4); }
    else if (expr === 'angry') { ctx.moveTo(-9, y + 2); ctx.quadraticCurveTo(0, y - 2, 9, y + 2); }
    else { ctx.moveTo(-8, y); ctx.quadraticCurveTo(0, y + 3, 8, y); }
    ctx.stroke(); return;
  }
  ctx.fillStyle = dark;
  if (viseme === 1) { ctx.beginPath(); ctx.ellipse(0, y + 1, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (viseme === 2) {
    ctx.beginPath(); ctx.ellipse(0, y + 3, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9627a'; ctx.beginPath(); ctx.ellipse(0, y + 8, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (viseme === 3) { ctx.beginPath(); ctx.ellipse(0, y + 3, 6, 7, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (viseme === 5) {
    rr(ctx, -12, y - 3, 24, 13, 6); ctx.fill();
    ctx.fillStyle = '#fff'; rr(ctx, -10, y - 3, 20, 5, 2); ctx.fill();
  }
}

function drawBeard(ctx, sp, fy, rx, ry) {
  const hc = sp.hairColor || '#1a1412';
  if (!sp.beard) return;
  ctx.fillStyle = hc;
  if (sp.beard === 'short') {
    ctx.save(); ctx.globalAlpha = .88;
    ctx.beginPath(); ctx.ellipse(0, fy, rx + 1, ry + 1, 0, .12 * Math.PI, .88 * Math.PI); ctx.ellipse(0, fy - 2, rx - 11, ry - 16, 0, .88 * Math.PI, .12 * Math.PI, true); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (sp.beard === 'full') {
    ctx.beginPath(); ctx.moveTo(-rx - 1, fy + 2); ctx.quadraticCurveTo(-rx - 4, fy + 62, 0, fy + 74); ctx.quadraticCurveTo(rx + 4, fy + 62, rx + 1, fy + 2);
    ctx.quadraticCurveTo(rx - 8, fy + 14, 12, fy + 14); ctx.lineTo(-12, fy + 14); ctx.quadraticCurveTo(-rx + 8, fy + 14, -rx - 1, fy + 2); ctx.fill();
  }
  // moustache
  ctx.beginPath(); ctx.moveTo(-17, fy + 19); ctx.quadraticCurveTo(-8, fy + 11, 0, fy + 17); ctx.quadraticCurveTo(8, fy + 11, 17, fy + 19); ctx.quadraticCurveTo(8, fy + 24, 0, fy + 20); ctx.quadraticCurveTo(-8, fy + 24, -17, fy + 19); ctx.fill();
}

function drawHeadwearBack(ctx, sp, fy, rx, ry) {
  if (sp.headwear === 'ghomta') {
    ctx.fillStyle = sp.headColor || sp.top;
    ctx.beginPath(); ctx.ellipse(0, fy - 6, rx + 13, ry + 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-rx - 12, fy); ctx.quadraticCurveTo(-rx - 26, fy + 52, -46, fy + 86); ctx.lineTo(46, fy + 86); ctx.quadraticCurveTo(rx + 26, fy + 52, rx + 12, fy); ctx.fill();
  }
}
function drawHeadwearFront(ctx, sp, fy, rx, ry) {
  const hw = sp.headwear;
  if (hw === 'ghomta') {
    ctx.fillStyle = sp.headColor || sp.top;
    ctx.beginPath(); ctx.moveTo(-rx - 12, fy + 4); ctx.quadraticCurveTo(-rx - 10, fy - ry - 14, 0, fy - ry - 13); ctx.quadraticCurveTo(rx + 10, fy - ry - 14, rx + 12, fy + 4);
    ctx.quadraticCurveTo(rx + 2, fy - ry + 20, 0, fy - ry + 18); ctx.quadraticCurveTo(-rx - 2, fy - ry + 20, -rx - 12, fy + 4); ctx.fill();
    ctx.strokeStyle = sp.accent || '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rx + 2, fy - 6); ctx.quadraticCurveTo(rx - 2, fy - ry + 22, 0, fy - ry + 19); ctx.quadraticCurveTo(-rx + 2, fy - ry + 22, -rx - 2, fy - 6); ctx.stroke();
  } else if (hw === 'cap') {
    ctx.fillStyle = sp.headColor || '#3f9a55';
    ctx.beginPath(); ctx.ellipse(0, fy - ry + 8, rx + 4, 26, 0, Math.PI, 0); ctx.fill();
    rr(ctx, -rx - 8, fy - ry + 6, 2 * rx + 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#e8c850'; ctx.beginPath(); ctx.arc(0, fy - ry + 2, 5, 0, Math.PI * 2); ctx.fill();
  } else if (hw === 'topi') {
    ctx.fillStyle = '#fafafa'; ctx.beginPath(); ctx.ellipse(0, fy - ry + 6, rx - 2, 20, 0, Math.PI, 0); ctx.fill(); rr(ctx, -rx + 2, fy - ry + 4, 2 * rx - 4, 10, 4); ctx.fill();
    ctx.strokeStyle = '#c9c9c0'; ctx.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 9, fy - ry + 6); ctx.lineTo(i * 9, fy - ry - 10 + Math.abs(i)); ctx.stroke(); }
  }
}

function drawHead(ctx, sp, skin, st) {
  const kid = sp.age === 'kid', rx = kid ? 44 : 40, ry = kid ? 44 : 47, fy = -48;
  ctx.fillStyle = shade(skin, -.1); rr(ctx, -11, -278, 22, 30, 6); ctx.fill();
  ctx.save(); ctx.translate(0, -268); ctx.rotate((st.headRot || 0) * Math.PI / 180);
  drawHairBack(ctx, sp, fy, rx, ry); drawHeadwearBack(ctx, sp, fy, rx, ry);
  ctx.fillStyle = shade(skin, -.06); ctx.beginPath(); ctx.ellipse(-rx, fy + 4, 8, 11, 0, 0, Math.PI * 2); ctx.ellipse(rx, fy + 4, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, fy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  if (st.expr === 'shy' || st.expr === 'happy') { ctx.fillStyle = 'rgba(225,90,80,.28)'; ctx.beginPath(); ctx.ellipse(-27, fy + 14, 10, 6, 0, 0, Math.PI * 2); ctx.ellipse(27, fy + 14, 10, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(225,90,80,.14)'; ctx.beginPath(); ctx.ellipse(-27, fy + 14, 9, 5, 0, 0, Math.PI * 2); ctx.ellipse(27, fy + 14, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  if (sp.age === 'old') { ctx.strokeStyle = 'rgba(90,50,30,.3)'; ctx.lineWidth = 1.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, fy - 24); ctx.quadraticCurveTo(0, fy - 28, -s * 0 + s * 30, fy - 22); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * 10, fy + 14); ctx.quadraticCurveTo(s * 15, fy + 22, s * 12, fy + 30); ctx.stroke(); } }
  drawHairFront(ctx, sp, fy, rx, ry);
  ctx.strokeStyle = shade(skin, -.25); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-3, fy + 6); ctx.quadraticCurveTo(0, fy + 12, 4, fy + 10); ctx.stroke();
  sp._skin = skin;
  drawEyes(ctx, sp, fy, st.expr, st.blink, st.look, st.t);
  drawBrows(ctx, sp, fy, st.expr, st.browBoost || 0);
  drawBeard(ctx, sp, fy, rx, ry);
  drawMouth(ctx, sp, fy + 27, st.mouth || 0, st.expr, skin);
  if (sp.glasses) { ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-17, fy - 2, 14, 0, Math.PI * 2); ctx.moveTo(34, fy - 2); ctx.arc(17, fy - 2, 14, 0, Math.PI * 2); ctx.moveTo(-3, fy - 4); ctx.lineTo(3, fy - 4); ctx.stroke(); ctx.fillStyle = 'rgba(180,220,255,.18)'; ctx.beginPath(); ctx.arc(-17, fy - 2, 13, 0, Math.PI * 2); ctx.arc(17, fy - 2, 13, 0, Math.PI * 2); ctx.fill(); }
  drawHeadwearFront(ctx, sp, fy, rx, ry);
  ctx.restore();
}

function drawArm(ctx, sp, skin, side, ang, shape) {
  const sleeve = sp.top, longS = sp.sleeve === 'long', sk = skin;
  const UP = 60, FO = 54;
  ctx.save(); ctx.translate(side * 41, -246); ctx.rotate(-side * ang.a * Math.PI / 180);
  // upper arm
  ctx.fillStyle = longS || sp.outfit === 'saree' || sp.outfit === 'kameez' ? sleeve : sleeve;
  rr(ctx, -12, -8, 24, UP + 16, 12); ctx.fill();
  if (!longS) { ctx.fillStyle = sk; rr(ctx, -10, 30, 20, UP - 22, 10); ctx.fill(); }
  ctx.translate(0, UP); ctx.rotate(-side * ang.e * Math.PI / 180);
  // forearm
  ctx.fillStyle = sk; rr(ctx, -10, -8, 20, FO + 12, 10); ctx.fill();
  if (longS) { ctx.fillStyle = sleeve; rr(ctx, -12, -10, 24, FO - 14, 10); ctx.fill(); ctx.fillStyle = shade(sleeve, -.15); rr(ctx, -12, FO - 26, 24, 6, 3); ctx.fill(); }
  // hand
  ctx.fillStyle = shade(sk, -.02);
  if (shape === 'fist') { rr(ctx, -12, FO - 6, 24, 22, 9); ctx.fill(); }
  else if (shape === 'point') { ctx.beginPath(); ctx.arc(0, FO + 4, 11, 0, Math.PI * 2); ctx.fill(); rr(ctx, -4, FO + 4, 8, 26, 4); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, FO + 4, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(side * -9, FO - 2, 4, 8, side * .5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/* main character renderer. st: {x,y,scale,flip,t,expr,blink,mouth,look,headRot,lean,walk,walking,pose:{R,L},sit,alpha,browBoost} */
function drawCharacter(ctx, sp, st) {
  const skin = SKINS[sp.skin] || sp.skin || SKINS.tan;
  ctx.save(); ctx.globalAlpha *= st.alpha == null ? 1 : st.alpha;
  ctx.translate(st.x, st.y); ctx.scale(st.scale * (st.flip ? -1 : 1), st.scale);
  if (!st.noShadow) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(0, 3, 64, 11, 0, 0, Math.PI * 2); ctx.fill(); }
  if (st.sit) { ctx.beginPath(); ctx.rect(-300, -700, 600, 700 - 92); ctx.clip(); ctx.translate(0, 40); }
  const breath = Math.sin(st.t * 2.3) * 1.5;
  drawLegs(ctx, sp, skin, st);
  ctx.save(); ctx.translate(0, -150); ctx.rotate((st.lean || 0) * Math.PI / 180); ctx.translate(0, 150 + breath);
  drawTorso(ctx, sp, skin, st);
  drawHead(ctx, sp, skin, st);
  const p = st.pose || { R: { a: 7, e: 6 }, L: { a: 7, e: 6 } };
  drawArm(ctx, sp, skin, -1, p.L, p.L.h);
  drawArm(ctx, sp, skin, 1, p.R, p.R.h);
  ctx.restore(); ctx.restore();
}

/* face badge / portrait for infographics */
function drawPortrait(ctx, sp, cx, cy, r, expr = 'neutral') {
  ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#f4e6c8'; ctx.fillRect(-r, -r, 2 * r, 2 * r);
  const k = r / 62; ctx.scale(k, k); ctx.translate(0, 318);
  const skin = SKINS[sp.skin] || sp.skin || SKINS.tan;
  drawHead(ctx, sp, skin, { expr, blink: 1, mouth: 0, look: 'front', t: 0, headRot: 0 });
  ctx.restore();
}

function resolveChar(id, overrides) {
  const base = CHAR_PRESETS[(overrides && overrides.preset) || id] || CHAR_PRESETS.ami_adult;
  return Object.assign({}, base, overrides || {});
}
