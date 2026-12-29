'use strict';
/* Cartoon Studio Bangla — ডেস্কটপ (≥1024px) CapCut-ধাঁচের এডিটর লেআউট।
   বামে টুল প্যানেল (লাইব্রেরি গ্রিড), মাঝে Monitor, ডানে প্রপার্টিজ,
   নিচে পুরো চওড়া টাইমলাইন। মোবাইলে আগের লেআউটই থাকে — প্যানেলগুলো
   জায়গা বদলে আবার ফিরিয়ে দেওয়া হয়, কোনো ফাংশন বদলায় না। */
(function () {
  const mq = window.matchMedia('(min-width:1024px)');
  const $d = s => document.querySelector(s);
  const moved = []; // {el, parent, next}
  function move(el, to) {
    if (!el || !to || el.parentElement === to) return;
    moved.push({ el, parent: el.parentElement, next: el.nextSibling });
    to.appendChild(el);
  }
  function restoreAll() {
    while (moved.length) {
      const m = moved.pop();
      if (m.next && m.next.parentElement === m.parent) m.parent.insertBefore(m.el, m.next);
      else m.parent.appendChild(m.el);
    }
  }

  /* ---------- টপ বার: মাঝে প্রজেক্ট টাইটেল + অটোসেভ ---------- */
  const head = $d('header.top');
  const center = document.createElement('div');
  center.className = 'desk-center';
  center.innerHTML = '<b id="deskTitle">প্রজেক্ট</b><span id="deskSave">✅ অটোসেভ চালু</span>';
  if (head) head.insertBefore(center, head.querySelector('.top-actions'));
  setInterval(() => {
    const t = document.getElementById('deskTitle');
    if (t && window.__App && __App.proj) t.textContent = __App.proj.meta.title || 'প্রজেক্ট';
    const s = document.getElementById('deskSave'), ss = document.getElementById('saveState');
    if (s && ss) s.textContent = '✅ ' + ss.textContent.replace(/^💾\s*/, '');
  }, 1200);

  /* ---------- হোম: বাম/ডান প্যানেল ---------- */
  const grid = $d('.studio-grid');
  const left = document.createElement('div');
  left.className = 'desk-left'; left.id = 'deskLeft';
  left.innerHTML = '<div class="desk-tools" id="deskTools"></div><div class="desk-left-body" id="deskLeftBody"></div>';
  const right = document.createElement('div');
  right.className = 'desk-right'; right.id = 'deskRight';
  right.innerHTML = '<div class="desk-props" id="deskProps"></div><div class="desk-right-body" id="deskRightBody"></div>';
  if (grid) grid.append(left, right);

  const panes = {};
  ['visual', 'audio', 'speed', 'anim', 'adjust'].forEach(k => {
    const p = document.createElement('div');
    p.className = 'desk-pane'; p.dataset.pane = k;
    right.querySelector('#deskRightBody').appendChild(p);
    panes[k] = p;
  });
  panes.speed.innerHTML = '<div class="panel"><h3>⏩ প্রিভিউ গতি</h3><div class="btns tight">' +
    [0.5, 1, 1.5, 2].map(v => '<button type="button" data-rate="' + v + '">' + v + '×</button>').join('') +
    '</div><p class="hint">শটের সময় বদলাতে ভিজ্যুয়াল ট্যাবের শট এডিটরে duration বদলান।</p></div>';
  panes.speed.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => {
    const r = document.getElementById('rate');
    if (r) { r.value = b.dataset.rate; r.dispatchEvent(new Event('change')); }
  });
  panes.anim.innerHTML = '<div class="panel"><h3>✨ অ্যানিমেশন / অ্যাকশন</h3>' +
    '<p class="hint">চরিত্রের এক্সপ্রেশন, জেসচার, অ্যাকশন আর শটের ট্রানজিশন শট এডিটরেই আছে।</p>' +
    '<div class="btns"><button type="button" id="deskGoEditor">🛠️ শট এডিটরে যান</button></div></div>';

  function showPane(k) {
    Object.entries(panes).forEach(([key, p]) => p.classList.toggle('on', key === k));
    right.querySelectorAll('.desk-prop').forEach(b => b.classList.toggle('on', b.dataset.pane === k));
  }
  /* দুই রেলেই একই SVG আইকন ধাঁচ (ইমোজি নয়) */
  const svg = p => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const PROP_IC = {
    visual: svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/>'),
    audio: svg('<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>'),
    speed: svg('<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M3 18h18"/>'),
    anim: svg('<path d="m12 3 1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>'),
    adjust: svg('<path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>')
  };
  [['visual', 'ভিজ্যুয়াল'], ['audio', 'অডিও'], ['speed', 'স্পিড'], ['anim', 'অ্যানিমেশন'], ['adjust', 'অ্যাডজাস্ট']].forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'desk-prop'; b.dataset.pane = k;
    b.innerHTML = '<span class="desk-prop-ic">' + PROP_IC[k] + '</span><span class="desk-prop-label">' + label + '</span>';
    b.onclick = () => showPane(k);
    right.querySelector('#deskProps').appendChild(b);
  });
  showPane('visual');
  /* টাইমলাইন টুলবারে undo/redo (ডেস্কটপে হেডার থেকে সরানো) */
  const tlHead = document.querySelector('.tl-head');
  if (tlHead && !tlHead.querySelector('.desk-undo')) {
    [['↩️','bUndo','আগের অবস্থা (Ctrl+Z)'],['↪️','bRedo','আবার করুন (Ctrl+Y)']].forEach(([t,id,title]) => {
      const b = document.createElement('button');
      b.type='button'; b.className='desk-undo'; b.textContent=t; b.title=title;
      b.onclick=()=>{const o=document.getElementById(id); if(o)o.click();};
      tlHead.insertBefore(b, tlHead.querySelector('.tl-zoom'));
    });
  }
  /* অ্যাডজাস্ট প্যানে শেয়ার/ইনস্টল */
  const extra = document.createElement('div');
  extra.className='panel';
  extra.innerHTML='<h3>🔗 শেয়ার ও অ্যাপ</h3><div class="btns"><button type="button" id="deskSaveProj">📥 প্রজেক্ট সেভ</button><button type="button" id="deskShare">🔗 শেয়ার</button><button type="button" id="deskInstall">📲 অ্যাপ ইনস্টল / আপডেট</button></div>';
  panes.adjust.appendChild(extra);
  extra.querySelector('#deskSaveProj').onclick=()=>{const o=document.getElementById('bExport'); if(o)o.click();};
  extra.querySelector('#deskShare').onclick=()=>{const o=document.getElementById('bShare'); if(o)o.click();};
  extra.querySelector('#deskInstall').onclick=()=>{const o=document.getElementById('bInstall'); if(o)o.click();};
  /* স্পিড প্যান: শটের সময় সরাসরি বদল */
  const spd = document.createElement('div');
  spd.className = 'panel';
  spd.innerHTML = '<h3>🎞️ এই শটের সময়</h3><div class="btns tight">' +
    '<button type="button" data-dur="0.5">½× দ্রুত</button><button type="button" data-dur="-0.5">−0.5s</button>' +
    '<button type="button" data-dur="0.5">+0.5s</button><button type="button" data-dur="2">2× ধীর</button></div>' +
    '<p class="hint" id="deskDurNow"></p>';
  panes.speed.appendChild(spd);
  spd.querySelectorAll('[data-dur]').forEach(b => b.onclick = () => {
    const d = document.getElementById('eDur'); if (!d) return;
    const v = +b.dataset.dur;
    d.value = Math.max(0.5, v === 0.5 && b.textContent.includes('½') ? (+d.value || 5) / 2
      : v === 2 ? (+d.value || 5) * 2 : (+d.value || 5) + v).toFixed(1);
    d.dispatchEvent(new Event('change')); syncDur();
  });
  function syncDur() {
    const d = document.getElementById('eDur'), n = spd.querySelector('#deskDurNow');
    if (d && n) n.textContent = 'এখনকার শট: ' + (+d.value || 0).toFixed(1) + ' সেকেন্ড';
  }
  setInterval(syncDur, 900);
  /* অ্যানিমেশন প্যান: ট্রানজিশন সরাসরি বাছাই */
  const trPanel = document.createElement('div');
  trPanel.className = 'panel';
  trPanel.innerHTML = '<h3>🔀 শটের ট্রানজিশন</h3><div class="btns tight" id="deskTrBtns"></div>' +
    '<p class="hint">বাছলে এই শট থেকে পরের শটে যাওয়ার ধরন বদলাবে।</p>';
  panes.anim.appendChild(trPanel);
  (function fillTr() {
    const sel = document.getElementById('eTr'), box = trPanel.querySelector('#deskTrBtns');
    if (!sel || !sel.options.length) { setTimeout(fillTr, 700); return; }
    box.innerHTML = '';
    [...sel.options].forEach(o => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = o.textContent; b.dataset.tr = o.value;
      b.onclick = () => { sel.value = o.value; sel.dispatchEvent(new Event('change')); markTr(); };
      box.appendChild(b);
    });
    markTr();
  })();
  function markTr() {
    const sel = document.getElementById('eTr');
    trPanel.querySelectorAll('[data-tr]').forEach(b => b.classList.toggle('on', !!sel && b.dataset.tr === sel.value));
  }
  setInterval(markTr, 1200);
  const goEd = panes.anim.querySelector('#deskGoEditor');
  if (goEd) goEd.onclick = () => { showPane('visual'); const e = document.getElementById('editor'); if (e) e.scrollIntoView({ behavior: 'smooth' }); };

  function libCat(cat) {
    const b = document.querySelector('#libNav button[data-lib="' + cat + '"]');
    if (b) b.click();
    const lb = left.querySelector('#deskLeftBody');
    if (lb) { lb.scrollTop = 0; requestAnimationFrame(() => { lb.scrollTop = 0; });
      setTimeout(() => { lb.scrollTop = 0; }, 120); }
  }

  /* SVG আইকন — সব ডিভাইসে চলবে, ভাঙা বাক্স (□) নয় */
  const IC = {
    media: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 15-4.5-4.5L6 21"/>'),
    scene: svg('<path d="m3 20 6-9 4 5 3-4 5 8Z"/><circle cx="17.5" cy="6.5" r="2"/>'),
    audio: svg('<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>'),
    text: svg('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
    star: svg('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8Z"/>'),
    bg: svg('<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="16" cy="10" r="1.2" fill="currentColor"/><path d="M12 21c4 0 2-4 5-4"/>'),
    props: svg('<path d="M12 3 4 7v10l8 4 8-4V7Z"/><path d="m4 7 8 4 8-4M12 11v10"/>'),
    trans: svg('<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>'),
    fx: svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>')
  };
  const TOOLS = [
    [IC.media, 'মিডিয়া', () => libCat('chars')],
    [IC.audio, 'অডিও', () => showPane('audio')],
    [IC.text, 'টেক্সট', () => { showPane('visual'); const i = document.getElementById('eNarr') || document.querySelector('#eActors input.full'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }],
    [IC.star, 'এলিমেন্ট', () => libCat('els')],
    [IC.bg, 'ব্যাকগ্রাউন্ড', () => libCat('bgs')],
    [IC.props, 'প্রপস', () => { libCat('els'); setTimeout(() => { const c = document.querySelector('#elCats button[data-cat="all"]'); if (c) c.click(); }, 60); }],
    [IC.trans, 'ট্রানজিশন', () => { showPane('anim'); }],
    [IC.fx, 'এফেক্ট', () => showPane('adjust')],
  ];
  TOOLS.forEach(([icon, label, fn], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'desk-tool' + (i === 0 ? ' on' : '');
    b.innerHTML = '<span class="desk-tool-ic">' + icon + '</span><span class="desk-tool-label">' + label + '</span>';
    b.onclick = () => {
      left.querySelectorAll('.desk-tool').forEach(x => x.classList.toggle('on', x === b));
      fn();
    };
    left.querySelector('#deskTools').appendChild(b);
  });

  let applied = false;
  function applyHome() {
    if (applied || !grid) return;
    applied = true;
    const lb = left.querySelector('#deskLeftBody');
    move(document.getElementById('libNav'), lb);
    move(document.querySelector('.libbar'), lb);
    document.querySelectorAll('#tab-library .lib').forEach(el => move(el, lb));
    move(document.getElementById('editor'), panes.visual);
    move(document.getElementById('charEdit'), panes.visual);
    move(document.getElementById('shotListPanel'), panes.visual);
    move(document.getElementById('audioPanel'), panes.audio);
    move(document.getElementById('toolRow'), panes.adjust);
    move(document.getElementById('bRenderBig'), panes.adjust);
    move(document.getElementById('renderEst'), panes.adjust);
    const rowTools = document.querySelector('.col-main .row-tools');
    move(rowTools, panes.adjust);
    move(document.getElementById('thumbPanel'), panes.adjust);
    move(document.getElementById('renderPanel'), panes.adjust);
    move(document.getElementById('historyPanel'), panes.adjust);
    /* Kapwing ধাঁচে টাইমলাইন টুলবার: প্লে/সময়/স্পিড টাইমলাইনের মাথায় */
    const th = document.querySelector('.tl-head');
    if (th) {
      const zoom = th.querySelector('.tl-zoom');
      ['bRestart', 'bPlay', 'timeLbl', 'rate'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { moved.push({ el, parent: el.parentElement, next: el.nextSibling }); th.insertBefore(el, zoom); }
      });
    }
    libCat('chars'); /* লাইব্রেরি কার্ড আঁকা শুরু হোক */
  }

  /* উপরে লাইব্রেরি বাটন নেই (Dark) — ডেস্কটপে লাইব্রেরি বাম প্যানেলেই থাকে। */

  /* ---------- ফ্ল্যাট+3D ডেস্কটপ ---------- */
  let f3applied = false;
  function applyF3() {
    const root = document.getElementById('f3d');
    if (!root || f3applied || !mq.matches) return;
    const studio = root.querySelector('.f3sec');
    if (!studio) return;
    f3applied = true;
    root.classList.add('f3-desk');
    const fl = document.createElement('div'); fl.className = 'desk-left f3-left';
    fl.innerHTML = '<div class="desk-tools"></div><div class="desk-left-body"></div>';
    const fr = document.createElement('div'); fr.className = 'desk-right f3-right';
    fr.innerHTML = '<div class="desk-props"></div><div class="desk-right-body"></div>';
    studio.append(fl, fr);
    const libPanel = [...root.querySelectorAll('.card')].find(c => c.querySelector('.libnav, .lib-nav') || /লাইব্রেরি/.test(c.querySelector('h3') ? c.querySelector('h3').textContent : ''));
    move(libPanel, fl.querySelector('.desk-left-body'));
    const rp = {};
    ['visual', 'audio', 'adjust'].forEach(k => {
      const p = document.createElement('div'); p.className = 'desk-pane'; p.dataset.pane = k;
      fr.querySelector('.desk-right-body').appendChild(p); rp[k] = p;
    });
    const show = k => {
      Object.entries(rp).forEach(([key, p]) => p.classList.toggle('on', key === k));
      fr.querySelectorAll('.desk-prop').forEach(b => b.classList.toggle('on', b.dataset.pane === k));
    };
    [['visual', 'ভিজ্যুয়াল'], ['audio', 'অডিও'], ['adjust', 'অ্যাডজাস্ট']].forEach(([k, label]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'desk-prop'; b.dataset.pane = k;
      b.innerHTML = '<span class="desk-prop-ic">' + PROP_IC[k] + '</span><span class="desk-prop-label">' + label + '</span>';
      b.onclick = () => show(k);
      fr.querySelector('.desk-props').appendChild(b);
    });
    show('visual');
    move(root.querySelector('.edit-panel'), rp.visual);
    const cards = [...studio.querySelectorAll(':scope > .card')];
    cards.forEach(c => {
      const h = c.querySelector('h3') ? c.querySelector('h3').textContent : '';
      if (/অডিও/.test(h)) move(c, rp.audio);
      else move(c, rp.adjust);
    });
    move(studio.querySelector('.tool-row'), rp.adjust);
    move(studio.querySelector('.render-big'), rp.adjust);
    move(studio.querySelector('.render-est'), rp.adjust);
    [[IC.media, 'মিডিয়া'], [IC.scene, 'দৃশ্য'], [IC.props, 'প্রপস'], [IC.audio, 'অডিও'], [IC.text, 'টেক্সট'], [IC.fx, 'এফেক্ট']].forEach(([icon, label], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'desk-tool' + (i === 0 ? ' on' : '');
      b.innerHTML = '<span class="desk-tool-ic">' + icon + '</span><span class="desk-tool-label">' + label + '</span>';
      b.onclick = () => {
        fl.querySelectorAll('.desk-tool').forEach(x => x.classList.toggle('on', x === b));
        const F = window.Flat3D;
        if (label === 'অডিও') { if (F && F.showTab) F.showTab('studio'); show('audio'); }
        else if (label === 'এফেক্ট') { if (F && F.showTab) F.showTab('studio'); show('adjust'); }
        else if (label === 'টেক্সট') {
          if (F && F.showTab) F.showTab('studio');
          show('visual');
          const li = root.querySelector('.edit-panel .line-input');
          if (li) { li.scrollIntoView({ block: 'nearest' }); li.focus(); }
        } else {
          /* মিডিয়া=চরিত্র, দৃশ্য, প্রপস=অবজেক্ট — লাইব্রেরি সত্যিই বদলাবে।
             (আগে টেক্সট খুঁজতে গিয়ে নিজের বাটনটাই পেয়ে নিজেকে ক্লিক করত) */
          const cat = { 'মিডিয়া': 'chars', 'দৃশ্য': 'scenes', 'প্রপস': 'props' }[label];
          if (F && F.showTab) F.showTab('library');
          if (F && F.lib) F.lib(cat);
          else {
            const btn = [...fl.querySelectorAll('.lib-tabs button')].find(x => x.dataset.cat === cat || x.dataset.lib === cat);
            if (btn) btn.click();
          }
          const lb = fl.querySelector('.desk-left-body');
          if (lb) { lb.scrollTop = 0;
            requestAnimationFrame(() => { lb.scrollTop = 0; });
            setTimeout(() => { lb.scrollTop = 0; }, 150); }
        }
      };
      fl.querySelector('.desk-tools').appendChild(b);
    });
    /* প্যানেল সরানোর পর সক্রিয় হেডার ট্যাব আবার প্রয়োগ — লাইব্রেরি/স্টুডিও
       ট্যাব যেন খালি সেকশনে আটকে না থাকে */
    root.querySelectorAll('.f3tabs button').forEach(b => b.addEventListener('click', () => {
      const lb = fl.querySelector('.desk-left-body');
      if (lb) { lb.scrollTop = 0; setTimeout(() => { lb.scrollTop = 0; }, 150); }
    }));
    const active = root.querySelector('.f3tabs button.on');
    if (active && window.Flat3D && Flat3D.showTab) Flat3D.showTab(active.dataset.tab || 'studio');
  }
  window.__deskApplyF3 = applyF3;
  setInterval(() => { if (mq.matches) applyF3(); }, 800);

  /* ফাইল বাছার বাটন বাংলায় (ইংরেজি "Choose File" নয়) */
  function filePicks() {
    document.querySelectorAll('label.drop').forEach(l => {
      if (l.querySelector('.file-pick')) return;
      const s = document.createElement('span');
      s.className = 'file-pick'; s.textContent = '📁 ফাইল বাছুন';
      const inp = l.querySelector('input[type=file]');
      if (inp) l.insertBefore(s, inp); else l.appendChild(s);
    });
  }
  filePicks(); setInterval(filePicks, 2000);

  function sync() {
    if (mq.matches) applyHome();
    else if (applied || f3applied) {
      restoreAll();
      applied = false; f3applied = false;
      const root = document.getElementById('f3d');
      if (root) root.classList.remove('f3-desk');
      document.querySelectorAll('.f3-left,.f3-right').forEach(e => e.remove());
      const f3root = document.getElementById('f3d');
      const f3active = f3root && f3root.querySelector('.f3tabs button.on');
      if (f3active && window.Flat3D && Flat3D.showTab) Flat3D.showTab(f3active.dataset.tab || 'studio');
    }
  }
  if (mq.addEventListener) mq.addEventListener('change', sync);
  sync();
})();
