/* Browser audits for one or more pages, as CLAUDE.md asks before a change is called done.
   Usage (site served by python tools/serve.py on port 8765):  node tools/audit.js <slug> [<slug> …]
   Runs the overlap audit (40 random states) and the tour check at 1280 px and 375 px in both themes, and stability
   and flicker at 1280 px light and 375 px dark – in that order on each page load, because the flicker test depends on
   what ran before it. Prints one line per combination and the details of every problem; exit code 1 on problems.
   The cleanroom run is opened with #all so that every station's controls are visible. */
// Finds playwright-core: installed next to the repo, or in the npx cache that the Playwright MCP server leaves behind.
function loadPlaywright() {
  try { return require('playwright-core'); } catch (e) { /* not installed: look in the npx cache */ }
  const fs = require('fs'), path = require('path');
  const roots = [process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'npm-cache', '_npx'), process.env.HOME && path.join(process.env.HOME, '.npm', '_npx')].filter(Boolean);
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const d of fs.readdirSync(root)) { const p = path.join(root, d, 'node_modules', 'playwright-core'); if (fs.existsSync(p)) return require(p); }
  }
  throw new Error('playwright-core not found: run "npm i playwright-core" somewhere on the module path, or start the Playwright MCP server once');
}
const { chromium } = loadPlaywright();
const BASE = process.env.MFW_BASE || 'http://localhost:8765';
const slugs = process.argv.slice(2);
const combos = [[1280, 900, 'light', true], [375, 812, 'dark', true], [1280, 900, 'dark', false], [375, 812, 'light', false]];
const short = x => { const s = JSON.stringify(x); return s && s.length > 900 ? s.slice(0, 900) + '…' : s; };
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  let bad = 0;
  for (const slug of slugs) for (const [w, h, theme, full] of combos) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(`${BASE}/widgets/${slug}/index.html${slug === 'processgame' ? '#all' : ''}`);
    await page.waitForTimeout(800);
    for (const t of ['overlap-audit', 'tour-check', 'stability', 'flicker']) await page.addScriptTag({ url: `../../tests/${t}.js` });
    await page.evaluate(t => MFW.setTheme(t, false), theme);
    await page.waitForTimeout(600);
    const out = {};
    try {
      out.audit = await page.evaluate(() => MFWAudit.run({ random: 40 }));
      out.tour = await page.evaluate(() => (window.MFWTour ? MFWTour.run() : []));
      if (full) {
        const st = await page.evaluate(() => MFWStability.run(20));
        out.stab = st.filter(s => s.sliderMovedPx > 0 || s.otherMovedPx > 0);
        const f = await page.evaluate(() => MFWFlicker.run());
        out.flick = Array.isArray(f) ? f : (f && f.issues) || f;
      }
    } catch (e) { out.error = String(e).slice(0, 300); }
    const n = x => (Array.isArray(x) ? x.length : x && Array.isArray(x.issues) ? x.issues.length : x == null ? 0 : -1);
    console.log(`${slug} ${w} ${theme}: audit ${n(out.audit)} tour ${n(out.tour)}` + (full ? ` stab ${n(out.stab)} flick ${n(out.flick)}` : '') + (errs.length ? ` ERR ${errs.length}` : '') + (out.error ? ' ' + out.error : ''));
    for (const k of ['audit', 'tour', 'stab', 'flick']) if (n(out[k]) !== 0) { bad++; console.log('   ', k, short(out[k])); }
    if (errs.length) { bad++; console.log('   ', short(errs)); }
    if (out.error) bad++;
    await page.close();
  }
  console.log('DONE, problems:', bad);
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
