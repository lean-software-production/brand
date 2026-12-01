// Motion demos only: the poses and actions that did not make the kit, kept so the demos can still show them.
// Load after kit/sketchbook-motion.js. To move one into the kit, put its pose in src/characters.py (POSES),
// its description in ACTIONS there, and its movement in src/motion/figures.js.
(function () {
  'use strict';
  const S = window.SK, POSES = S.POSES;
  Object.assign(POSES, {
    // "Whoa, stop": both hands up and open, facing out. This was the first try at a shrug; two instructors read it as "stop", so it keeps that name.
    whoa: { R: [186, 168, 202, 178, 216, 166], L: [74, 168, 58, 178, 44, 166], palm: 1, handRot: -8, palmL: 1, handRotL: 8, smile: 2, brow: 1, bob: -4, tilt: 5 },
    hip: { R: [190, 168, 200, 198, 176, 208] },
  });
  Object.assign(S.PERSON_ACTIONS, {
    whoa: { about: 'Stop. Wait a moment.', tier: 'bench', why: 'Was the shrug. Two instructors read it as "whoa, stop", so it has that name now.', async run(p, ok) {
      await p.to('whoa', 240, 'back'); await p.hold(520);
    } },
    blink: { about: 'One blink.', tier: 'bench', why: 'Too subtle to carry a cue at slide size.', async run(p, ok) {
      await p.to({ eyes: 0 }, 1); await p.hold(150); if (ok()) await p.to({ eyes: 1 }, 1);
    } },
    talk: { about: 'Saying something. Pair it with a speech bubble.', tier: 'bench', why: 'Looks like surprise, then a smile. The speech bubble does this job.', async run(p, ok) {
      for (let i = 0; i < 4 && ok(); i++) { await p.to({ mouthO: 1 }, 1); await p.hold(130); await p.to({ mouthO: 0 }, 1); await p.hold(110 + (i % 2) * 90); }
    } },
    glance: { about: 'Looks across at something, then back.', tier: 'bench', why: 'Too subtle to carry a cue at slide size.', async run(p, ok) {
      await p.to({ look: 7, tilt: 3 }, 200); await p.hold(600);
    } },
    turnPage: { about: 'Turns a page. Needs the book.', tier: 'bench', why: 'The page moves on its own. It needs a hand on the corner and a visibly new spread.', async run(p, ok) {
      await p.to({ page: 0.02 }, 1); await p.to({ page: 0.98 }, 520); if (ok()) await p.to({ page: 0 }, 1);
    } },
  });

  const { A, hide, drawOn, origin, POP } = S.iconHelpers;
  const add = (icon, acts) => { S.ICON_ACTS[icon] = Object.assign(S.ICON_ACTS[icon] || {}, acts); };
  add('car', { arrive: { cut: 'The whole car slides on wheels that do not turn.', about: 'Rolls in and stops.',
      play(q) { return [A(q('path'), [{ transform: 'translateX(-46px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.3,1)' })]; } } });
  add('kite', { tug: { cut: 'It rocks as one stiff piece, so it reads as a wobble and not as wind.', about: 'Catches the wind once.',
      play(q) { origin(q('path'), 70, 124); return [A(q('path'), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-7deg) translate(-2px,-5px)' }, { transform: 'rotate(4deg) translate(1px,-2px)' }, { transform: 'rotate(0deg)' }], { duration: 1300, easing: 'ease-in-out' })]; } } });
  add('robot', { blink: { cut: 'A blink and a glance do not show what work happened. Use robot-scan or robot-report.', about: 'The antenna blinks and the eyes glance over.',
      play(q) { return [A(q('.w.i0'), [{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], { duration: 700, easing: 'steps(4, end)' }),
        A(q('.d.i5'), [{ transform: 'translate(0,0)' }, { transform: 'translate(3px,0)' }, { transform: 'translate(3px,0)' }, { transform: 'translate(0,0)' }], { duration: 1100, easing: 'steps(3, end)' })]; } } });
  add('owl', { blink: { cut: 'Small and harmless, but it teaches nothing.', about: 'A slow, wise blink.',
      play(q) { const e = q('.d.i3'); e.forEach(b => { b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center'; });
        return [A(e, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 520, easing: 'steps(3, end)' })]; } } });
})();
