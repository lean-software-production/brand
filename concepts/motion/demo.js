// Motion demos only: the bar under a demo slide (back, next, replay, the still switch) and click-to-advance.
// Load after kit/sketchbook-motion.js. Not part of the kit: a real deck uses Reveal's own controls.
(function () {
  'use strict';
  const S = window.SK, root = document.documentElement;
  // The bar under a demo slide: back, next, replay, and the still switch.
  S.hud = function (st, host) {
    host = host || document.querySelector('.demo-hud');
    if (!host) return;
    host.innerHTML = (st ? '<button class="sk-btn sk-secondary" data-do="back" type="button">‹ Back</button><button class="sk-btn" data-do="next" type="button">Next ›</button>' +
      '<span class="demo-count" aria-live="polite"></span><button class="sk-btn sk-secondary" data-do="replay" type="button">Replay step</button>' +
      (st.hasTimes ? '<button class="sk-btn sk-secondary" data-do="playTimed" type="button">Play in time</button>' : '') : '') +
      '<label class="demo-switch"><input type="checkbox" data-do="still"> Still mode <small>(no movement, same content)</small></label>';
    const cb = host.querySelector('[data-do=still]'), count = host.querySelector('.demo-count');
    const sync = () => { cb.checked = S.isStill(); if (st) { count.textContent = `Step ${st.cur} of ${st.max}`; host.querySelector('[data-do=back]').disabled = st.cur === 0; host.querySelector('[data-do=next]').disabled = st.cur === st.max; } };
    host.addEventListener('click', e => { const b = e.target.closest('button[data-do]'); if (!b || !st) return; if (b.dataset.do === 'playTimed' && st.playing) st.stopTimed(); else st[b.dataset.do](); });
    document.addEventListener('sk-step', () => { const b = host.querySelector('[data-do=playTimed]'); if (b) b.textContent = st.playing ? 'Stop' : 'Play in time'; });
    cb.addEventListener('change', () => S.setStill(cb.checked));
    document.addEventListener('sk-step', sync); document.addEventListener('sk-still', sync);
    sync();
  };

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.sk;
    if (page === 'stage') { const st = S.current; S.hud(st); const slide = document.querySelector('.demo-frame'); if (slide) slide.addEventListener('click', e => { if (!e.target.closest('button,a,input,select,label,[data-noadvance]')) st.next(); }); }
    else if (page === 'lab') { S.hud(null); document.addEventListener('keydown', e => { if (e.key === 'm' && !e.target.closest('input,textarea')) S.setStill(!S.isStill()); }); }
  });
})();
