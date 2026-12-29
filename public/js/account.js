/* লগইন, রেজিস্ট্রেশন, সাবস্ক্রিপশন */
(() => {
  let me = null, plans = [], conf = { gate_render: true }, ready, loaded = false;
  const active = () => me && (me.role === 'admin' || (me.sub_until && new Date(me.sub_until) > new Date()));
  const box = el('div', { className: 'panel acc-box' });
  const back = el('div', { id: 'acc', hidden: true }, box);
  document.body.append(back);
  back.addEventListener('click', e => { if (e.target === back) back.hidden = true; });
  back.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') back.hidden = true; });
  const top = el('button', { type: 'button', id: 'bAcc', textContent: 'লগইন' });
  document.querySelector('.top-actions').prepend(top);
  const msg = el('div', { className: 'msg' });
  const say = (t, ok) => { msg.textContent = t; msg.className = 'msg ' + (ok ? 'ok' : 'err'); };
  const head = t => el('div', { className: 'acc-head' }, el('h3', { textContent: t }), el('button', { type: 'button', textContent: '✕', title: 'বন্ধ', onclick: () => back.hidden = true }));
  const input = (label, props) => { const i = el('input', props); return [el('label', {}, label, i), i]; };
  const button = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, className, onclick });
  const show = (...nodes) => { msg.textContent = ''; box.replaceChildren(...nodes.filter(Boolean), msg); back.hidden = false; box.scrollTop = 0; };

  /* এডমিনের আপলোড করা থিম; সমস্যা হলে লিংকের শেষে ?theme=off */
  const off = new URLSearchParams(location.search).get('theme') === 'off';
  function theme(css) {
    let t = $id('siteTheme'); if (!t) { t = el('style', { id: 'siteTheme' }); document.head.append(t); }
    t.textContent = off ? '' : css;
    try { localStorage.setItem('cartoon-theme', css); } catch (e) { }
  }
  try { theme(localStorage.getItem('cartoon-theme') || ''); } catch (e) { }

  async function refresh() {
    const { data: { session } } = await SB.auth.getSession();
    me = null;
    if (session) me = (await SB.from('profiles').select('*').eq('id', session.user.id).maybeSingle()).data;
    top.textContent = me ? '👤 ' + (me.full_name.split(' ')[0] || 'অ্যাকাউন্ট') : 'লগইন';
  }
  async function loadPublic() {
    const [p, s] = await Promise.all([SB.from('plans').select('*').eq('active', true).order('sort'), SB.from('settings').select('*').single()]);
    plans = p.data || []; if (s.data) { conf = s.data; theme(conf.theme_css || ''); }
  }

  function authView(mode = 'login') {
    const reg = mode === 'register';
    const [nl, name] = input('আপনার নাম', { autocomplete: 'name', maxLength: 80 });
    const [pl, phone] = input('মোবাইল নম্বর', { type: 'tel', inputMode: 'numeric', autocomplete: 'tel', placeholder: '01XXXXXXXXX' });
    const [el_, email] = input('ইমেইল', { type: 'email', autocomplete: 'email', required: true });
    const [wl, pass] = input('পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)', { type: 'password', autocomplete: reg ? 'new-password' : 'current-password', required: true, minLength: 8 });
    const go = el('button', { type: 'submit', className: 'primary', textContent: reg ? 'রেজিস্ট্রেশন করুন' : 'লগইন করুন' });
    const form = el('form', { className: 'acc-form' }, ...(reg ? [nl, pl] : []), el_, wl, go);
    form.onsubmit = async e => {
      e.preventDefault(); go.disabled = true; say('অপেক্ষা করুন…', true);
      try {
        if (reg) {
          const { error } = await SB.functions.invoke('register', { body: { email: email.value, password: pass.value, full_name: name.value, phone: phone.value.trim() } });
          if (error) { let t = 'রেজিস্ট্রেশন হয়নি, আবার চেষ্টা করুন'; try { t = (await error.context.json()).error || t; } catch (x) { } throw new Error(t); }
        }
        const { error } = await SB.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
        if (error) throw new Error(/invalid/i.test(error.message) ? 'ইমেইল বা পাসওয়ার্ড ভুল' : error.message);
        await refresh(); accountView();
      } catch (x) { say(x.message); go.disabled = false; }
    };
    show(head(reg ? 'নতুন অ্যাকাউন্ট' : 'লগইন'), form, button(reg ? 'অ্যাকাউন্ট আছে? লগইন করুন' : 'নতুন? রেজিস্ট্রেশন করুন', () => authView(reg ? 'login' : 'register'), 'ghost'));
  }

  async function accountView() {
    await Promise.all([refresh(), loadPublic()]);
    if (!me) return authView();
    const { data: pays } = await SB.from('payments').select('*').eq('user_id', me.id).order('id', { ascending: false }).limit(10);
    const status = me.role === 'admin' ? 'এডমিন: সব সুবিধা খোলা' : active() ? `${me.plan_name} চালু, ${bdDate(me.sub_until)} পর্যন্ত` : 'কোনো সাবস্ক্রিপশন চালু নেই';
    const ST = { pending: 'যাচাই চলছে', approved: 'অনুমোদিত', rejected: 'বাতিল' };
    const cards = el('div', { className: 'plans' }, ...plans.map(p => el('button', { type: 'button', className: 'plan', onclick: () => payView(p) },
      el('b', { textContent: p.name }), el('span', { textContent: '৳' + p.price.toLocaleString('bn-BD') }), el('small', { textContent: p.days.toLocaleString('bn-BD') + ' দিন' }))));
    const history = (me.role === 'admin' ? [] : pays || []).map(p => el('div', { className: 'pay ' + p.status }, el('b', { textContent: `${p.plan_name} · ৳${p.amount}` }), el('span', { textContent: `${ST[p.status]} · ${p.trx_id}${p.admin_note ? ' · ' + p.admin_note : ''}` })));
    let claim = null;
    if (me.role !== 'admin') {
      const [cl, code] = input('এডমিন কোড', { autocomplete: 'off' });
      claim = el('details', {}, el('summary', { textContent: 'আমি সাইটের মালিক' }), cl, button('এডমিন হিসেবে চালু করুন', async () => {
        const { data } = await SB.rpc('claim_admin', { p_code: code.value.trim().toUpperCase() });
        if (data) accountView(); else say('কোড ঠিক নয় বা আগে ব্যবহার হয়েছে');
      }));
    }
    show(head(me.full_name || me.email), el('p', { className: 'chip', textContent: status }),
      me.role === 'admin' ? el('a', { href: 'admin.html', className: 'btnlink', textContent: 'এডমিন প্যানেল খুলুন' }) : null,
      me.role === 'admin' ? el('p', { className: 'hint', textContent: 'এডমিন হিসেবে আপনার কোনো সাবস্ক্রিপশন লাগবে না। সাবস্ক্রিপশন শুধু ইউজারদের জন্য।' }) : el('h4', { textContent: 'সাবস্ক্রিপশন নিন' }),
      me.role === 'admin' ? null : cards,
      history.length ? el('h4', { textContent: 'আপনার পেমেন্ট' }) : null, ...history, claim,
      button('লগআউট', async () => { await SB.auth.signOut(); await refresh(); back.hidden = true; }, 'ghost'));
  }

  function payView(plan) {
    const nums = [['bkash', 'বিকাশ', conf.bkash], ['nagad', 'নগদ', conf.nagad]].filter(n => n[2]);
    if (!nums.length) return show(head('পেমেন্ট'), el('p', { textContent: 'পেমেন্ট নম্বর এখনো যোগ করা হয়নি। একটু পরে আবার চেষ্টা করুন।' }), conf.contact ? el('p', { className: 'hint', textContent: 'যোগাযোগ: ' + conf.contact }) : null, button('ফিরে যান', accountView));
    let method = nums[0][0];
    const number = el('div', { className: 'paynum' });
    const tabs = el('div', { className: 'btns tight' });
    const pick = m => { method = m; const n = nums.find(x => x[0] === m); [...tabs.children].forEach(b => b.classList.toggle('primary', b.dataset.m === m));
      number.replaceChildren(el('small', { textContent: `${n[1]} পার্সোনাল নম্বরে "Send Money" করুন` }), el('b', { textContent: n[2] }),
        button('নম্বর কপি', async e => { try { await navigator.clipboard.writeText(n[2]); e.target.textContent = 'কপি হয়েছে'; } catch (x) { } })); };
    nums.forEach(n => { const b = button(n[1], () => pick(n[0])); b.dataset.m = n[0]; tabs.append(b); });
    pick(method);
    const [sl, sender] = input('যে নম্বর থেকে পাঠিয়েছেন', { type: 'tel', inputMode: 'numeric', placeholder: '01XXXXXXXXX' });
    const [tl, trx] = input('ট্রানজেকশন আইডি (TrxID)', { autocapitalize: 'characters', autocomplete: 'off' });
    const send = button('পেমেন্ট জমা দিন', async () => {
      send.disabled = true;
      const { error } = await SB.rpc('submit_payment', { p_plan: plan.id, p_method: method, p_sender: sender.value, p_trx: trx.value });
      if (error) { say(error.message); send.disabled = false; return; }
      await accountView(); say('জমা হয়েছে। যাচাইয়ের পর সাবস্ক্রিপশন চালু হবে।', true);
    }, 'primary');
    show(head(`${plan.name} · ৳${plan.price}`), tabs, number, conf.note ? el('p', { className: 'hint', textContent: conf.note }) : null,
      el('div', { className: 'acc-form' }, sl, tl, send), button('ফিরে যান', accountView, 'ghost'));
  }

  top.onclick = () => me ? accountView() : authView();
  /* রেন্ডার বাটনে সাবস্ক্রিপশন যাচাই */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#bRender,#f3render');
    if (!b) return;
    if (loaded && (!conf.gate_render || active())) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!loaded) return ready.then(() => { loaded = true; b.click(); });
    if (me) accountView().then(() => say('ভিডিও বানাতে সাবস্ক্রিপশন লাগবে'));
    else { authView(); say('ভিডিও বানাতে আগে লগইন করুন'); }
  }, true);
  ready = Promise.all([refresh(), loadPublic()]).catch(() => { }).then(() => { loaded = true; });
})();
