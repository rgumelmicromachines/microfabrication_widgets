/* Contents page: does `sizes` on the miniatures (TILE_SIZES in tools/head.py) state the width a tile really has?
   Usage (site served by python tools/serve.py on port 8765):  node tools/tile-sizes.js [<window width> …]
   Opens the contents page at many window widths and 1, 1.25, 1.5, 2 and 3 device pixels per px and prints, for the
   first miniature: its real width, the width `sizes` states (the naturalWidth of an image chosen by a w descriptor),
   the device pixels it needs and the file the browser took. A miniature shown larger than its file is marked
   ENLARGED (up to ×1.15 is intended on wide 3× phones, and a one-column tile wider than 533 px at 1.5× has no larger
   file to take); the 800 px file taken where 400 px are enough is marked too. Exit code 1 on either beyond that. */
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
const BASE = process.env.MFW_BASE || 'http://localhost:8765', extra = process.argv.slice(2).map(Number).filter(Boolean);
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const rows = []; let worstUp = 1, waste = 0, n = 0;
  for (const dpr of extra.length ? [1, 1.25, 2] : [1, 1.25, 1.5, 2, 3]) {
    const widths = dpr === 3 ? [320, 360, 375, 390, 393, 412, 430, 440] : dpr === 2 ? [360, 412, 480, 560, 768, 1024, 1280, 1440, 1728] : [561, 600, 620, 640, 700, 800, 880, 892, 960, 1024, 1100, 1215, 1217, 1280, 1366, 1440, 1535, 1537, 1600, 1680, 1707, 1920, 2560];
    for (const W of extra.length ? extra : widths) {
      const ctx = await browser.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: dpr, isMobile: W <= 560, hasTouch: W <= 560 });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const im = [...document.querySelectorAll('.tile-thumb img')].filter(i => getComputedStyle(i).display !== 'none' && i.complete && i.naturalWidth > 0).slice(0, 6);
        return im.map(i => ({ real: i.getBoundingClientRect().width, stated: i.naturalWidth, file: /-400\.jpg/.test(i.currentSrc) ? 400 : 800 }));
      });
      const a = r[0]; if (!a) { rows.push(`${W} @${dpr}: no image loaded`); continue; }
      const need = a.real * dpr, up = need / a.file; n++;
      if (up > worstUp) worstUp = up;
      const wasteful = a.file === 800 && need <= 400; if (wasteful) waste++;
      rows.push(`${String(W).padStart(4)} px @${dpr}×: tile ${a.real.toFixed(0)} px, stated ${a.stated} px (${(100 * (a.stated / a.real - 1)).toFixed(0).padStart(3)} %), needs ${need.toFixed(0)} device px, takes ${a.file}${up > 1.02 ? `  ENLARGED ×${up.toFixed(2)}` : ''}${wasteful ? '  LARGE WHERE SMALL WOULD DO' : ''}`);
      await ctx.close();
    }
  }
  console.log(rows.join('\n'));
  console.log(`DONE: ${n} window sizes; most a miniature is enlarged: ×${worstUp.toFixed(2)}; large file where the small one has enough pixels: ${waste}`);
  await browser.close();
  process.exit(worstUp > 1.16 || waste ? 1 : 0);
})();
