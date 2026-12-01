// Sketchbook motion demos: a living factory diagram.
// <sk-factory> draws one small software factory: an owner, a belt, a Build machine, a Check gate, a cart to ship from,
// and a robot foreman on the roof. It moves in "beats": each beat is one leg of a work order's journey and ends on a
// finished drawing, so it can be stepped, stepped back, shown still, or printed. hum() lets it run by itself.
// Drawn in 12 frames a second, like the figures. Prototype for concepts/motion. Not part of the kit.
(function () {
  'use strict';
  const S = window.SK = window.SK || {};
  const INK = '#2a2724', PAPER = '#FCF9F3';
  const C = { teal: '#039695', mustard: '#EEA306', coral: '#F76C37', forest: '#4A7D4B', blue: '#1F78A8', slate: '#36545C', rust: '#D6631C', cream: '#FAEED3' };
  const n = v => Math.round(v * 10) / 10;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---- drawing helpers. An object is: paper underneath (so it covers what is behind), a wash, then ink.
  // fills: [path, colour, strokeWidth?]   lines: [path, width?, colour?]
  const obj = (fills, lines, wob) => '<g>' + fills.map(f => `<path d="${f[0]}" fill="${PAPER}"/>`).join('') +
    `<g filter="url(#skf-wash)" opacity=".6" transform="translate(3 3)">${fills.map(f => `<path d="${f[0]}" fill="${f[1]}"/>`).join('')}</g>` +
    `<g class="ink" filter="url(#${wob || 'skf-wob'})" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">` +
    fills.map(f => `<path d="${f[0]}"${f[2] ? ` stroke-width="${f[2]}"` : ''}/>`).join('') +
    (lines || []).map(l => `<path d="${l[0]}" stroke-width="${l[1] || 3}"${l[2] ? ` stroke="${l[2]}"` : ''}/>`).join('') + '</g></g>';
  const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  const circ = (cx, cy, r) => `M${n(cx - r)} ${n(cy)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  function gearPath(R, N) {
    const ri = R * 0.76, p = Math.PI * 2 / N, pt = (r, a) => `${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)}`;
    let d = '';
    for (let i = 0; i < N; i++) { const a = i * p; d += (i ? ' L' : 'M') + pt(ri, a - p * 0.27) + ' L' + pt(R, a - p * 0.16) + ' L' + pt(R, a + p * 0.16) + ' L' + pt(ri, a + p * 0.27); }
    return d + ' Z';
  }
  const text = (x, y, s, size, fill, anchor) => `<text x="${x}" y="${y}" font-size="${size || 22}" fill="${fill || INK}" text-anchor="${anchor || 'middle'}" style="font-family:var(--sk-font-label, 'Patrick Hand SC', cursive)">${s}</text>`;

  // ---- where things are (the scene is 1100 wide; the floor is at y = 500)
  const BELT = 340, START = 190, IN = 425, MID = 585, GATE = 690, END = 936, FLOOR = 500;
  const CHUTE = `M${GATE} 384 C ${GATE} 436, 620 440, 557 440 C 494 440, ${IN} 436, ${IN} 388`;
  const STACK = [[1015, 446], [1004, 411], [1022, 376]];

  // ---- the resting drawing after each beat. Everything a beat changes is named here, so any beat can be shown still.
  const REST = { items: [], lamp: 'off', scan: 0, bulb: 0, stack: 0, chute: 0, say: '' };
  const STATES = [
    {},
    { items: [{ k: 'page', x: START }], say: 'Got it.' },
    { items: [{ k: 'parcel', x: MID }], say: 'Built.' },
    { items: [{ k: 'parcel', x: GATE }], lamp: 'red', say: 'Too slow: 3.1 s' },
    { chute: 1, bulb: 1, say: 'Go again.' },
    { items: [{ k: 'parcel', x: GATE, ok: 1 }], lamp: 'green', chute: 1, say: '1.4 s. Passed!' },
    { stack: 1, chute: 1, say: 'Shipped.' },
    { stack: 3, chute: 1, say: 'Next order, please.' },
  ];
  const ABOUT = ['An empty line.', 'The owner puts a work order on the belt.', 'The Build machine turns it into a parcel.', 'The Check gate measures it: too slow.',
    'It goes back round to Build.', 'Built again, checked again: it passes.', 'It rides off the end and onto the cart.', 'The line keeps going by itself.'];

  class Factory extends HTMLElement {
    connectedCallback() {
      if (this._ready) return; this._ready = true;
      if (S.defs) S.defs();
      const wheels = [250, 345, 440, 535, 630, 725, 820];
      const filt = (id, seed, x) => `<filter id="${id}" x="-12%" y="-12%" width="124%" height="124%"${x || ''}><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="3.6"/></filter>`;
      this.innerHTML = `<svg viewBox="0 40 1100 500" role="img" aria-label="${this.getAttribute('aria-label') || 'A small factory: an owner, a conveyor belt, a Build machine, a Check gate and a cart, with a robot foreman on the roof'}">
<defs>${filt('skf-wob', 3)}${filt('skf-wob1', 9)}${filt('skf-wob2', 17)}
<filter id="skf-wash" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d"/><feGaussianBlur in="d" stdDeviation="1.1"/></filter>
<clipPath id="skf-belt"><rect x="150" y="330" width="770" height="24"/></clipPath></defs>
<g class="ink" filter="url(#skf-wob)" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"><path d="M24 ${FLOOR + 1} C 300 ${FLOOR - 3}, 700 ${FLOOR + 4}, 1084 ${FLOOR}"/></g>
<foreignObject x="14" y="${FLOOR - 204}" width="142" height="208"><sk-person xmlns="http://www.w3.org/1999/xhtml" who="${this.getAttribute('owner') || 'explainer'}" style="height:206px;display:block" aria-label="the owner"></sk-person></foreignObject>
<g class="chute" style="visibility:hidden"><g filter="url(#skf-wob)" fill="none" stroke="${C.blue}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="${CHUTE}"/><path d="M${IN - 13} 404 L${IN} 387 L${IN + 14} 403"/></g>${text(557, 479, 'not yet: go again', 23, C.blue)}</g>
<g class="back"></g>
${obj([], [[`M200 372 L190 ${FLOOR} M200 372 L212 ${FLOOR}`, 4], [`M560 372 L550 ${FLOOR} M560 372 L572 ${FLOOR}`, 4], [`M880 372 L870 ${FLOOR} M880 372 L892 ${FLOOR}`, 4], [`M352 372 V${FLOOR} M498 372 V${FLOOR}`, 6], [`M642 372 V${FLOOR} M738 372 V${FLOOR}`, 6]])}
${obj([[`M150 ${BELT} H920 a16 16 0 0 1 0 32 H150 a16 16 0 0 1 0 -32 Z`, C.slate]], [])}
<g clip-path="url(#skf-belt)"><g class="seams" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity=".75">${Array.from({ length: 19 }, (_, i) => `<path d="M${102 + i * 48} ${BELT + 2} l-5 9"/>`).join('')}</g></g>
${[150, 920].concat(wheels).map((x, i) => `<g transform="translate(${x} ${BELT + 16})"><circle r="${i < 2 ? 11 : 7}" fill="${PAPER}" stroke="${INK}" stroke-width="2.8"/><g class="spoke"><path d="M${i < 2 ? -7 : -4} 0 H${i < 2 ? 7 : 4}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g></g>`).join('')}
<g class="items"></g>
<g class="puffs"></g>
${obj([[`M342 152 V112 H374 V152 Z`, C.rust], [`M337 112 H379 V102 H337 Z`, C.rust], [rr(330, 150, 190, 192, 10), C.teal], [rr(330, 150, 190, 46, 10), C.cream]], [['M330 196 H520', 3]])}
${text(412, 182, 'BUILD', 27, INK)}
<circle class="bulb" cx="492" cy="173" r="9" fill="${PAPER}" stroke="${INK}" stroke-width="2.8"/>
<g transform="translate(398 266)"><g class="gA">${obj([[gearPath(41, 10), C.mustard]], [], 'skf-wob')}<circle r="11" fill="${PAPER}" stroke="${INK}" stroke-width="2.8"/></g></g>
<g transform="translate(455 296)"><g class="gB">${obj([[gearPath(25, 6), C.coral]], [], 'skf-wob')}<circle r="7" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/></g></g>
<foreignObject x="412" y="50" width="104" height="104"><sk-icon xmlns="http://www.w3.org/1999/xhtml" name="robot" style="height:104px;display:block" aria-label="the foreman, a robot"></sk-icon></foreignObject>
<g class="say" style="visibility:hidden"><g class="bub"></g></g>
<g class="scan" style="visibility:hidden" stroke="${C.coral}" stroke-width="3" stroke-linecap="round" filter="url(#skf-wob)"><path d="M672 236 V262 M690 234 V266 M708 236 V262"/></g>
${obj([[`M630 ${BELT + 2} V178 Q630 170 638 170 H742 Q750 170 750 178 V${BELT + 2} H730 V228 H650 V${BELT + 2} Z`, C.forest]], [['M690 170 V158', 3]])}
${text(690, 209, 'CHECK', 25, INK)}
<g class="lamp"><circle cx="690" cy="142" r="17" fill="${PAPER}"/><circle class="glow" cx="692" cy="144" r="17" fill="${PAPER}" opacity=".75"/><circle cx="690" cy="142" r="17" fill="none" stroke="${INK}" stroke-width="3.2" filter="url(#skf-wob)"/>
<g class="rays" style="visibility:hidden" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M660 128 L648 122 M690 114 V101 M720 128 L732 122"/></g>
<g class="mark" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"></g></g>
${obj([[rr(958, 446, 116, 30, 6), C.mustard]], [[`M1074 452 L1090 428`, 4]])}
${text(1016, 468, 'SHIP', 21, INK)}
<circle cx="982" cy="${FLOOR - 12}" r="11" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><circle cx="1050" cy="${FLOOR - 12}" r="11" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
<g class="stack"></g>
<g class="fly"></g>
</svg>`;
      const q = s => this.querySelector(s);
      this.el = { items: q('.items'), back: q('.back'), fly: q('.fly'), puffs: q('.puffs'), seams: q('.seams'), spokes: this.querySelectorAll('.spoke'), gA: q('.gA'), gB: q('.gB'), bulb: q('.bulb'),
        glow: q('.lamp .glow'), rays: q('.lamp .rays'), mark: q('.lamp .mark'), scan: q('.scan'), stack: q('.stack'), chute: q('.chute'), say: q('.say'), bub: q('.say .bub'), robot: q('sk-icon'), owner: q('sk-person') };
      this.beatNow = 0; this.beats = STATES.length - 1; this._run = 0; this.gear = 0; this.belt = 0; this.puffs = []; this.frame = 0;
      this.s = this.rest(0);
      this.draw();
      document.addEventListener('sk-still', e => { if (e.detail) { this.hum(false); this.beatTo(this.beatNow, true); } });
    }
    about(n) { return ABOUT[n]; }
    rest(n) { const s = Object.assign({}, REST, STATES[n]); s.items = (s.items || []).map(i => Object.assign({ y: BELT }, i)); return s; }

    // ---- one thing on the line: a page (the work order) or a parcel (the built thing). (x, y) is the middle of its bottom edge.
    item(i) {
      if (i.hid) return '';
      const tilt = i.tilt || 0, g = `<g transform="translate(${n(i.x)} ${n(i.y)}) rotate(${n(tilt)}) scale(1.25)"${i.o != null ? ` opacity="${n(i.o)}"` : ''}>`;
      if (i.k === 'page') return g + `<path d="M-13 -34 H5 L13 -26 V0 H-13 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-7 -22 H6 M-7 -15 H6 M-7 -8 H1" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>`;
      return g + `<path d="M-18 -28 H18 V0 H-18 Z" fill="${PAPER}"/><path d="M-18 -28 H18 V0 H-18 Z" fill="${C.mustard}" opacity=".62" transform="translate(2 2)"/><path d="M-18 -28 H18 V0 H-18 Z M-5 -28 V0 M5 -28 V0" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        (i.ok ? `<circle cx="14" cy="-27" r="10" fill="${PAPER}" stroke="${INK}" stroke-width="2.4"/><path d="M9 -27 l4 5 l7 -10" fill="none" stroke="${C.forest}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>` : '') + '</g>';
    }
    draw() {
      const s = this.s, e = this.el;
      e.items.innerHTML = s.items.filter(i => !i.back && !i.fly).map(i => this.item(i)).join('');
      e.back.innerHTML = s.items.filter(i => i.back).map(i => this.item(i)).join('');
      e.fly.innerHTML = s.items.filter(i => i.fly).map(i => this.item(i)).join('');
      e.stack.innerHTML = STACK.slice(0, s.stack).map((p, k) => this.item({ k: 'parcel', x: p[0], y: p[1], ok: k === s.stack - 1, tilt: [0, -3, 2][k] })).join('');
      e.seams.setAttribute('transform', `translate(${n(((this.belt % 48) + 48) % 48)} 0)`);
      e.spokes.forEach(sp => sp.setAttribute('transform', `rotate(${n(this.belt * 4)})`));
      e.gA.setAttribute('transform', `rotate(${n(this.gear)})`); e.gB.setAttribute('transform', `rotate(${n(-this.gear * 10 / 6 + 12)})`);
      const wob = this.turning ? ['skf-wob', 'skf-wob1', 'skf-wob2'][this.frame % 3] : 'skf-wob';   // lines shimmer only while a part is moving
      [e.gA, e.gB].forEach(g => g.querySelector('.ink').setAttribute('filter', `url(#${wob})`));
      e.bulb.setAttribute('fill', s.bulb ? C.coral : PAPER);
      e.glow.setAttribute('fill', s.lamp === 'red' ? C.coral : s.lamp === 'green' ? C.forest : PAPER);
      e.rays.style.visibility = s.lamp === 'off' ? 'hidden' : '';
      // colour never carries the result alone: the lamp shows a cross or a tick as well
      e.mark.innerHTML = s.lamp === 'red' ? '<path d="M683 135 L697 149 M697 135 L683 149"/>' : s.lamp === 'green' ? `<path d="M681 143 L688 150 L700 134" stroke="${PAPER}"/>` : '';
      e.scan.style.visibility = s.scan ? '' : 'hidden';
      e.chute.style.visibility = s.chute ? '' : 'hidden';
      e.puffs.innerHTML = this.puffs.map(p => `<circle cx="${n(358 + p.dx)}" cy="${n(p.y)}" r="${n(p.r)}" fill="${PAPER}" stroke="${INK}" stroke-width="2.6" opacity="${n(p.o)}"/>`).join('');
      if (s.say !== this._said) {
        this._said = s.say;
        e.say.style.visibility = s.say ? '' : 'hidden';
        if (s.say) { const w = 34 + s.say.length * 10.6; e.bub.innerHTML = obj([[rr(528, 48, w, 46, 14) + ` M530 78 L514 90 L534 86`, '#EEF4F5']], []) + text(528 + w / 2, 79, s.say, 23, INK); }
      }
    }

    // ---- moving: every change is stepped at 12 drawings a second, and stops at once if the beat is cancelled
    tween(ms, fn) {
      const run = this._run, t0 = performance.now(); let last = -1;
      if (S.isStill && S.isStill()) { fn(1, 0); this.draw(); return Promise.resolve(true); }
      return new Promise(res => {
        const tick = now => {
          if (run !== this._run) return res(false);
          const t = Math.min(1, (now - t0) / ms), fr = Math.floor((now - t0) / (1000 / (S.fps || 12)));
          if (fr !== last || t === 1) { const d = fr - last; last = fr; this.frame++; fn(t, d); this.draw(); }
          if (t < 1) requestAnimationFrame(tick); else res(true);
        };
        requestAnimationFrame(tick);
      });
    }
    // The belt carries an item to x. The belt's seams and wheels move exactly as far as the item does.
    ride(i, x, pxPerSec) {
      const from = i.x, belt0 = this.belt, dist = x - from;
      return this.tween(Math.abs(dist) / (pxPerSec || 150) * 1000, t => { i.x = from + dist * t; this.belt = belt0 + dist * t; i.tilt = t < 1 ? (this.frame % 2 ? 1.6 : -1.2) : 0; i.hid = i.x > 345 && i.x < 505; });
    }
    // The machine works: gears turn, the light is on, the chimney puffs.
    work(ms) {
      this.s.bulb = 1; this.turning = true;
      return this.tween(ms, (t, d) => {
        this.gear += 9 * d; this.stepPuffs(d, true);
        if (t === 1) { this.turning = false; this.s.bulb = 0; this.gear = Math.round(this.gear / 36) * 36; }
      }).then(async ok => { if (ok) await this.clearPuffs(); return ok; });
    }
    stepPuffs(d, make) {
      this.puffs.forEach(p => { p.y -= 7 * d; p.r += 0.9 * d; p.o -= 0.13 * d; p.dx += (p.k % 2 ? 1.5 : -1) * d; });
      this.puffs = this.puffs.filter(p => p.o > 0.05);
      if (make && this.frame % 5 === 0) this.puffs.push({ y: 102, r: 7, o: 1, dx: 0, k: this.frame });
    }
    clearPuffs() { return this.puffs.length ? this.tween(600, (t, d) => this.stepPuffs(d, false)) : Promise.resolve(true); }
    along(i, pathD, ms) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', pathD);
      const len = p.getTotalLength();
      return this.tween(ms, t => { const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, pt = p.getPointAtLength(e * len); i.x = pt.x; i.y = pt.y + 14; i.tilt = t < 1 ? (this.frame % 2 ? 4 : -3) : 0; });
    }
    say(words) { this.s.say = words; this.draw(); }

    // ---- the beats
    async play(nb) {
      const s = this.s, it = () => s.items[0], ok = () => true;
      if (nb === 1) {
        const p = { k: 'page', x: 150, y: 286, o: 0, fly: 1 }; s.items = [p];
        const o = this.el.owner; if (o && o.to) o.to('pointLow', 260, 'back');
        await this.tween(520, t => { const e = 1 - Math.pow(1 - t, 2); p.x = 150 + 40 * e; p.y = 286 + 54 * e * e; p.o = Math.min(1, t * 3); p.tilt = -14 * (1 - e); });
        p.fly = 0; this.say('Got it.');
        if (o && o.relax) { await sleep(260); if (this.beatNow === 1) o.relax(360); }
      } else if (nb === 2) {
        this.say('');
        if (!await this.ride(it(), IN)) return;
        it().k = 'parcel';
        if (!await this.work(1500)) return;
        if (!await this.ride(it(), MID)) return;
        this.say('Built.');
      } else if (nb === 3) {
        this.say('');
        if (!await this.ride(it(), GATE)) return;
        s.scan = 1; if (!await this.tween(700, t => { s.scan = t < 1 && this.frame % 3 !== 2 ? 1 : 0; })) return;
        s.lamp = 'red'; this.say('Too slow: 3.1 s');
      } else if (nb === 4) {
        this.say(''); s.lamp = 'off';
        const first = !this._chuteDrawn; this._chuteDrawn = true; s.chute = 1; this.draw();
        if (first && S.drawPaths) await S.drawPaths(this.el.chute.querySelectorAll('path'), 800, { gap: 0.15 });
        const p = it(); p.back = 1;
        if (!await this.along(p, CHUTE, 1500)) return;
        p.hid = 1; p.back = 0; p.x = IN; p.y = BELT; s.bulb = 1; this.say('Go again.');
      } else if (nb === 5) {
        this.say('');
        if (!s.items.length) s.items = [{ k: 'parcel', x: IN, y: BELT, hid: 1 }];
        if (!await this.work(1300)) return;
        if (!await this.ride(it(), GATE)) return;
        s.scan = 1; if (!await this.tween(700, t => { s.scan = t < 1 && this.frame % 3 !== 2 ? 1 : 0; })) return;
        s.lamp = 'green'; it().ok = 1; this.say('1.4 s. Passed!');
      } else if (nb === 6) {
        this.say(''); s.lamp = 'off';
        if (!await this.ride(it(), END)) return;
        if (!await this.hop(it(), 0)) return;
        s.items = []; s.stack = 1; this.say('Shipped.');
      } else if (nb === 7) {
        this.say('');
        if (!await this.hum(true, 2)) return;
        this.say('Next order, please.');
      }
      this.draw();
    }
    hop(i, slot) {
      const x0 = i.x, y0 = i.y, to = STACK[slot]; i.fly = 1;
      return this.tween(460, t => { i.x = x0 + (to[0] - x0) * t; i.y = y0 + (to[1] - y0) * t - 46 * Math.sin(Math.PI * t); i.tilt = 10 * Math.sin(Math.PI * t); });
    }

    // Show beat n. With `instant`, land on its finished drawing. Otherwise finish the beat before it, then play this one.
    beatTo(nb, instant) {
      nb = Math.max(0, Math.min(this.beats, nb));
      this._run++; this._hum = false; this.turning = false; this.puffs = [];
      this.gear = Math.round(this.gear / 36) * 36;
      if (this.el.owner && this.el.owner.reset) this.el.owner.reset();
      const still = S.isStill && S.isStill();
      if (instant || still || nb === 0) { this.beatNow = nb; this.s = this.rest(nb); this._chuteDrawn = !!this.s.chute; this.draw(); this.dispatchEvent(new CustomEvent('sk-beat', { detail: nb, bubbles: true })); return Promise.resolve(); }
      this.s = this.rest(nb - 1); this._chuteDrawn = !!this.s.chute; this.beatNow = nb; this.draw();
      const run = this._run;
      this.dispatchEvent(new CustomEvent('sk-beat', { detail: nb, bubbles: true }));
      return this.play(nb).then(() => { if (run === this._run) { this.s = this.rest(nb); this.draw(); } });
    }

    // ---- running by itself: several orders on the line at once. hum(true) runs until hum(false); hum(true, 2) ships two more and stops.
    // Every third parcel fails its first check and goes round again.
    hum(on, shipCount) {
      if (!on) { if (this._hum) { this._hum = false; this._run++; this.turning = false; this.puffs = []; this.s = this.rest(this.beatNow); this.draw(); } return Promise.resolve(false); }
      if (S.isStill && S.isStill()) return Promise.resolve(true);
      this._run++; const run = this._run; this._hum = true;
      const s = this.s = this.rest(this.beatNow >= 6 ? this.beatNow : 6); s.say = ''; if (shipCount) s.stack = 1; else s.stack = Math.min(s.stack, 2);
      const V = 150 / 12; let made = 0, shipped = 0, since = 99, working = 0, lampFor = 0, t0 = performance.now(), last = -1;
      const chute = document.createElementNS('http://www.w3.org/2000/svg', 'path'); chute.setAttribute('d', CHUTE); const cl = chute.getTotalLength();
      this.dispatchEvent(new CustomEvent('sk-hum', { detail: true, bubbles: true }));
      return new Promise(res => {
        const stop = ok => { this._hum = false; this.turning = false; this.puffs = []; this.dispatchEvent(new CustomEvent('sk-hum', { detail: false, bubbles: true })); res(ok); };
        const tick = now => {
          if (run !== this._run) return stop(false);
          const fr = Math.floor((now - t0) / (1000 / (S.fps || 12)));
          if (fr !== last) {
            const d = Math.min(3, fr - last); last = fr;
            for (let k = 0; k < d; k++) {
              this.frame++; since++;
              if (since > 30 && (!shipCount || made < shipCount)) { since = 0; made++; s.items.push({ k: 'page', x: START - 20, y: BELT, n: made, o: 0 }); }
              this.belt += V;
              for (const i of s.items) {
                if (i.path != null) { // going round again
                  i.path += 0.035; const e = Math.min(1, i.path), pt = chute.getPointAtLength(e * cl); i.x = pt.x; i.y = pt.y + 14; i.tilt = this.frame % 2 ? 4 : -3;
                  if (e >= 1) { i.path = null; i.back = 0; i.x = IN; i.y = BELT; i.again = 1; working = 10; }
                  continue;
                }
                if (i.hopT != null) { i.hopT += 0.2; const t = Math.min(1, i.hopT), to = STACK[Math.min(2, s.stack)]; i.x = END + (to[0] - END) * t; i.y = BELT + (to[1] - BELT) * t - 46 * Math.sin(Math.PI * t); i.tilt = 10 * Math.sin(Math.PI * t); if (t >= 1) { i.gone = 1; shipped++; s.stack = s.stack >= 3 ? 1 : s.stack + 1; } continue; }
                const before = i.x; i.x += V; i.o = Math.min(1, (i.o == null ? 1 : i.o) + 0.4); i.tilt = this.frame % 2 ? 1.6 : -1.2;
                i.hid = i.x > 345 && i.x < 505;
                if (before < IN && i.x >= IN) { i.k = 'parcel'; working = 12; }
                if (before < GATE && i.x >= GATE) {
                  if (i.n % 3 === 2 && !i.again) { s.lamp = 'red'; lampFor = 9; i.path = 0; i.back = 1; s.chute = 1; }
                  else { s.lamp = 'green'; lampFor = 9; i.ok = 1; }
                }
                if (i.x >= END) { i.x = END; i.hopT = 0; i.fly = 1; }
              }
              s.items = s.items.filter(i => !i.gone);
              if (working > 0) { working--; this.gear += 9; }
              this.turning = working > 0; s.bulb = working > 0 ? 1 : 0; this.stepPuffs(1, working > 0);
              if (lampFor > 0 && --lampFor === 0) s.lamp = 'off';
            }
            this.draw();
            if (shipCount && shipped >= shipCount && !s.items.length && !this.puffs.length) { this.gear = Math.round(this.gear / 36) * 36; return stop(true); }
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }
  }
  customElements.define('sk-factory', Factory);
})();
