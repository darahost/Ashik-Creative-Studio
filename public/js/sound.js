'use strict';
/* Cartoon Studio — গল্প অনুযায়ী আবহ শব্দ ও সুর (কোডে বানানো), কথার সময় নিজে কমে যায় */
const Sound = (() => {
  const SR = 22050, LEN = 16, cache = {};
  const AMB = { birds: 'ভোরের পাখি', cuckoo: 'কোকিল', river: 'নদী', rain: 'বৃষ্টি', night: 'রাতের ঝিঁঝি', market: 'হাট-বাজার', haunted: 'ভুতুড়ে বাড়ি' };
  const MUS = { romantic: 'রোমান্টিক সুর', horror: 'ভৌতিক সুর', flute: 'বাঁশির সুর' };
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
    flute(d) { const n = [[587, 1.5], [659, .5], [784, 1], [880, 1.5], [784, .5], [659, 1], [587, 2], [440, 1], [523, 1], [587, 1.5], [659, .5], [587, 1], [523, 1], [440, 2]]; let t = 0; n.forEach(([f, len]) => { tone(d, t, len * .97, f, f, .14, { vib: 6, atk: .09, rel: .18, h2: .12, h3: .04 }); t += len; }); noise(d, .025, .5, .2, 17); tone(d, 0, LEN, 146.8, 146.8, .025, { atk: 1, rel: 1 }); }
  };
  function buffer(ac, id) {
    if (cache[id]) return cache[id];
    const d = new Float32Array(SR * LEN); GEN[id](d, mulberry(id.length * 97 + 1));
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    const k = .7 / (peak || 1); for (let i = 0; i < d.length; i++) d[i] *= k;
    const b = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return cache[id] = b;
  }

  /* দৃশ্য ও বর্ণনা দেখে বাছাই */
  function pickAmbience(sh) {
    if (sh.ambience) return AMB[sh.ambience] ? sh.ambience : null;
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
    if (/wed_stage|basor|holud|pandal/.test(bg) || /ভালোবাস|প্রেম|বিয়ে/.test(t)) return 'romantic';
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
      if (tts && tts.checked && !App.recording && sh.narration) out.push([sh.start + .1, sh.start + Math.min(sh.duration, sh.narration.length * .085)]);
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

  function schedule(T, t0) {
    const A = App.audio, ac = A.ac; if (!enabled() || !App.proj) return;
    const windows = duckWindows(App.proj, T);
    const layers = [['amb', pickAmbience, volume('ambVol') * .9, .3], ['mus', pickMusic, volume('musVol') * .8, .25]];
    layers.forEach(([key, pick, level, low]) => {
      if (key === 'mus' && A.bgm) return;
      const bus = ac.createGain(); bus.connect(A.master); buses[key] = bus;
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
        s.start(from, Math.max(0, T - sg.start) % LEN); s.stop(Math.max(from + .5, to - .2) + .55); A.srcs.push(s);
      });
    });
  }
  function setVolume(key, v) { if (buses[key]) buses[key].gain.value = v * (key === 'amb' ? .9 : .8); }
  return { AMB, MUS, buffer, schedule, pickAmbience, pickMusic, enabled, setVolume };
})();
