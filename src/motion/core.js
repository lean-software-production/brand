// Sketchbook kit, motion: cues, ink marks, arrows, words, the stepper, still mode and the Reveal adapter.
// A "cue" is one thing that happens when the presenter advances. Declare it in the markup:
//   <div data-step="2" data-cue="fade">…</div>                              this element arrives on step 2
//   <i data-step="3" data-cue="mark" data-for="#rule" data-mark="circle"></i>   on step 3, circle #rule
//   <i data-step="4" data-cue="act" data-for="#anna" data-act="wave"></i>   on step 4, Anna waves
// Source: src/motion/core.js. Do not edit the copy in kit/. How to use it: kit/README.md.
(function () {
  'use strict';
  const S = window.SK = window.SK || {};
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;

  // ---------------------------------------------------------------- still mode: the presenter's switch for the room
  S.setStill = function (on) {
    root.classList.toggle('sk-still', on);
    root.classList.toggle('sk-move', !on);
    try { localStorage.setItem('sk-still', on ? '1' : '0'); } catch (e) {}
    if (on) document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} });
    document.dispatchEvent(new CustomEvent('sk-still', { detail: on }));
  };
  try {
    const saved = localStorage.getItem('sk-still');
    if (saved === '1') root.classList.add('sk-still'); else if (saved === '0') root.classList.add('sk-move');
  } catch (e) {}
  if (/[?&]still\b/.test(location.search)) root.classList.add('sk-still');
  // If the laptop asks for reduced motion and the presenter has not chosen otherwise, start in still mode,
  // so the switch, the styles and every cue agree about which mode the page is in.
  if (!root.classList.contains('sk-move') && !root.classList.contains('sk-still') && matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('sk-still');

  // ---------------------------------------------------------------- drawing a path on, optionally with a pen following the line
  const penMarkup = c => `<g class="sk-pen" style="display:none"><path d="M0 0 L3 -9 L20 -42 L30 -37 L13 -4 Z" fill="${c}" stroke="#2a2724" stroke-width="2" stroke-linejoin="round"/><path d="M0 0 L3 -9 L13 -4 Z" fill="#2a2724"/></g>`;
  S.drawPaths = function (paths, ms, opts) {
    opts = opts || {};
    paths = Array.from(paths);
    const lens = paths.map(p => p.getTotalLength()), total = lens.reduce((a, b) => a + b, 0) || 1;
    const finish = () => paths.forEach(p => { p.style.visibility = ''; p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; });
    if (S.isStill() || opts.instant || !ms) { finish(); return Promise.resolve(); }
    paths.forEach((p, i) => { p.style.visibility = 'hidden'; p.style.strokeDasharray = `${lens[i] + 2} ${lens[i] + 2}`; p.style.strokeDashoffset = lens[i] + 2; });
    const svg = paths[0].ownerSVGElement, token = svg._draw = (svg._draw || 0) + 1;
    let pen = null;
    if (opts.pen) {
      svg.insertAdjacentHTML('beforeend', penMarkup(opts.penColour || '#F76C37'));
      pen = svg.lastElementChild;
      const s = opts.penScale || 1; pen._s = s;
    }
    const t0 = performance.now() + (opts.delay || 0), gap = opts.gap == null ? 0.12 : opts.gap; // a little lift between strokes
    const span = total * (1 + gap * (paths.length - 1));
    return new Promise(res => {
      const tick = now => {
        if (svg._draw !== token || !svg.isConnected) { if (pen) pen.remove(); return res(false); }
        if (S.isStill()) { finish(); if (pen) pen.remove(); return res(true); }
        let t = Math.max(0, Math.min(1, (now - t0) / ms));
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        let at = e * span, lastPt = null, start = 0;
        paths.forEach((p, i) => {
          const done = Math.max(0, Math.min(lens[i], at - start));
          if (done > 0) { p.style.visibility = ''; p.style.strokeDashoffset = lens[i] + 2 - done; }
          if (done > 0 && done < lens[i]) lastPt = p.getPointAtLength(done);
          start += lens[i] + total * gap;
        });
        if (pen) { // the pen only shows while a stroke is being drawn, so it lifts between strokes
          if (lastPt && now >= t0) { pen.style.display = ''; pen.setAttribute('transform', `translate(${lastPt.x} ${lastPt.y}) scale(${pen._s})`); } else pen.style.display = 'none';
        }
        if (t < 1) requestAnimationFrame(tick);
        else { finish(); if (pen) pen.remove(); res(true); }
      };
      requestAnimationFrame(tick);
    });
  };

  // ---------------------------------------------------------------- ink marks: the teacher's pen on top of a slide
  // A small seeded wobble so marks look drawn, and look the same every time.
  function rng(seed) { let s = seed || 7; return () => (s = (s * 16807) % 2147483647, (s & 0xffff) / 0xffff - 0.5); }
  const f = v => Math.round(v * 10) / 10;
  function smooth(pts) {
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f((pts[i][0] + pts[i + 1][0]) / 2)} ${f((pts[i][1] + pts[i + 1][1]) / 2)}`;
    const l = pts[pts.length - 1];
    return d + ` L${f(l[0])} ${f(l[1])}`;
  }
  const MARKS = S.MARKS = {
    underline: (w, h, p, u, r) => [`M${f(p - u * 3)} ${f(p + h + u * 2)} C ${f(p + w * 0.3)} ${f(p + h + u * 5)}, ${f(p + w * 0.65)} ${f(p + h - u)}, ${f(p + w + u * 4)} ${f(p + h + u * 2.5)}`],
    double: (w, h, p, u, r) => [MARKS.underline(w, h, p, u, r)[0], `M${f(p + w + u)} ${f(p + h + u * 7)} C ${f(p + w * 0.6)} ${f(p + h + u * 9)}, ${f(p + w * 0.3)} ${f(p + h + u * 5)}, ${f(p + u * 2)} ${f(p + h + u * 8)}`],
    circle: (w, h, p, u, r) => {
      const cx = p + w / 2, cy = p + h / 2, rx = w / 2 + p * 0.65, ry = h / 2 + p * 0.5, pts = [];
      for (let i = 0; i <= 44; i++) {
        const t = i / 44, a = (-158 + t * 404) * Math.PI / 180, k = 0.95 + 0.1 * t + 0.02 * Math.sin(t * 9);
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
      }
      return [smooth(pts)];
    },
    box: (w, h, p, u, r) => { const a = p * 0.45, x0 = p - a, y0 = p - a * 0.6, x1 = p + w + a, y1 = p + h + a * 0.6, o = u * 3;
      return [`M${f(x0 - o)} ${f(y0 + u)} L${f(x1 + o)} ${f(y0 - u)}`, `M${f(x1 - u)} ${f(y0 - o)} L${f(x1 + u)} ${f(y1 + o)}`, `M${f(x1 + o)} ${f(y1 - u)} L${f(x0 - o)} ${f(y1 + u)}`, `M${f(x0 + u)} ${f(y1 + o)} L${f(x0 - u)} ${f(y0 - o)}`]; },
    strike: (w, h, p, u, r) => [`M${f(p - u * 3)} ${f(p + h * 0.6)} C ${f(p + w * 0.4)} ${f(p + h * 0.5)}, ${f(p + w * 0.7)} ${f(p + h * 0.62)}, ${f(p + w + u * 4)} ${f(p + h * 0.48)}`],
    cross: (w, h, p, u, r) => [`M${f(p)} ${f(p)} L${f(p + w)} ${f(p + h)}`, `M${f(p + w)} ${f(p + u)} L${f(p + u)} ${f(p + h)}`],
    tick: (w, h, p, u, r) => { const s = h * 0.9, x = p - s * 1.15, y = p + h * 0.5; return [`M${f(x)} ${f(y)} L${f(x + s * 0.32)} ${f(y + s * 0.38)} L${f(x + s * 0.9)} ${f(y - s * 0.55)}`]; },
    burst: (w, h, p, u, r) => { const x = p + w + u * 2, y = p - u, out = [];
      for (const deg of [-80, -42, -4]) { const a = deg * Math.PI / 180; out.push(`M${f(x + Math.cos(a) * u * 4)} ${f(y + Math.sin(a) * u * 4)} L${f(x + Math.cos(a) * u * 11)} ${f(y + Math.sin(a) * u * 11)}`); }
      return out; },
    bracket: (w, h, p, u, r) => [`M${f(p - u * 2)} ${f(p - u * 2)} C ${f(p - u * 9)} ${f(p)}, ${f(p - u * 3)} ${f(p + h * 0.42)}, ${f(p - u * 10)} ${f(p + h * 0.5)} C ${f(p - u * 3)} ${f(p + h * 0.58)}, ${f(p - u * 9)} ${f(p + h)}, ${f(p - u * 2)} ${f(p + h + u * 2)}`],
    bracketR: (w, h, p, u, r) => { const x = p + w; return [`M${f(x + u * 2)} ${f(p - u * 2)} C ${f(x + u * 9)} ${f(p)}, ${f(x + u * 3)} ${f(p + h * 0.42)}, ${f(x + u * 10)} ${f(p + h * 0.5)} C ${f(x + u * 3)} ${f(p + h * 0.58)}, ${f(x + u * 9)} ${f(p + h)}, ${f(x + u * 2)} ${f(p + h + u * 2)}`]; },
    scribble: (w, h, p, u, r) => { const pts = [], rows = 3; // highlighter: a fat zigzag behind the words
      for (let i = 0; i <= rows * 2; i++) { const y = p + h * (0.2 + 0.62 * i / (rows * 2)); pts.push([i % 2 ? p + w + u * 2 : p - u * 2, y]); }
      return ['M' + pts.map(q => `${f(q[0])} ${f(q[1])}`).join(' L')]; },
  };
  const MARK_COLOUR = { coral: 'var(--sk-coral)', blue: 'var(--sk-blue)', forest: 'var(--sk-forest)', teal: 'var(--sk-teal)', mustard: 'var(--sk-mustard)', rust: 'var(--sk-rust)', ink: 'var(--sk-ink)', highlighter: 'var(--sk-highlighter)' };

  // Marks that follow the words run line by line when the words wrap; the others go round the whole phrase.
  const LINEWISE = ['underline', 'double', 'strike', 'scribble'];
  // One box per line of text an inline element covers, measured from the start of its first line, in the element's own pixels.
  function lineBoxes(el) {
    const bb = el.getBoundingClientRect(), k = (el.offsetWidth || bb.width) / (bb.width || 1), rects = Array.from(el.getClientRects()).filter(r => r.width > 1), lines = [];
    if (rects.length < 2) return [];
    for (const r of rects) {
      const l = lines.find(q => Math.abs(q.top - r.top) < r.height * 0.5);
      if (l) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); } else lines.push({ left: r.left, right: r.right, top: r.top, height: r.height });
    }
    return lines.map(l => ({ x: (l.left - rects[0].left) * k, y: (l.top - rects[0].top) * k, w: (l.right - l.left) * k, h: l.height * k }));
  }

  // Draw a mark on an element. kind: underline | double | circle | box | strike | cross | tick | burst | bracket | scribble.
  S.mark = function (el, kind, opts) {
    opts = opts || {};
    S.unmark(el, kind);
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), u = fs * 0.045;
    if (cs.position === 'static') el.style.position = 'relative';
    const lines = LINEWISE.includes(kind) ? lineBoxes(el) : [], wrapped = lines.length > 1;
    const w = wrapped ? lines[0].w : el.offsetWidth, h = wrapped ? lines[0].h : el.offsetHeight, p = fs * 0.45;
    const sw = kind === 'scribble' ? h * 0.3 : Math.max(2.5, fs * (opts.weight || 0.085));
    const colour = MARK_COLOUR[opts.colour] || MARK_COLOUR[kind === 'scribble' ? 'highlighter' : kind === 'tick' ? 'forest' : 'coral'];
    const gen = MARKS[kind] || MARKS.underline;
    const inner = (wrapped ? lines : [{ x: 0, y: 0, w, h }]).map(b => `<g transform="translate(${f(b.x)} ${f(b.y)})">` + gen(b.w, b.h, p, u, rng(b.w + b.h)).map(d => `<path d="${d}"/>`).join('') + '</g>').join('');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sk-mark sk-mark-' + kind); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', `0 0 ${f(w + 2 * p)} ${f(h + 2 * p)}`);
    svg.style.cssText = `position:absolute;left:${-p}px;top:${-p}px;width:${w + 2 * p}px;height:${h + 2 * p}px;overflow:visible;pointer-events:none;` + (kind === 'scribble' ? 'mix-blend-mode:multiply;' : '');
    svg.innerHTML = `<g fill="none" stroke="${colour}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round"${kind === 'scribble' ? ' opacity=".9"' : ' filter="url(#sk-wobble-line)"'}>` + inner + '</g>';
    el.appendChild(svg);
    const base = { underline: 380, double: 620, circle: 720, box: 800, strike: 320, cross: 420, tick: 300, burst: 260, bracket: 420, bracketR: 420, scribble: 700 }[kind] || 400;
    return S.drawPaths(svg.querySelectorAll('path'), opts.ms || base * Math.pow(wrapped ? lines.length : 1, 0.7), { instant: opts.instant, pen: opts.pen && !wrapped, penScale: fs / 28, penColour: kind === 'scribble' ? '#FFEEB8' : undefined, gap: kind === 'scribble' ? 0 : 0.25 });
  };
  S.unmark = function (el, kind) { el.querySelectorAll(':scope > .sk-mark' + (kind ? '.sk-mark-' + kind : '')).forEach(m => m.remove()); };

  // ---------------------------------------------------------------- a hand-drawn arrow between two elements
  function layerOf(el) { return el.closest('.sk-layer') || el.offsetParent || document.body; }
  function boxIn(el, layer) {
    const a = el.getBoundingClientRect(), b = layer.getBoundingClientRect(), k = (layer.offsetWidth || b.width) / (b.width || 1);
    return { x: (a.left - b.left) * k, y: (a.top - b.top) * k, w: a.width * k, h: a.height * k };
  }
  // opts: from/to side ("left|right|top|bottom", default chosen from where the two things are), bend (-1…1), colour, gap, pen, instant
  S.connect = function (fromEl, toEl, opts) {
    opts = opts || {};
    const layer = layerOf(fromEl);
    if (getComputedStyle(layer).position === 'static') layer.style.position = 'relative';
    const A = boxIn(fromEl, layer), B = boxIn(toEl, layer), fs = parseFloat(getComputedStyle(fromEl).fontSize);
    const gap = (opts.gap == null ? 0.35 : +opts.gap) * fs;
    const ac = [A.x + A.w / 2, A.y + A.h / 2], bc = [B.x + B.w / 2, B.y + B.h / 2];
    const horiz = Math.abs(bc[0] - ac[0]) > Math.abs(bc[1] - ac[1]);
    const side = (box, s, g) => s === 'left' ? [box.x - g, box.y + box.h / 2] : s === 'right' ? [box.x + box.w + g, box.y + box.h / 2] : s === 'top' ? [box.x + box.w / 2, box.y - g] : [box.x + box.w / 2, box.y + box.h + g];
    const fromSide = opts.from || (horiz ? (bc[0] > ac[0] ? 'right' : 'left') : (bc[1] > ac[1] ? 'bottom' : 'top'));
    const toSide = opts.to || (horiz ? (bc[0] > ac[0] ? 'left' : 'right') : (bc[1] > ac[1] ? 'top' : 'bottom'));
    const p0 = side(A, fromSide, gap), p1 = side(B, toSide, gap * 1.3);
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy) || 1, bend = (opts.bend == null ? 0.18 : +opts.bend) * len;
    const c = [p0[0] + dx / 2 - dy / len * bend, p0[1] + dy / 2 + dx / len * bend];
    const hl = Math.max(fs * 0.55, 10);
    // An arrowhead at `pt`, for a line arriving from `from`.
    const headAt = (pt, from) => { const a = Math.atan2(pt[1] - from[1], pt[0] - from[0]), q = t => `${f(pt[0] - Math.cos(a + t) * hl)} ${f(pt[1] - Math.sin(a + t) * hl)}`; return `<path d="M${q(0.5)} L${f(pt[0])} ${f(pt[1])} L${q(-0.5)}"/>`; };
    const heads = (opts.head === 'none' ? '' : headAt(p1, c)) + (opts.head === 'both' ? headAt(p0, c) : '');
    // A label sits beside the middle of the line, on the outside of the bend, on a little paper so the line never runs through the words.
    let label = '';
    if (opts.label) {
      const s = bend < 0 ? -1 : bend > 0 ? 1 : (dx >= 0 ? -1 : 1), nx = -dy / len * s, ny = dx / len * s, off = fs * (opts.labelOff == null ? 0.95 : +opts.labelOff);
      const m = [(p0[0] + 2 * c[0] + p1[0]) / 4 + nx * off, (p0[1] + 2 * c[1] + p1[1]) / 4 + ny * off];
      const tc = MARK_COLOUR[opts.colour] ? `var(--sk-${opts.colour}-text, var(--sk-text))` : 'var(--sk-text)';
      label = `<text class="sk-arrow-label" x="${f(m[0])}" y="${f(m[1])}" text-anchor="${Math.abs(nx) > 0.6 ? (nx > 0 ? 'start' : 'end') : 'middle'}" dominant-baseline="middle" font-size="${f(fs * 1.05)}" fill="${tc}" stroke="var(--sk-page, #FCF9F3)" stroke-width="${f(fs * 0.3)}" stroke-linejoin="round" paint-order="stroke" style="font-family:var(--sk-font-label)"></text>`;
    }
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sk-connect'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;';
    svg.setAttribute('viewBox', `0 0 ${layer.offsetWidth} ${layer.offsetHeight}`);
    const colour = MARK_COLOUR[opts.colour] || 'var(--sk-connector, #36545C)';
    svg.innerHTML = `<g fill="none" stroke="${colour}" stroke-width="${f(Math.max(3, fs * 0.11))}" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-wobble-line)">` +
      `<path class="sk-shaft" d="M${f(p0[0])} ${f(p0[1])} Q${f(c[0])} ${f(c[1])} ${f(p1[0])} ${f(p1[1])}"/>${heads}</g>` + label;
    layer.appendChild(svg);
    const ms = opts.ms || Math.max(420, Math.min(900, len * 2.2)), text = svg.querySelector('.sk-arrow-label');
    if (text) { text.textContent = opts.label; if (!opts.instant && !S.isStill()) text.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], { duration: ms + 200, fill: 'backwards' }); }
    const done = S.drawPaths(svg.querySelectorAll('path'), ms, { instant: opts.instant, pen: opts.pen, penScale: fs / 26, gap: 0.2 });
    svg.done = done;
    return svg;
  };

  // Something travels along a line, once: a dot, a page or a parcel going from one place to the next. It leaves the drawing as it found it.
  // `path` is any SVG path (or an arrow made by S.connect). opts: kind (dot | page | parcel), colour, size, ms, instant.
  S.flow = function (path, opts) {
    opts = opts || {};
    if (path && path.tagName.toLowerCase() !== 'path') path = path.querySelector('.sk-shaft, path');
    if (!path) return Promise.resolve(false);
    const svg = path.ownerSVGElement;
    svg.querySelectorAll('.sk-token').forEach(t => t.remove());
    const token = svg._flow = (svg._flow || 0) + 1;
    if (opts.instant || S.isStill()) return Promise.resolve(true);
    const len = path.getTotalLength(), ms = opts.ms || Math.max(1100, Math.min(2000, len * 3.2));
    const sw = parseFloat(getComputedStyle(path).strokeWidth) || 4, s = opts.size || sw * 3, col = MARK_COLOUR[opts.colour] || 'var(--sk-coral)', ink = 'stroke="#2a2724" stroke-width="' + f(Math.max(2, s * 0.22)) + '" stroke-linejoin="round"';
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'sk-token');
    g.innerHTML = opts.kind === 'page' ? `<path d="M${f(-s * 0.8)} ${f(-s * 1.1)} H${f(s * 0.3)} L${f(s * 0.8)} ${f(-s * 0.6)} V${f(s * 1.1)} H${f(-s * 0.8)} Z" fill="#fff" ${ink}/><path d="M${f(-s * 0.4)} ${f(-s * 0.2)} H${f(s * 0.4)} M${f(-s * 0.4)} ${f(s * 0.4)} H${f(s * 0.2)}" fill="none" ${ink}/>`
      : opts.kind === 'parcel' ? `<path d="M${f(-s)} ${f(-s * 0.8)} H${f(s)} V${f(s * 0.8)} H${f(-s)} Z" fill="${col}" ${ink}/><path d="M0 ${f(-s * 0.8)} V${f(s * 0.8)}" fill="none" ${ink}/>`
      : `<circle r="${f(s * 0.8)}" fill="${col}" ${ink}/>`;
    (path.parentNode.getAttribute('filter') ? path.parentNode.parentNode : path.parentNode).appendChild(g);
    const t0 = performance.now(); let last = -1;
    return new Promise(res => {
      const tick = now => {
        if (svg._flow !== token || !svg.isConnected || S.isStill()) { g.remove(); return res(false); }
        const t = Math.min(1, (now - t0) / ms), fr = Math.floor((now - t0) / (1000 / (S.fps || 12)));
        if (fr !== last || t === 1) { // drawn frames, like the figures
          last = fr;
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, pt = path.getPointAtLength(e * len);
          g.setAttribute('transform', `translate(${f(pt.x)} ${f(pt.y)})`);
          g.setAttribute('opacity', t < 0.08 ? f(t / 0.08) : t > 0.9 ? f((1 - t) / 0.1) : 1);
        }
        if (t < 1) requestAnimationFrame(tick); else { g.remove(); res(true); }
      };
      requestAnimationFrame(tick);
    });
  };

  // ---------------------------------------------------------------- words that arrive as they are said
  // Wrap each word of an element in a span, once. Words keep their place, so nothing moves when they appear.
  S.words = function (el) {
    if (el._words) return el._words;
    const out = [];
    const walk = node => Array.from(node.childNodes).forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) return frag.appendChild(document.createTextNode(tok));
          const s = document.createElement('span'); s.className = 'sk-w'; s.textContent = tok; frag.appendChild(s); out.push(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && !c.matches('svg, .sk-fix, .sk-w, sk-icon, sk-person, sk-cat, sk-dog')) walk(c);
    });
    walk(el);
    return el._words = out;
  };
  const stopSay = el => { (el._sayT || []).forEach(clearTimeout); el._sayT = []; el._say = (el._say || 0) + 1; return el._say; };
  S.unsay = function (el) { stopSay(el); S.words(el).forEach(w => { w.classList.add('sk-w-off'); w.classList.remove('sk-w-in'); }); };
  // The words appear one after another. opts.times: seconds for each word, counted from the start of the cue (from a transcript);
  // otherwise opts.pace: milliseconds for a word of average length (default 250, a little quicker than speech).
  S.say = function (el, opts) {
    opts = opts || {};
    const ws = S.words(el), token = stopSay(el);
    if (opts.instant || S.isStill() || !ws.length) { ws.forEach(w => w.classList.remove('sk-w-off', 'sk-w-in')); return Promise.resolve(true); }
    let times = opts.times;
    if (!times) { const pace = opts.pace || 250; let t = 0; times = ws.map(w => { const at = t; t += pace * (0.55 + 0.09 * Math.min(12, w.textContent.length)) / 1000; return at; }); }
    ws.forEach(w => { w.classList.add('sk-w-off'); w.classList.remove('sk-w-in'); });
    return new Promise(res => ws.forEach((w, i) => el._sayT.push(setTimeout(() => {
      if (el._say !== token) return res(false);
      w.classList.remove('sk-w-off'); w.classList.add('sk-w-in');
      if (i === ws.length - 1) res(true);
    }, (times[i] != null ? times[i] : times[times.length - 1] || 0) * 1000))));
  };

  // ---------------------------------------------------------------- a correction: strike the word, write the better one above it
  S.uncorrect = function (el) { el._fix = (el._fix || 0) + 1; el.querySelectorAll(':scope > .sk-fix').forEach(x => x.remove()); S.unmark(el, 'strike'); el.classList.remove('sk-struck'); };
  S.correct = function (el, text, opts) {
    opts = opts || {};
    S.uncorrect(el);
    const token = el._fix, instant = opts.instant || S.isStill();
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const fix = document.createElement('span'); fix.className = 'sk-fix' + (opts.align === 'right' ? ' sk-fix-right' : ''); fix.textContent = text;
    if (!instant) fix.classList.add('sk-off');
    el.appendChild(fix); el.classList.add('sk-struck');
    const struck = S.mark(el, 'strike', { colour: opts.colour, instant });
    if (instant) return Promise.resolve(true);
    return struck.then(() => new Promise(res => setTimeout(() => {
      if (el._fix !== token) return res(false);
      fix.dataset.cueStyle = 'write'; fix.classList.remove('sk-off'); fix.classList.add('sk-in');
      setTimeout(() => res(true), 900);
    }, 140)));
  };

  // ---------------------------------------------------------------- a box that is drawn on: its outline first, then what is inside
  S.sketch = function (el, opts) {
    opts = opts || {};
    const token = el._sk = (el._sk || 0) + 1;
    el.querySelectorAll(':scope > .sk-sketch').forEach(s => { s._draw = -1; s.remove(); });
    el.classList.remove('sk-off', 'sk-sketching', 'sk-sketched');
    if (opts.instant || S.isStill()) return Promise.resolve(true);
    const b = getComputedStyle(el, '::before'), own = getComputedStyle(el), src = parseFloat(b.borderTopWidth) ? b : own;
    const bw = parseFloat(src.borderTopWidth) || 3, colour = parseFloat(src.borderTopWidth) ? src.borderTopColor : 'var(--sk-line)';
    const w = el.offsetWidth, h = el.offsetHeight, i = bw / 2, r = Math.max(2, Math.min(parseFloat(src.borderTopLeftRadius) || 8, w / 2 - bw, h / 2 - bw));
    if (own.position === 'static') el.style.position = 'relative';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sk-sketch'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;';
    // one pen stroke, clockwise from the top left, running a little past where it began
    svg.innerHTML = `<path fill="none" stroke="${colour}" stroke-width="${f(bw)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-wobble-soft)" d="M${f(i + r)} ${f(i)} H${f(w - i - r)} Q${f(w - i)} ${f(i)} ${f(w - i)} ${f(i + r)} V${f(h - i - r)} Q${f(w - i)} ${f(h - i)} ${f(w - i - r)} ${f(h - i)} H${f(i + r)} Q${f(i)} ${f(h - i)} ${f(i)} ${f(h - i - r)} V${f(i + r)} Q${f(i)} ${f(i)} ${f(i + r)} ${f(i)} h${f(Math.min(10, w * 0.05))}"/>`;
    el.appendChild(svg); el.classList.add('sk-sketching');
    return S.drawPaths(svg.querySelectorAll('path'), opts.ms || Math.max(520, Math.min(1100, (w + h) * 1.1)), { pen: opts.pen, penScale: parseFloat(own.fontSize) / 26 }).then(ok => {
      if (el._sk !== token) return false;
      el.classList.remove('sk-sketching'); el.classList.add('sk-sketched');
      return new Promise(res => setTimeout(() => { if (el._sk === token) { svg.remove(); el.classList.remove('sk-sketched'); } res(true); }, 340));
    });
  };

  // <sk-arrow> the kit's connector, redrawn so it can draw itself. kind="loop" is the loop-back arrow, kind="down" points down.
  class Arrow extends HTMLElement {
    connectedCallback() {
      if (this._ready) return; this._ready = true;
      const kind = this.getAttribute('kind') || 'right';
      if (kind === 'loop') this.innerHTML = '<svg class="sk-loop" viewBox="0 0 1000 70" aria-hidden="true" style="overflow:visible"><g fill="none" stroke="var(--sk-loop)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-wobble-soft)"><path d="M960 6 C 950 50, 820 54, 500 54 C 180 54, 50 50, 40 10"/><path d="M27 26 L40 9 L57 22"/></g></svg>';
      else if (kind === 'down') this.innerHTML = '<svg viewBox="0 0 20 40" aria-hidden="true" style="height:1.6em;width:.8em;display:block"><g fill="none" stroke="var(--sk-connector)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-wobble-line)"><path d="M10 4 L10 31"/><path d="M4 24 L10 32 L16 24"/></g></svg>';
      else this.innerHTML = '<svg class="sk-arrow" viewBox="0 0 40 20" aria-hidden="true" style="display:block"><g fill="none" stroke="var(--sk-connector)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" filter="url(#sk-wobble-line)"><path d="M4 10 L31 10"/><path d="M24 4 L32 10 L24 16"/></g></svg>';
    }
    draw(instant) { return S.drawPaths(this.querySelectorAll('path'), this.getAttribute('kind') === 'loop' ? 1100 : 360, { instant, gap: 0.2, pen: this.hasAttribute('pen'), penScale: this.getAttribute('kind') === 'loop' ? 1.7 : 0.5 }); }
    blank() { const svg = this.querySelector('svg'); svg._draw = (svg._draw || 0) + 1; this.querySelectorAll('path').forEach(p => { p.style.visibility = 'hidden'; }); svg.querySelectorAll('.sk-pen').forEach(p => p.remove()); }
  }
  customElements.define('sk-arrow', Arrow);

  // ---------------------------------------------------------------- cues
  const CSS_CUES = ['appear', 'fade', 'pop', 'stamp', 'slap', 'drop', 'left', 'right', 'write', 'grow'];
  // A cue's target is looked up inside its own slide first, so a copied slide never points back at the original.
  const targetOf = el => {
    if (!el.dataset.for) return el;
    const scope = el.closest ? el.closest('.reveal section, .sk-layer') : null;
    const inScope = scope ? scope.querySelectorAll(el.dataset.for) : [];
    if (inScope.length > 1) console.warn('sk: more than one match for', el.dataset.for, 'on this slide; using the first');
    return inScope[0] || document.querySelector(el.dataset.for);
  };
  // Other lookups a cue makes (the far end of an arrow, the elements a class cue changes) stay on its own slide too.
  const scopeOf = el => (el.closest && el.closest('.reveal section, .sk-layer')) || document;
  const allIn = (el, sel) => { const s = scopeOf(el); return Array.from(s.matches && s.matches(sel) ? [s] : []).concat(Array.from(s.querySelectorAll(sel))); };
  const oneIn = (el, sel) => scopeOf(el).querySelector(sel) || document.querySelector(sel);
  const optsOf = el => ({ colour: el.dataset.colour, pen: el.dataset.pen != null, ms: el.dataset.ms ? +el.dataset.ms : undefined, from: el.dataset.from, to: el.dataset.side, bend: el.dataset.bend, gap: el.dataset.gap, label: el.dataset.label, labelOff: el.dataset.labelOff, head: el.dataset.head });
  const LAZY = ['class', 'flow'];   // cues whose target may not exist until an earlier cue has made it

  // Put a cue in its "before" state.
  S.prep = function (el) {
    const cue = el.dataset.cue || 'appear', t = targetOf(el);
    if (!t && !LAZY.includes(cue)) return console.warn('sk: cue has no target', el);
    if (CSS_CUES.includes(cue)) { t.classList.remove('sk-in', 'sk-done'); t.classList.add('sk-off'); }
    else if (cue === 'say') S.unsay(t);
    else if (cue === 'beat') { if (t.beatTo) t.beatTo(Math.min(t.beatNow, +el.dataset.beat - 1), true); }   // a scene with its own beats (see factory.js)
    else if (cue === 'correct') S.uncorrect(t);
    else if (cue === 'sketch') { t._sk = (t._sk || 0) + 1; t.querySelectorAll(':scope > .sk-sketch').forEach(s => { s._draw = -1; s.remove(); }); t.classList.remove('sk-sketching', 'sk-sketched'); t.classList.add('sk-off'); }
    else if (cue === 'flow') { if (t) { const svg = t.ownerSVGElement || t; svg._flow = (svg._flow || 0) + 1; svg.querySelectorAll('.sk-token').forEach(x => x.remove()); } }
    else if (cue === 'sweep') { t.classList.add('sk-now', 'sk-hl-off'); }
    else if (cue === 'fill') { if (el._before == null) el._before = { v: t.style.getPropertyValue('--sk-value'), now: t.getAttribute('aria-valuenow') }; t.classList.add('sk-meter-cue', 'sk-now'); t.style.setProperty('--sk-value', el._before.v); if (el._before.now != null) t.setAttribute('aria-valuenow', el._before.now); }
    else if (cue === 'text') { if (el._before == null) el._before = t.innerHTML; t.innerHTML = el._before; }
    else if (cue === 'class') { allIn(el, el.dataset.for).forEach(x => x.classList.remove(...el.dataset.class.split(' '))); }
    else if (cue === 'act') { if (t.reset) t.reset(); }
    else if (cue === 'icon') { if (t.prep) t.prep(el.dataset.act || 'draw'); }
    else if (cue === 'mark') S.unmark(t, el.dataset.mark);
    else if (cue === 'connect') { if (el._svg) { el._svg._draw = -1; el._svg.remove(); el._svg = null; } }
    else if (cue === 'draw') { if (t.blank) t.blank(); else { const svg = t.ownerSVGElement || t; svg._draw = (svg._draw || 0) + 1; t.querySelectorAll('path,line,polyline').forEach(p => { p.style.visibility = 'hidden'; }); } }
  };
  // Play a cue. instant = land on its finished state with no movement (still mode, deep links, stepping back).
  S.show = function (el, instant) {
    const cue = el.dataset.cue || 'appear', t = targetOf(el);
    if (!t && !LAZY.includes(cue)) return;
    instant = instant || S.isStill();
    if (cue === 'beat') { if (t.beatTo) t.beatTo(+el.dataset.beat, instant); }
    else if (cue === 'say') S.say(t, { instant, pace: +el.dataset.pace || undefined, times: el.dataset.times ? el.dataset.times.split(',').map(Number) : undefined });
    else if (cue === 'correct') S.correct(t, el.dataset.text, { instant, colour: el.dataset.colour, align: el.dataset.align });
    else if (cue === 'sketch') S.sketch(t, { instant, pen: el.dataset.pen != null, ms: +el.dataset.ms || undefined });
    else if (cue === 'flow') { if (t) S.flow(t, { instant, kind: el.dataset.kind, colour: el.dataset.colour, ms: +el.dataset.ms || undefined, size: +el.dataset.size || undefined }); }
    else if (CSS_CUES.includes(cue)) { t.classList.remove('sk-off'); t.classList.toggle('sk-in', !instant); t.classList.toggle('sk-done', !!instant); t.dataset.cueStyle = cue; }
    else if (cue === 'sweep') { t.offsetWidth; t.classList.toggle('sk-now', !!instant); t.classList.remove('sk-hl-off'); }
    else if (cue === 'fill') { t.offsetWidth; t.classList.toggle('sk-now', !!instant); t.style.setProperty('--sk-value', el.dataset.value); if (el.dataset.now) t.setAttribute('aria-valuenow', el.dataset.now); }
    else if (cue === 'text') { t.innerHTML = el.dataset.text; if (!instant) t.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); }
    else if (cue === 'class') { allIn(el, el.dataset.for).forEach(x => x.classList.add(...el.dataset.class.split(' '))); }
    else if (cue === 'act') { if (instant) t.settle && t.settle(el.dataset.act); else t.play && t.play(el.dataset.act); }
    else if (cue === 'icon') { if (instant) t.settle && t.settle(el.dataset.act || 'draw'); else t.play && t.play(el.dataset.act || 'draw'); }
    else if (cue === 'mark') S.mark(t, el.dataset.mark, Object.assign(optsOf(el), { instant }));
    else if (cue === 'connect') { S.prep(el); el._svg = S.connect(t, oneIn(el, el.dataset.to), Object.assign(optsOf(el), { instant, to: el.dataset.side })); if (el.dataset.name) el._svg.classList.add('sk-c-' + el.dataset.name); }
    else if (cue === 'draw') { if (t.draw) t.draw(instant); else S.drawPaths(t.querySelectorAll('path,line,polyline'), +el.dataset.ms || 900, { instant, pen: el.dataset.pen != null, penScale: +el.dataset.penScale || 1, gap: 0.1 }); }
  };
  S.hide = S.prep;

  // ---------------------------------------------------------------- the stepper: one advance, one cue (or one small group)
  S.stage = function (scope, opts) {
    scope = scope || document; opts = opts || {};
    const cues = Array.from(scope.querySelectorAll('[data-step]'));
    const max = cues.reduce((m, c) => Math.max(m, +c.dataset.step), 0);
    const st = { cur: 0, max, cues, timers: [] };
    const at = n => cues.filter(c => +c.dataset.step === n);
    const clearTimers = () => { st.timers.forEach(t => clearTimeout(t.id)); st.timers = []; };
    const later = (c, d) => { const t = { c, id: setTimeout(() => { st.timers = st.timers.filter(x => x !== t); S.show(c); }, d) }; st.timers.push(t); };
    // Land everything up to the current step in its finished state: cancels motion in flight and anything still waiting on a delay.
    st.finish = () => { clearTimers(); for (let s = 1; s <= st.cur; s++) at(s).forEach(c => S.show(c, true)); };
    cues.forEach(S.prep);
    st.go = function (n, instant) {
      n = Math.max(0, Math.min(max, n));
      if (n > st.cur) {
        if (st.busy()) st.finish(); else clearTimers();
        for (let s = st.cur + 1; s <= n; s++) at(s).forEach(c => {
          const quick = instant || s < n, d = +c.dataset.delay || 0;
          if (quick || !d || S.isStill()) S.show(c, quick); else later(c, d);
        });
        st.t0 = performance.now();
      } else if (n < st.cur) {
        clearTimers();
        const hidden = [];
        for (let s = st.cur; s > n; s--) at(s).forEach(c => { S.hide(c); hidden.push(c); });
        // Anything an earlier step left in place (a pose, a meter value) goes back to how that step left it.
        const again = new Set();
        hidden.forEach(c => { const t = targetOf(c); cues.filter(o => +o.dataset.step <= n && targetOf(o) === t && o.dataset.cue === c.dataset.cue && !CSS_CUES.includes(o.dataset.cue || 'appear')).forEach(o => again.add(o)); });
        cues.filter(c => again.has(c)).forEach(c => S.show(c, true));
      } else if (instant === 'replay') { clearTimers(); at(n).forEach(c => { S.hide(c); }); requestAnimationFrame(() => at(n).forEach(c => { const d = +c.dataset.delay || 0; if (d && !S.isStill()) later(c, d); else S.show(c); })); st.t0 = performance.now(); }
      st.cur = n;
      if (opts.hash !== false) history.replaceState(null, '', n ? '#step=' + n : location.pathname + location.search);
      document.dispatchEvent(new CustomEvent('sk-step', { detail: st }));
    };
    // "Busy" = the last advance may still be moving (2.5s is longer than any cue except a scene's beat, which finishes itself).
    st.busy = () => st.timers.length > 0 || (st.t0 && performance.now() - st.t0 < 2500);
    document.addEventListener('sk-still', e => { if (e.detail) st.finish(); });
    st.next = () => st.go(st.cur + 1); st.back = () => st.go(st.cur - 1); st.replay = () => st.go(st.cur, 'replay');
    // In time with a voice: a cue with data-at="12.4" gives its step a time in seconds. The same slide still works by hand.
    st.times = [];
    for (let s = 1; s <= max; s++) { const a = at(s).map(c => parseFloat(c.dataset.at)).filter(isFinite); st.times[s] = a.length ? Math.min(...a) : null; }
    st.hasTimes = st.times.some(t => t != null);
    st.stepAt = t => { let n = 0; for (let s = 1; s <= max; s++) if (st.times[s] != null && st.times[s] <= t) n = s; return n; };
    st.stopTimed = () => { st.clock = (st.clock || 0) + 1; st.playing = false; document.dispatchEvent(new CustomEvent('sk-step', { detail: st })); };
    // Play the steps at their times, from the top (or from `from` seconds).
    st.playTimed = from => {
      st.stopTimed(); st.go(0);
      const clock = st.clock, t0 = performance.now() - (+from || 0) * 1000, end = Math.max(...st.times.filter(t => t != null));
      st.playing = true; document.dispatchEvent(new CustomEvent('sk-step', { detail: st }));
      const tick = now => {
        if (clock !== st.clock) return;
        const t = (now - t0) / 1000, n = st.stepAt(t);
        if (n > st.cur) st.go(n);
        if (t < end) requestAnimationFrame(tick); else st.stopTimed();
      };
      requestAnimationFrame(tick);
    };
    // Follow a recording: the steps keep up with an <audio> or <video>, and scrubbing back steps back.
    st.follow = media => {
      const sync = () => { const n = st.stepAt(media.currentTime); if (n !== st.cur) st.go(n, media.paused || media.seeking || n < st.cur || n > st.cur + 1); };
      let raf = 0; const loop = () => { sync(); if (!media.paused) raf = requestAnimationFrame(loop); };
      media.addEventListener('play', () => { cancelAnimationFrame(raf); loop(); }); media.addEventListener('seeked', sync); media.addEventListener('timeupdate', sync);
    };
    const track = scope.querySelector('audio[data-sk-track], video[data-sk-track]');
    if (track && st.hasTimes) st.follow(track);
    if (st.hasTimes && /[?&]play\b/.test(location.search)) setTimeout(() => st.playTimed(), 700);
    // Marks and arrows are measured from the words, so redo them when the fonts arrive or the slide changes size.
    st.refresh = () => cues.filter(c => +c.dataset.step <= st.cur && ['mark', 'connect', 'correct'].includes(c.dataset.cue)).forEach(c => S.show(c, true));
    const m = /step=(\d+)/.exec(location.hash);
    if (m) { st.go(+m[1], true); if (document.fonts) document.fonts.ready.then(st.refresh); }
    let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(st.refresh, 150); });
    if (opts.keys !== false) document.addEventListener('keydown', e => {
      const ctl = e.target.closest('input,textarea,select,button,a,summary,[contenteditable]');
      if (ctl && (e.key === ' ' || e.key === 'Enter' || ctl.matches('input,textarea,select,[contenteditable]'))) return;  // a focused control keeps its own keys
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); st.next(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); st.back(); }
      else if (e.key === 'r') st.replay();
      else if (e.key === 'm') S.setStill(!S.isStill());
      else if (e.key === 'Home') st.go(0);
      else if (e.key === 'End') st.go(max, true);
    });
    S.current = st;
    return st;
  };

  // ---------------------------------------------------------------- Reveal adapter: fragments drive the cues
  // Mark a cue as a fragment: <div class="fragment custom" data-cue="appear">. Reveal owns the order; we play the cue.
  // A cue with data-auto and no fragment class plays each time its slide arrives.
  S.reveal = function (deck) {
    const all = sec => Array.from((sec || deck.getRevealElement()).querySelectorAll('[data-cue]'));
    const isFrag = c => c.classList.contains('fragment');
    const seen = new WeakSet();   // slides that have already played their arrival cue
    let timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    // Land a slide in its finished state for where the deck is now: no movement, nothing replayed.
    const settleSlide = sec => { if (!sec) return; all(sec).forEach(c => {
      if (isFrag(c)) { if (c.classList.contains('visible')) S.show(c, true); else S.prep(c); }
      else if (c.dataset.auto != null) S.show(c, true);
    }); };
    // Arriving: fragments land as they stand; an arrival cue (data-auto) plays the first time the slide is reached going forwards.
    const arrive = (sec, forwards) => {
      clearTimers();
      const first = forwards && !seen.has(sec) && !S.isStill();
      seen.add(sec);
      all(sec).forEach(c => {
        if (isFrag(c)) { if (c.classList.contains('visible')) S.show(c, true); else S.prep(c); }
        else if (c.dataset.auto != null) { if (first && c.dataset.auto !== 'instant') { S.prep(c); timers.push(setTimeout(() => S.show(c), +c.dataset.delay || 350)); } else S.show(c, true); }  // data-auto="instant": always arrives finished (for a match cut)
      });
    };
    const applyStill = () => deck.configure({ transition: S.isStill() ? 'none' : (deck._skmTransition || 'fade') });
    let lastH = 0;
    deck.on('ready', e => { deck._skmTransition = deck.getConfig().transition; all().forEach(S.prep); lastH = e.indexh; arrive(e.currentSlide, true); applyStill(); if (document.fonts) document.fonts.ready.then(() => settleMarks(deck.getCurrentSlide())); });
    deck.on('slidechanged', e => { clearTimers(); settleSlide(e.previousSlide); arrive(e.currentSlide, e.indexh > lastH); lastH = e.indexh; });
    // A match cut: two neighbouring slides with the same data-match change with no fade, so whatever sits in the same spot on both holds the eye.
    deck.on('beforeslidechange', e => { const from = deck.getCurrentSlide(), to = deck.getSlide(e.indexh, e.indexv); root.classList.toggle('sk-cut', !!(from && to && from.dataset.match && from.dataset.match === to.dataset.match)); });
    deck.on('fragmentshown', e => {
      // Finish whatever the last advance left moving, then play this one.
      clearTimers();
      all(deck.getCurrentSlide()).filter(c => !e.fragments.includes(c)).forEach(c => { if (!isFrag(c) || c.classList.contains('visible')) { if (isFrag(c) || c.dataset.auto != null) S.show(c, true); } });
      e.fragments.forEach(c => { if (c.dataset.cue) S.show(c); });
    });
    deck.on('fragmenthidden', e => {
      const sec = deck.getCurrentSlide();
      e.fragments.forEach(c => { if (c.dataset.cue) S.hide(c); });
      all(sec).filter(c => isFrag(c) && c.classList.contains('visible') && !CSS_CUES.includes(c.dataset.cue || 'appear') && e.fragments.some(h => targetOf(h) === targetOf(c) && h.dataset.cue === c.dataset.cue)).forEach(c => S.show(c, true));
    });
    // Marks and arrows are measured from the words: redo them when fonts arrive or the deck is resized.
    const settleMarks = sec => all(sec).filter(c => ['mark', 'connect', 'correct'].includes(c.dataset.cue) && (!isFrag(c) || c.classList.contains('visible'))).forEach(c => S.show(c, true));
    deck.on('resize', () => settleMarks(deck.getCurrentSlide()));
    document.addEventListener('sk-still', e => { applyStill(); if (e.detail) { clearTimers(); settleSlide(deck.getCurrentSlide()); } });
    // Print and PDF (?print-pdf): no movement, and every cue on every slide lands finished. Use pdfSeparateFragments: false so each slide prints once.
    if (/print-pdf/.test(location.search)) {
      root.classList.add('sk-still');
      const finishAll = () => all().forEach(c => { if (isFrag(c) || c.dataset.auto != null) S.show(c, true); });
      deck.on('pdf-ready', () => { finishAll(); if (document.fonts) document.fonts.ready.then(finishAll); });
    }
  };

  // <body data-sk="stage"> starts the stepper for the page: arrow keys, r to replay a step, m for still mode.
  // A click on an element marked data-sk-advance also advances (controls inside it keep their own clicks).
  document.addEventListener('DOMContentLoaded', () => {
    if (S.defs) S.defs();
    if (document.body.dataset.sk !== 'stage') return;
    const st = S.stage(document);
    document.querySelectorAll('[data-sk-advance]').forEach(el => el.addEventListener('click', e => { if (!e.target.closest('button,a,input,select,label,[data-noadvance]')) st.next(); }));
  });
})();
