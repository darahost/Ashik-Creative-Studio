'use strict';
/* Cartoon Studio Bangla — মোবাইল সাইডবার (drawer) নেভিগেশন।
   হেডারের ☰ বাটনে বাম দিক থেকে খোলে; ওপরের ফাংশনগুলো তালিকায় থাকে।
   ডেস্কটপে (≥1024px) সাইডবার নেই, আগের লেআউটই থাকে। */
(function () {
  const $s = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const backdrop = document.createElement('div');
  backdrop.className = 'sb-backdrop'; backdrop.hidden = true;
  const drawer = document.createElement('aside');
  drawer.className = 'sb-drawer'; drawer.id = 'sidebar';
  drawer.setAttribute('aria-label', 'মেনু');
  drawer.innerHTML = `
    <div class="sb-head">
      <img class="sb-logo" src="logo.png" alt="" width="46" height="46">
      <div class="sb-brand"><b>Cartoon <span class="brand-blue">Studio</span> <span class="brand-y">Bangla</span></b><small>বাংলা কার্টুন ভিডিও এডিটর</small></div>
      <button type="button" class="sb-x" id="sbClose" aria-label="মেনু বন্ধ করুন">❌</button>
    </div>
    <div class="sb-user" id="sbUser"></div>
    <nav class="sb-nav" id="sbNav"></nav>`;
  document.body.append(backdrop, drawer);

  const nav = drawer.querySelector('#sbNav');
  const userBox = drawer.querySelector('#sbUser');

  function f3Open() { const r = document.getElementById('f3d'); return r && !r.hidden; }
  function closeF3() {
    if (!f3Open()) return;
    const b = [...document.querySelectorAll('#f3d .f3head button')].find(x => x.textContent.includes('বন্ধ'));
    if (b) b.click();
  }
  function goTab(name) {
    closeF3();
    const b = document.querySelector('#tabs button[data-tab="' + name + '"]');
    if (b) b.click();
    else {
      /* উপরে লাইব্রেরি বাটন নেই — সাইডবার থেকে সরাসরি লাইব্রেরি ট্যাব চালু হয় */
      document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('on'));
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + name));
      if (name === 'library' && typeof initLibrary === 'function') initLibrary();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function scrollToEl(sel) {
    goTab('studio');
    setTimeout(() => { const el = $s(sel); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
  }
  function clickId(id) { const b = document.getElementById(id); if (b) b.click(); }

  const ITEMS = [
    { icon: '🎬', label: 'স্টুডিও', tab: 'studio', fn: () => goTab('studio') },
    { icon: '🧩', label: 'লাইব্রেরি', tab: 'library', fn: () => goTab('library') },
    { icon: '✍️', label: 'লেখা → JSON', tab: 'script', fn: () => goTab('script') },
    { icon: '📘', label: 'গাইড', tab: 'guide', fn: () => goTab('guide') },
    { icon: '👑', label: 'অ্যাডমিন প্যানেল', fn: () => { location.href = 'admin.html'; } },
    { icon: '🎬', label: 'ফ্ল্যাট+3D', tab: 'f3d', fn: () => { if (!f3Open()) clickId(document.getElementById('f3open') ? 'f3open' : 'f3stub'); } },
    { sep: 'প্রজেক্ট' },
    { icon: '➕', label: 'নতুন প্রজেক্ট', fn: () => { closeF3(); goTab('studio'); clickId('bNew'); } },
    { icon: '📂', label: 'প্রজেক্ট খোলা', fn: () => { closeF3(); const f = document.getElementById('fOpen'); if (f) f.click(); } },
    { icon: '📥', label: 'প্রজেক্ট সেভ', fn: () => { closeF3(); clickId('bExport'); } },
    { icon: '📤', label: 'Export (রেন্ডার)', fn: () => { closeF3(); clickId('bExportTop'); } },
    { sep: 'আরও' },
    { icon: '🖼️', label: 'থাম্বনেইল', fn: () => { closeF3(); scrollToEl('#thumbPanel'); clickId('bThumb'); } },
    { icon: '💬', label: 'SRT সাবটাইটেল', fn: () => { closeF3(); clickId('bSrt'); } },
    { icon: '🎬', label: 'আমার ভিডিও (হিস্টোরি)', fn: () => { closeF3(); scrollToEl('#historyPanel'); } },
    { icon: '🌓', label: 'ডার্ক / লাইট', fn: () => clickId('bTheme'), keep: true },
    { icon: '🔗', label: 'শেয়ার', fn: () => clickId('bShare') },
    { icon: '📲', label: 'হোম স্ক্রিনে যোগ করুন', fn: () => clickId('bInstall') },
    { icon: '💬', label: 'WhatsApp সাপোর্ট', fn: () => { location.href = 'https://wa.me/8801303216921?text=আসসালামু%20আলাইকুম,%20Cartoon%20Studio%20Bangla%20নিয়ে%20সাহায্য%20দরকার'; } },
    { icon: '✉️', label: 'ইমেইল সাপোর্ট', fn: () => { location.href = 'mailto:cartoonstudiobangla@yahoo.com?subject=Cartoon%20Studio%20Bangla%20%E0%A6%B8%E0%A6%BE%E0%A6%AA%E0%A7%8B%E0%A6%B0%E0%A7%8D%E0%A6%9F'; } },
  ];

  const itemBtns = [];
  ITEMS.forEach(it => {
    if (it.sep) {
      const d = document.createElement('div');
      d.className = 'sb-sep'; d.textContent = it.sep;
      nav.appendChild(d); return;
    }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sb-item';
    if (it.tab) b.dataset.tab = it.tab;
    b.innerHTML = '<span class="sb-ic">' + it.icon + '</span><span>' + esc(it.label) + '</span>';
    b.onclick = () => { it.fn(); if (!it.keep) close(); else refresh(); };
    nav.appendChild(b); itemBtns.push(b);
  });

  function renderUser() {
    const s = window.CSAuth && CSAuth.session ? CSAuth.session() : null;
    if (s && s.user) {
      const meta = s.user.user_metadata || {};
      const name = meta.full_name || meta.name || s.user.email || '';
      const pic = meta.avatar_url || meta.picture || '';
      userBox.innerHTML =
        (pic ? '<img class="sb-pic" alt="" src="' + esc(pic) + '">' : '<span class="sb-pic sb-pic-emoji">👤</span>') +
        '<div class="sb-user-tx"><b>' + esc(name) + '</b><small>' + esc(s.user.email || '') + '</small></div>' +
        '<button type="button" class="sb-logout" id="sbLogout">🚪 লগআউট</button>';
      userBox.querySelector('#sbLogout').onclick = () => { if (window.CSAuth) CSAuth.logout(); close(); };
    } else {
      userBox.innerHTML = '<button type="button" class="sb-login" id="sbLogin">🔐 Gmail দিয়ে লগইন</button>';
      userBox.querySelector('#sbLogin').onclick = () => { if (window.CSAuth) CSAuth.login(); close(); };
    }
  }

  function refresh() {
    renderUser();
    let cur = 'studio';
    if (f3Open()) cur = 'f3d';
    else { const on = document.querySelector('#tabs button.on'); if (on) cur = on.dataset.tab; }
    itemBtns.forEach(b => b.classList.toggle('on', b.dataset.tab === cur));
  }

  let isOpen = false;
  function open() {
    refresh();
    isOpen = true;
    backdrop.hidden = false;
    requestAnimationFrame(() => { backdrop.classList.add('show'); drawer.classList.add('show'); });
    document.body.classList.add('sb-lock');
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('show'); drawer.classList.remove('show');
    document.body.classList.remove('sb-lock');
    setTimeout(() => { if (!isOpen) backdrop.hidden = true; }, 300);
  }
  window.csSidebar = { open, close };

  backdrop.addEventListener('click', close);
  drawer.querySelector('#sbClose').onclick = close;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  /* সোয়াইপে বন্ধ (বাম দিকে টান) */
  let tx = null;
  drawer.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  drawer.addEventListener('touchend', e => {
    if (tx != null && e.changedTouches[0].clientX - tx < -55) close();
    tx = null;
  }, { passive: true });

  /* হেডারের ☰ বাটন (index.html-এ আছে) */
  const burger = document.getElementById('bMenu');
  if (burger) burger.onclick = open;

  /* ফ্ল্যাট+3D খুললে তার হেডারেও ☰ বসানো */
  const f3timer = setInterval(() => {
    const head = document.querySelector('#f3d .f3head');
    if (!head) return;
    if (!head.querySelector('.sb-burger')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sb-burger'; b.textContent = '☰';
      b.setAttribute('aria-label', 'মেনু খুলুন');
      b.onclick = open;
      head.insertBefore(b, head.firstChild);
    }
    clearInterval(f3timer);
  }, 600);

  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', refresh));

})();
