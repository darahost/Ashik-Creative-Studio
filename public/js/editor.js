'use strict';
/* Cartoon Studio — shot editor, timeline, undo/redo, drag-to-position */
(() => {
  const Ed = { past: [], future: [], current: null, shot: -1, sig: '' };
  const clone = o => JSON.parse(JSON.stringify(o));
  const opt = (v, label) => { const o = document.createElement('option'); o.value = v; o.textContent = label; return o; };
  const fill = (sel, list) => { sel.innerHTML = ''; list.forEach(([v, l]) => sel.appendChild(opt(v, l))); };
  const idx = () => App.proj && App.proj.shots.length ? shotIndexAt(App.proj, App.T) : -1;
  const shotRaw = () => App.raw.shots[idx()];

  fill($('#eBg'), Object.entries(BACKGROUNDS).map(([k, v]) => [k, v.label]));
  fill($('#eTr'), Object.entries(TRANSITIONS).map(([k, v]) => [k, v]));
  fill($('#eAmb'), [['', 'স্বয়ংক্রিয়'], ['none', 'বন্ধ']].concat(Object.entries(Sound.AMB)));
  fill($('#eMus'), [['', 'স্বয়ংক্রিয়'], ['none', 'বন্ধ']].concat(Object.entries(Sound.MUS)));
  fill($('#eSfx'), [['', 'স্বয়ংক্রিয়/নেই']].concat(Object.entries(Sound.SFX_LBL || {})));
  fill($('#eChar'), Object.entries(CHAR_PRESETS).map(([k, v]) => [k, v.label]));
  const groups = [['লেখা ও UI', e => !e.prop && e.space !== 'world']].concat(Object.entries(PROP_CATS).map(([k, l]) => [l, e => e.cat === k]));
  groups.forEach(([label, test]) => { const g = document.createElement('optgroup'); g.label = label; Object.entries(ELEMENTS).filter(([id, e]) => id !== 'subtitle' && test(e)).forEach(([id, e]) => g.appendChild(opt(id, e.label))); $('#eEl').appendChild(g); });

  /* ---- history ---- */
  function commit(mutate, time) {
    const next = clone(App.raw); next.shots = next.shots || []; next.characters = next.characters || {};
    if (mutate(next) === false) return;
    Ed.past.push(clone(App.raw)); if (Ed.past.length > 60) Ed.past.shift(); Ed.future = [];
    apply(next, time);
  }
  function apply(raw, time) { const T = time == null ? App.T : time; loadProject(raw); if (time != null) App.T = time; seek(Math.min(T, Math.max(0, App.proj.total - .01))); renderPanel(true); }
  const undo = () => { if (!Ed.past.length) return; Ed.future.push(clone(App.raw)); apply(Ed.past.pop()); };
  const redo = () => { if (!Ed.future.length) return; Ed.past.push(clone(App.raw)); apply(Ed.future.pop()); };
  $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !(e.ctrlKey || e.metaKey)) return;
    if (e.key === 'z') { e.preventDefault(); undo(); } else if (e.key === 'y') { e.preventDefault(); redo(); }
  });
  const startOf = i => (App.proj.shots[i] ? App.proj.shots[i].start + .6 : 0);
  function editShot(fn) { const i = idx(); if (i < 0) return; commit(r => fn(r.shots[i], r)); }

  /* ---- shot operations ---- */
  const blank = () => ({ duration: 4, bg: 'village_day', shot: 'wide', actors: [], elements: [] });
  const goShot = i => { seek(Math.min(startOf(i), App.proj.total - .01)); };
  $('#eAdd').onclick = () => { const i = idx() + 1; commit(r => { r.shots.splice(i, 0, blank()); r.shots.forEach(s => delete s.id); }); goShot(i); };
  $('#eDup').onclick = () => { const i = idx(); if (i < 0) return; commit(r => { r.shots.splice(i + 1, 0, clone(r.shots[i])); r.shots.forEach(s => delete s.id); }); goShot(i + 1); };
  $('#eDel').onclick = () => { const i = idx(); if (i < 0 || App.raw.shots.length < 2) return; commit(r => { r.shots.splice(i, 1); r.shots.forEach(s => delete s.id); }); goShot(Math.max(0, i - 1)); };
  const move = d => { const i = idx(), j = i + d; if (i < 0 || j < 0 || j >= App.raw.shots.length) return; commit(r => { [r.shots[i], r.shots[j]] = [r.shots[j], r.shots[i]]; r.shots.forEach(s => delete s.id); }); goShot(j); };
  $('#eUp').onclick = () => move(-1); $('#eDown').onclick = () => move(1);
  $('#eBg').onchange = e => editShot(s => { s.bg = e.target.value; delete s.grade; });
  $('#eAmb').onchange = e => editShot(s => { if (e.target.value) s.ambience = e.target.value; else delete s.ambience; });
  $('#eMus').onchange = e => editShot(s => { if (e.target.value) s.music = e.target.value; else delete s.music; });
  $('#eSfx').onchange = e => editShot(s => { if (e.target.value) s.sfx = [{ type: e.target.value, at: 0.25 }]; else delete s.sfx; });
  $('#eType').onchange = e => editShot(s => { s.shot = e.target.value; });
  $('#eTr').onchange = e => editShot(s => { s.transition = e.target.value; });
  $('#eDur').onchange = e => editShot(s => { s.duration = Math.max(.5, +e.target.value || 4); });

  /* ---- ভিডিওর মোট দৈর্ঘ্য ম্যানুয়ালি বসানো (Dark 2026-12-28): সব শট আনুপাতিকভাবে স্কেল,
     কিন্তু ভয়েসের লাইনের প্রয়োজনীয় সময়ের নিচে কোনো শট নামবে না (সংলাপ কাটবে না) ---- */
  function scaleDurations(durs, floors, target) {
    const MIN = .5, MAX = 3600;
    const fl = durs.map((d, i) => Math.max(MIN, floors[i] || 0));
    const floorSum = fl.reduce((a, b) => a + b, 0);
    if (target <= floorSum) return fl.map(d => Math.round(d * 10) / 10);
    const total0 = durs.reduce((a, b) => a + b, 0) || 1;
    let out = durs.map((d, i) => Math.min(MAX, Math.max(fl[i], d * target / total0)));
    for (let pass = 0; pass < 40; pass++) {
      const diff = target - out.reduce((a, b) => a + b, 0);
      if (Math.abs(diff) < .05) break;
      const free = out.map((d, i) => (diff > 0 ? d < MAX : d > fl[i] + .001) ? i : -1).filter(i => i >= 0);
      if (!free.length) break;
      const wsum = free.reduce((a, i) => a + durs[i], 0) || 1;
      free.forEach(i => { out[i] = Math.min(MAX, Math.max(fl[i], out[i] + diff * durs[i] / wsum)); });
    }
    out = out.map(d => Math.round(d * 10) / 10);
    /* রাউন্ডিংয়ের ছোট্ট ফারাক সবচেয়ে বড় শটে মিলিয়ে মোট ঠিক রাখা */
    const diff = Math.round((target - out.reduce((a, b) => a + b, 0)) * 10) / 10;
    if (diff) { let bi = 0; out.forEach((d, i) => { if (d > out[bi]) bi = i; }); if (out[bi] + diff >= fl[bi]) out[bi] = Math.round((out[bi] + diff) * 10) / 10; }
    return out;
  }
  const bDlen = $('#bDlen');
  if (bDlen) bDlen.onclick = () => {
    if (!App.proj || !App.proj.shots.length) return;
    const target = Math.round(((+$('#dlenMin').value || 0) * 60 + (+$('#dlenSec').value || 0)) * 10) / 10;
    const stat = $('#dlenStat');
    if (!(target > 0)) { if (stat) stat.textContent = '⚠️ আগে মিনিট/সেকেন্ড বসান'; return; }
    const durs = App.proj.shots.map(s => s.duration);
    const floors = App.proj.shots.map(s => {
      let need = 0;
      if (s.narrDur) need = Math.max(need, .25 + s.narrDur + .45);
      (s.actors || []).forEach(a => (a.lines || []).forEach(l => { if (l.audio && l.dur) need = Math.max(need, l.start + l.dur + .45); }));
      return need;
    });
    const out = scaleDurations(durs, floors, target);
    const actual = Math.round(out.reduce((a, b) => a + b, 0) * 10) / 10;
    commit(r => {
      r.shots.forEach((s, i) => { s.duration = out[i]; });
      r.meta = r.meta || {}; r.meta.manualDuration = actual;
    }, 0);
    if (stat) stat.textContent = actual > target + .05
      ? `ভিডিও এখন ${fmt(actual)} — ভয়েসের লাইন কাটা যাবে না বলে ${fmt(target)} করা যায়নি`
      : `✅ ভিডিওর দৈর্ঘ্য এখন ${fmt(actual)}`;
    if (window.csToast) csToast(`⏱️ ভিডিওর দৈর্ঘ্য ${fmt(actual)}`, true);
  };
  $('#eNarr').onchange = e => editShot(s => { s.narration = e.target.value; });

  $('#eCharAdd').onclick = () => editShot((s, r) => {
    const id = $('#eChar').value; if (!r.characters[id]) r.characters[id] = id;
    s.actors = s.actors || []; const spots = [.3, .7, .5, .15, .85, .4, .6];
    s.actors.push({ char: id, x: spots[s.actors.length % spots.length], gesture: 'auto' });
  });
  function addElement(id) {
    editShot(s => {
      const ex = clone(ELEMENTS[id].example); delete ex.anchor; ex.at = 0; ex.dur = +s.duration || App.proj.shots[idx()].duration;
      s.duration = App.proj.shots[idx()].duration;
      if (id === 'familytree') ex.dur = Math.min(8, ex.dur);
      s.elements = s.elements || []; s.elements.push(ex);
    });
  }
  $('#eElAdd').onclick = () => addElement($('#eEl').value);
  window.addElementToShot = (id, btn) => { addElement(id); btn.textContent = '✅ যোগ হয়েছে (শট ' + (idx() + 1) + ')'; setTimeout(() => btn.textContent = '➕ শটে যোগ করুন', 1600); };

  /* ---- panel ---- */
  function field(parent, tag, value, onchange, list) {
    const el = document.createElement(tag);
    if (list) fill(el, list);
    el.value = value; el.onchange = () => onchange(el.value); parent.appendChild(el); return el;
  }
  function row(parent, title, onDelete) {
    const d = document.createElement('div'); d.className = 'item'; const head = document.createElement('div'); head.className = 'item-head';
    const b = document.createElement('b'); b.textContent = title; const x = document.createElement('button'); x.textContent = '❌'; x.title = 'মুছুন'; x.onclick = onDelete; head.append(b, x); d.appendChild(head);
    const body = document.createElement('div'); body.className = 'item-body'; d.appendChild(body); parent.appendChild(d); return body;
  }
  const charLabel = a => { const id = a.char || a.character; const c = (App.raw.characters || {})[id]; const pre = typeof c === 'string' ? c : (c && c.preset) || id; return (CHAR_PRESETS[pre] || { label: id }).label; };
  function renderPanel(force) {
    const i = idx(); if (!force && i === Ed.shot) return; Ed.shot = i;
    $('#edShot').textContent = i < 0 ? '' : `শট ${i + 1}`;
    const s = i < 0 ? null : App.raw.shots[i], n = i < 0 ? null : App.proj.shots[i];
    $('#eActors').innerHTML = ''; $('#eEls').innerHTML = ''; if (!s) return;
    $('#eBg').value = n.bg; $('#eAmb').value = n.ambience || ''; $('#eMus').value = n.music || ''; $('#eSfx').value = (n.sfx && n.sfx[0] && n.sfx[0].type) || ''; $('#eType').value = n.shotType; $('#eTr').value = n.transition.type; $('#eDur').value = +n.duration.toFixed(1); $('#eNarr').value = n.narration;
    (s.actors || []).forEach((a, k) => {
      const body = row($('#eActors'), charLabel(a), () => editShot(x => { x.actors.splice(k, 1); }));
      const set = fn => editShot(x => fn(x.actors[k]));
      field(body, 'select', a.expression || 'neutral', v => set(t => { t.expression = v; }), EXPRESSIONS.map(e => [e, EXPR_DESC[e]]));
      field(body, 'select', a.gesture || 'auto', v => set(t => { t.gesture = v; delete t.gestures; }), [['auto', 'স্বয়ংক্রিয়']].concat(Object.entries(GESTURES).filter(([id]) => id !== 'talk').map(([id, g]) => [id, g.desc])));
      field(body, 'select', a.pose || '', v => set(t => { if (v) t.pose = v; else delete t.pose; }), [['', 'ভঙ্গি: স্বাভাবিক'], ['stand', 'দাঁড়ানো'], ['sit', 'বসা'], ['lie', 'শোয়া']]);
      field(body, 'select', a.bag || '', v => set(t => { if (v) t.bag = v; else delete t.bag; }), [['', 'ব্যাগ: স্বয়ংক্রিয়'], ['none', 'ব্যাগ নেই']].concat(Object.entries(BAG_LABELS)));
      field(body, 'select', a.action || '', v => set(t => { if (v) t.action = v; else delete t.action; }), [['', 'অ্যাকশন: নেই']].concat(typeof ACTIONS !== 'undefined' ? Object.entries(ACTIONS) : []));
      const first = (a.lines && a.lines[0]) || a.dialogue;
      const inp = field(body, 'input', first ? (typeof first === 'string' ? first : first.text || '') : '', v => set(t => { const rest = (t.lines || []).slice(1); delete t.dialogue; t.lines = v ? [{ text: v, start: .3 }].concat(rest) : rest; }));
      inp.placeholder = 'সংলাপ লিখুন…'; inp.className = 'full';
      const lb = document.createElement('label'); lb.className = 'chk'; const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!a.flip; c.onchange = () => set(t => { t.flip = c.checked; }); lb.append(c, ' উল্টো দিক'); body.appendChild(lb);
    });
    (s.elements || []).forEach((el, k) => {
      const def = ELEMENTS[el.type]; if (!def) return;
      const body = row($('#eEls'), def.label, () => editShot(x => { x.elements.splice(k, 1); }));
      const set = fn => editShot(x => fn(x.elements[k]));
      if ('sub' in el) { const t = field(body, 'input', el.sub || '', v => set(o => { o.sub = v; })); t.className = 'full'; t.placeholder = 'দ্বিতীয় লেখা'; }
      if ('text' in el || /signboard|blackboard|slate/.test(el.type)) { const t = field(body, 'input', el.text || '', v => set(o => { o.text = v; })); t.className = 'full'; t.placeholder = 'লেখা'; }
      if (def.prop) {
        const size = document.createElement('label'); size.textContent = 'আকার'; const r = document.createElement('input'); r.type = 'range'; r.min = .2; r.max = 2.5; r.step = .05; r.value = el.size || 1; r.onchange = () => set(o => { o.size = +r.value; }); size.appendChild(r); body.appendChild(size);
        const col = document.createElement('label'); col.textContent = 'রং'; const ci = document.createElement('input'); ci.type = 'color'; const dc = PROPS[el.type] && PROPS[el.type][5]; ci.value = /^#[0-9a-f]{6}$/i.test(el.color || dc) ? (el.color || dc) : '#888888'; ci.onchange = () => set(o => { o.color = ci.value; }); col.appendChild(ci); body.appendChild(col);
        [['flip', 'উল্টো দিক'], ['front', 'সামনে']].forEach(([key, label]) => { const l = document.createElement('label'); l.className = 'chk'; const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!el[key]; c.onchange = () => set(o => { o[key] = c.checked; }); l.append(c, ' ' + label); body.appendChild(l); });
        field(body, 'select', el.move ? (el.move.to[0] > (Array.isArray(el.pos) ? el.pos[0] : .5) ? 'r' : 'l') : '', v => set(o => { const p = Array.isArray(o.pos) ? o.pos : [.5, .95]; if (!v) delete o.move; else { o.pos = [v === 'r' ? .1 : .9, p[1]]; o.move = { to: [v === 'r' ? .9 : .1, p[1]], dur: o.dur || 4 }; o.flip = v === 'l'; } }), [['', 'স্থির'], ['r', 'ডানে চলবে ➡️'], ['l', '⬅️ বামে চলবে']]);
        if (RIDER_SEAT[el.type]) field(body, 'select', el.rider || '', v => editShot((x, r) => { const o = x.elements[k]; if (v) { o.rider = v; if (!r.characters[v]) r.characters[v] = v; } else delete o.rider; }), [['', 'চালক নেই']].concat(Object.entries(CHAR_PRESETS).map(([id, p]) => [id, p.label])));
      }
    });
  }

  /* ---- timeline thumbnails ---- */
  let queue = 0, thumbList = [];
  function drawThumb(i) {
    const e = thumbList[i]; if (!e || !App.proj.shots[i]) return;
    const full = drawThumb._full || (drawThumb._full = makeCanvas(640, 360));
    const g = full.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0);
    renderShot(g, App.proj, App.proj.shots[i], App.proj.shots[i].duration * .5, 1);
    e[1].getContext('2d').drawImage(full, 0, 0, 160, 90);
  }
  function buildTimeline() {
    const tl = $('#timeline'); if (!tl) { mark(); return; } tl.innerHTML = ''; const run = ++queue;
    thumbList = App.proj.shots.map((s, i) => {
      const b = document.createElement('button'); const c = makeCanvas(160, 90); const n = document.createElement('span'); n.textContent = i + 1; b.append(c, n); b.onclick = () => goShot(i); tl.appendChild(b); return [s, c];
    });
    let i = 0;
    const step = () => {
      if (run !== queue || i >= thumbList.length) return;
      if (document.hidden || App.playing || App.recording) { setTimeout(step, 400); return; }
      drawThumb(i++);
      setTimeout(step, 30);
    };
    step(); mark();
  }
  function mark() { const i = idx(); $$('#timeline button').forEach((b, k) => { const on = k === i; if (on !== b.classList.contains('on')) { b.classList.toggle('on', on); if (on) { const t = $('#timeline'); t.scrollLeft = b.offsetLeft - t.clientWidth / 2 + 80; } } }); }
  setInterval(() => { if (!App.proj || document.hidden) return; if (idx() !== Ed.shot) mark(); if (!App.playing && !App.recording && !$('#editor').contains(document.activeElement)) renderPanel(false); }, 300);
  window.onProjectLoaded = opts => {
    if (opts.fresh) { Ed.past = []; Ed.future = []; }
    Ed.shot = -1;
    /* প্রতিটা এডিটে পুরো টাইমলাইন+সব থাম্বনেইল আবার বানালে বড় প্রজেক্টে হ্যাং হয়:
       শট সংখ্যা বদলালেই কেবল পুরো বিল্ড, নইলে শুধু বর্তমান শটের থাম্বনেইল */
    if (opts.fresh || thumbList.length !== App.proj.shots.length) buildTimeline();
    else { drawThumb(Math.max(0, idx())); mark(); }
    renderPanel(true);
  };

  /* ---- drag on the preview ---- */
  function toScene(ev) {
    const r = canvas.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
    const s = App.proj.shots[idx()], k = clamp((App.T - s.start) / s.duration), cam = s.camera, z = lerp(cam.zoom[0], cam.zoom[1], easeInOut(k)), lim = (z - 1) * .5;
    const fx = cam.focus[0] * W, fy = cam.focus[1] * H, px = clamp(cam.pan[0] * k, -lim, lim) * W, py = clamp(cam.pan[1] * k, -lim, lim) * H;
    return [(x - fx - px) / z + fx, (y - fy - py) / z + fy];
  }
  function hit(x, y) {
    const s = App.proj.shots[idx()], u = App.T - s.start;
    for (let k = s.actors.length - 1; k >= 0; k--) {
      const st = actorState(App.proj, s, s.actors[k], u).st;
      if (Math.abs(x - st.x) < 62 * st.scale && y < st.y && y > st.y - 420 * st.scale) return { kind: 'actors', k, x: st.x, y: st.y };
    }
    const rawEls = shotRaw().elements || [];
    for (let k = rawEls.length - 1; k >= 0; k--) {
      const el = rawEls[k], def = ELEMENTS[el.type]; if (!def || !def.prop || el.move) continue;
      const [ex, ey] = elPos(el, def.defPos, {}), sz = +el.size || 1;
      if (Math.abs(x - ex) < def.w * sz / 2 && y < ey + 10 && y > ey - def.h * sz) return { kind: 'elements', k, x: ex, y: ey };
    }
    return null;
  }
  let drag = null, dragged = false;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', ev => {
    dragged = false; if (App.playing || App.recording || idx() < 0) return;
    const [x, y] = toScene(ev), h = hit(x, y); if (!h) return;
    drag = Object.assign(h, { dx: h.x - x, dy: h.y - y, sx: ev.clientX, sy: ev.clientY, shot: idx() }); canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('touchstart', ev => { if (drag) ev.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointermove', ev => {
    if (!drag) return; if (!dragged && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 5) return;
    dragged = true; const [x, y] = toScene(ev), nx = clamp((x + drag.dx) / W, 0, 1), ny = clamp((y + drag.dy) / H, 0, 1.3);
    const n = App.proj.shots[drag.shot][drag.kind][drag.k];
    drag.val = [+nx.toFixed(3), +ny.toFixed(3)];
    if (drag.kind === 'actors') { n.x = drag.val[0]; n.y = drag.val[1]; } else n.pos = drag.val;
    draw();
  });
  canvas.addEventListener('pointerup', () => {
    if (drag && drag.val) { const d = drag; commit(r => { const o = r.shots[d.shot][d.kind][d.k]; if (d.kind === 'actors') { o.x = d.val[0]; o.y = d.val[1]; delete o.walk; } else { o.pos = d.val; delete o.anchor; } }); }
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.onclick = () => { if (dragged) { dragged = false; return; } $('#bPlay').click(); };

  /* ---- project actions ---- */
  $('#bNew').onclick = () => { if (!App.raw) return; commit(r => { r.meta = { title: 'নতুন প্রজেক্ট', watermark: $('#wmText').value, aspect: ASPECT }; r.characters = {}; r.shots = [blank()]; }, 0); $$('#tabs button')[0].click(); };
  $('#fOpen').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#jsonBox').value = await f.text(); e.target.value = ''; loadFromBox(); if (!$('#jsonMsg').classList.contains('ok')) $$('#tabs button')[2].click(); };
  $('#bExport').onclick = () => saveFile('cartoon-project.json', new Blob([JSON.stringify(App.raw, null, 1)], { type: 'application/json' }));
  $('#bFull').onclick = () => { const s = canvas.parentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen().catch(() => { }); };
})();
