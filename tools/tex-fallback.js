/* The plain-text fallback of the formulas (MFW.texToText, shown when KaTeX cannot be loaded) must not lose anything.
   Usage (site served by python tools/serve.py on port 8765):  node tools/tex-fallback.js [--list]
   Opens every page with the KaTeX CDN blocked, so that the pages really run their fallback, and reads every formula
   from the page: the elements .tex and .tex-display, and the formulas a widget.js puts on its figure (cfg.tex) in the
   opening state and in every tour step. For each formula it compares the LaTeX source with the text shown:
     - every command that stands for a symbol (Greek letters, relations, operators, function names) is in the text,
     - every letter and digit of the source is in the text, in order,
     - no markup is left (backslash, braces, "^°").
   Prints each formula that fails and ends with "DONE, formulas that lose something: 0"; exit code 1 otherwise.
   --list prints every formula with its text, for reading. A new command belongs into the tables TEX_… in
   assets/mfw.js; until it is there it is shown by its name and reported here as "not in the table". */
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
const fs = require('fs'), path = require('path');
const BASE = process.env.MFW_BASE || 'http://localhost:8765', root = path.resolve(__dirname, '..');
const M = require(path.join(root, 'assets/mfw.js'));
const slugs = fs.readdirSync(path.join(root, 'widgets')).filter(d => fs.existsSync(path.join(root, 'widgets', d, 'index.html')));
// commands that stand for no symbol of their own: spacing, sizes, fonts, structure
const STRUCT = new Set(('left right middle big Big bigg Bigg bigl bigr Bigl Bigr biggl biggr Biggl Biggr displaystyle textstyle limits nolimits quad qquad ' +
  'mathrm mathbf mathit mathsf operatorname boldsymbol text textrm textit textbf mbox mathcal mathbb frac dfrac tfrac cfrac sqrt begin end phantom color textcolor ' +
  'bar overline tilde hat vec dot , ; : ! > \\').split(' ').concat([' ']));
const KNOWN = { // what a reader must find for each command (several spellings are accepted)
  circ: ['°', '∘'], sqrt: ['√', '∛'], frac: ['/', '½', '⅓', '⅔', '¼', '¾'], dfrac: ['/', '½', '⅓', '⅔', '¼', '¾'], tfrac: ['/', '½', '⅓', '⅔', '¼', '¾'],
  bar: ['\u0304'], overline: ['\u0304'], tilde: ['\u0303'], hat: ['\u0302'], mathcal: ['ℰ', 'ℱ', 'ℋ', 'ℐ', 'ℒ', 'ℳ', 'ℛ', 'ℬ'], '%': ['%'], '{': ['{'], '}': ['}'],
  phi: ['ϕ', 'φ'], varphi: ['φ'], epsilon: ['ϵ', 'ε'] };
const probe = n => { if (KNOWN[n]) return KNOWN[n]; const t = M.texToText(`\\${n}{}`).trim(); return t && t !== n ? [t] : t === n && /^(ln|log|exp|sin|cos|tan|cot|sinh|cosh|tanh|coth|arcsin|arccos|arctan|min|max|lim|det)$/.test(n) ? [n] : null; };
const norm = t => t.normalize('NFD').replace(/[⁰¹²³⁴-⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c))
  .replace(/½/g, '1/2').replace(/⅓/g, '1/3').replace(/⅔/g, '2/3').replace(/¼/g, '1/4').replace(/¾/g, '3/4');
function check(all) {
const seen = new Map(); let nBad = 0; const dropped = {}, unknown = {};
for (const o of all) {
  const key = o.src + '\u0000' + o.shown;
  if (seen.has(key)) { if (seen.get(key)) nBad++; continue; }
  const issues = [], shown = o.shown, sn = norm(shown);
  const need = {};
  for (const m of o.src.matchAll(/\\([A-Za-z]+|.)/g)) {
    const n = m[1];
    if (STRUCT.has(n) && !KNOWN[n]) continue;
    const want = probe(n);
    if (!want) { unknown[n] = (unknown[n] || 0) + 1; issues.push(`\\${n}: not in the table`); continue; }
    const k = want.join('|'); (need[k] || (need[k] = { n: 0, names: new Set(), want })).n++; need[k].names.add(n);
  }
  for (const k of Object.keys(need)) {
    const { n, names, want } = need[k];
    const have = want.reduce((a, wch) => a + sn.split(wch.normalize('NFD')).length - 1, 0);
    if (have < n && !(want[0] === '/' )) { for (const nm of names) dropped[nm] = (dropped[nm] || 0) + 1; issues.push(`${[...names].map(x => '\\' + x).join(' ')}: ${n} in the source, ${have} shown`); }
    if (want[0] === '/' && have < 1) issues.push(`fraction bar missing`);
  }
  // letters and digits, in order
  const plain = o.src.replace(/\\begin\{[a-z]*\}|\\end\{[a-z]*\}|\\\\\[[^\]]*\]/g, ' ').replace(/\\[A-Za-z]+/g, ' ').replace(/\\./g, ' ').replace(/[^A-Za-z0-9]/g, '');
  const outSeq = norm(shown.normalize('NFKD')).replace(/[^A-Za-z0-9]/g, '');
  let j = 0; for (const ch of plain) { const k = outSeq.indexOf(ch, j); if (k < 0) { issues.push(`letter or digit lost: "${ch}" (…${plain.slice(Math.max(0, plain.indexOf(ch, 0) - 6), plain.indexOf(ch, 0) + 6)}…)`); break; } j = k + 1; }
  if (/\\/.test(shown)) issues.push('backslash left in the text');
  if (/[{}]/.test(shown) && !/\\[{}]|\\begin\{cases\}/.test(o.src)) issues.push('brace left in the text');
  if (/\^°|\^\s|_\s|undefined|NaN/.test(shown)) issues.push('markup left in the text');
  if (o.src.trim() && !shown.trim()) issues.push('nothing shown');
  seen.set(key, issues.length ? issues : null);
  if (issues.length) nBad++;
}
const bad = [...seen].filter(([, v]) => v);
for (const [k, v] of bad) { const [src, shown] = k.split('\u0000'); console.log(`${src}\n   shown: ${shown}\n   ${v.join('; ')}`); }
if (process.argv.includes('--list')) for (const k of seen.keys()) { const [src, shown] = k.split('\u0000'); console.log(`${src}\n   → ${shown}`); }
console.log(`${all.length} formulas (${all.filter(o => o.kind !== 'figure').length} in the page texts, ${all.filter(o => o.kind === 'figure').length} on figures), ${seen.size} distinct`);
console.log('commands dropped:', Object.entries(dropped).sort((a, b) => b[1] - a[1]).map(([k, v]) => `\\${k} ${v}`).join(', ') || 'none');
console.log('commands not in the table:', Object.entries(unknown).map(([k, v]) => `\\${k} ${v}`).join(', ') || 'none');
console.log('DONE, formulas that lose something:', nBad);
return nBad;
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  const all = [];
  for (const slug of slugs) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/widgets/${slug}/index.html`); await page.waitForTimeout(500);
    const got = await page.evaluate(async () => {
      const out = [], w = [...MFW.instances][0];
      document.querySelectorAll('.tex, .tex-display').forEach(e => out.push({ kind: e.classList.contains('tex-display') ? 'display' : 'inline', src: e.getAttribute('data-src'), shown: e.textContent, done: e.hasAttribute('data-done') }));
      const tex = () => { w.renderNow(); w.texEls.forEach(it => { if (it.last != null) out.push({ kind: 'figure', src: it.last, shown: it.d.textContent, done: true }); }); };
      if (w) { tex(); const n = (w.cfg.steps || []).length; for (let i = 0; i < n; i++) { w.goStep(i, { instant: true }); tex(); } }
      return { out, katex: !!window.katex, nW: MFW.instances.size };
    });
    const bad = got.out.filter(o => !o.done || o.src == null).length;
    if (got.katex || bad) console.log(`${slug}: ${got.katex ? 'KaTeX was loaded – the CDN was not blocked. ' : ''}${bad ? `${bad} formulas not rendered by the fallback` : ''}`);
    got.out.forEach(o => all.push({ slug, kind: o.kind, src: o.src, shown: o.shown }));
    await page.close();
  }
  await browser.close();
  process.exit(check(all) ? 1 : 0);
})();
