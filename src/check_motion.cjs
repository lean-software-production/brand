// Checks the kit's motion in a real browser. Run after `python3 src/build_kit.py`, before you commit:
//   node src/check_motion.cjs
// Requires Playwright (`npm i playwright`, or point NODE_PATH at an install) and Chromium or Chrome.
// Set CHROME=/path/to/chromium to use a browser that is already on the machine.
// It opens the gallery, a page that steps, and the motion demos; steps forward and back; turns still
// mode on; and fails on any console error, any cue that leaves its target hidden, or a missing action.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const kit = path.join(root, 'kit');
const index = JSON.parse(fs.readFileSync(path.join(kit, 'index.json'), 'utf8'));
const failures = [];
const fail = (where, what) => { failures.push(`${where}: ${what}`); };

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const open = async (file, query = '') => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const name = path.relative(root, file);
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') fail(name, m.text()); });
    page.on('pageerror', e => fail(name, e.message));
    await page.goto(pathToFileURL(file).href + query);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    return page;
  };

  // 1. The gallery: every motion card plays, and lands finished in still mode.
  let page = await open(path.join(kit, 'index.html'));
  const cards = await page.locator('.demo.motion').count();
  const wanted = index.filter(e => e.kind === 'motion' && !e.html.startsWith('<!doctype')).length;
  if (cards !== wanted) fail('kit/index.html', `${cards} motion cards, but index.json lists ${wanted}`);
  for (const b of await page.locator('button.play').all()) await b.click();
  await page.waitForTimeout(5200);
  await page.locator('#still').check();
  await page.waitForTimeout(200);
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('.demo.motion .sk-off, .demo.motion .sk-w-off')).length);
  if (hidden) fail('kit/index.html', `${hidden} element(s) still hidden after every cue has played`);
  await page.close();

  // 2. Every action index.json promises exists in the script.
  page = await open(path.join(kit, 'index.html'));
  const missing = await page.evaluate(actions => actions.filter(a => {
    if (a.for === 'person') return !SK.PERSON_ACTIONS[a.name];
    if (a.for === 'cat' || a.for === 'dog') return !document.createElement('sk-' + a.for) || !(document.body.appendChild(document.createElement('sk-' + a.for)).actions || {})[a.name];
    const icon = a.for.replace('icon ', ''); return !(SK.ICON_ACTS[icon] || {})[a.name];
  }).map(a => `${a.for} ${a.name}`), index.filter(e => e.kind === 'action'));
  if (missing.length) fail('kit/index.json', 'actions with no movement: ' + missing.join(', '));
  await page.close();

  // 3. The "page that steps" from index.json, saved next to the kit's files: step to the end, back, and again in still mode.
  const whole = index.find(e => e.kind === 'motion' && e.html.startsWith('<!doctype'));
  const tmp = path.join(kit, '.check-page.html');
  fs.writeFileSync(tmp, whole.html.replaceAll('https://lean-software-production.github.io/brand/kit/', ''));
  try {
    for (const query of ['', '?still']) {
      page = await open(tmp, query);
      const max = await page.evaluate(() => SK.current.max);
      for (let i = 0; i < max; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(query ? 50 : 1300); }
      const state = await page.evaluate(() => ({ cur: SK.current.cur, marks: document.querySelectorAll('.sk-mark').length, off: document.querySelectorAll('.sk-w-off, .sk-off').length }));
      if (state.cur !== max || state.marks !== 1 || state.off) fail('page that steps' + query, 'did not finish: ' + JSON.stringify(state));
      for (let i = 0; i < max; i++) await page.keyboard.press('ArrowLeft');
      const back = await page.evaluate(() => ({ cur: SK.current.cur, marks: document.querySelectorAll('.sk-mark').length }));
      if (back.cur !== 0 || back.marks) fail('page that steps' + query, 'did not step back cleanly: ' + JSON.stringify(back));
      await page.close();
    }
  } finally { fs.rmSync(tmp, { force: true }); }

  // 4. The demos in concepts/motion use the kit's files: step each one forward, back, and in still mode.
  const demos = path.join(root, 'concepts', 'motion');
  for (const f of fs.existsSync(demos) ? fs.readdirSync(demos).filter(f => /^\d\d-.*\.html$/.test(f) || f === 'index.html').sort() : []) {
    page = await open(path.join(demos, f));
    for (let i = 0; i < 14; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100); }
    for (let i = 0; i < 6; i++) { await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(60); }
    await page.evaluate(() => SK.setStill(true));
    for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(40); }
    await page.close();
  }

  await browser.close();
  if (failures.length) { console.error('motion check FAILED\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log(`motion check passed: ${cards} gallery cards, ${index.filter(e => e.kind === 'action').length} actions, a stepping page, and the demos (Chromium only)`);
})().catch(e => { console.error(e); process.exit(1); });
