/* Screenshot of a page's figure (.mfw-stage) in a chosen state, for looking at a change and for the contents-page
   miniatures (see assets/thumbs/README.md).
   Usage:  node tools/shot.js <slug> <width> <light|dark> <name> ['{"param": value, …}']
   Writes .playwright-mcp/<name>.png (the folder is gitignored; delete it when done). */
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
(async () => {
  const [slug, width, theme, name, params] = process.argv.slice(2);
  const browser = await chromium.launch({ channel: 'chrome' });
  require('fs').mkdirSync('.playwright-mcp', { recursive: true });
  const page = await browser.newPage({ viewport: { width: +width, height: +width < 500 ? 812 : +width >= 1900 ? 1180 : 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`${BASE}/widgets/${slug}/index.html`);
  await page.waitForTimeout(900);
  await page.evaluate(t => MFW.setTheme(t, false), theme);
  if (params && params !== '-') await page.evaluate(q => { [...MFW.instances][0].set(JSON.parse(q)); }, params).catch(e => errs.push('set: ' + e));
  await page.waitForTimeout(1500);
  await (await page.$('.mfw-stage')).screenshot({ path: `.playwright-mcp/${name}.png` });
  console.log(name, errs.length ? errs.slice(0, 2) : 'ok');
  await browser.close();
})();
