/* কাজের তিন ধাপের বার */
(() => {
  const bar = document.getElementById('steps'); if (!bar) return;
  const KEY = 'cartoon-steps-off';
  try { if (localStorage.getItem(KEY)) bar.hidden = true; } catch (e) { }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const go = b.dataset.go;
    if (go === 'close') { bar.hidden = true; try { localStorage.setItem(KEY, '1'); } catch (x) { } return; }
    if (go === 'script') { document.querySelector('#tabs [data-tab=script]').click(); window.scrollTo(0, 0); return; }
    (go === 'stage' ? document.querySelector('.stage') : document.getElementById(go)).scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
})();
