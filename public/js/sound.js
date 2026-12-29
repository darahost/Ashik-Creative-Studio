'use strict';
/* Cartoon Studio — গল্প অনুযায়ী আবহ শব্দ ও সুর (কোডে বানানো), কথার সময় নিজে কমে যায় */
const Sound = (() => {
  const SR = 22050, LEN = 16, cache = {};
  const AMB = { birds: 'ভোরের পাখি', cuckoo: 'কোকিল', river: 'নদী', rain: 'বৃষ্টি', night: 'রাতের ঝিঁঝি', market: 'হাট-বাজার', haunted: 'ভুতুড়ে বাড়ি' };
  const MUS = { romantic: 'রোমান্টিক সুর', horror: 'ভৌতিক সুর', flute: 'বাঁশির সুর', sad: 'করুণ সুর', happy: 'আনন্দের সুর', tension: 'টানটান সুর' };
  const SFX_LBL = { thunder: 'বজ্রপাত', rain_sfx: 'বৃষ্টির ঝমঝম', door: 'দরজা', knock: 'কড়া নাড়া', phone: 'ফোনের রিং', bell: 'ঘণ্টা', rickshaw_bell: 'রিকশার ঘণ্টি', horn: 'হর্ন', splash: 'পানির ছিটা', rooster: 'মোরগের ডাক', cow: 'গরুর ডাক', dog: 'কুকুরের ডাক', cat: 'বিড়ালের ডাক', cooking: 'রান্নার শব্দ', slap: 'চড়ের শব্দ', cry_sfx: 'কান্না', laugh_sfx: 'হাসি', footsteps: 'পায়ের শব্দ', wind: 'ঝড়ো বাতাস' };
  const TAU = Math.PI * 2;

  function tone(d, at, dur, f0, f1, amp, o = {}) {
    const s = Math.floor(at * SR), n = Math.floor(dur * SR); let ph = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n, f = f0 + (f1 - f0) * k + (o.vib ? Math.sin(TAU * 5.2 * i / SR) * o.vib * Math.min(1, k * 3) : 0);
      ph += TAU * f / SR;
      const env = Math.min(1, i / (SR * (o.atk || .01))) * Math.min(1, (n - i) / (SR * (o.rel || .05))) * (o.decay ? Math.exp(-o.decay * i / SR) : 1);
      d[(s + i) % d.length] += amp * env * (Math.sin(ph) + (o.h2 || 0) * Math.sin(2 * ph) + (o.h3 || 0) * Math.sin(3 * ph));
    }
  }
  function noise(d, amp, lp, hp, seed, mod) {
    const r = mulberry(seed); let a = 0, b = 0;
    for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a += lp * (w - a); b += hp * (a - b); d[i] += amp * (a - b) * (mod ? mod(i / SR) : 1); }
  }
  const wave = (cycles, depth) => t => 1 - depth + depth * (.5 + .5 * Math.sin(TAU * cycles * t / LEN));

  const GEN = {
    birds(d, r) { noise(d, .05, .1, .01, 3); for (let i = 0; i < 26; i++) { const at = r() * LEN, f = 2200 + r() * 2200; for (let j = 0; j < 2 + r() * 4; j++) tone(d, at + j * .11, .08, f, f * (r() < .5 ? 1.3 : .8), .09, { rel: .03 }); } },
    cuckoo(d, r) { GEN.birds(d, r); for (const at of [1, 2.2, 3.4, 8.5, 9.6, 10.7]) { tone(d, at, .22, 780, 760, .28, { h2: .1, rel: .08 }); tone(d, at + .3, .38, 620, 600, .28, { h2: .1, rel: .15 }); } },
    river(d, r) { noise(d, .5, .09, .012, 5, wave(5, .45)); noise(d, .22, .3, .08, 6, wave(11, .7)); for (let i = 0; i < 40; i++) { const f = 500 + r() * 700; tone(d, r() * LEN, .07, f, f * 1.6, .05, { rel: .04 }); } },
    rain(d, r) { noise(d, .42, .55, .04, 7, wave(3, .2)); noise(d, .4, .07, .01, 8); for (let i = 0; i < 260; i++) tone(d, r() * LEN, .02, 1500 + r() * 2500, 900, .05, { rel: .012 }); },
    night(d, r) { noise(d, .06, .03, .004, 9); for (let t = 0; t < LEN; t += .62) for (let j = 0; j < 5; j++) tone(d, t + j * .045, .028, 4300, 4300, .06, { atk: .004, rel: .008 }); for (let t = .3; t < LEN; t += 1.1) for (let j = 0; j < 3; j++) tone(d, t + j * .07, .045, 3150, 3100, .035, { rel: .012 }); },
    market(d, r) { noise(d, .3, .12, .03, 11, t => .7 + .3 * Math.sin(t * 7.3) * Math.sin(t * 2.9)); for (let i = 0; i < 150; i++) { const f = 160 + r() * 260; tone(d, r() * LEN, .09 + r() * .2, f, f * (.8 + r() * .5), .035, { h2: .6, h3: .3, atk: .03, rel: .05 }); } for (let i = 0; i < 6; i++) tone(d, r() * LEN, .6, 1900, 1900, .06, { h2: .4, decay: 7 }); },
    haunted(d, r) { noise(d, .7, .035, .006, 13, wave(2, .85)); tone(d, 0, LEN, 55, 55, .09, { atk: .5, rel: .5 }); for (const at of [2.5, 9.8]) tone(d, at, 1.6, 420, 260, .07, { vib: 24, atk: .5, rel: .6 }); for (const at of [6, 13]) for (let j = 0; j < 14; j++) tone(d, at + j * .05, .04, 190 + j * 9, 170, .06, { h3: .7 }); },
    romantic(d) { const ch = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]]; const mel = [659, 784, 880, 784, 659, 587, 523, 659, 698, 659, 523, 440, 494, 587, 784, 587]; ch.forEach((c, i) => c.forEach(f => tone(d, i * 4, 4.4, f, f, .05, { atk: .6, rel: .9, h2: .2 }))); mel.forEach((f, i) => tone(d, i, 1.4, f, f, .1, { h2: .25, decay: 2.2, rel: .3 })); },
    horror(d) { tone(d, 0, LEN, 65.4, 65.4, .12, { h2: .4, atk: 1, rel: 1 }); tone(d, 0, LEN, 69.3, 69.3, .1, { atk: 1, rel: 1 }); for (let t = 0; t < LEN; t += 1.6) { tone(d, t, .22, 70, 45, .4, { decay: 9 }); tone(d, t + .28, .2, 62, 42, .3, { decay: 9 }); } for (const [at, f] of [[3, 622], [7.5, 587], [12, 659]]) tone(d, at, 2.8, f, f * .96, .045, { vib: 9, atk: 1, rel: 1.2 }); },
    flute(d) { const n = [[587, 1.5], [659, .5], [784, 1], [880, 1.5], [784, .5], [659, 1], [587, 2], [440, 1], [523, 1], [587, 1.5], [659, .5], [587, 1], [523, 1], [440, 2]]; let t = 0; n.forEach(([f, len]) => { tone(d, t, len * .97, f, f, .14, { vib: 6, atk: .09, rel: .18, h2: .12, h3: .04 }); t += len; }); noise(d, .025, .5, .2, 17); tone(d, 0, LEN, 146.8, 146.8, .025, { atk: 1, rel: 1 }); },
    sad(d) { const ch = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 196, 246.9]]; const mel = [[440, 2], [392, 1], [349, 2], [330, 1], [392, 2], [440, 2], [523, 1.5], [494, .5], [440, 2], [392, 2]]; ch.forEach((c, i) => c.forEach(f => tone(d, i * 4, 4.4, f, f, .045, { atk: .8, rel: 1, h2: .15 }))); let t = 0; mel.forEach(([f, len]) => { tone(d, t, len * .95, f, f * .99, .1, { vib: 4, atk: .12, rel: .4, h2: .2, decay: 1.4 }); t += len; }); },
    happy(d) { const mel = [523, 587, 659, 784, 659, 784, 880, 784, 659, 587, 523, 587, 659, 587, 523, 440, 523, 587, 659, 784, 1046, 880, 784, 659, 587, 659, 523, 587, 523, 0, 523, 0]; mel.forEach((f, i) => { if (f) tone(d, i * .5, .46, f, f, .09, { h2: .3, decay: 3, rel: .08 }); if (i % 2 === 0) tone(d, i * .5, .3, [261.6, 329.6, 392, 329.6][(i / 2) % 4 | 0], [261.6, 329.6, 392, 329.6][(i / 2) % 4 | 0], .05, { decay: 4 }); }); for (let t = 0; t < LEN; t += .5) tone(d, t, .06, 90, 55, .12, { decay: 14 }); },
    tension(d) { tone(d, 0, LEN, 110, 110, .07, { h2: .5, atk: .6, rel: .6 }); tone(d, 0, LEN, 116.5, 116.5, .06, { atk: .6, rel: .6 }); for (let t = 0; t < LEN; t += .8) { tone(d, t, .16, 98, 60, .3, { decay: 10 }); tone(d, t + .4, .12, 130, 80, .18, { decay: 12 }); } [0, 4, 8, 12].forEach(at => tone(d, at, 3.6, 440, 466, .035, { vib: 7, atk: .8, rel: 1 })); }
  };

  /* ছোট সাউন্ড ইফেক্ট — সিনের কথা দেখে বাজে (একবার, লুপ নয়) */
  const SFX_GEN = {
    thunder(d, r) { noise(d, .9, .05, .004, 21, t => Math.exp(-t * 1.6)); tone(d, 0, 2.2, 60, 38, .5, { decay: 1.6, atk: .01 }); },
    rain_sfx(d) { noise(d, .5, .5, .05, 22, t => Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 1.6) * 1.4)); },
    door(d) { tone(d, 0, .5, 180, 90, .25, { h3: .6, decay: 5 }); tone(d, .45, .18, 120, 70, .4, { decay: 12 }); },
    knock(d) { [0, .32, .64].forEach(at => tone(d, at, .12, 210, 140, .5, { h2: .4, decay: 16 })); },
    phone(d) { [0, .9].forEach(at => { for (let j = 0; j < 8; j++) tone(d, at + j * .09, .07, j % 2 ? 1560 : 1240, j % 2 ? 1560 : 1240, .14, { rel: .02 }); }); },
    bell(d) { [0, .55, 1.1].forEach(at => tone(d, at, .7, 1568, 1560, .22, { h2: .5, h3: .25, decay: 4 })); },
    rickshaw_bell(d) { [0, .22, .44, .8, 1.02].forEach(at => tone(d, at, .3, 2093, 2080, .16, { h2: .6, decay: 9 })); },
    horn(d) { tone(d, 0, .8, 392, 392, .22, { h2: .7, h3: .4, atk: .03, rel: .15 }); tone(d, 0, .8, 494, 494, .18, { h2: .7, atk: .03, rel: .15 }); },
    splash(d, r) { noise(d, .8, .25, .06, 23, t => Math.exp(-t * 3)); for (let i = 0; i < 24; i++) tone(d, r() * .8, .06, 600 + r() * 900, 300, .07, { rel: .03 }); },
    rooster(d) { [[660, .18], [880, .22], [1046, .3], [880, .45]].reduce((at, [f, len]) => { tone(d, at, len, f, f * 1.08, .2, { vib: 18, h2: .35, atk: .04, rel: .08 }); return at + len; }, 0); },
    cow(d) { tone(d, 0, 1.1, 196, 147, .3, { vib: 9, h2: .5, h3: .3, atk: .15, rel: .3 }); },
    dog(d) { [0, .3].forEach(at => tone(d, at, .16, 520, 260, .3, { h2: .6, h3: .4, atk: .01, rel: .05 })); },
    cat(d) { tone(d, 0, .7, 740, 990, .16, { vib: 12, h2: .2, atk: .1, rel: .2 }); tone(d, .45, .5, 990, 660, .12, { vib: 10, atk: .05, rel: .2 }); },
    cooking(d, r) { noise(d, .35, .6, .12, 24, t => .7 + .3 * Math.sin(t * 23)); for (let i = 0; i < 40; i++) tone(d, r() * 2, .03, 1800 + r() * 2200, 900, .05, { rel: .015 }); },
    slap(d) { noise(d, .9, .7, .1, 25, t => Math.exp(-t * 22)); tone(d, 0, .15, 300, 120, .4, { decay: 18 }); },
    cry_sfx(d) { [0, .8].forEach(at => tone(d, at, .65, 880, 660, .07, { vib: 14, atk: .15, rel: .25, h2: .15 })); },
    laugh_sfx(d) { for (let j = 0; j < 5; j++) tone(d, j * .17, .13, 700 + (j % 2) * 160, 560, .11, { h2: .3, atk: .02, rel: .05 }); },
    footsteps(d) { for (let j = 0; j < 6; j++) tone(d, j * .34, .1, 130, 80, .28, { decay: 14 }); },
    wind(d) { noise(d, .7, .04, .005, 26, t => Math.sin(Math.min(1, t / 2.4) * Math.PI)); }
  };
  const sfxCache = {};
  function sfxBuffer(ac, id) {
    if (sfxCache[id]) return sfxCache[id];
    const d = new Float32Array(SR * 3); SFX_GEN[id](d, mulberry(id.length * 131 + 7));
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    const k = .75 / (peak || 1); for (let i = 0; i < d.length; i++) d[i] *= k;
    const b = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return sfxCache[id] = b;
  }
  function buffer(ac, id) {
    if (cache[id]) return cache[id];
    const d = new Float32Array(SR * LEN); GEN[id](d, mulberry(id.length * 97 + 1));
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    const k = .7 / (peak || 1); for (let i = 0; i < d.length; i++) d[i] *= k;
    const b = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return cache[id] = b;
  }

  /* দৃশ্য ও বর্ণনা দেখে বাছাই */
  function pickAmbience(sh) {
    if (sh.ambience) return sh.ambience === 'none' ? null : AMB[sh.ambience] ? sh.ambience : null;
    const t = sh.narration || '', bg = sh.bg;
    if (/rain/.test(bg) || sh.elements.some(e => e.type === 'rain')) return 'rain';
    if (/haunted|graveyard|shoshan|petni/.test(bg)) return 'haunted';
    if (/night|moon|basor/.test(bg) || sh.grade === 'night') return 'night';
    if (/bazaar|shop_row|fair|tea_stall|city_road|bus_counter|rail_station|emergency|pandal|arab_city/.test(bg)) return 'market';
    if (/river|pond|kash|flood|sea_beach/.test(bg)) return 'river';
    if (/boishakhi|city_footpath|bus_inside|train_inside|eidgah|restaurant|mall|airport|construction|playground/.test(bg)) return 'market';
    if (/tea_garden|hills|mustard|winter|cow_shed|cook_yard|boat_ghat/.test(bg)) return 'birds';
    if (/কোকিল|বসন্ত|ফাগুন/.test(t) || /mango|lau_macha/.test(bg)) return 'cuckoo';
    if (/village|yard|field|forest|jute|paddy|mud|gourd|primary|mosque/.test(bg)) return 'birds';
    return null;
  }
  function pickMusic(sh) {
    if (sh.music) return MUS[sh.music] ? sh.music : null;
    const t = sh.narration || '', bg = sh.bg;
    if (/haunted|graveyard|shoshan|petni/.test(bg) || /ভূত|পেতনি|ভয়|আতঙ্ক/.test(t) || sh.actors.some(a => /petni|bhoot|skeleton/.test(a.char))) return 'horror';
    if (/কান্না|কাঁদ|দুঃখ|কষ্ট|মারা|হারিয়ে|বিদায়|অসুস্থ/.test(t) || sh.actors.some(a => a.expression === 'cry' || a.expression === 'sad')) return 'sad';
    if (/রাগ|ঝগড়া|চিৎকার|হঠাৎ|বিপদ|ধমক/.test(t) || sh.actors.some(a => a.expression === 'angry' || a.expression === 'scared')) return 'tension';
    if (/wed_stage|basor|holud|pandal/.test(bg) || /ভালোবাস|প্রেম|বিয়ে/.test(t)) return 'romantic';
    if (/হাসি|খুশি|আনন্দ|উৎসব|ঈদ|মজা/.test(t) || sh.actors.some(a => a.expression === 'happy' || a.expression === 'laugh')) return 'happy';
    if (/village|mustard|tea_garden|hills|sea_beach|winter|kash|river|moon|paddy|field|pond|mud|jute|mango|desert/.test(bg)) return 'flute';
    return null;
  }

  const enabled = () => { const el = document.getElementById('sndOn'); return !el || el.checked; };
  const volume = id => { const el = document.getElementById(id); return el ? +el.value / 100 : .5; };
  const buses = {};

  function duckWindows(proj, T) {
    const out = [], A = App.audio, tts = document.getElementById('cTts');
    proj.shots.forEach(sh => {
      sh.actors.forEach(a => a.lines.forEach(l => out.push([sh.start + l.start, sh.start + l.start + l.dur])));
      if (sh.narrDur) out.push([sh.start + (sh.narrAt || 0), sh.start + (sh.narrAt || 0) + sh.narrDur]);
      else if (tts && tts.checked && !App.recording && sh.narration) out.push([sh.start + .1, sh.start + Math.min(sh.duration, sh.narration.length * .085)]);
    });
    if (A.narr) { const env = envelopeFromBuffer(A.narr); let from = -1; env.forEach((v, i) => { if (v > .1 && from < 0) from = i * .04; if (v <= .1 && from >= 0) { out.push([from, i * .04]); from = -1; } }); if (from >= 0) out.push([from, A.narr.duration]); }
    out.sort((a, b) => a[0] - b[0]);
    const merged = []; out.forEach(w => { const p = merged[merged.length - 1]; if (p && w[0] - p[1] < .5) p[1] = Math.max(p[1], w[1]); else merged.push(w.slice()); });
    return merged.filter(w => w[1] > T);
  }

  /* পাশাপাশি শটে একই শব্দ হলে না থেমে চলতে থাকে */
  function segments(proj, pick) {
    const segs = [];
    proj.shots.forEach(sh => { const id = pick(sh), p = segs[segs.length - 1]; if (p && p.id === id) p.end = sh.start + sh.duration; else segs.push({ id, start: sh.start, end: sh.start + sh.duration }); });
    return segs.filter(s => s.id);
  }

  /* ctx/dest/srcs দিলে OfflineAudioContext-এও চলে (অফলাইন রেন্ডারের অডিও মিক্স) */
  function schedule(T, t0, ctx, dest, srcs) {
    const A = App.audio, ac = ctx || A.ac; if (!ac || !enabled() || !App.proj) return;
    const out = dest || A.master, sink = srcs || A.srcs, offline = !!ctx;
    scheduleSfx(T, t0, ctx, dest, srcs);
    const windows = duckWindows(App.proj, T);
    const layers = [['amb', pickAmbience, volume('ambVol') * .9, .3], ['mus', pickMusic, volume('musVol') * .8, .25]];
    layers.forEach(([key, pick, level, low]) => {
      if (key === 'mus' && A.bgm) return;
      const bus = ac.createGain(); bus.connect(out); if (!offline) buses[key] = bus;
      const duck = ac.createGain(); duck.connect(bus); bus.gain.value = level;
      duck.gain.value = 1;
      windows.forEach(([a, b]) => { duck.gain.setTargetAtTime(low, t0 + Math.max(0, a - T - .15), .08); duck.gain.setTargetAtTime(1, t0 + Math.max(0, b - T + .1), .25); });
      segments(App.proj, pick).forEach(sg => {
        if (sg.end <= T) return;
        const s = ac.createBufferSource(); s.buffer = buffer(ac, sg.id); s.loop = true;
        const g = ac.createGain(); s.connect(g); g.connect(duck);
        const from = t0 + Math.max(0, sg.start - T), to = t0 + (sg.end - T);
        g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(1, from + .5);
        g.gain.setValueAtTime(1, Math.max(from + .5, to - .2)); g.gain.linearRampToValueAtTime(0, Math.max(from + .5, to - .2) + .5);
        s.start(from, Math.max(0, T - sg.start) % LEN); s.stop(Math.max(from + .5, to - .2) + .55); sink.push(s);
      });
    });
  }
  function setVolume(key, v) { if (buses[key]) buses[key].gain.value = v * (key === 'amb' ? .9 : .8); }
  /* শটের sfx তালিকা বাজানো — schedule()-এর ভেতর থেকে ডাকা হয় */
  function scheduleSfx(T, t0, ctx, dest, srcs) {
    const A = App.audio, ac = ctx || A.ac; if (!ac || !enabled() || !App.proj) return;
    const out = dest || A.master, sink = srcs || A.srcs;
    App.proj.shots.forEach(sh => (sh.sfx || []).forEach(fx => {
      if (!SFX_GEN[fx.type]) return;
      const abs = sh.start + (fx.at || 0); if (abs + 3 <= T) return;
      const s = ac.createBufferSource(); s.buffer = sfxBuffer(ac, fx.type);
      const g = ac.createGain(); g.gain.value = volume('ambVol') * .8;
      s.connect(g); g.connect(out);
      try { s.start(t0 + Math.max(0, abs - T), Math.max(0, T - abs)); } catch (e) { }
      sink.push(s);
    }));
  }
  return { AMB, MUS, SFX_LBL, buffer, sfxBuffer, schedule, scheduleSfx, pickAmbience, pickMusic, enabled, setVolume };
})();
