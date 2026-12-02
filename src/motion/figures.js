// Sketchbook kit, motion: figures that can be posed and moved.
// People, the cat and the dog are "puppets": a pose is a handful of numbers, an action is a short
// run of poses, and the drawing is redrawn a few times a second so it reads as hand-drawn frames.
// Icons are the kit's own parts, kept as separate pieces so each can do one small thing.
// The people's looks, shapes and poses, and the icons' parts, come from src/*.py through SK.data
// (written by build_kit.py). Source: src/motion/figures.js. Do not edit the copy in kit/.
(function () {
  'use strict';
  const S = window.SK = window.SK || {};
  const D = S.data, SH = D.shapes, INK = D.colours.ink, PAPER = D.colours.paper;
  S.fps = 12;            // "on twos": 12 drawings a second
  S.boil = 0;            // 0 = lines rest between moves. >0 = redraw resting lines this many times a second (demo 9)

  S.isStill = function () {
    const c = document.documentElement.classList;
    if (c.contains('sk-still')) return true;
    if (c.contains('sk-move')) return false;
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  // ---------------------------------------------------------------- shared filters
  function filt(id, freq, scale, region, seed) {
    const r = region.split(' ');
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed || 3}"/>` +
      `<feDisplacementMap in="SourceGraphic" scale="${scale}"/><feGaussianBlur stdDeviation="0.45"/></filter>`;
  }
  function wash(id, region) {
    const r = region.split(' ');
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}">` +
      '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="11" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="8" result="d"/><feGaussianBlur in="d" stdDeviation="1.2"/></filter>';
  }
  S.defs = function () {
    if (document.getElementById('sk-motion-defs')) return;
    let boil = '';
    for (let i = 0; i < 4; i++) boil += filt('sk-fig-wob-b' + i, 0.04, 4.5, '-80 -80 480 560', 3 + i * 7);
    document.body.insertAdjacentHTML('afterbegin',
      '<svg id="sk-motion-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      filt('sk-fig-wob', 0.04, 4.5, '-80 -80 480 560') + wash('sk-fig-wash', '-80 -80 480 560') +
      filt('sk-icon-wob', 0.035, 3.5, '-40 -40 240 240') + wash('sk-icon-wash', '-40 -40 240 240') + wash('sk-chart-wash', '-20 -20 520 340') + boil +
      '</defs></svg>');
  };

  // ---------------------------------------------------------------- drawing parts (a port of render() in src/characters.py)
  const n = v => Math.round(v * 10) / 10;
  const dark = c => {
    if (c[0] !== '#') return false;
    const v = parseInt(c.slice(1), 16);
    return 0.2126 * (v >> 16) + 0.7152 * (v >> 8 & 255) + 0.0722 * (v & 255) < 60;
  };
  const circ = (cx, cy, r) => `M${n(cx - r)} ${n(cy)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const oval = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

  function renderParts(parts, wob) {
    wob = wob || 'sk-fig-wob';
    let o = '';
    for (const p of parts) {
      const k = p[0];
      if (k === 'g') o += `<g ${p[1] || ''}>`;
      else if (k === '/g') o += '</g>';
      else if (k === 'shape') {
        const d = p[1], c = p[2];
        o += `<path d="${d}" fill="${PAPER}"/><path d="${d}" fill="${c}" opacity="${dark(c) ? '.88' : '.6'}" transform="translate(2 2)" filter="url(#sk-fig-wash)"/>` +
          `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round" filter="url(#${wob})"/>`;
      } else if (k === 'limb') {
        const d = p[1], c = p[2], w = p[3];
        o += `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${INK}" stroke-width="${w + 10}" filter="url(#${wob})"/><path d="${d}" stroke="${PAPER}" stroke-width="${w}"/>` +
          `<path d="${d}" stroke="${c}" stroke-width="${w - 2}" opacity=".6" filter="url(#sk-fig-wash)"/></g>`;
      } else if (k === 'line') {
        o += `<path d="${p[1]}" fill="none" stroke="${INK}" stroke-width="${p[2] + 1}" stroke-linecap="round" stroke-linejoin="round"${p[3] != null ? ` opacity="${n(p[3])}"` : ''}/>`;
      } else if (k === 'dot') o += `<circle cx="${n(p[1])}" cy="${n(p[2])}" r="${p[3]}" fill="${INK}"/>`;
      else if (k === 'blush') o += `<ellipse cx="${n(p[1])}" cy="${n(p[2])}" rx="8" ry="5" fill="#f28c7a" opacity=".45"/>`;
    }
    return o;
  }

  // ---------------------------------------------------------------- people
  // The people in src/characters.py, with the pose each rests in and the prop each holds.
  const WHO = S.WHO = {};
  for (const name in D.people) {
    const p = D.people[name];
    WHO[name] = Object.assign({}, p, { prop: p.pose === 'book' ? 'book' : p.pose === 'mug' ? 'mug' : null, home: p.pose === 'book' ? 'read' : p.pose === 'mug' ? 'hold' : p.arm === 'out' ? 'out' : 'rest' });
  }
  // A pose: R and L are the front and back arm (two curve handles and the wrist), the rest are small numbers.
  // REST and the kit's poses are in src/characters.py. A page can add its own to SK.POSES.
  const REST = D.rest, POSES = S.POSES = Object.assign({}, D.poses);

  function arm(sx, sy, a) { return `M${sx} ${sy} C ${n(a[0])} ${n(a[1])}, ${n(a[2])} ${n(a[3])}, ${n(a[4])} ${n(a[5])}`; }
  function handAt(a, dist) {
    const dx = a[4] - a[2], dy = a[5] - a[3], l = Math.hypot(dx, dy) || 1;
    return { x: a[4] + dx / l * dist, y: a[5] + dy / l * dist, ux: dx / l, uy: dy / l };
  }

  function personParts(p, q) {
    const parts = [];
    const L = (d, col, w) => parts.push(['limb', d, col, w]);
    const Sh = (d, col) => parts.push(['shape', d, col]);
    const C = (cx, cy, r, col) => parts.push(['shape', circ(cx, cy, r), col]);
    const D = (d, w, o) => parts.push(['line', d, w == null ? 3.5 : w, o]);
    const shoe = (x, y) => Sh(`M${x} ${y} h26 a10 10 0 0 1 0 20 h-26 a10 10 0 0 1 0 -20 Z`, INK);
    if (p.stance === 'wide') { L('M112 256 L102 330', p.trousers, 26); L('M148 256 L158 330', p.trousers, 26); shoe(80, 330); shoe(154, 330); }
    else { L('M112 256 L110 330', p.trousers, 26); L('M148 256 L150 330', p.trousers, 26); shoe(88, 330); shoe(146, 330); }
    parts.push(['g', `transform="translate(0 ${n(q.bob)}) rotate(${n(q.lean)} 130 258)"`]);
    // back arm
    const fingers = (h, rot) => { // an open hand: three stubby fingers and a thumb, turned at the wrist
      const base = Math.atan2(h.uy, h.ux) + rot * Math.PI / 180, side = rot < 0 || h === lh ? -1 : 1;
      for (const [off, len, w] of [[-1.25 * (h === lh ? -1 : 1), 15, 5], [-0.42, 21, 5.5], [0, 23, 5.5], [0.42, 20, 5.5]]) {
        const a = base + off, c = Math.cos(a), s = Math.sin(a);
        L(`M${n(h.x + c * 6)} ${n(h.y + s * 6)} L${n(h.x + c * len)} ${n(h.y + s * len)}`, p.skin, w);
      }
    };
    const lh = handAt(q.L, 8), up = 9 * (q.shrug || 0);   // a shrug lifts both shoulders
    // A hand turned palm up: a shallow cup with the thumb at the outer end. side is 1 for the front arm, -1 for the back arm.
    const cup = (h, side) => {
      parts.push(['g', `transform="rotate(${side * -14} ${n(h.x)} ${n(h.y)})"`]);
      L(`M${n(h.x + side * 9)} ${n(h.y - 3)} l${side * 6} -9`, p.skin, 5);
      Sh(oval(h.x + side * 2, h.y, 15, 8), p.skin);
      parts.push(['/g']);
    };
    L(arm(98, 152 - up, q.L), p.top, 22);
    if (q.palmL > 0.5) fingers(lh, q.handRotL);
    if (q.cupL > 0.5) cup(lh, -1); else C(lh.x, lh.y, 11, p.skin);
    // torso
    Sh(`M96 ${n(140 - up)} C 104 ${n(132 - up)}, 156 ${n(132 - up)}, 164 ${n(140 - up)} L 176 246 C 177 256, 172 262, 162 262 L 98 262 C 88 262, 83 256, 84 246 Z`, p.top);
    D(`M114 ${n(140 - up * 0.8)} Q130 ${n(152 - up * 0.5)} 146 ${n(140 - up * 0.8)}`);
    const front = () => {
      const h = handAt(q.R, 9);
      L(arm(162, 151 - up, q.R), p.top, 22);
      if (p.prop === 'book' && q.book !== 0) {
        Sh('M114 186 L160 176 L204 184 L202 234 L160 228 L116 238 Z', p.book || '#1f78a8');
        Sh('M120 188 L160 180 L198 188 L196 228 L160 222 L122 232 Z', '#ffffff');
        D('M160 180 L160 222', 3);
        D('M130 196 L150 192 M130 206 L150 202 M170 194 L188 197 M170 204 L186 207', 2.5);
        if (q.page > 0.03 && q.page < 0.97) {
          const a = Math.PI * q.page, ex = 160 + 38 * Math.cos(a), lift = 14 * Math.sin(a);
          Sh(`M160 180 L${n(ex)} ${n(188 - lift)} L${n(ex - 2 * Math.cos(a))} ${n(228 - lift)} L160 222 Z`, '#ffffff');
        }
        C(160, 226, 10, p.skin);
        return;
      }
      if (p.prop === 'mug') {
        parts.push(['g', `transform="rotate(${n(q.propRot)} ${n(h.x)} ${n(h.y)})"`]);
        const x = h.x, y = h.y;
        Sh(`M${n(x - 18)} ${n(y - 26)} L${n(x + 14)} ${n(y - 26)} L${n(x + 12)} ${n(y + 12)} L${n(x - 16)} ${n(y + 12)} Z`, p.mugc || '#F76C37');
        D(`M${n(x + 14)} ${n(y - 18)} C ${n(x + 26)} ${n(y - 18)}, ${n(x + 26)} ${n(y + 2)}, ${n(x + 13)} ${n(y + 2)}`, 3.5);
        if (q.steam > 0.15) D(`M${n(x - 8)} ${n(y - 36)} C ${n(x - 12)} ${n(y - 44)}, ${n(x - 4)} ${n(y - 48)}, ${n(x - 8)} ${n(y - 56)} M${n(x + 4)} ${n(y - 36)} C ${n(x)} ${n(y - 44)}, ${n(x + 8)} ${n(y - 48)}, ${n(x + 4)} ${n(y - 56)}`, 3, q.steam);
        parts.push(['/g']);
      }
      if (q.finger > 0.08) L(`M${n(h.x + h.ux * 2)} ${n(h.y + h.uy * 2)} L${n(h.x + h.ux * (2 + 22 * q.finger))} ${n(h.y + h.uy * (2 + 22 * q.finger))}`, p.skin, 8);
      if (q.palm > 0.5) fingers(h, q.handRot);
      if (q.cup > 0.5 && !p.prop) cup(h, 1); else C(h.x, h.y, p.prop === 'mug' ? 10 : 11.5, p.skin);
      if (q.marks > 0.15) {
        if (q.markKind === 'arcs') { // two little motion arcs either side of the hand
          const x = h.x, y = h.y - 6;
          D(`M${n(x + 27)} ${n(y - 16)} C ${n(x + 34)} ${n(y - 8)}, ${n(x + 34)} ${n(y + 4)}, ${n(x + 28)} ${n(y + 12)} M${n(x - 27)} ${n(y - 16)} C ${n(x - 34)} ${n(y - 8)}, ${n(x - 34)} ${n(y + 4)}, ${n(x - 28)} ${n(y + 12)}`, 3.2, q.marks);
        } else {
          const tx = h.x + h.ux * (16 + 22 * q.finger), ty = h.y + h.uy * (16 + 22 * q.finger), base = Math.atan2(h.uy, h.ux);
          let d = '';
          for (const off of [-0.7, 0, 0.7]) {
            const a = base + off, c = Math.cos(a), s = Math.sin(a);
            d += `M${n(tx + c * 8)} ${n(ty + s * 8)} L${n(tx + c * 19)} ${n(ty + s * 19)} `;
          }
          D(d, 3.5, q.marks);
        }
      }
    };
    if (!q.over) front();
    // head
    const dx = (p.look || 0) + q.look, dy = q.lookY;
    parts.push(['g', `transform="translate(0 ${n(q.headY)}) rotate(${n((p.tilt || 0) + q.tilt)} 130 134)"`]);
    if (p.hair === 'long') Sh(SH.hair_long_back, p.hairc);
    if (p.hair === 'bun') C(130, 44, 17, p.hairc);
    C(130, 92, 42, p.skin);
    if (p.hair === 'short') Sh(SH.hair_short, p.hairc);
    else if (p.hair === 'long') Sh(SH.hair_long, p.hairc);
    else if (p.hair === 'bun') Sh(SH.hair_bun, p.hairc);
    else if (p.hair === 'bald') D(SH.hair_bald, 2.5);
    else Sh(SH.hair_curly, p.hairc);
    if (q.eyes > 0.5) { parts.push(['dot', 116 + dx, 98 + dy, 4.5]); parts.push(['dot', 144 + dx, 98 + dy, 4.5]); }
    else D(`M${n(111 + dx)} ${n(98 + dy)} q5 4 10 0 M${n(139 + dx)} ${n(98 + dy)} q5 4 10 0`, 2.6);
    if (q.brow > 0.3) D(`M${n(109 + dx)} ${n(86 + dy - 2 * q.brow)} q7 -5 13 -1 M${n(138 + dx)} ${n(85 + dy - 2 * q.brow)} q6 -4 13 1`, 2.2);
    if (q.mouthO > 0.25) parts.push(['dot', 130 + dx, 116 + dy, n(2.5 + 3 * q.mouthO)]);
    else D(`M${n(119 + dx)} ${n(113 + dy + 2.5 * q.mouthTilt)} Q${n(130 + dx)} ${n(113 + q.smile + dy)} ${n(141 + dx)} ${n(113 + dy - 2.5 * q.mouthTilt)}`);   // mouthTilt: one corner up, one down, for "who knows?"
    parts.push(['blush', 106 + dx, 110 + dy]); parts.push(['blush', 154 + dx, 110 + dy]);
    if (p.glasses) D(`M${n(106 + dx)} ${n(98 + dy)} a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M${n(134 + dx)} ${n(98 + dy)} a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M${n(126 + dx)} ${n(97 + dy)} L${n(134 + dx)} ${n(97 + dy)}`, 3);
    if (p.headphones) {
      L(SH.phones_band, p.phones, 7);
      Sh(SH.phones_left, p.phones);
      Sh(SH.phones_right, p.phones);
    }
    parts.push(['/g']);
    if (q.over) front();
    parts.push(['/g']);
    return parts;
  }

  // ---------------------------------------------------------------- animals
  const CREAM = '#FAEED3';
  const CAT = D.animals.cat.rest;
  function catParts(p, q) {
    const fur = p.fur || '#EEA306', t = q.tail;
    const parts = [
      ['limb', `M136 172 C ${n(t[0])} ${n(t[1])}, ${n(t[2])} ${n(t[3])}, ${n(t[4])} ${n(t[5])}`, fur, 14],
      ['shape', 'M60 182 C 52 142, 64 106, 100 102 C 136 106, 148 142, 140 182 Z', fur],
      ['shape', 'M84 180 C 80 152, 88 130, 100 128 C 112 130, 120 152, 116 180 Z', CREAM],
      ['shape', oval(82, 182, 13, 8), fur], ['shape', oval(118, 182, 13, 8), fur],
      ['g', `transform="rotate(${n(q.tilt)} 100 112)"`],
      ['g', `transform="rotate(${n(q.ear)} 82 60)"`], ['shape', 'M72 66 L68 34 L94 52 Z', fur], ['/g'],
      ['shape', 'M128 66 L132 34 L106 52 Z', fur],
      ['shape', circ(100, 82, 34), fur],
      ['line', 'M92 54 L94 62 M100 52 L100 60 M108 54 L106 62', 3],
    ];
    if (q.eyes > 0.5) parts.push(['dot', 88, 82, 4.5]); else parts.push(['line', 'M82 83 Q88 77 94 83', 3.2]);
    if (q.eyes > 0.5 && q.wink < 0.5) parts.push(['dot', 112, 82, 4.5]); else parts.push(['line', 'M106 83 Q112 77 118 83', 3.2]);
    parts.push(['shape', 'M95 92 L105 92 L100 98 Z', '#F76C37'],
      ['line', 'M91 101 Q96 106 100 101 Q104 106 109 101', 2.8],
      ['line', 'M66 92 L84 95 M66 101 L84 100 M134 92 L116 95 M134 101 L116 100', 2.2],
      ['blush', 80, 94], ['blush', 120, 94], ['/g']);
    return parts;
  }
  // marks: the little motion lines by the tail. The kit's still dog has them; here they only show during a wag, so a resting dog looks at rest.
  const DOG = D.animals.dog.rest;
  function dogParts(p, q) {
    const fur = p.fur || '#D6631C', ears = p.ears || '#6b4a2e', t = q.tail;
    const parts = [['limb', `M138 170 C ${n(t[0])} ${n(t[1])}, ${n(t[2])} ${n(t[3])}, ${n(t[4])} ${n(t[5])}`, fur, 12]];
    if (q.marks > 0.15) parts.push(['line', `M${n(t[4] + 6)} ${n(t[5] - 14)} l8 -8 M${n(t[4] + 12)} ${n(t[5] - 2)} l10 -4`, 3, q.marks]);
    parts.push(
      ['shape', 'M58 186 C 50 146, 64 112, 100 110 C 136 112, 150 146, 142 186 Z', fur],
      ['shape', 'M86 184 C 82 158, 90 138, 100 136 C 110 138, 118 158, 114 184 Z', CREAM],
      ['limb', 'M84 152 L82 182', fur, 16], ['limb', 'M116 152 L118 182', fur, 16],
      ['shape', oval(80, 186, 13, 7), fur], ['shape', oval(120, 186, 13, 7), fur],
      ['g', `transform="rotate(${n(q.tilt)} 100 110)"`],
      ['shape', circ(100, 84, 34), fur],
      ['shape', oval(100, 102, 19, 14), CREAM],
      ['g', `transform="rotate(${n(q.earL)} 72 66)"`], ['shape', 'M70 64 C 54 66, 50 98, 62 112 C 74 110, 78 88, 78 72 Z', ears], ['/g'],
      ['g', `transform="rotate(${n(q.earR)} 128 66)"`], ['shape', 'M130 64 C 146 66, 150 98, 138 112 C 126 110, 122 88, 122 72 Z', ears], ['/g']);
    if (q.eyes > 0.5) parts.push(['dot', 88, 80, 4.5], ['dot', 112, 80, 4.5]);
    else parts.push(['line', 'M83 81 q5 4 10 0 M107 81 q5 4 10 0', 2.6]);
    parts.push(['shape', oval(100, 95, 7, 5), INK], ['line', 'M100 100 L100 105 M92 106 Q100 112 108 106', 2.8]);
    if (q.tongue > 0.3) { const l = 109 + 9 * q.tongue; parts.push(['shape', `M96 109 C 96 ${n(l)}, 104 ${n(l)}, 104 109 Z`, '#F76C37']); }
    parts.push(['/g'],
      ['limb', 'M72 118 C 88 128, 112 128, 128 118', '#1F78A8', 8],
      ['shape', circ(100, 128, 5), '#EEA306']);
    return parts;
  }

  // ---------------------------------------------------------------- the puppet: holds a pose, moves between poses in stepped frames
  const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  const EASE = {
    inout: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    out: t => 1 - Math.pow(1 - t, 3),
    back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    linear: t => t,
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  class Puppet extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      S.defs();
      this.setup();
      this.innerHTML = `<svg viewBox="${this.viewBox}" role="img" aria-label="${this.getAttribute('aria-label') || this.label}"><g></g></svg>`;
      this.removeAttribute('aria-label');
      this._g = this.querySelector('g');
      if (this.hasAttribute('flip')) this._g.setAttribute('transform', `translate(${this.flipAt} 0) scale(-1 1)`);
      this._run = 0; this._frame = -1; this._boilI = 0;
      this.q = this.resolve(this.getAttribute('pose') || this.homeName);
      this.home = Object.assign({}, this.q); this.stance = Object.assign({}, this.q);
      this.draw();
      if (this.hasAttribute('idle')) this.idle(true);
      Puppet.all.add(this);
    }
    disconnectedCallback() { Puppet.all.delete(this); this.idle(false); this._run++; }
    resolve(pose) {
      let q = Object.assign({}, this.base);
      if (typeof pose === 'string') pose.split('+').forEach(name => Object.assign(q, this.poses[name.trim()] || {}));
      else Object.assign(q, pose);
      return q;
    }
    draw() { this._g.innerHTML = renderParts(this.parts(this.q), this._boil ? 'sk-fig-wob-b' + this._boilI : 'sk-fig-wob'); }
    // Jump straight to a pose. A name ("wave"), names joined with + ("hold+think"), or a partial pose object.
    set(pose) { this._run++; this.q = typeof pose === 'string' ? this.resolve(pose) : Object.assign({}, this.q, pose); this.draw(); return this; }
    // Move to a pose over `ms`, redrawing S.fps times a second.
    to(pose, ms, ease) {
      // A named pose starts from the figure's home pose, so nothing is left over from the last action. A partial pose only changes what it names.
      const target = typeof pose === 'string' ? Object.assign({}, this.home, this.posesFull(pose)) : Object.assign({}, this.q, pose);
      if (S.isStill() || !ms) { this.q = target; this.draw(); return Promise.resolve(true); }
      const from = Object.assign({}, this.q), run = this._run, e = EASE[ease || 'inout'], t0 = performance.now();
      let last = -1;
      return new Promise(res => {
        const tick = now => {
          if (run !== this._run) return res(false);
          const t = Math.min(1, (now - t0) / ms), f = Math.floor((now - t0) / (1000 / (+this.getAttribute('fps') || S.fps)));  // fps="8" on one figure overrides the page's rate
          if (f !== last || t === 1) {
            last = f;
            const k = e(t), q = {};
            for (const key in target) {
              const a = from[key], b = target[key];
              q[key] = (typeof b === 'number' || Array.isArray(b)) && a != null ? lerp(a, b, k) : (t >= 0.5 ? b : a);
            }
            this.q = q; this.draw();
          }
          if (t < 1) requestAnimationFrame(tick); else res(true);
        };
        requestAnimationFrame(tick);
      });
    }
    posesFull(name) { const q = {}; name.split('+').forEach(k => Object.assign(q, this.poses[k.trim()] || {})); return q; }
    hold(ms) { return S.isStill() ? Promise.resolve() : sleep(ms); }
    // Play a named action. Cancels whatever was playing. Resolves when it has settled.
    async play(name, opts) {
      const act = this.actions[name];
      if (!act) { console.warn('sk: no action', name); return; }
      const run = ++this._run;
      const ok = () => run === this._run;
      if (S.isStill()) { this.settle(name); return; }
      this._acting = name;
      // The action gets a guarded handle: once it has been cancelled (a new action, still mode, a step back), its remaining moves do nothing.
      const guarded = { to: (pose, ms, ease) => ok() ? this.to(pose, ms, ease) : Promise.resolve(false), hold: ms => ok() ? this.hold(ms) : Promise.resolve(), home: this.home };
      try { await act.run(guarded, ok, opts || {}); } finally { if (ok()) this._acting = false; }
      if (!ok()) return;
      if (act.end === 'stay') this.stance = Object.assign({}, this.home, this.posesFull(act.endPose));
      else await this.to(this.stance, 300);
    }
    // Where an action leaves the figure, with no movement. Used for still mode and for stepping backwards.
    // A "stay" action (point, think) becomes the new resting stance; other actions return to the stance they started from.
    settle(name) {
      const act = this.actions[name];
      this._run++; this._acting = false;
      if (act && act.end === 'stay') this.stance = Object.assign({}, this.home, this.posesFull(act.endPose));
      this.q = Object.assign({}, this.stance);
      this.draw();
    }
    reset() { this._run++; this._acting = false; this.stance = Object.assign({}, this.home); this.q = Object.assign({}, this.home); this.draw(); }
    // Back to the pose the figure started in.
    relax(ms) { this._run++; this.stance = Object.assign({}, this.home); return this.to(this.home, ms == null ? 320 : ms); }
    // A quiet idle: one blink every few seconds. Off by default, and off in still mode.
    idle(on) {
      clearTimeout(this._idle);
      if (!on) return;
      const again = () => {
        this._idle = setTimeout(async () => {
          if (!S.isStill() && !this._acting && this.q.eyes === 1 && document.visibilityState === 'visible') {
            const run = this._run;
            this.q.eyes = 0; this.draw(); await sleep(140);
            if (run === this._run) { this.q.eyes = 1; this.draw(); }
          }
          again();
        }, 2600 + Math.random() * 3200);
      };
      again();
    }
  }
  Puppet.all = new Set();
  document.addEventListener('sk-still', e => { if (e.detail) Puppet.all.forEach(p => { if (p._acting) p.settle(p._acting); }); });
  // Line boil (an option for a person to decide, see demo 9): redraw resting figures with a different wobble.
  // Line boil (an option for a person to decide, see demo 9): redraw resting figures with a different wobble, a few times a second.
  // scope: only the figures inside this element boil. With no scope, all of them do.
  let boilEvery = 0;
  S.setBoil = function (perSecond, scope) {
    S.boil = perSecond; clearInterval(boilEvery);
    Puppet.all.forEach(p => { p._boil = !!perSecond && (!scope || scope.contains(p)); p.draw(); });
    if (!perSecond) return;
    boilEvery = setInterval(() => { if (!S.isStill()) Puppet.all.forEach(p => { if (p._boil) { p._boilI = (p._boilI + 1) % 4; p.draw(); } }); }, 1000 / perSecond);
  };

  // The people's actions in the kit. `end: 'stay'` holds `endPose` afterwards; otherwise the figure returns to where it stood.
  // What each one says is in src/characters.py (ACTIONS). A page can add its own to SK.PERSON_ACTIONS.
  const PERSON_ACTIONS = S.PERSON_ACTIONS = {
    think: { end: 'stay', endPose: 'think', async run(p, ok) {
      await p.to('think', 420); if (!ok()) return;
      await p.hold(300); if (ok()) await p.to({ look: 3 }, 260); await p.hold(260); if (ok()) await p.to({ look: -4 }, 260);
    } },
    point: { end: 'stay', endPose: 'pointSide', async run(p, ok) {
      await p.to({ R: [180, 170, 188, 190, 186, 206] }, 120); if (!ok()) return;
      await p.to('pointSide', 300, 'back'); if (!ok()) return;
      await p.to({ marks: 1 }, 1); await p.hold(420); if (ok()) await p.to({ marks: 0 }, 1);
    } },
    pointLow: { end: 'stay', endPose: 'pointLow', async run(p, ok) {
      await p.to('pointLow', 320, 'back'); if (!ok()) return;
      await p.to({ marks: 1 }, 1); await p.hold(420); if (ok()) await p.to({ marks: 0 }, 1);
    } },
    nod: { async run(p, ok) {
      for (let i = 0; i < 2 && ok(); i++) { await p.to({ headY: 8, lookY: 4, tilt: 2 }, 160); await p.to({ headY: 0, lookY: 0, tilt: 0 }, 180); }
    } },
    wave: { async run(p, ok) {
      await p.to('waveA', 300, 'back'); if (!ok()) return;
      await p.to({ marks: 1 }, 1);
      for (let i = 0; i < 2 && ok(); i++) { await p.to('waveB', 190); await p.hold(60); await p.to('waveC', 190); await p.hold(60); }
      if (ok()) await p.to('waveA', 170);
      if (ok()) await p.to({ marks: 0 }, 1);
      await p.hold(160);
    } },
    sip: { async run(p, ok) {
      await p.to('hold', 200); if (!ok()) return;
      await p.to('sip', 420); await p.hold(620); if (!ok()) return;
      await p.to(Object.assign({ over: 0, propRot: 0, tilt: 0, eyes: 1 }, POSES.hold), 380);
    } },
    idea: { end: 'stay', endPose: 'pointUp', async run(p, ok) {
      await p.to({ R: [180, 172, 186, 192, 184, 210], bob: 2 }, 130); if (!ok()) return;
      await p.to(Object.assign({}, POSES.pointUp, { bob: -2, brow: 1 }), 280, 'back'); if (!ok()) return;
      await p.to({ marks: 1, bob: 0 }, 90); await p.hold(520); if (ok()) await p.to({ marks: 0, brow: 0 }, 1);
    } },
    cheer: { async run(p, ok) {
      await p.to({ bob: 3 }, 110); if (!ok()) return;
      await p.to('cheer', 260, 'back');
      for (let i = 0; i < 2 && ok(); i++) { await p.to({ bob: 1 }, 120); await p.to({ bob: -3 }, 120); }
      await p.hold(200);
    } },
    // Redrawn after the instructors' feedback: the first version read as "whoa, stop" (that pose is kept in the demos as "whoa").
    shrug: { async run(p, ok) {
      await p.to('shrug', 240, 'back'); if (!ok()) return;
      await p.hold(140);
      await p.to({ shrug: 0.5, headY: 2 }, 120); if (ok()) await p.to({ shrug: 1, headY: 4 }, 120);   // a second small lift of the shoulders
      await p.hold(560);
    } },
  };
  for (const k in PERSON_ACTIONS) { PERSON_ACTIONS[k].about = D.about.person[k]; PERSON_ACTIONS[k].tier = 'kit'; }

  class Person extends Puppet {
    setup() {
      const who = this.getAttribute('who') || 'waver';
      this.spec = Object.assign({}, WHO[who] || WHO.waver);
      for (const k of ['hair', 'hairc', 'skin', 'top', 'trousers', 'prop', 'mugc', 'stance']) if (this.hasAttribute(k)) this.spec[k] = this.getAttribute(k);
      if (this.hasAttribute('glasses')) this.spec.glasses = this.getAttribute('glasses') !== 'no';
      if (this.hasAttribute('headphones')) { this.spec.headphones = this.getAttribute('headphones') !== 'no'; this.spec.phones = this.spec.phones || '#f76c37'; }
      if (this.spec.prop === 'none') this.spec.prop = null;
      this.viewBox = '28 4 246 362'; this.flipAt = 302; this.label = who + ' character';
      this.base = REST; this.poses = POSES; this.actions = PERSON_ACTIONS;
      this.homeName = this.spec.prop === 'mug' ? 'hold' : this.spec.prop === 'book' ? 'read' : (this.spec.home && !['hold', 'read'].includes(this.spec.home) ? this.spec.home : 'rest');
    }
    parts(q) { return personParts(this.spec, q); }
  }

  const ANIMAL_POSES = { cat: D.animals.cat.poses, dog: D.animals.dog.poses };   // from src/animals.py
  const CAT_ACTIONS = {
    swish: { async run(p, ok) { await p.to('tailUp', 380); if (ok()) await p.to('tailLow', 320); if (ok()) await p.to({ tail: CAT.tail }, 360); } },
    blink: { async run(p, ok) { await p.to({ eyes: 0 }, 1); await p.hold(260); if (ok()) await p.to({ eyes: 1 }, 1); } },
    ear: { async run(p, ok) { for (let i = 0; i < 2 && ok(); i++) { await p.to({ ear: -14 }, 90); await p.to({ ear: 0 }, 110); } } },
    look: { end: 'stay', endPose: 'look', async run(p, ok) { await p.to({ tilt: -9, wink: 0 }, 260, 'back'); } },
    wake: { end: 'stay', endPose: 'awake', async run(p, ok) {
      for (let i = 0; i < 2 && ok(); i++) { await p.to({ ear: -14 }, 90); await p.to({ ear: 0 }, 110); }
      await p.hold(220); await p.to({ eyes: 1, wink: 0, tilt: -5 }, 1); await p.hold(120);
    } },
  };
  const DOG_ACTIONS = {
    wag: { async run(p, ok) { await p.to({ marks: 1 }, 1); for (let i = 0; i < 3 && ok(); i++) { await p.to('tailA', 120); await p.to('tailB', 120); } if (ok()) await p.to({ tail: DOG.tail }, 140); if (ok()) await p.to({ marks: 0 }, 1); } },
    tilt: { end: 'stay', endPose: 'other', async run(p, ok) { await p.to({ tilt: -9, earL: 8, earR: -6 }, 280, 'back'); } },
    blink: { async run(p, ok) { await p.to({ eyes: 0 }, 1); await p.hold(150); if (ok()) await p.to({ eyes: 1 }, 1); } },
    pant: { async run(p, ok) { for (let i = 0; i < 3 && ok(); i++) { await p.to({ tongue: 0.2 }, 130); await p.to({ tongue: 1 }, 130); } } },
  };
  for (const k in CAT_ACTIONS) CAT_ACTIONS[k].about = D.about.cat[k];
  for (const k in DOG_ACTIONS) DOG_ACTIONS[k].about = D.about.dog[k];
  class Cat extends Puppet {
    setup() { this.spec = { fur: this.getAttribute('fur') }; this.viewBox = '36 22 176 176'; this.flipAt = 248; this.label = 'cat'; this.base = CAT; this.poses = ANIMAL_POSES.cat; this.actions = CAT_ACTIONS; this.homeName = 'rest'; }
    parts(q) { return catParts(this.spec, q); }
  }
  class Dog extends Puppet {
    setup() { this.spec = { fur: this.getAttribute('fur'), ears: this.getAttribute('ears') }; this.viewBox = '36 22 176 176'; this.flipAt = 248; this.label = 'dog'; this.base = DOG; this.poses = ANIMAL_POSES.dog; this.actions = DOG_ACTIONS; this.homeName = 'rest'; }
    parts(q) { return dogParts(this.spec, q); }
  }
  customElements.define('sk-person', Person);
  customElements.define('sk-cat', Cat);
  customElements.define('sk-dog', Dog);
  S.Puppet = Puppet;

  // ---------------------------------------------------------------- icons: the kit's parts, kept apart so each can move
  // Classes: .w = wash, .k = ink stroke, .d = solid ink, .cv = paper cover; .iN = part N of the icon, .sM = Mth stroke of that part.
  function iconMarkup(name) {
    const parts = D.icons[name], col = D.colours;
    let segs = [[]], html = '';
    parts.forEach((p, i) => { if (p[0] === 'front') { segs.push({ cover: p[1], i }); segs.push([]); } else segs[segs.length - 1].push([i, p]); });
    for (const seg of segs) {
      if (seg.cover) { html += `<path class="cv i${seg.i}" d="${seg.cover}" fill="${PAPER}" filter="url(#sk-icon-wob)"/>`; continue; }
      let w = '', k = '', d = '';
      for (const [i, p] of seg) {
        if (p[0] === 'solid') { p[1].split(/(?=M)/).forEach((sub, j) => { d += `<path class="d i${i} s${j}" d="${sub.trim()}" fill="${INK}"/>`; }); continue; }
        if (p[0]) w += `<path class="w i${i}" d="${p[1]}" fill="${col[p[0]]}"/>`;
        p[1].split(/(?=M)/).forEach((sub, j) => { k += `<path class="k i${i} s${j}" d="${sub.trim()}" pathLength="1"/>`; });
      }
      html += `<g stroke="none" opacity=".6" filter="url(#sk-icon-wash)" transform="translate(4 4)">${w}</g>` +
        `<g fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-icon-wob)">${k}</g>` +
        `<g filter="url(#sk-icon-wob)">${d}</g>`;
    }
    return html;
  }

  // Web Animations helper: in still mode everything lands on its last frame at once.
  function A(els, frames, opt) {
    if (!els) return [];
    if (els instanceof Element) els = [els];
    const still = S.isStill();
    // Chrome paints a small dark square in the corner of a filtered group when everything in it is fully transparent,
    // so "invisible" here is very nearly transparent, and parts that wait their turn use visibility instead.
    frames = frames.map(f => f.opacity === 0 ? Object.assign({}, f, { opacity: 0.004 }) : f);
    return Array.from(els).map((el, i) => {
      const o = Object.assign({ fill: 'both', easing: 'cubic-bezier(.3,.7,.4,1)' }, opt);
      if (typeof opt.stagger === 'number') o.delay = (o.delay || 0) + i * opt.stagger;
      delete o.stagger;
      const a = el.animate(frames, o);
      if (still) a.finish();
      return a;
    });
  }
  S.animate = A;
  const drawOn = (els, ms, delay, stagger, easing) => A(els, [{ strokeDasharray: '1 2', strokeDashoffset: 1, opacity: 0 }, { strokeDasharray: '1 2', strokeDashoffset: 1, opacity: 1, offset: 0.02 }, { strokeDasharray: '1 2', strokeDashoffset: 0, opacity: 1 }], { duration: ms, delay: delay || 0, stagger: stagger, easing: easing || 'cubic-bezier(.4,.1,.3,1)' });
  const hide = els => A(els, [{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: 1 });
  const POP = 'cubic-bezier(.3,1.6,.5,1)';
  const origin = (els, x, y) => els.forEach(el => { el.style.transformOrigin = `${x}px ${y}px`; });

  // Each icon's own one-shot. `pre` is the state before the cue (if it differs from the finished drawing), `play` moves to the finished state.
  const ICON_ACTS = S.ICON_ACTS = {
    lightbulb: { on: { pre(q) { return [A(q('.w.i0'), [{ opacity: 0.2 }, { opacity: 0.2 }], { duration: 1 }), hide(q('.k.i2.s1,.k.i2.s2,.k.i2.s3'))]; },
      play(q) { return [A(q('.w.i0'), [{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }), drawOn(q('.k.i2.s1,.k.i2.s2,.k.i2.s3'), 200, 200, 60)]; } } },
    // One tooth round, so the gears start and finish looking exactly the same.
    gear: { turn: { play(q) { origin(q('.i0'), 62, 64); origin(q('.i1'), 112, 112);
        return [A(q('.i0'), [{ transform: 'rotate(-40deg)' }, { transform: 'rotate(0deg)' }], { duration: 420, easing: 'cubic-bezier(.3,1.25,.5,1)' }),
          A(q('.i1'), [{ transform: 'rotate(51.43deg)' }, { transform: 'rotate(0deg)' }], { duration: 420, easing: 'cubic-bezier(.3,1.25,.5,1)' })]; } } },
    sprout: { grow: { pre(q) { origin(q('.i0'), 70, 54); return [A(q('.i0'), [{ transform: 'scale(0)' }, { transform: 'scale(0)' }], { duration: 1 }), hide(q('.k.i1'))]; },
      play(q) { origin(q('.i0'), 70, 54); return [drawOn(q('.k.i1'), 420), A(q('.i0'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 520, delay: 320, easing: 'cubic-bezier(.2,.8,.3,1)' })]; } } },
    checklist: { tick: { pre(q) { return [hide(q('.k.i3'))]; },
      play(q) { return [drawOn(q('.k.i3'), 260, 0, 380)]; } } },
    // The page already has its printed lines. The robot looks across and one line is marked as read.
    'robot-scan': { scan: { play(q) { return [A(q('.d.i5'), [{ transform: 'translate(0,0)' }, { transform: 'translate(3px,2px)' }], { duration: 180 }),
        A(q('.k.i9.s1'), [{ stroke: '#2a2724', strokeWidth: 2.6 }, { stroke: '#F76C37', strokeWidth: 4.4 }], { duration: 240, delay: 260 })]; } } },
    'robot-report': { report: { pre(q) { return [hide(q('.cv.i7,.i8,.i9'))]; },
      play(q) { origin(q('.cv.i7,.i8,.i9'), 108, 69); return [A(q('.cv.i7,.i8,.i9'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: POP })]; } } },
    mug: { steam: { pre(q) { return [hide(q('.k.i3'))]; },
      play(q) { return [drawOn(q('.k.i3'), 520, 0, 160)]; } } },
    magnifier: { search: { pre(q) { return [A(q('.i1,.i2,.i3'), [{ transform: 'translate(-22px,-34px)' }, { transform: 'translate(-22px,-34px)' }], { duration: 1 })]; },
      play(q) { return [A(q('.i1,.i2,.i3'), [{ transform: 'translate(-22px,-34px)' }, { transform: 'translate(-14px,-10px)', offset: 0.55 }, { transform: 'translate(0,0)' }], { duration: 900, easing: 'ease-in-out' }),
        A(q('.k.i0.s2'), [{ stroke: '#2a2724', strokeWidth: 2.6 }, { stroke: '#F76C37', strokeWidth: 4.4 }], { duration: 260, delay: 900 })]; } } },
    puzzle: { fit: { pre(q) { origin(q('.i1'), 96, 80); return [A(q('.i1'), [{ transform: 'translate(11px,-4px) rotate(3deg)' }, { transform: 'translate(11px,-4px) rotate(3deg)' }], { duration: 1 })]; },
      play(q) { origin(q('.i1'), 96, 80); return [A(q('.i1'), [{ transform: 'translate(11px,-4px) rotate(3deg)' }, { transform: 'translate(0,0) rotate(0deg)' }], { duration: 380, easing: 'cubic-bezier(.3,1.25,.5,1)' })]; } } },
    compass: { settle: { pre(q) { origin(q('.i2,.i3'), 70, 74); return [A(q('.i2,.i3'), [{ transform: 'rotate(28deg)' }, { transform: 'rotate(28deg)' }], { duration: 1 })]; },
      play(q) { origin(q('.i2,.i3'), 70, 74); return [A(q('.i2,.i3'), [{ transform: 'rotate(28deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(0deg)' }], { duration: 900, easing: 'ease-in-out' })]; } } },
    headphones: { play: { play(q) { const bars = q('.k.i2'); bars.forEach(b => { b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center'; });
        return [A(bars, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.35)' }, { transform: 'scaleY(1.15)' }, { transform: 'scaleY(.5)' }, { transform: 'scaleY(1)' }], { duration: 900, stagger: 110, easing: 'ease-in-out' })]; } } },
    // One typing beat, then the whole reply arrives.
    chat: { reply: { pre(q) { return [hide(q('.i2,.i3'))]; },
      play(q) { origin(q('.i2,.i3'), 114, 130); return [A(q('.d.i1'), [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 420, stagger: 90 }),
        A(q('.i2,.i3'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, delay: 620, easing: POP })]; } } },
    laptop: { type: { pre(q) { return [hide(q('.k.i2.s0,.k.i2.s1,.k.i2.s2'))]; },
      play(q) { return [drawOn(q('.k.i2.s0,.k.i2.s1,.k.i2.s2'), 260, 0, 240)]; } } },
    // The pencil's tip rests at (94,130). It waits at the start of the last line, writes it with the tip on the ink, then lifts away.
    'page-pencil': { write: { pre(q) { return [hide(q('.k.i1.s3')), A(q('.i2,.i3'), [{ transform: 'translate(-58px,-40px)' }, { transform: 'translate(-58px,-40px)' }], { duration: 1 })]; },
      play(q) { const at = (x, y, o) => ({ transform: `translate(${x - 94}px,${y - 130}px)`, offset: o });
        return [drawOn(q('.k.i1.s3'), 360, 0, 0, 'linear'), A(q('.i2,.i3'), [at(36, 90, 0), at(70, 90, 0.45), at(94, 130, 1)], { duration: 800, easing: 'linear' })]; } } },
    books: { stack: { pre(q) { return [hide(q('.i4'))]; },
      play(q) { return [A(q('.i4'), [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.3,.5,1)' })]; } } },
    'sticky-note': { stick: { pre(q) { return [hide(q('.k.i1.s3'))]; },
      play(q) { return [drawOn(q('.k.i1.s3'), 320)]; } } },
  };

  for (const icon in ICON_ACTS) for (const act in ICON_ACTS[icon]) ICON_ACTS[icon][act].about = (D.about.icon[icon] || {})[act];
  S.iconHelpers = { A, hide, drawOn, origin, POP };   // for a page that adds its own icon actions

  class Icon extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      S.defs();
      const name = this.name = this.getAttribute('name');
      this.innerHTML = `<svg viewBox="-6 -10 156 156" role="img" aria-label="${this.getAttribute('aria-label') || name + ' doodle'}">${iconMarkup(name)}</svg>`;
      this._q = sel => Array.from(this.querySelectorAll(sel));
      this._anims = [];
    }
    get acts() { return Object.assign({ draw: { about: 'Draws itself: ink first, then the wash bleeds in.' } }, ICON_ACTS[this.name] || {}); }
    _clear() { this._anims.flat(3).forEach(a => a.cancel()); this._anims = []; }
    // The state before a cue plays (blank paper for "draw", the bulb switched off for "on", and so on).
    prep(act) {
      this._clear();
      if (act === 'draw') this._anims = [hide(this._q('path'))];
      else { const a = this.acts[act]; if (a && a.pre) this._anims = a.pre(this._q); }
    }
    play(act) {
      this._clear();
      if (act === 'draw') {
        const q = this._q, ink = q('.k'), per = Math.max(60, Math.min(170, 1100 / ink.length));
        const inkEnd = ink.length * per * 0.7 + 200;
        // A paper cover (the front object's silhouette) appears at the moment its first stroke starts, so nothing behind shows through it.
        const everything = q('.cv,.k');
        const covers = q('.cv').map(cv => { const next = everything.slice(everything.indexOf(cv) + 1).find(e => e.classList.contains('k')); const at = next ? ink.indexOf(next) * per * 0.7 : inkEnd;
          return A(cv, [{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, delay: at, easing: 'steps(1, end)' }); });
        this._anims = [covers,
          drawOn(ink, per * 1.6, 0, per * 0.7),
          A(q('.d'), [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: inkEnd * 0.8 }),
          A(q('.w'), [{ opacity: 0 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 620, delay: inkEnd, stagger: 110, easing: 'ease-out' })];
      } else { const a = this.acts[act]; if (a) this._anims = a.play(this._q); else console.warn('sk: no icon act', this.name, act); }
      const all = this._anims.flat(3);
      return Promise.all(all.map(a => a.finished.catch(() => {})));
    }
    // The finished state of an act, with no movement (the marked line stays marked, the bulb stays on).
    settle(act) { this._clear(); if (act && act !== 'draw' && this.acts[act]) { this._anims = this.acts[act].play(this._q); this._anims.flat(3).forEach(a => a.finish()); } }
  }
  customElements.define('sk-icon', Icon);
})();
