(() => {
  const view = $id('view'), status = $id('status'), nav = $id('nav');
  const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, className, onclick });
  const say = t => status.textContent = t;
  const check = ({ error }) => { if (error) { say('হয়নি: ' + error.message); return false; } say('সেভ হয়েছে'); return true; };
  const field = (label, props) => { const i = el(props.rows ? 'textarea' : 'input', props); return [el('label', {}, label, i), i]; };

  async function payments() {
    const { data, error } = await SB.from('payments').select('*, profiles(full_name,email,phone)').order('status', { ascending: false }).order('id', { ascending: false }).limit(200);
    if (error) return say(error.message);
    const order = { pending: 0, approved: 1, rejected: 2 };
    data.sort((a, b) => order[a.status] - order[b.status] || b.id - a.id);
    const ST = { pending: 'অপেক্ষমাণ', approved: 'অনুমোদিত', rejected: 'বাতিল' };
    const review = async (p, ok) => {
      if (!confirm(ok ? `TrxID ${p.trx_id} এর ৳${p.amount} আপনার ${p.method === 'bkash' ? 'বিকাশ' : 'নগদ'}-এ এসেছে, নিশ্চিত?` : 'পেমেন্টটি বাতিল করবেন?')) return;
      if (check(await SB.rpc('review_payment', { p_id: p.id, p_approve: ok }))) payments();
    };
    view.replaceChildren(...(data.length ? data.map(p => el('div', { className: 'pay ' + p.status },
      el('b', { textContent: `৳${p.amount} · ${p.method === 'bkash' ? 'বিকাশ' : 'নগদ'} · ${p.plan_name} · ${ST[p.status]}` }),
      el('span', { textContent: `TrxID ${p.trx_id} · পাঠিয়েছেন ${p.sender}` }),
      el('span', { textContent: `${p.profiles?.full_name || ''} · ${p.profiles?.email || ''} · ${bdDate(p.created_at)}` }),
      p.status === 'pending' ? el('div', { className: 'acts' }, button('অনুমোদন', () => review(p, true), 'primary'), button('বাতিল', () => review(p, false), 'danger')) : null))
      : [el('p', { textContent: 'এখনো কোনো পেমেন্ট আসেনি।' })]));
  }
  async function users() {
    const { data, error } = await SB.from('profiles').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) return say(error.message);
    const gift = async (u, days) => { if (!confirm(days ? `${u.full_name}-কে ${days} দিন দেবেন?` : `${u.full_name}-এর সাবস্ক্রিপশন বন্ধ করবেন?`)) return; if (check(await SB.rpc('admin_set_sub', { p_user: u.id, p_days: days }))) users(); };
    view.replaceChildren(el('p', { className: 'hint', textContent: `মোট ${data.length} জন` }), ...data.map(u => {
      const on = u.sub_until && new Date(u.sub_until) > new Date();
      return el('div', { className: 'pay ' + (on ? 'approved' : '') }, el('b', { textContent: `${u.full_name || '(নাম নেই)'}${u.role === 'admin' ? ' · এডমিন' : ''}` }),
        el('span', { textContent: `${u.email} · ${u.phone}` }), el('span', { textContent: u.role === 'admin' ? 'সাবস্ক্রিপশন লাগে না' : on ? `${u.plan_name}, ${bdDate(u.sub_until)} পর্যন্ত` : 'সাবস্ক্রিপশন নেই' }),
        u.role === 'admin' ? null : el('div', { className: 'acts' }, button('+৩০ দিন', () => gift(u, 30)), on ? button('বন্ধ করুন', () => gift(u, 0), 'danger') : null));
    }));
  }
  async function plans() {
    const { data, error } = await SB.from('plans').select('*').order('sort');
    if (error) return say(error.message);
    const row = p => {
      const name = el('input', { value: p.name || '', placeholder: 'প্ল্যানের নাম', ariaLabel: 'নাম' }), price = el('input', { type: 'number', value: p.price || '', placeholder: 'দাম ৳', ariaLabel: 'দাম' }),
        days = el('input', { type: 'number', value: p.days || '', placeholder: 'দিন', ariaLabel: 'দিন' }), act = el('input', { type: 'checkbox', checked: p.active !== false });
      const save = button(p.id ? 'সেভ' : 'যোগ করুন', async () => {
        const row = { name: name.value.trim(), price: +price.value, days: +days.value, active: act.checked };
        if (!row.name || !row.price || !row.days) return say('নাম, দাম ও দিন দিন');
        if (check(await (p.id ? SB.from('plans').update(row).eq('id', p.id) : SB.from('plans').insert({ ...row, sort: data.length + 1 })))) plans();
      }, 'primary');
      return el('div', { className: 'row' }, name, price, days, el('label', { className: 'chk' }, act, 'চালু'), save);
    };
    view.replaceChildren(...data.map(row), el('h3', { textContent: 'নতুন প্ল্যান' }), row({}));
  }
  async function settings() {
    const { data, error } = await SB.from('settings').select('*').single();
    if (error) return say(error.message);
    const [a, bkash] = field('বিকাশ পার্সোনাল নম্বর', { value: data.bkash, type: 'tel' }), [b, nagad] = field('নগদ পার্সোনাল নম্বর', { value: data.nagad, type: 'tel' }),
      [c, note] = field('পেমেন্টের সময় দেখানোর নির্দেশনা', { value: data.note, rows: 3 }), [d, contact] = field('যোগাযোগ (ফোন/ফেসবুক)', { value: data.contact });
    const gate = el('input', { type: 'checkbox', checked: data.gate_render });
    view.replaceChildren(el('div', { className: 'panel acc-form' }, a, b, c, d, el('label', { className: 'chk' }, gate, 'ভিডিও রেন্ডার শুধু সাবস্ক্রাইবারদের জন্য'),
      button('সেভ করুন', async () => check(await SB.from('settings').update({ bkash: bkash.value.trim(), nagad: nagad.value.trim(), note: note.value.trim(), contact: contact.value.trim(), gate_render: gate.checked }).eq('id', 1)), 'primary')));
  }

  async function themes() {
    const { data, error } = await SB.from('settings').select('theme_css').single();
    if (error) return say(error.message);
    const css = el('textarea', { rows: 14, value: data.theme_css || '', spellcheck: false, placeholder: '/* থিমের CSS */' });
    const file = el('input', { type: 'file', accept: '.css,text/css' });
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return;
      if (!/\.css$/i.test(f.name)) return say('শুধু .css ফাইল দিন');
      if (f.size > 90000) return say('ফাইল ৯০ KB-এর বেশি');
      css.value = await f.text(); say('ফাইল পড়া হয়েছে, "সাইটে চালু করুন" চাপুন');
    };
    const COLORS = [['--bg', 'পেছনের রং', '#0b2123'], ['--panel', 'বক্সের রং', '#112f32'], ['--acc', 'প্রধান বাটন', '#ffb524'], ['--hot', 'দ্বিতীয় রং', '#ef4e5e'], ['--tx', 'লেখার রং', '#f7f2e4']];
    const pickers = COLORS.map(([v, label, def]) => { const found = css.value.match(new RegExp(v + ':\\s*(#[0-9a-fA-F]{6})')); return [v, label, el('input', { type: 'color', value: found ? found[1] : def })]; });
    const useColors = () => {
      const picked = pickers.filter(p => p[2].dataset.changed);
      if (!picked.length) return say('আগে অন্তত একটি রং পাল্টান');
      const block = '/*colors*/:root{' + picked.map(([v, , i]) => v + ':' + i.value).join(';') + '}/*end*/';
      const rest = css.value.replace(/\/\*colors\*\/[\s\S]*?\/\*end\*\/\n?/, '');
      css.value = (rest.trim() ? rest.trimEnd() + '\n' : '') + block; say('রং বসেছে, "সাইটে চালু করুন" চাপুন');
    };
    pickers.forEach(p => p[2].oninput = () => p[2].dataset.changed = '1');
    const save = async text => check(await SB.from('settings').update({ theme_css: text }).eq('id', 1));
    const download = async () => {
      const text = await (await fetch('style.css')).text();
      const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/css' })), download: 'theme.css' }); document.body.append(a); a.click(); a.remove();
    };
    /* থিম গ্যালারি: সাইটের সাথে থাকা থিম + আপলোড করে রাখা থিম */
    let built = [];
    try { built = await (await fetch('themes/list.json')).json(); built = await Promise.all(built.map(async t => ({ name: t.name, img: `themes/${t.file}.jpg`, css: await (await fetch(`themes/${t.file}.css`)).text() }))); } catch (e) { say('থিম তালিকা আনা যায়নি'); }
    const saved = await SB.from('themes').select('*').order('id');
    if (saved.error) say(saved.error.message);
    const current = data.theme_css || '';
    const tile = t => {
      const on = (t.css || '') === current;
      return el('div', { className: 'theme' + (on ? ' on' : '') },
        t.img ? el('img', { src: t.img, alt: t.name, loading: 'lazy' }) : el('div', { className: 'noimg', textContent: t.id ? 'আপলোড করা থিম' : 'আসল ডিজাইন' }),
        el('b', { textContent: t.name }),
        button(on ? '✓ চালু আছে' : 'চালু করুন', async () => { if (await save(t.css)) { await themes(); say(t.name + ' চালু হয়েছে'); } }, on ? '' : 'primary'),
        t.id ? button('মুছুন', async () => { if (confirm(t.name + ' মুছবেন?') && check(await SB.from('themes').delete().eq('id', t.id))) themes(); }, 'danger') : null);
    };
    const gallery = el('div', { className: 'themes' }, ...[{ name: 'আসল ডিজাইন', css: '' }, ...built, ...(saved.data || [])].map(tile));
    const title = el('input', { type: 'text', maxLength: 60, placeholder: 'থিমের নাম' });
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return;
      if (!/\.css$/i.test(f.name)) return say('শুধু .css ফাইল দিন');
      if (f.size > 90000) return say('ফাইল ৯০ KB-এর বেশি');
      css.value = await f.text(); title.value = f.name.replace(/\.css$/i, '').slice(0, 60); say('ফাইল পড়া হয়েছে, "তালিকায় রাখুন" চাপুন');
    };
    const keep = async () => {
      const name = title.value.trim(); if (!name || !css.value.trim()) return say('থিমের নাম ও ফাইল দিন');
      if (check(await SB.from('themes').insert({ name, css: css.value }))) { await themes(); say(name + ' তালিকায় যোগ হয়েছে'); }
    };
    view.replaceChildren(gallery,
      el('div', { className: 'panel acc-form' }, el('h3', { textContent: 'নতুন থিম যোগ করুন' }), el('label', {}, 'CSS ফাইল', file), el('label', {}, 'নাম', title), el('label', {}, 'থিমের কোড', css),
        button('তালিকায় রাখুন', keep, 'primary'), button('বর্তমান ডিজাইনের ফাইল ডাউনলোড', download)),
      el('div', { className: 'panel acc-form' }, el('h3', { textContent: 'চালু থিমের রং বদলান' }), el('div', { className: 'form' }, ...pickers.map(([, label, i]) => el('label', {}, label, i))),
        button('রং চালু করুন', async () => { css.value = current; useColors(); if (css.value !== current && await save(css.value)) { await themes(); say('রং চালু হয়েছে'); } })),
      el('p', { className: 'hint', textContent: 'থিম শুধু মূল সাইটে লাগে, এডমিন প্যানেলে নয়।' }));
  }

  (async () => {
    const { data: { session } } = await SB.auth.getSession();
    const me = session && (await SB.from('profiles').select('role').eq('id', session.user.id).maybeSingle()).data;
    if (me?.role !== 'admin') return say('এই পেজ শুধু এডমিনের জন্য। সাইটে গিয়ে এডমিন অ্যাকাউন্টে লগইন করুন।');
    say(''); nav.hidden = false;
    const tabs = { 'পেমেন্ট': payments, 'ইউজার': users, 'প্ল্যান': plans, 'সেটিংস': settings, 'থিম': themes };
    Object.entries(tabs).forEach(([name, fn]) => nav.append(button(name, e => { [...nav.children].forEach(x => x.classList.toggle('on', x === e.target)); say(''); view.replaceChildren(); fn(); })));
    nav.firstChild.click();
  })();
})();
