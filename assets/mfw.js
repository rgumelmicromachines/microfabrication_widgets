/*!
 * MFW Widget Engine 2.1.0
 * Interactive explainer widgets for teaching microfabrication.
 * MIT License.
 *
 * Classic script (no modules, no build step), so pages also work when opened straight from disk.
 * Formulas use KaTeX, loaded on demand from jsDelivr (set MFW.config.katexBase to self-host it).
 *
 * What changed against 1.x
 *  - light / dark theme (palette is swapped in place, every widget redraws)
 *  - sans-serif UI font, English number format (decimal point)
 *  - layout fills the screen: stage + side panel on wide screens, stage height fits the viewport
 *  - two explicit modes: the tour (tab "Challenges": questions and tasks in numbered steps)
 *    and "Explore" (every slider is free); parameters no step touches are never overwritten
 *  - playback speed control, hold time per step derived from reading time, progress bar
 *  - step text / caption may be functions of the live values, log-scale sliders, conditional controls
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFW = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '2.1.0';
  const config = {
    katexBase: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/',
    // Subresource Integrity of the two KaTeX files at that address (sha384 of the file, base64): the browser refuses a
    // file that was changed on the CDN. Belongs to this exact version – when katexBase changes, replace both hashes
    // (curl -s <url> | openssl dgst -sha384 -binary | openssl base64 -A) or set katexIntegrity to null for your own server.
    katexIntegrity: { js: 'sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg', css: 'sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+' },
    font: '"Archivo", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
    frameWidth: 14.2222,                    // frame width in scene units (height follows the aspect ratio)
    // legibility boost for canvas text: a size s (scene units) is drawn at s + add for s <= full, tapering to no boost at
    // s >= none, so small labels grow most and titles stay put (order of sizes is kept). Applied in Painter.fs().
    textBoost: { add: 0.04, full: 0.18, none: 0.30 },
    // suggestions and error reports: a Google Form (built by tools/feedback-form.gs), answerable without an account
    feedbackUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSe-EczZwjCC6slD2ZKSoyU2xk1jWASc6Fxq0zfSR-log9i6ig/viewform',
    feedbackLessonEntry: '815581440',      // id of the form's "Lesson" question – pre-filled on every lesson page
  };

  // ================================================================ palettes
  // Dark = Manim CE constants on a blue-black stage. Light = same roles, re-tuned for a white background
  // (dark-on-light, every line colour >= 3:1 against the light stage; text, muted and the base step of each hue
  // >= 4.5:1 on the stage in both themes, so they may carry text – the D and E steps, grey, axis and grid may not).
  // Keys are roles, not hues:
  // 'white' means "strongest foreground", greyD/greyE mean "faint fills".
  const DARK = {
    bg: '#0B0E12', text: '#DDDDDD', white: '#FFFFFF', muted: '#8C8C8C', axis: '#6A6A6A', grid: '#1F252D',
    blueA: '#C7E9F1', blueB: '#9CDCEB', blue: '#58C4DD', blueD: '#29ABCA', blueE: '#236B8E',
    tealA: '#ACEAD7', tealB: '#76DDC0', teal: '#5CD0B3', tealD: '#55C1A7', tealE: '#49A88F',
    greenA: '#C9E2AE', greenB: '#A6CF8C', green: '#83C167', greenD: '#77B05D', greenE: '#699C52',
    yellowA: '#FFF1B6', yellowB: '#FFEA94', yellow: '#F7D96F', yellowD: '#F4D345', yellowE: '#E8C11C',
    goldA: '#F7C797', goldB: '#F9B775', gold: '#F0AC5F', goldD: '#E1A158', goldE: '#C78D46',
    redA: '#F7A1A3', redB: '#FF8080', red: '#FC6255', redD: '#E65A4C', redE: '#CF5044',
    maroonA: '#ECABC1', maroonB: '#EC92AB', maroon: '#C55F73', maroonD: '#A24D61', maroonE: '#94424F',
    purpleA: '#CAA3E8', purpleB: '#B189C6', purple: '#9A72AC', purpleD: '#715582', purpleE: '#644172',
    greyA: '#DDDDDD', greyB: '#BBBBBB', grey: '#888888', greyD: '#444444', greyE: '#222222',
    pink: '#D147BD', lightPink: '#DC75CD', orange: '#FF862F', lightBrown: '#CD853F', darkBrown: '#8B4513',
  };
  const LIGHT = {
    bg: '#FFFFFF', text: '#1D2228', white: '#000000', muted: '#5F6670', axis: '#8C949D', grid: '#E3E7EB',
    blueA: '#0B3954', blueB: '#0A4F75', blue: '#0072B2', blueD: '#2E8BC0', blueE: '#8CC3E0',
    tealA: '#0B4D3E', tealB: '#0A6551', teal: '#00846A', tealD: '#2A9C84', tealE: '#8FD0C0',
    greenA: '#24501A', greenB: '#2F6B22', green: '#357D22', greenD: '#5C9E48', greenE: '#A9D19A',
    yellowA: '#4F3800', yellowB: '#6B4C00', yellow: '#8F6500', yellowD: '#A87A10', yellowE: '#E1C46A',
    goldA: '#5E3304', goldB: '#7F4507', gold: '#B35A00', goldD: '#C8731E', goldE: '#EFB47A',
    redA: '#6B1A14', redB: '#8F2219', red: '#C2372B', redD: '#D45549', redE: '#F0A69F',
    maroonA: '#4F1426', maroonB: '#6E1E37', maroon: '#99335C', maroonD: '#B15274', maroonE: '#E4A9BD',
    purpleA: '#3A1F57', purpleB: '#512B78', purple: '#7446A0', purpleD: '#8E66B5', purpleE: '#CDB8E2',
    greyA: '#2C3036', greyB: '#4A5058', grey: '#7F8690', greyD: '#C7CCD2', greyE: '#EBEEF1',
    pink: '#B02F9C', lightPink: '#C65AB4', orange: '#D55E00', lightBrown: '#9A5A1C', darkBrown: '#6B3410',
  };
  const C = { ...DARK };

  // Materials for cross-sections – the same colours in every widget of the site.
  const MAT_DARK = {
    si: { fill: '#3A3F4B', stroke: '#6C7383', label: 'Si' },
    sio2: { fill: '#1F4E66', stroke: '#58C4DD', label: 'SiO₂' },
    si3n4: { fill: '#2E5E52', stroke: '#5CD0B3', label: 'Si₃N₄' },
    poly: { fill: '#5A2E3A', stroke: '#C55F73', label: 'poly-Si' },
    metal: { fill: '#8C8C8C', stroke: '#DDDDDD', label: 'metal' },
    gold: { fill: '#8A6230', stroke: '#F0AC5F', label: 'Au' },
    copper: { fill: '#8E4A2C', stroke: '#E58B5E', label: 'Cu' },
    resist: { fill: '#4B3A5C', stroke: '#9A72AC', label: 'resist' },
    chrome: { fill: '#A3A7AE', stroke: '#D0D3D8', label: 'Cr' },
    ndoped: { fill: 'rgba(88,196,221,0.28)', stroke: '#58C4DD', label: 'n' },   // 0.28: labels in C.text keep 4.5:1 on it over Si
    pdoped: { fill: 'rgba(252,98,85,0.35)', stroke: '#FC6255', label: 'p' },
    glass: { fill: '#24343A', stroke: '#9CDCEB', label: 'glass' },
  };
  const MAT_LIGHT = {
    si: { fill: '#C7CBD3', stroke: '#6E7686', label: 'Si' },
    sio2: { fill: '#BFDDEC', stroke: '#0072B2', label: 'SiO₂' },
    si3n4: { fill: '#BFE2D6', stroke: '#00846A', label: 'Si₃N₄' },
    poly: { fill: '#E9C6D2', stroke: '#99335C', label: 'poly-Si' },
    metal: { fill: '#A9A9AE', stroke: '#4C4C52', label: 'metal' },
    gold: { fill: '#E3C58F', stroke: '#B35A00', label: 'Au' },
    copper: { fill: '#E0A283', stroke: '#9C4318', label: 'Cu' },
    resist: { fill: '#D9C7EA', stroke: '#7446A0', label: 'resist' },
    chrome: { fill: '#3A3A3E', stroke: '#222226', label: 'Cr' },
    ndoped: { fill: 'rgba(0,114,178,0.22)', stroke: '#0072B2', label: 'n' },
    pdoped: { fill: 'rgba(194,55,43,0.22)', stroke: '#C2372B', label: 'p' },
    glass: { fill: '#D6E6EA', stroke: '#0A4F75', label: 'glass' },
  };
  const MAT = {};
  for (const k of Object.keys(MAT_DARK)) MAT[k] = { ...MAT_DARK[k] };

  // ================================================================ colour helpers
  function parseColor(c) {
    if (typeof c !== 'string') return [0, 0, 0, 1];
    if (c[0] === '#') {
      const h = c.length === 4 ? c.slice(1).split('').map(x => x + x).join('') : c.slice(1, 7);
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    }
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(',').map(s => parseFloat(s)); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; }
    return [0, 0, 0, 1];
  }
  const hex2 = v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  /** Linear mix of two colours in sRGB: t = 0 → a, t = 1 → b. */
  function mix(a, b, t) {
    const A = parseColor(a), B = parseColor(b);
    return '#' + hex2(A[0] + (B[0] - A[0]) * t) + hex2(A[1] + (B[1] - A[1]) * t) + hex2(A[2] + (B[2] - A[2]) * t);
  }
  /** Colour with alpha: rgba(...). */
  function rgba(c, a) { const p = parseColor(c); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; }
  /** Resolve a palette key ('yellow') or pass a literal colour through. */
  const col = c => (c && C[c] !== undefined ? C[c] : c);

  // ================================================================ math
  const M = {
    clamp: (v, a, b) => Math.min(Math.max(v, a), b),
    lerp: (a, b, t) => a + (b - a) * t,
    sigmoid: x => 1 / (1 + Math.exp(-x)),
    linspace(a, b, n) { const out = []; for (let i = 0; i < n; i++) out.push(a + (b - a) * i / (n - 1)); return out; },
    logspace(a, b, n) { return M.linspace(Math.log10(a), Math.log10(b), n).map(e => 10 ** e); },
    /** Complementary error function (Numerical Recipes erfcc, |relative error| < 1.2e-7). */
    erfc(x) {
      const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
      const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
        t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
      return x >= 0 ? r : 2 - r;
    },
    erf(x) { return 1 - M.erfc(x); },
    /** Inverse of erfc on (0, 2) by bisection (robust, ~1e-12). */
    erfcinv(y) {
      if (!(y > 0)) return Infinity;
      if (!(y < 2)) return -Infinity;
      let lo = -7, hi = 7;
      for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (M.erfc(mid) > y) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    },
    gauss: (x, mu, sigma) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)),
    /** Arrhenius law  A · exp(−Ea / kT);  Ea in eV, T in °C. */
    arrhenius: (A, Ea, TC) => A * Math.exp(-Ea / (8.617333e-5 * (TC + 273.15))),
  };
  const K = { kB: 8.617333e-5, q: 1.602177e-19, h: 6.62607e-34, c: 2.99792458e8, eps0: 8.8541878e-12, NA: 6.02214e23 };

  // ================================================================ easing
  const ease = {
    linear: t => t,
    smooth(t, inflection = 10) {
      const e = M.sigmoid(-inflection / 2);
      return M.clamp((M.sigmoid(inflection * (t - 0.5)) - e) / (1 - 2 * e), 0, 1);
    },
    inOutQuad: t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  };

  // ================================================================ number formatting (English: decimal point)
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };
  function splitSci(v, d) {
    if (v === 0 || !isFinite(v)) return [String(v), 0];
    let e = Math.floor(Math.log10(Math.abs(v)));
    let m = (v / 10 ** e).toFixed(d);
    if (Math.abs(parseFloat(m)) >= 10) { e += 1; m = (v / 10 ** e).toFixed(d); }
    return [m, e];
  }
  const minus = s => s.replace(/^-/, '−');
  const fmt = {
    sup: n => String(n).split('').map(ch => SUP[ch] || ch).join(''),
    /** 0.4 → "0.40" */
    num(v, d = 2) { return isFinite(v) ? minus(v.toFixed(d)) : '–'; },
    /** 4.43e19 → "4.4×10¹⁹" */
    sci(v, d = 1) {
      if (!isFinite(v)) return '–';
      if (v === 0) return '0';
      const [m, e] = splitSci(v, d);
      return e === 0 ? minus(m) : `${minus(m)}×10${fmt.sup(e)}`;
    },
    /** For LaTeX: 4.43e19 → "4.4 \times 10^{19}" */
    texSci(v, d = 1) {
      if (!isFinite(v)) return '-';
      if (v === 0) return '0';
      const [m, e] = splitSci(v, d);
      return e === 0 ? `${m}` : `${m} \\times 10^{${e}}`;
    },
    texNum(v, d = 2) { return isFinite(v) ? v.toFixed(d) : '-'; },
    texAuto(v) {
      const a = Math.abs(v);
      if (!isFinite(v)) return '-';
      if (a !== 0 && (a < 1e-2 || a >= 1e4)) return fmt.texSci(v, 1);
      return fmt.texNum(v, a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3);
    },
    /** 1234 → "1234", 12.3 → "12.3", 0.0123 → "0.0123" */
    auto(v) {
      if (!isFinite(v)) return '–';
      const a = Math.abs(v);
      if (a !== 0 && (a < 1e-3 || a >= 1e5)) return fmt.sci(v, 1);
      const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
      return fmt.num(v, d);
    },
    /** Significant figures without scientific notation for normal magnitudes. */
    sig(v, n = 3) {
      if (!isFinite(v)) return '–';
      if (v === 0) return '0';
      const a = Math.abs(v);
      if (a < 1e-3 || a >= 1e6) return fmt.sci(v, n - 1);
      const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
      return fmt.num(a >= 10 ** n ? Number(v.toPrecision(n)) : v, d);          // 59340 with n = 3 is 59300, not five digits of false precision
    },
    /** Duration given in hours → "45 min", "2.5 h". */
    hours(h) { return h < 1 ? `${fmt.sig(h * 60, 2)} min` : `${fmt.sig(h, 3)} h`; },
  };

  /** Plain-text reading of a LaTeX formula, shown when KaTeX cannot be loaded (see ensureKaTeX). Nothing of the
      formula may be lost: a command without an entry below is written out by its name.
      - Greek letters and symbols by the table TEX_SYM (\phi and \varphi stay two letters, as in KaTeX);
      - exponents and indices of digits as ² and ₂, others as x^n, t_ox, x_(j,0); e^{…} as exp(…);
      - \frac{a}{b} as a/b, with brackets wherever a reader could split it differently; \sqrt as √(…);
      - spaces as TeX sets them: none from the source, one around relations and binary + and −, \, and \quad kept. */
  const TEX_SYM = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ',
    vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ', rho: 'ρ', varrho: 'ϱ', sigma: 'σ',
    varsigma: 'ς', tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ',
    Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    infty: '∞', partial: '∂', nabla: '∇', hbar: 'ℏ', ell: 'ℓ', perp: '⊥', parallel: '∥', angle: '∠', circ: '∘', degree: '°', prime: '′',
    square: '□', dots: '…', ldots: '…', cdots: '⋯', langle: '⟨', rangle: '⟩', mid: '|', vert: '|', Vert: '‖', ast: '*', star: '⋆',
    bullet: '•', emptyset: '∅', forall: '∀', exists: '∃', Re: 'Re', Im: 'Im', lbrace: '{', rbrace: '}', lbrack: '[', rbrack: ']',
    backslash: '\\', div: '÷', cup: '∪', cap: '∩', oplus: '⊕', otimes: '⊗', setminus: '∖' };
  // relations take a space on both sides; ± and ∓ are spaced like + and − (not when they are signs)
  const TEX_REL = { approx: '≈', le: '≤', ge: '≥', leq: '≤', geq: '≥', ll: '≪', gg: '≫', ne: '≠', neq: '≠', equiv: '≡', sim: '∼', simeq: '≃',
    cong: '≅', propto: '∝', to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', Rightarrow: '⇒', Leftarrow: '⇐',
    Leftrightarrow: '⇔', Longrightarrow: '⟹', Longleftrightarrow: '⟺', longrightarrow: '⟶', mapsto: '↦', uparrow: '↑', downarrow: '↓',
    in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', times: '×' };
  const TEX_BIN = { pm: '±', mp: '∓' };
  const TEX_FN = new Set(['ln', 'log', 'lg', 'exp', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh', 'coth', 'arcsin', 'arccos',
    'arctan', 'min', 'max', 'lim', 'sup', 'inf', 'det', 'arg', 'gcd', 'erf', 'erfc', 'sinc']);
  const TEX_BIG = { sum: '∑', prod: '∏', int: '∫', oint: '∮', iint: '∬' };
  const TEX_ACCENT = { bar: '\u0304', overline: '\u0304', tilde: '\u0303', widetilde: '\u0303', hat: '\u0302', widehat: '\u0302', vec: '\u20d7', dot: '\u0307', ddot: '\u0308' };
  const TEX_FONT = new Set(['mathrm', 'mathbf', 'mathit', 'mathsf', 'mathtt', 'mathnormal', 'operatorname', 'boldsymbol', 'bm', 'boxed', 'underline',
    'underbrace', 'overbrace', 'mathcal', 'mathscr', 'mathbb']);
  const TEX_TEXT = new Set(['text', 'textrm', 'textit', 'textbf', 'textsf', 'texttt', 'textnormal', 'mbox']);
  const TEX_SKIP = new Set(['left', 'right', 'middle', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr', 'biggl', 'biggr', 'Biggl', 'Biggr',
    'bigm', 'Bigm', 'displaystyle', 'textstyle', 'scriptstyle', 'limits', 'nolimits', 'nonumber', 'strut', 'mathstrut', 'hfill', 'centering']);
  const TEX_SCRIPT = { E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', B: 'ℬ' }, TEX_BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ' };
  const TEX_HALF = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾' };
  const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
  const TEX_WORD = /^[\p{L}\p{N}\p{M}.₀-₉⁰¹²³⁴-⁹⁻⁺_°′√]+$/u;                 // one factor: needs no brackets in a fraction or under a root
  const TEX_OPERAND = /[\p{L}\p{N}\p{M})\]}|°′*₀-₉⁰¹²³⁴-⁹⁻⁺∞…%!.]$/u;      // what a binary sign can follow
  function texToText(tex) {
    const s = String(tex);
    let i = 0;
    const tight = t => t.replace(/\s*([+−±∓=<>≤≥≈≪≫∝·×/])\s*/g, '$1').trim();          // scripts are set without spaces
    // one factor (E_a, 2kT, √(Dt), a group already in brackets) stands in a fraction as it is; anything else gets brackets
    // (a numerator may also be a factor with its argument, Y(θ)/Y₀; below the bar that would read as a product)
    const bracket = (t, num) => (TEX_WORD.test(t) || (num ? /^[\p{L}\p{N}\p{M}_₀-₉√∛∜]*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)[⁰¹²³⁴-⁹⁻⁺]*$/u : /^[√∛∜]?\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)[⁰¹²³⁴-⁹⁻⁺]*$/).test(t) ? t : `(${t})`);
    // does a factor follow here (a letter, a number, a bracket, a symbol)? Then a fraction before it needs brackets.
    const factorNext = () => {
      let j = i;
      for (;;) { if (s[j] === ' ') j++; else if (s[j] === '\\' && ',;:! '.includes(s[j + 1])) j += 2; else break; }
      if (/[A-Za-z0-9([]/.test(s[j] || '')) return true;
      const m = s[j] === '\\' && /^[A-Za-z]+/.exec(s.slice(j + 1)), n = m && m[0];
      return !!n && (n in TEX_SYM || n in TEX_BIG || n in TEX_ACCENT || TEX_FN.has(n) || TEX_FONT.has(n) || /^(?:[dtc]?frac|sqrt|left|[Bb]igg?l)$/.test(n));
    };
    // text: inside \text{…}, where spaces count; script: inside an exponent or index; one: a single token (an argument without braces)
    const seq = (text, script, one) => {
      let out = '', fn = '', eAt = -1;                                            // fn: a function name ('f') or a big operator ('o') waits for what it applies to
      let subAt = -1;                                                  // where an index in letters ends: K_T t, not K_Tt
      const operand = t => { if ((fn && !/^[([]/.test(t)) || (subAt === out.length && /^[\p{L}\p{N}]/u.test(t))) out += ' '; fn = ''; out += t; };
      const rel = t => { fn = ''; out = script ? out + t : `${out.trimEnd()} ${t} `; };
      const bin = t => { fn = ''; out = !script && TEX_OPERAND.test(out.trimEnd()) ? `${out.trimEnd()} ${t} ` : out + t; };
      const arg = (asText, asScript) => { if (!asText) while (s[i] === ' ') i++; if (s[i] === '{') { i++; const r = seq(asText, asScript); i++; return r; } return seq(asText, asScript, true); };
      while (i < s.length && s[i] !== '}') {
        const c = s[i];
        if (c === '\\') {
          const m = /^[A-Za-z]+/.exec(s.slice(i + 1)), n = m ? m[0] : s[i + 1] || '';
          i += 1 + n.length;
          if (m) while (s[i] === ' ') i++;                              // TeX swallows the spaces after a command word
          if (n === ',' || n === ';' || n === ':' || n === '>' || n === ' ') { if (!fn) out += ' '; }
          else if (n === '!') { /* negative space */ }
          else if (n === 'quad' || n === 'qquad') { fn = ''; out += n === 'quad' ? '\u2003' : '\u2003\u2003'; }
          else if (n === '\\') { if (s[i] === '[') i = s.indexOf(']', i) + 1 || s.length; fn = ''; out = `${out.trimEnd()}; `; }   // line break (cases, aligned)
          else if (n === 'begin' || n === 'end') { const env = arg(true); if (env === 'cases') out += n === 'begin' ? '{ ' : ' }'; }
          else if (TEX_SKIP.has(n)) { if ((n === 'left' || n === 'right') && s[i] === '.') i++; }
          else if (/^[dtc]?frac$/.test(n) || n === 'binom') {
            const a = arg().trim(), b = arg().trim(), half = n !== 'binom' && TEX_HALF[`${a}/${b}`];
            const f = n === 'binom' ? `C(${a}, ${b})` : half || `${bracket(a, true)}/${bracket(b)}`;
            const lone = half || n === 'binom';
            if (fn === 'f') { fn = ''; out += lone ? ` ${f}` : `(${f})`; }                 // ln(a/b)
            else {                                                         // x(a/b) and (a/b)x, but ∑ a/b
              const wrap = !lone && !script && ((!fn && TEX_OPERAND.test(out)) || factorNext());
              if (fn) { fn = ''; out += ' '; }
              operand(wrap ? `(${f})` : f);
            }
          }
          else if (n === 'sqrt') {
            let root = '';
            if (s[i] === '[') { const j = s.indexOf(']', i) + 1 || s.length; root = fmt.sup(s.slice(i + 1, j - 1)); i = j; }
            const a = arg().trim();                                       // √y, √N_d, √2, but √(2π) and √(Dt)
            operand(`${root === '³' ? '∛' : root === '⁴' ? '∜' : root + '√'}${/^(?:\p{L}\p{M}*(?:_[\p{L}\p{N}]+|[₀-₉]+)?|[\p{N}.]+)$/u.test(a) ? a : `(${a})`}`);
          }
          else if (TEX_TEXT.has(n)) { const a = arg(true); fn = ''; out += (!script && TEX_OPERAND.test(out) && /^[\p{L}\p{N}]/u.test(a) ? ' ' : '') + a; }
          else if (TEX_FONT.has(n)) {
            let a = arg(false, script);
            if (n === 'mathcal' || n === 'mathscr') a = a.replace(/[A-Z]/g, ch => TEX_SCRIPT[ch] || ch);
            if (n === 'mathbb') a = a.replace(/[A-Z]/g, ch => TEX_BB[ch] || ch);
            if (TEX_FN.has(a)) { if (TEX_OPERAND.test(out)) out += ' '; out += a; fn = 'f'; } else operand(a);   // \mathrm{erfc}
          }
          else if (n in TEX_ACCENT) operand(arg(false, script).replace(/[^\u0300-\u036f\u20d0-\u20ff]/gu, ch => ch + TEX_ACCENT[n]).normalize('NFC'));
          else if (n === 'phantom' || n === 'hphantom' || n === 'vphantom' || n === 'color') arg(true);
          else if (n === 'textcolor') { arg(true); operand(arg(text, script)); }
          else if (TEX_FN.has(n)) { if (TEX_OPERAND.test(out)) out += ' '; out += n; fn = 'f'; }
          else if (n in TEX_BIG) { if (TEX_OPERAND.test(out)) out += ' '; out += TEX_BIG[n]; fn = 'o'; }
          else if (n === 'times' && /[0-9]$/.test(out) && s.startsWith('10^', i)) { fn = ''; out += '×'; }   // 4.4×10¹⁹, as fmt.sci writes it
          else if (n in TEX_REL) rel(TEX_REL[n]);
          else if (n in TEX_BIN) bin(TEX_BIN[n]);
          else if (n === 'cdot') { fn = ''; out = `${out.trimEnd()}·`; }
          else if (n in TEX_SYM) operand(TEX_SYM[n]);
          else if (n === '|') operand('‖');
          else operand(n);                                                 // \% \{ \} \# \& \_ \$ – and any command this table does not know, by its name
        } else {
          i++;
          if (c === '{') { const start = i, g = seq(text, script); i++; if (s.slice(start, i - 1) === ',') out += ','; else operand(g); }   // 2{,}08: a decimal comma
          else if (text) out += c;
          else if (c === '^' || c === '_') {
            const a = tight(arg(false, true));
            if (c === '_') { out += /^[0-9]+$/.test(a) ? a.replace(/./g, d => SUB[d]) : `_${/^[\p{L}\p{N}\p{M}⊥∥∞₀-₉]+$/u.test(a) ? a : `(${a})`}`; if (/[\p{L}\p{N}]$/u.test(out) && !/[₀-₉]$/.test(out)) subAt = out.length; }
            else if (/^[0-9+−]+$/.test(a)) out += fmt.sup(a.replace(/−/g, '-'));
            else if (a === '∘') out += '°';
            else if (a === '′') out += a;
            else if (eAt === out.length) out = `${out.slice(0, -1)}${TEX_OPERAND.test(out.slice(0, -1)) ? ' ' : ''}exp(${a})`;   // e^{−E/kT}: on one line
            else out += `^${/^[\p{L}\p{N}\p{M}.,∞*₀-₉]+$/u.test(a) ? a : `(${a})`}`;
          }
          else if (c === ' ' || c === '\n' || c === '\t') { /* spaces of the source mean nothing in a formula */ }
          else if (c === '~') out += ' ';
          else if (c === '&') out += ' ';
          else if (c === '-' || c === '+') bin(c === '-' ? '−' : '+');
          else if (c === '=' || c === '<' || c === '>') rel(c);
          else if (c === ',' || c === ';') { fn = ''; out += script ? c : `${c} `; }
          else if (c === "'") out += '′';
          else { operand(c); if (c === 'e') eAt = out.length; }
        }
        if (one) break;
      }
      return out;
    };
    let out = '';
    while (i < s.length) { out += seq(false, false); if (s[i] === '}') i++; }       // a stray closing brace ends nothing
    return out.replace(/ +/g, ' ').replace(/ ?(\u2003+) ?/g, '$1').replace(/([([]) /g, '$1').replace(/ ([)\],;])/g, '$1').replace(/^[\s\u2003]+|[\s\u2003]+$/g, '').normalize('NFC');
  }

  /** Split "x_{j} = 10^{19}" into runs: mode 0 normal, −1 subscript, +1 superscript. */
  function parseRich(s) {
    const runs = [];
    let i = 0, cur = '';
    while (i < s.length) {
      const ch = s[i];
      if ((ch === '_' || ch === '^') && i + 1 < s.length && s[i + 1] !== ' ') {
        if (cur) { runs.push({ t: cur, mode: 0 }); cur = ''; }
        const mode = ch === '_' ? -1 : 1;
        if (s[i + 1] === '{') {
          const j = s.indexOf('}', i + 2), end = j < 0 ? s.length : j;
          runs.push({ t: s.slice(i + 2, end), mode }); i = end + 1;
        } else { runs.push({ t: s[i + 1], mode }); i += 2; }
      } else { cur += ch; i++; }
    }
    if (cur) runs.push({ t: cur, mode: 0 });
    return runs;
  }

  /** Same sub/superscript syntax as canvas text, for DOM text. Text between <b>…</b>, <i>…</i>, <em>…</em> keeps the tags. */
  /** Characteristics table for cfg.readout, laid out like a datasheet: Parameter · Symbol · Value · Unit.
      rows: [parameter, symbol, value, unit, opts] (HTML strings; falsy rows are skipped).
      - unit omitted: "112 nm" is split into value "112" and unit "nm" – only when the value is a bare number and
        the tail is a unit (UNIT below: SI symbols with prefixes, exponents, · and /, %, ppm, years, days, ×).
        "not within 100 h" or "every 1.358 Å" stay whole. opts.split === false never splits.
      - a value in words (no number in front, or a number followed by two or more words: "2.3 % of the dose")
        spans value and unit in one cell that may wrap.
      - opts.f: formula or condition, shown small under the parameter; opts.note: comment after the unit;
        opts.hl: the key value (one per table); opts.warn: the value is a warning.
      { warn: 'html' } is a full-width warning row, { text: 'html' } a full-width plain row. */
  const SPLIT_UNIT = /^(.*[0-9⁰¹²³⁴-⁹])\s+([^\s0-9]+)$/;
  const NUMERIC = /^[−+±≈~<>≤≥–-]?\s?[0-9.]/;
  const UNIT_ATOM = '(?:[yzafpnµμmcdkMGT]?(?:min|mol|rad|bar|Hz|Pa|eV|°C|[mgsAKVWJNCFHLlhΩÅ□])|ppm|ppb|rpm|wt%|at%|years?|days?|[°%×])[⁻⁰¹²³⁴-⁹]*';
  const UNIT = new RegExp(`^${UNIT_ATOM}(?:[·/]${UNIT_ATOM})*$`);
  const UNIT_WORDS = /^(?:min|mol|rad|bar|ppm|ppb|rpm|years?|days?)$/;
  const plainText = h => String(h).replace(/<[^>]*>/g, '');
  const plainLabel = s => parseRich(plainText(s == null ? '' : s)).map(r => r.t).join('').replace(/\s+/g, ' ').trim();
  const wordCount = h => (plainText(h).match(/[A-Za-z]{3,}/g) || []).filter(x => !UNIT_WORDS.test(x)).length;
  function chars(rows) {
    let h = '<table class="mfw-ctable"><thead><tr><th scope="col">Parameter</th><th scope="col">Symbol</th><th scope="col" class="num">Value</th><th scope="col">Unit</th></tr></thead><tbody>';
    for (const r of rows) {
      if (!r) continue;
      if (!Array.isArray(r)) {
        if (r.warn) h += `<tr class="mfw-crow-note"><td colspan="4" class="warn">${r.warn}</td></tr>`;
        else if (r.text) h += `<tr class="mfw-crow-note"><td colspan="4">${r.text}</td></tr>`;
        continue;
      }
      const [par, sym, val, unit0, o = {}] = r;
      let v = val === undefined || val === null ? '–' : String(val), u = unit0;
      if (u === undefined) {
        const m = o.split === false ? null : v.match(SPLIT_UNIT);
        if (m && UNIT.test(m[2]) && !/[A-Za-z]{2,}/.test(plainText(m[1]))) { v = m[1]; u = m[2]; } else u = '';
      }
      const cls = (o.hl ? ' hl' : '') + (o.warn ? ' warn' : '');
      const note = o.note ? `<span class="mfw-cnote">${o.note}</span>` : '';
      const pc = `<td class="par">${par}${o.f ? `<span class="mfw-cf">${o.f}</span>` : ''}</td><td class="sym">${sym || ''}</td>`;
      if (!u && (!NUMERIC.test(v) || wordCount(v) >= 2)) {             // a result in words: one wide cell that may wrap, never a column of single words
        h += sym ? `<tr>${pc}<td class="num txt${cls}" colspan="2">${v}${note}</td></tr>`
          : `<tr><td class="par">${par}${o.f ? `<span class="mfw-cf">${o.f}</span>` : ''}</td><td class="num txt${cls}" colspan="3">${v}${note}</td></tr>`;
      }
      else h += `<tr>${pc}<td class="num${cls}">${v}</td><td class="unit">${u}${note}</td></tr>`;
    }
    return h + '</tbody></table>';
  }
  function richToHTML(s) {
    const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const KEEP = /(<\/?(?:b|i|em|strong|sub|sup|span class="hl"|span class="ob"|span)>)/g;      // "ob": a barred digit of a Miller index
    return String(s).split(KEEP).map((part, i) => (i % 2 ? part
      : parseRich(part).map(r => (r.mode < 0 ? `<sub>${esc(r.t)}</sub>` : r.mode > 0 ? `<sup>${esc(r.t)}</sup>` : esc(r.t))).join(''))).join('');
  }

  // ================================================================ geometry helpers (label placement)
  function lbClip(s, r) {
    let t0 = 0, t1 = 1;
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const p = [-dx, dx, -dy, dy], q = [s.x1 - r.x0, r.x1 - s.x1, s.y1 - r.y0, r.y1 - s.y1];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-12) { if (q[i] < 0) return null; }
      else { const t = q[i] / p[i]; if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } }
    }
    return t1 - t0 > 1e-9 ? [t0, t1] : null;
  }
  /** Does segment s = {x1,y1,x2,y2} cross rectangle r = {x0,x1,y0,y1}? (Liang–Barsky) */
  const segHitsRect = (s, r) => lbClip(s, r) !== null;
  /** Clip segment s in place to rectangle r; false if nothing is left. */
  function clipSeg(s, r) {
    const t = lbClip(s, r);
    if (!t) return false;
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, x1 = s.x1 + dx * t[0], y1 = s.y1 + dy * t[0];
    s.x2 = s.x1 + dx * t[1]; s.y2 = s.y1 + dy * t[1]; s.x1 = x1; s.y1 = y1;
    return true;
  }

  // ================================================================ Painter – all drawing in scene units
  class Painter {
    constructor(ctx, W, H, opt = {}) {
      this.ctx = ctx;
      this.font = opt.font || config.font;
      this.frameW = opt.frameWidth || config.frameWidth;
      this.layers = {};
      this.occ = [];                 // what was drawn this frame (text boxes, stroked segments, dots) in px – used by place()
      this._clipR = [];              // stack of active clip rectangles (px)
      this._placed = new Map();      // label key -> candidate index chosen last frame (hysteresis: labels do not hop around)
      this.resize(W, H);
    }
    resize(W, H) {
      this.W = W; this.H = H; this.k = W / this.frameW; this.frameH = H / this.k;
      this.left = -this.frameW / 2; this.right = this.frameW / 2; this.top = this.frameH / 2; this.bottom = -this.frameH / 2;
    }
    X(x) { return (x + this.frameW / 2) * this.k; }
    Y(y) { return (this.frameH / 2 - y) * this.k; }
    lw(sw) { return Math.max(0.75, sw * 0.01 * this.k); }                  // Manim stroke_width → px
    /** Drawn size of text asked for at size s (see config.textBoost). */
    fs(s) { const b = config.textBoost; return s + b.add * Math.min(1, Math.max(0, (b.none - s) / (b.none - b.full))); }
    _withAlpha(o, fn) {
      const c = this.ctx, a0 = c.globalAlpha;
      c.globalAlpha = a0 * (o.alpha === undefined ? 1 : o.alpha);
      try { fn(c); } finally { c.globalAlpha = a0; }
    }
    _strokeFill(o, defStroke, defWidth) {
      const c = this.ctx;
      if (o.fill) {
        const a0 = c.globalAlpha;
        if (o.fillAlpha !== undefined) c.globalAlpha = a0 * o.fillAlpha;
        c.fillStyle = col(o.fill); c.fill();
        c.globalAlpha = a0;
      }
      const stroke = o.stroke === undefined ? (o.color === undefined ? defStroke : o.color) : o.stroke;
      if (stroke) {
        c.strokeStyle = col(stroke); c.lineWidth = this.lw(o.width === undefined ? defWidth : o.width);
        c.setLineDash(o.dash ? o.dash.map(v => v * this.k) : []);
        c.lineCap = o.cap || 'round'; c.lineJoin = 'round';
        c.stroke(); c.setLineDash([]);
      }
    }
    clear(color) { const c = this.ctx; c.save(); c.globalAlpha = 1; c.fillStyle = col(color || C.bg); c.fillRect(0, 0, this.W, this.H); c.restore(); this.occ = []; this._clipR = []; }
    /** Draw everything in fn with the opacity of a named layer (see Widget.show/hide). */
    layer(name, fn) {
      const a = this.layers[name] === undefined ? 1 : this.layers[name];
      if (a <= 0.001) return;
      this._withAlpha({ alpha: a }, fn);
    }
    alpha(a, fn) { if (a > 0.001) this._withAlpha({ alpha: a }, fn); }
    /** Current opacity of a named layer (1 if it is not a layer). */
    vis(name) { return this.layers[name] === undefined ? 1 : this.layers[name]; }

    /** Occupancy: every stroked segment is logged in px (clipped to the active clip), so labels can avoid it. */
    _recSegs(pts, o, defStroke) {
      const stroke = o.stroke === undefined ? (o.color === undefined ? defStroke : o.color) : o.stroke;
      if (!stroke || o.noOcc) return;
      const a = this.ctx.globalAlpha * (o.alpha === undefined ? 1 : o.alpha);
      if (a < 0.05) return;
      const w = this.lw(o.width === undefined ? 3 : o.width), colr = col(stroke), grid = colr === C.grid;
      const n = o.closed ? pts.length : pts.length - 1, cr = this._clipR[this._clipR.length - 1];
      for (let i = 0; i < n; i++) {
        const P = pts[i], Q = pts[(i + 1) % pts.length];
        const sg = { kind: 'seg', x1: this.X(P[0]), y1: this.Y(P[1]), x2: this.X(Q[0]), y2: this.Y(Q[1]), w, color: colr, grid, tag: o.tag };
        if (cr && !clipSeg(sg, cr)) continue;
        this.occ.push(sg);
      }
    }
    /** Pixel box of a text label (same geometry as text()). */
    _tbox(str, x, y, o = {}) {
      const c = this.ctx, s = String(str), px = this.fs(o.size || 0.3) * this.k;
      const style = `${o.italic ? 'italic ' : ''}${o.bold ? '600 ' : ''}`, fam = o.font || this.font;
      const runs = /[_^]./.test(s) ? parseRich(s) : [{ t: s, mode: 0 }];
      c.save();
      let total = 0;
      const widths = runs.map(r => { c.font = `${style}${r.mode ? px * 0.7 : px}px ${fam}`; const w = c.measureText(r.t).width; total += w; return w; });
      c.restore();
      const xp = o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0;
      const bl = o.baseline || 'middle', hasSup = runs.some(r => r.mode > 0), hasSub = runs.some(r => r.mode < 0);
      let t0 = bl === 'top' ? 0.05 : bl === 'bottom' ? -0.95 : bl === 'alphabetic' ? -0.75 : -0.42, t1 = t0 + 0.88;
      if (hasSup) t0 -= 0.2;
      if (hasSub) t1 += 0.12;
      const corners = [[xp, t0 * px], [xp + total, t0 * px], [xp, t1 * px], [xp + total, t1 * px]];
      const ang = o.rotate ? -o.rotate * Math.PI / 180 : 0, ca = Math.cos(ang), sa = Math.sin(ang), X0 = this.X(x), Y0 = this.Y(y);
      const tc = corners.map(([u, w]) => [X0 + u * ca - w * sa, Y0 + u * sa + w * ca]);
      return { runs, widths, total, xp, px, style, fam, x0: Math.min(...tc.map(q => q[0])), x1: Math.max(...tc.map(q => q[0])),
        y0: Math.min(...tc.map(q => q[1])), y1: Math.max(...tc.map(q => q[1])) };
    }
    /** How badly a px box collides with what is already drawn (0 = free). */
    _collide(b, o = {}) {
      const pad = (o.pad === undefined ? 0.04 : o.pad) * this.k, r = { x0: b.x0 - pad, x1: b.x1 + pad, y0: b.y0 - pad, y1: b.y1 + pad };
      let score = 0;
      if (b.x0 < 1 || b.y0 < 1 || b.x1 > this.W - 1 || b.y1 > this.H - 1) score += 100;
      if (o.within) {
        const [wx0, wy0, wx1, wy1] = o.within, X0 = this.X(Math.min(wx0, wx1)), X1 = this.X(Math.max(wx0, wx1)), Y0 = this.Y(Math.max(wy0, wy1)), Y1 = this.Y(Math.min(wy0, wy1));
        if (b.x0 < X0 || b.x1 > X1 || b.y0 < Y0 || b.y1 > Y1) score += 50;
      }
      for (const it of this.occ) {
        if (o.ignore && it.tag && o.ignore.includes(it.tag)) continue;
        if (it.kind === 'seg') {
          if (it.grid) continue;
          const h = it.w / 2;
          if (segHitsRect(it, { x0: r.x0 - h, x1: r.x1 + h, y0: r.y0 - h, y1: r.y1 + h })) score += it.tag === 'soft' ? 0.3 : 1;
        } else if (Math.min(r.x1, it.x1) > Math.max(r.x0, it.x0) && Math.min(r.y1, it.y1) > Math.max(r.y0, it.y0)) score += it.kind === 'area' ? 0.5 : 4;
      }
      return score;
    }
    /** Mark a scene-unit rectangle as occupied (e.g. where a KaTeX formula sits above the canvas). */
    reserve(x1, y1, x2, y2, kind = 'box') {
      this.occ.push({ kind, x0: this.X(Math.min(x1, x2)), x1: this.X(Math.max(x1, x2)), y0: this.Y(Math.max(y1, y2)), y1: this.Y(Math.min(y1, y2)) });
    }
    /** Draw a label at the first free candidate position. cands: [[x, y, align?, baseline?], ...] in scene units.
        The choice is sticky (o.key): a label keeps its place while that place stays free, so it does not hop around
        while a slider moves. Returns the chosen candidate. */
    place(str, cands, o = {}) {
      if (!cands.length) return null;
      const key = o.key || String(str).replace(/[\d.,−-]+/g, '#'), last = this._placed.get(key);
      const boxOf = cd => this._tbox(str, cd[0], cd[1], { ...o, align: cd[2] || o.align, baseline: cd[3] || o.baseline });
      let best = -1, bestS = Infinity;
      // hysteresis: the label may keep its place with a quarter of the clearance a new place needs, so a slider held at a
      // boundary between two places cannot make it hop back and forth (flicker)
      if (last !== undefined && last < cands.length) {
        const sc = this._collide(boxOf(cands[last]), { ...o, pad: (o.pad === undefined ? 0.04 : o.pad) * 0.25 });
        if (sc === 0) { best = last; bestS = 0; }
      }
      if (best < 0) {
        let lastS = Infinity;
        for (let i = 0; i < cands.length; i++) {
          const sc = this._collide(boxOf(cands[i]), o);
          if (i === last) lastS = sc;
          if (sc < bestS - 1e-9) { best = i; bestS = sc; }
          if (sc === 0) break;
        }
        // no place is free: stay where the label was unless another place is clearly better – two equally crowded
        // places must not trade the label back and forth while a slider trembles
        if (bestS > 0 && last !== undefined && last < cands.length) {
          if (lastS === Infinity) lastS = this._collide(boxOf(cands[last]), o);
          if (lastS - bestS < 1) { best = last; bestS = lastS; }
        }
      }
      this._placed.set(key, best);
      const cd = cands[best];
      this.text(str, cd[0], cd[1], { ...o, align: cd[2] || o.align, baseline: cd[3] || o.baseline, bg: o.bg === undefined ? bestS > 0 : o.bg });
      return cd;
    }
    line(x1, y1, x2, y2, o = {}) {
      this._recSegs([[x1, y1], [x2, y2]], o, C.text);
      this._withAlpha(o, c => { c.beginPath(); c.moveTo(this.X(x1), this.Y(y1)); c.lineTo(this.X(x2), this.Y(y2)); this._strokeFill({ ...o, fill: null }, C.text, 3); });
    }
    path(pts, o = {}) {
      if (!pts || pts.length < 2) return;
      this._recSegs(pts, o, o.fill ? null : C.text);
      this._withAlpha(o, c => {
        c.beginPath(); c.moveTo(this.X(pts[0][0]), this.Y(pts[0][1]));
        for (let i = 1; i < pts.length; i++) c.lineTo(this.X(pts[i][0]), this.Y(pts[i][1]));
        if (o.closed) c.closePath();
        this._strokeFill(o, o.fill ? null : C.text, 3);
      });
    }
    polygon(pts, o = {}) { this.path(pts, { stroke: o.fill ? null : C.text, ...o, closed: true }); }
    /** Rectangle with lower-left corner (x, y). Option radius (units) for rounded corners. */
    rect(x, y, w, h, o = {}) {
      this._withAlpha(o, c => {
        const X0 = this.X(x), Y0 = this.Y(y + h), W = w * this.k, H = h * this.k, r = Math.min((o.radius || 0) * this.k, W / 2, H / 2);
        c.beginPath();
        if (r > 0) {
          c.moveTo(X0 + r, Y0); c.lineTo(X0 + W - r, Y0); c.arcTo(X0 + W, Y0, X0 + W, Y0 + r, r);
          c.lineTo(X0 + W, Y0 + H - r); c.arcTo(X0 + W, Y0 + H, X0 + W - r, Y0 + H, r);
          c.lineTo(X0 + r, Y0 + H); c.arcTo(X0, Y0 + H, X0, Y0 + H - r, r);
          c.lineTo(X0, Y0 + r); c.arcTo(X0, Y0, X0 + r, Y0, r); c.closePath();
        } else c.rect(X0, Y0, W, H);
        if (!o.noOcc) this._recSegs([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { ...o, closed: true }, o.fill ? null : C.text);
        this._strokeFill(o, o.fill ? null : C.text, 2);
      });
    }
    /** Rectangle given by two corners – handy for cross-sections. */
    box(x1, y1, x2, y2, o = {}) { this.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), o); }
    /** Layer of a material from MAT (e.g. 'sio2') between x1..x2 and y1..y2, optional label. */
    material(name, x1, y1, x2, y2, o = {}) {
      const m = MAT[name] || { fill: name, stroke: null };
      this.box(x1, y1, x2, y2, { fill: m.fill, stroke: m.stroke, width: 1.5, ...o });
      if (o.label) this.text(o.label === true ? m.label : o.label, (x1 + x2) / 2, (y1 + y2) / 2,
        { size: o.labelSize || 0.26, color: o.labelColor || C.text, align: 'center' });
    }
    /** Polygon filled with a material. */
    materialPoly(name, pts, o = {}) {
      const m = MAT[name] || { fill: name, stroke: null };
      this.polygon(pts, { fill: m.fill, stroke: m.stroke, width: 1.5, ...o });
    }
    circle(cx, cy, r, o = {}) {
      this._withAlpha(o, c => { c.beginPath(); c.arc(this.X(cx), this.Y(cy), Math.max(r * this.k, 0.1), 0, 2 * Math.PI); this._strokeFill(o, o.fill ? null : C.text, 2); });
    }
    ellipse(cx, cy, rx, ry, o = {}) {
      this._withAlpha(o, c => { c.beginPath(); c.ellipse(this.X(cx), this.Y(cy), Math.max(rx * this.k, 0.1), Math.max(ry * this.k, 0.1), -(o.rotate || 0) * Math.PI / 180, 0, 2 * Math.PI); this._strokeFill(o, o.fill ? null : C.text, 2); });
    }
    /** Arc from angle a0 to a1 in degrees, counter-clockwise like in mathematics. */
    arc(cx, cy, r, a0, a1, o = {}) {
      this._withAlpha(o, c => { c.beginPath(); c.arc(this.X(cx), this.Y(cy), r * this.k, -a0 * Math.PI / 180, -a1 * Math.PI / 180, a1 > a0); this._strokeFill({ ...o, fill: o.fill }, C.text, 3); });
    }
    dot(x, y, o = {}) {
      if (this.ctx.globalAlpha * (o.alpha === undefined ? 1 : o.alpha) > 0.05) {
        const r = (o.r || 0.08) * this.k;
        this.occ.push({ kind: 'dot', x0: this.X(x) - r, y0: this.Y(y) - r, x1: this.X(x) + r, y1: this.Y(y) + r });
      }
      this.circle(x, y, o.r || 0.08, { fill: o.color || C.text, stroke: null, ...o });
    }
    /** Arrow from (x1, y1) to (x2, y2); options head (length, units), headWidth, both. */
    arrow(x1, y1, x2, y2, o = {}) {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1e-9) return;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(o.head || 0.2, L * 0.45), hw = o.headWidth || hl * 0.55;
      const color = o.color || C.text;
      const sx = o.both ? x1 + ux * hl * 0.8 : x1, sy = o.both ? y1 + uy * hl * 0.8 : y1;
      this.line(sx, sy, x2 - ux * hl * 0.8, y2 - uy * hl * 0.8, { ...o, color });
      const tip = (tx, ty, dx, dy) => this.polygon([[tx, ty], [tx - dx * hl - dy * hw, ty - dy * hl + dx * hw], [tx - dx * hl + dy * hw, ty - dy * hl - dx * hw]],
        { fill: color, stroke: null, alpha: o.alpha });
      tip(x2, y2, ux, uy);
      if (o.both) tip(x1, y1, -ux, -uy);
    }
    /** Dimension line with arrow heads on both ends and a label next to its middle. */
    dim(x1, y1, x2, y2, label, o = {}) {
      this.arrow(x1, y1, x2, y2, { both: true, head: 0.13, width: 2, color: o.color || C.greyB, ...o });
      if (label) {
        const L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L, off = o.offset === undefined ? 0.22 : o.offset;
        this.text(label, (x1 + x2) / 2 + nx * off, (y1 + y2) / 2 + ny * off, { size: o.size || 0.26, color: o.labelColor || o.color || C.greyA, align: o.align || 'center' });
      }
    }
    /** Text in scene units: size ≈ font height; align left|center|right; baseline middle|alphabetic|top|bottom.
        Supports simple sub/superscripts: "x_j", "C_{B}", "10^{19}". Option bg: draw a backdrop for legibility. */
    text(str, x, y, o = {}) {
      this._withAlpha(o, c => {
        const s = String(str);
        const b = this._tbox(s, x, y, o), px = b.px;
        if (c.globalAlpha > 0.05 && !o.noOcc) {
          const cr = this._clipR[this._clipR.length - 1];
          const box = { kind: 'text', str: s, bg: !!o.bg, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, tag: o.tag };
          if (!cr || (box.x1 > cr.x0 && box.x0 < cr.x1 && box.y1 > cr.y0 && box.y0 < cr.y1)) this.occ.push(box);
        }
        c.save();
        c.textBaseline = o.baseline || 'middle';
        c.translate(this.X(x), this.Y(y));
        if (o.rotate) c.rotate(-o.rotate * Math.PI / 180);
        let xp = b.xp;
        if (o.bg) {
          const pad = px * 0.25, top = c.textBaseline === 'top' ? 0 : c.textBaseline === 'bottom' ? -px : -px * 0.6;
          c.fillStyle = col(o.bg === true ? C.bg : o.bg); c.globalAlpha *= o.bgAlpha === undefined ? 0.85 : o.bgAlpha;
          c.fillRect(xp - pad, top - pad * 0.6, b.total + 2 * pad, px * 1.2 + pad * 1.2);
          c.globalAlpha /= o.bgAlpha === undefined ? 0.85 : o.bgAlpha;
        }
        c.fillStyle = col(o.color || C.text);
        c.textAlign = 'left';
        b.runs.forEach((r, i) => { c.font = `${b.style}${r.mode ? px * 0.7 : px}px ${b.fam}`; c.fillText(r.t, xp, r.mode < 0 ? px * 0.28 : r.mode > 0 ? -px * 0.36 : 0); xp += b.widths[i]; });
        c.restore();
      });
    }
    /** Width of a text string in scene units. */
    measure(str, size = 0.3) { const c = this.ctx; c.save(); c.font = `${this.fs(size) * this.k}px ${this.font}`; const w = c.measureText(String(str)).width / this.k; c.restore(); return w; }
    /** Graph of y = f(x) directly in scene units. */
    fn(f, x0, x1, o = {}) {
      const n = o.samples || 200, pts = [];
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x); if (isFinite(y)) pts.push([x, y]); }
      this.path(pts, { color: C.yellow, width: 4, ...o });
    }
    /** Diagonal hatching inside a rectangle. */
    hatch(x, y, w, h, o = {}) {
      const c = this.ctx, step = o.spacing || 0.12;
      c.save(); c.beginPath(); c.rect(this.X(x), this.Y(y + h), w * this.k, h * this.k); c.clip();
      for (let s = -h; s < w + h; s += step) this.line(x + s, y, x + s + h, y + h, { color: o.color || C.greyD, width: o.width || 1.5, alpha: o.alpha });
      c.restore();
    }
    /** Draw fn clipped to the rectangle between corners (x1, y1) and (x2, y2). */
    clip(x1, y1, x2, y2, fn) {
      const c = this.ctx;
      c.save(); c.beginPath();
      c.rect(this.X(Math.min(x1, x2)), this.Y(Math.max(y1, y2)), Math.abs(x2 - x1) * this.k, Math.abs(y2 - y1) * this.k);
      c.clip();
      this._clipR.push({ x0: this.X(Math.min(x1, x2)), x1: this.X(Math.max(x1, x2)), y0: this.Y(Math.max(y1, y2)), y1: this.Y(Math.min(y1, y2)) });
      try { fn(); } finally { c.restore(); this._clipR.pop(); }
    }
    /** Draw fn clipped to a polygon. */
    clipPoly(pts, fn) {
      const c = this.ctx;
      c.save(); c.beginPath(); c.moveTo(this.X(pts[0][0]), this.Y(pts[0][1]));
      for (let i = 1; i < pts.length; i++) c.lineTo(this.X(pts[i][0]), this.Y(pts[i][1]));
      c.closePath(); c.clip();
      const xs = pts.map(q => this.X(q[0])), ys = pts.map(q => this.Y(q[1]));
      this._clipR.push({ x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
      try { fn(); } finally { c.restore(); this._clipR.pop(); }
    }
    axes(o) { return new Axes(this, o); }
  }

  // ================================================================ Axes – plots with linear or log scales
  function niceStep(range, target = 5) {
    const raw = range / target, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
    return (f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * mag;
  }
  class Axes {
    constructor(p, o = {}) {
      Object.assign(this, {
        x: -6, y: -3, w: 6, h: 3, xr: [0, 1], yr: [0, 1], xlog: false, ylog: false, color: null,
        labelColor: null, size: 0.25, xticks: null, yticks: null, xfmt: null, yfmt: null,
        xlabel: '', ylabel: '', grid: false, ticks: true, ylabelOffset: null, nticks: 5,
      }, o);
      this.p = p;
    }
    _t(v, r, log) {
      if (log) { const lv = Math.log10(Math.max(v, r[0] * 1e-9)); return (lv - Math.log10(r[0])) / (Math.log10(r[1]) - Math.log10(r[0])); }
      return (v - r[0]) / (r[1] - r[0]);
    }
    X(v) { return this.x + this._t(v, this.xr, this.xlog) * this.w; }
    Y(v) { return this.y + this._t(v, this.yr, this.ylog) * this.h; }
    /** Inverse of X (scene x → data value). */
    xVal(sx) { const t = (sx - this.x) / this.w; return this.xlog ? 10 ** (Math.log10(this.xr[0]) + t * (Math.log10(this.xr[1]) - Math.log10(this.xr[0]))) : this.xr[0] + t * (this.xr[1] - this.xr[0]); }
    pt(xv, yv) { return [this.X(xv), this.Y(yv)]; }
    _ticks(r, log, given, which) {
      if (given) return given;
      if (log) {
        const out = [], e0 = Math.ceil(Math.log10(r[0]) - 1e-9), e1 = Math.floor(Math.log10(r[1]) + 1e-9);
        const every = Math.max(1, Math.ceil((e1 - e0 + 1) / 8));
        for (let e = e0; e <= e1; e += every) out.push(10 ** e);
        return out;
      }
      // hysteresis on the tick spacing: a range that moves with a slider keeps its spacing while it still gives a sensible
      // number of intervals (3–8.5), so the tick labels do not re-pick their spacing back and forth near a threshold
      const memo = this.p._ticksMemo || (this.p._ticksMemo = new Map()), key = [this.x, this.y, this.w, this.h, which].join();
      let st = niceStep(r[1] - r[0], this.nticks);
      const old = memo.get(key), n = old && (r[1] - r[0]) / old;
      if (old && n >= 3 * this.nticks / 5 && n <= 8.5 * this.nticks / 5) st = old;
      memo.set(key, st);
      const out = [];
      for (let v = Math.ceil(r[0] / st - 1e-9) * st; v <= r[1] + st * 1e-6; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
      return out;
    }
    _label(v, log, f, ticks) {
      if (f) return f(v);
      if (log) { const e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : '10' + fmt.sup(e); }
      const st = ticks.length > 1 ? Math.abs(ticks[1] - ticks[0]) : 1;
      let d = 0;
      while (d < 4 && Math.abs(Math.round(st * 10 ** d) - st * 10 ** d) > 1e-6) d++;
      return fmt.num(v, d);
    }
    draw() {
      const p = this.p, xt = this._ticks(this.xr, this.xlog, this.xticks, 'x'), yt = this._ticks(this.yr, this.ylog, this.yticks, 'y'), s = this.size;
      const axc = this.color || C.axis, lc = this.labelColor || C.muted;
      if (this.grid) {
        xt.forEach(v => p.line(this.X(v), this.y, this.X(v), this.y + this.h, { color: C.grid, width: 1.5 }));
        yt.forEach(v => p.line(this.x, this.Y(v), this.x + this.w, this.Y(v), { color: C.grid, width: 1.5 }));
      }
      p.line(this.x, this.y, this.x + this.w, this.y, { color: axc, width: 2, cap: 'butt' });
      p.line(this.x, this.y, this.x, this.y + this.h, { color: axc, width: 2, cap: 'butt' });
      if (this.ticks) {
        xt.forEach(v => { p.line(this.X(v), this.y, this.X(v), this.y - 0.06, { color: axc, width: 1.5 });
          p.text(this._label(v, this.xlog, this.xfmt, xt), this.X(v), this.y - 0.1, { size: s, color: lc, align: 'center', baseline: 'top' }); });
        yt.forEach(v => { p.line(this.x - 0.06, this.Y(v), this.x, this.Y(v), { color: axc, width: 1.5 });
          p.text(this._label(v, this.ylog, this.yfmt, yt), this.x - 0.12, this.Y(v), { size: s, color: lc, align: 'right' }); });
      }
      if (this.xlabel) p.text(this.xlabel, this.x + this.w / 2, this.y - 0.22 - 1.4 * p.fs(s), { size: s * 1.08, color: C.greyA, align: 'center', baseline: 'top' });
      if (this.ylabel) p.text(this.ylabel, this.x - (this.ylabelOffset || 0.95), this.y + this.h / 2, { size: s * 1.08, color: C.greyA, align: 'center', rotate: 90 });
      return this;
    }
    _inside(yv) { return isFinite(yv) && (!this.ylog || yv > 0); }
    /** Plot y = f(x) over the x range (or o.from..o.to), clipped to the y range. */
    plot(f, o = {}) {
      const n = o.samples || 300, a = o.from === undefined ? this.xr[0] : o.from, b = o.to === undefined ? this.xr[1] : o.to;
      if (!(b > a)) return;
      const xs = this.xlog ? M.logspace(a, b, n + 1) : M.linspace(a, b, n + 1);
      this.curve(xs, xs.map(x => f(x)), o);
    }
    curve(xs, ys, o = {}) {
      const lo = this.yr[0], hi = this.yr[1], tr = v => (this.ylog ? Math.log10(v) : v);
      const L = tr(lo), Hh = tr(hi), segs = [];
      let cur = [], prev = null;
      const push = (xv, yv) => cur.push([this.X(xv), this.Y(yv)]);
      const flush = () => { if (cur.length > 1) segs.push(cur); cur = []; };
      for (let i = 0; i < xs.length; i++) {
        const yv = ys[i], ok = this._inside(yv);
        if (!ok) { flush(); prev = null; continue; }
        const ty = tr(yv), inside = ty >= L - 1e-12 && ty <= Hh + 1e-12;
        if (prev) {
          const [px, pty] = prev, pin = pty >= L - 1e-12 && pty <= Hh + 1e-12;
          const cross = (b) => { const f = (b - pty) / (ty - pty); return [px + (xs[i] - px) * f, this.ylog ? 10 ** b : b]; };
          if (pin && !inside) { const c = cross(ty > Hh ? Hh : L); push(c[0], c[1]); flush(); }
          else if (!pin && inside) { const c = cross(pty > Hh ? Hh : L); push(c[0], c[1]); }
          else if (!pin && !inside && (pty - Hh) * (ty - Hh) < 0 && (pty - L) * (ty - L) < 0) {
            const a = cross(pty > Hh ? Hh : L), b = cross(ty > Hh ? Hh : L); push(a[0], a[1]); push(b[0], b[1]); flush();
          }
        }
        if (inside) push(xs[i], yv);
        prev = [xs[i], ty];
      }
      flush();
      segs.forEach(sg => this.p.path(sg, { color: C.yellow, width: 4, ...o }));
    }
    /** Shade the region between y = f(x) and the bottom of the axes from a to b. */
    area(f, a, b, o = {}) {
      if (!(b > a)) return;
      const n = o.samples || 150, xs = this.xlog ? M.logspace(a, b, n + 1) : M.linspace(a, b, n + 1), base = this.ylog ? this.yr[0] : Math.max(this.yr[0], 0);
      const val = x => { const y = f(x); return this._inside(y) ? M.clamp(y, base, this.yr[1]) : base; };
      const pts = xs.map(x => [this.X(x), this.Y(val(x))]);
      pts.push([this.X(b), this.Y(base)], [this.X(a), this.Y(base)]);
      this.p.polygon(pts, { fill: o.color || C.yellow, fillAlpha: o.fillAlpha === undefined ? 0.2 : o.fillAlpha, stroke: null, alpha: o.alpha });
    }
    hline(v, o = {}) { this.p.line(this.X(o.from === undefined ? this.xr[0] : o.from), this.Y(v), this.X(o.to === undefined ? this.xr[1] : o.to), this.Y(v), { color: C.muted, width: 2, dash: [0.08, 0.08], ...o }); }
    vline(v, o = {}) { this.p.line(this.X(v), this.Y(o.from === undefined ? this.yr[0] : o.from), this.X(v), this.Y(o.to === undefined ? this.yr[1] : o.to), { color: C.muted, width: 2, dash: [0.08, 0.08], ...o }); }
    dot(xv, yv, o = {}) { this.p.dot(this.X(xv), this.Y(yv), { r: 0.07, color: C.yellow, ...o }); }
    text(str, xv, yv, o = {}) { this.p.text(str, this.X(xv) + (o.dx || 0), this.Y(yv) + (o.dy || 0), { size: 0.26, ...o }); }
    /** Plot rectangle in scene units [x0, y0, x1, y1]. */
    get box() { return [this.x, this.y, this.x + this.w, this.y + this.h]; }
    inRange(xv, yv) {
      const tx = this._t(xv, this.xr, this.xlog), ty = this._t(yv, this.yr, this.ylog);
      return isFinite(tx) && isFinite(ty) && tx >= -1e-9 && tx <= 1 + 1e-9 && ty >= -1e-9 && ty <= 1 + 1e-9 && (!this.ylog || yv > 0);
    }
    /** Scene candidates around the data point (xv, yv): right-above, right-below, left-above, left-below, above, below. */
    around(xv, yv, d = 0.14) {
      const X = this.X(xv), Y = this.Y(yv);
      return [[X + d, Y + d, 'left', 'bottom'], [X + d, Y - d, 'left', 'top'], [X - d, Y + d, 'right', 'bottom'],
        [X - d, Y - d, 'right', 'top'], [X, Y + d * 1.3, 'center', 'bottom'], [X, Y - d * 1.3, 'center', 'top']];
    }
    /** Label placed at the first free candidate (scene candidates, see Painter.place), kept inside the plot. */
    place(str, cands, o = {}) { return this.p.place(str, cands, { size: 0.22, within: o.inside === false ? undefined : this.box, ...o }); }
    /** Label a curve y = f(x): tries positions along the curve (above and below it) and takes the first free one. */
    labelCurve(str, f, o = {}) {
      const a = o.from === undefined ? this.xr[0] : o.from, b = o.to === undefined ? this.xr[1] : o.to;
      const fr = o.at || [0.85, 0.7, 0.55, 0.4, 0.25, 0.12, 0.95];
      const d = o.gap || 0.13, cands = [];
      for (const u of fr) {
        const xv = this.xlog ? 10 ** (Math.log10(a) + u * (Math.log10(b) - Math.log10(a))) : a + u * (b - a), yv = f(xv);
        if (!this.inRange(xv, yv)) continue;
        const X = this.X(xv), Y = this.Y(yv);
        const order = o.below ? [[X, Y - d, 'center', 'top'], [X, Y + d, 'center', 'bottom']] : [[X, Y + d, 'center', 'bottom'], [X, Y - d, 'center', 'top']];
        cands.push(...order);
      }
      return cands.length ? this.place(str, cands.concat(o.extra || []), o) : null;
    }
    /** Legend box. entries: [{label, color, dash, width, alpha, marker}] (alpha < 0.01 → left out).
        o.corner 'tr' | 'tl' | 'br' | 'bl' (inside the plot) or o.at [x, y] scene position of the top-left corner. */
    legend(entries, o = {}) {
      const p = this.p, s = o.size || 0.2, se = p.fs(s), lh = se * 1.45, sw = 0.42, pad = 0.12;
      const vis = entries.filter(e => e && (e.alpha === undefined || e.alpha > 0.01));
      if (!vis.length) return null;
      const wText = Math.max(...vis.map(e => p.measure(String(e.label).replace(/[_^]/g, ''), s)));
      const W = pad * 2 + sw + 0.12 + wText, H = pad * 2 + lh * vis.length - (lh - se * 1.1);
      const cr = o.corner || 'tr', m = o.margin === undefined ? 0.1 : o.margin;
      const x0 = o.at ? o.at[0] : cr[1] === 'l' ? this.x + m : this.x + this.w - m - W;
      const y1 = o.at ? o.at[1] : cr[0] === 't' ? this.y + this.h - m : this.y + m + H;
      p.rect(x0, y1 - H, W, H, { fill: C.bg, fillAlpha: 0.88, stroke: C.grid, width: 1.5, radius: 0.06, noOcc: true });
      p.reserve(x0, y1 - H, x0 + W, y1);
      vis.forEach((e, i) => {
        const yy = y1 - pad - se * 0.55 - i * lh, a = e.alpha === undefined ? 1 : e.alpha;
        p.alpha(a, () => {
          if (e.marker) p.dot(x0 + pad + sw / 2, yy, { r: 0.07, color: e.color });
          else p.line(x0 + pad, yy, x0 + pad + sw, yy, { color: e.color, width: e.width || 3, dash: e.dash, noOcc: true });
          p.text(e.label, x0 + pad + sw + 0.12, yy, { size: s, color: e.textColor || e.color, noOcc: true });
        });
      });
      return [x0, y1 - H, x0 + W, y1];
    }
  }

  // ================================================================ shared state helpers
  function initialValues(cfg) {
    const v = {};
    for (const [name, d] of Object.entries(cfg.params || {})) v[name] = d.value;
    return v;
  }
  function withDerived(cfg, P, t) {
    const v = { ...P, time: t || 0 };
    if (cfg.derived) Object.assign(v, cfg.derived(v) || {});
    return v;
  }
  function fillTemplate(tex, v, digits) {
    return tex.replace(/\{\{(\w+)(?::(\w+))?\}\}/g, (m0, name, spec) => {
      const val = v[name];
      if (typeof val !== 'number') return val === undefined ? '?' : String(val);
      if (spec && spec.startsWith('sci')) return fmt.texSci(val, spec.length > 3 ? +spec.slice(3) : 1);
      if (spec === 'auto') return fmt.texAuto(val);
      return fmt.texNum(val, spec === undefined ? (digits === undefined ? 2 : digits) : spec === 'int' ? 0 : +spec);
    });
  }
  /** Cumulative state of step idx. Only parameters a step sets are returned in P (others belong to the user). */
  function stepState(cfg, idx) {
    const P = {}, layers = {};
    for (const [n, vis] of Object.entries(cfg.layers || {})) layers[n] = vis ? 1 : 0;
    let caption = '';
    (cfg.steps || []).slice(0, idx + 1).forEach(st => {
      // `from` is the state a question is asked in: the reveal changes only what the step's own `set` names, so the
      // answer is shown for the state the question was about (not for whatever an earlier step left behind)
      Object.assign(P, st.from || {}, st.set || {});
      (st.show || []).forEach(n => { layers[n] = 1; });
      (st.hide || []).forEach(n => { layers[n] = 0; });
      if (st.caption !== undefined) caption = st.caption;
    });
    return { P, layers, caption };
  }
  const resolveText = (t, v) => (typeof t === 'function' ? t(v) : (t || ''));

  // ================================================================ headless still (Node snapshots, thumbnails)
  function renderStill(cfg, ctx, W, H, opts = {}) {
    const st = stepState(cfg, opts.step === undefined ? -1 : opts.step);
    const P = { ...initialValues(cfg), ...st.P, ...(opts.set || {}) };
    const v = withDerived(cfg, P, opts.t || 0);
    const p = new Painter(ctx, W, H, { font: opts.font });
    p.layers = st.layers;
    p.clear(cfg.background || C.bg);
    cfg.draw(p, v, { alpha: n => (st.layers[n] === undefined ? 1 : st.layers[n]), smooth: (k, x) => x });
    return v;
  }

  // ================================================================ browser part
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const STRINGS = {
    play: 'Play', pause: 'Pause', prev: 'Back', next: 'Next', steps: 'All steps', chars: 'Characteristics',
    full: 'Enlarge figure', exitFull: 'Close', fit: 'Whole figure', zoom: 'Zoom in', swipe: 'swipe ⇆',
    tour: 'Challenges', explore: 'Explore', speed: 'Speed', replay: 'Watch again',
    showMe: 'Show me', right: 'Right.', wrong: 'Not quite – watch what happens.', wrongStill: 'Not quite.', todo: 'Not done yet', reached: '✓ Done',
    needAsk: 'Your turn: choose an answer', needGoal: 'Your turn: move the sliders', needSlider: 'Your turn: move the slider',
    needSetting: 'Your turn: change the setting', needSettings: 'Your turn: change the settings', needControls: 'Your turn: set the controls',
    withHint: 'with “Show me”', hintKept: '“Show me” was used on this step: it stays at', dismiss: 'Click or tap to close',
    free: 'Explore mode – every slider is yours. Change parameters and watch what happens.',
    locked: 'set by the tour', lockedHint: 'Sliders marked “set by the tour” follow the current step. Switch to <b>Explore</b> to set them yourself.',
    source: 'Sources & model notes',
    motionOff: 'Pause animation', motionOn: 'Play animation', strip: 'Figure, wider than the screen: scroll it sideways with the arrow keys', charsScroll: 'Characteristics table: scroll it sideways with the arrow keys',
    modes: 'Explore or challenges', stepOf: (i, n) => `Step ${i} of ${n}`, question: 'Question', task: 'Task', answers: n => `${n} answers`,
  };
  const SPEEDS = [0.5, 0.75, 1, 1.5, 2];
  const NICE_SERIES = [];
  for (let e = -6; e <= 9; e++) for (const m of [1, 1.5, 2, 3, 4, 5, 6, 8]) NICE_SERIES.push(+(m * 10 ** e).toPrecision(3));
  const widgets = new Set();
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage unavailable – fine */ } },
  };

  // ---------------------------------------------------------------- theme
  function currentTheme() {
    if (!isBrowser) return 'dark';
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return 'light';                                            // default until the reader picks a theme
  }
  function applyPalette(theme) {
    Object.assign(C, theme === 'light' ? LIGHT : DARK);
    const src = theme === 'light' ? MAT_LIGHT : MAT_DARK;
    for (const k of Object.keys(src)) Object.assign(MAT[k], src[k]);
  }
  function setTheme(theme, persist = true) {
    if (!isBrowser) { applyPalette(theme); return; }
    document.documentElement.setAttribute('data-theme', theme);
    if (persist) store.set('mfw-theme', theme);
    applyPalette(theme);
    widgets.forEach(w => w._themeChanged());
    document.querySelectorAll('[data-mfw-theme-toggle]').forEach(updateToggle);
  }
  /** Small line icons (no glyph or emoji icons). */
  const ICON = {
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', down: '<path d="M6 9.5l6 6 6-6"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8 5.5v13M16 5.5v13" stroke-width="3"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', exit: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    zoomin: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 7.5v6M7.5 10.5h6"/>', zoomout: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M7.5 10.5h6"/>',
    lock: '<rect x="5.5" y="11" width="13" height="9"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
    chat: '<path d="M4.5 5h15v10.5h-8.2L7 19v-3.5H4.5z"/><path d="M8 9h8M8 12h5"/>',
    game: '<path d="M7.5 8h9a4.5 4.5 0 0 1 4.5 4.5v1.2a2.8 2.8 0 0 1-5 1.7L14.6 14H9.4L8 15.4a2.8 2.8 0 0 1-5-1.7v-1.2A4.5 4.5 0 0 1 7.5 8z"/><path d="M8 10.2v3.6M6.2 12h3.6"/><path d="M15.6 11h.01M17.4 13h.01" stroke-width="2.4"/>',
  };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
  function updateToggle(btn) {
    const t = currentTheme();
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('title', btn.getAttribute('aria-label'));
    btn.innerHTML = icon(t === 'dark' ? 'sun' : 'moon') + `<span>${t === 'dark' ? 'Light' : 'Dark'}</span>`;
  }
  // ---------------------------------------------------------------- lesson navigation
  /** Modules of the course, in the order of a process flow, and the pages in each. Pages are numbered
      module.page (e.g. 4.2); the menu, the pager and the overview page are all built from this list. The process
      game is not a lesson module: it is flagged `game`, kept apart at the right end of the course map, and its
      pages are levels (L1, L2, …) instead of numbered lessons. */
  const MODULES = [
    { id: 'base', title: 'Fundamentals', pages: [
      { slug: 'semiconductor', title: 'Carriers & the pn junction' },
      { slug: 'pnjunction', title: 'Inside the pn junction' },
      { slug: 'contact', title: 'Schottky & ohmic contacts' },
      { slug: 'moscap', title: 'MOS capacitor' },
      { slug: 'mosfet', title: 'MOSFET' },
      { slug: 'vacuum', title: 'Vacuum technology' },
      { slug: 'cleanroom', title: 'Cleanroom classes & yield' }] },
    { id: 'substrate', title: 'Substrate', pages: [
      { slug: 'crystal', title: 'Silicon crystal & wafer flats' },
      { slug: 'segregation', title: 'Dopant segregation' }] },
    { id: 'litho', title: 'Lithography', pages: [
      { slug: 'adhesion', title: 'Substrate preparation & adhesion' },
      { slug: 'spincoating', title: 'Spin coating' },
      { slug: 'softbake', title: 'Soft bake' },
      { slug: 'lithography', title: 'Lithography resolution' },
      { slug: 'development', title: 'Development' },
      { slug: 'swing', title: 'Standing waves & swing curve' },
      { slug: 'imagereversal', title: 'Image reversal' },
      { slug: 'negative', title: 'Negative resist' },
      { slug: 'hardbake', title: 'Hard bake, reflow & removal' },
      { slug: 'alignment', title: 'Alignment & overlay' },
      { slug: 'ebeam', title: 'Electron-beam lithography' }] },
    { id: 'doping', title: 'Doping', pages: [
      { slug: 'diffusion', title: 'Diffusion & junction depth' },
      { slug: 'implant', title: 'Ion implantation' },
      { slug: 'thermalbudget', title: 'Thermal budget' }] },
    { id: 'films', title: 'Thin films', pages: [
      { slug: 'oxidation', title: 'Thermal oxidation' },
      { slug: 'epitaxy', title: 'Epitaxy: strain & critical thickness' },
      { slug: 'cvd', title: 'CVD growth rate' },
      { slug: 'conformality', title: 'Conformality: ALD & CVD' },
      { slug: 'pvd', title: 'Evaporation & sputtering' },
      { slug: 'sputtering', title: 'Sputter yield' },
      { slug: 'liftoff', title: 'Lift-off' },
      { slug: 'plating', title: 'Electroplating' },
      { slug: 'stress', title: 'Film stress & wafer bow' }] },
    { id: 'etch', title: 'Etching', pages: [
      { slug: 'etching', title: 'Etching silicon' },
      { slug: 'dryetch', title: 'Dry etching' },
      { slug: 'metaletch', title: 'Wet etching of metals' }] },
    { id: 'metal', title: 'Interconnects', pages: [
      { slug: 'electromigration', title: 'Electromigration' },
      { slug: 'stressmigration', title: 'Stress migration' }] },
    { id: 'char', title: 'Characterization', pages: [
      { slug: 'fourpoint', title: 'Four-point probe' },
      { slug: 'interference', title: 'Film colour & reflectometry' },
      { slug: 'ellipsometry', title: 'Ellipsometry' },
      { slug: 'profilometer', title: 'Stylus profilometry' },
      { slug: 'xrd', title: 'X-ray diffraction' }] },
    { id: 'game', title: 'Cleanroom run', game: true, pages: [
      { slug: 'processgame', title: 'Lithography run' }] },
  ].filter(m => m.pages.length);
  const PAGES = [];
  let modNo = 0;
  MODULES.forEach(m => {
    if (!m.game) m.no = ++modNo;
    m.pages.forEach((p, j) => {
      p.topic = m.title; p.module = m;
      p.no = m.game ? `L${j + 1}` : `${m.no}.${j + 1}`;          // short form: badges, figure numbers
      p.label = m.game ? `Level ${j + 1}` : `Lesson ${p.no}`;     // long form: screen readers, pager
      PAGES.push(p);
    });
  });
  const LESSON_MODULES = MODULES.filter(m => !m.game), GAME_MODULES = MODULES.filter(m => m.game);

  // ================================================================ progress: points and achievements
  // Kept in this browser only (localStorage), never sent anywhere. Points come from the interactive tours – a
  // prediction answered, a task solved with the sliders – and from the cleanroom run. The reader can hide all of it.
  const POINTS = { right: 10, wrong: 3, solved: 15, hint: 5, tour: 20 };
  const GAME_SLUG = 'processgame';
  const LESSONS = PAGES.filter(p => p.slug !== GAME_SLUG);
  const ACHIEVEMENTS = [
    { id: 'first-answer', title: 'First prediction', text: 'Answer a prediction in any lesson.' },
    { id: 'first-tour', title: 'First wafer out', text: 'Finish every question and task of one lesson.' },
    { id: 'clean-tour', title: 'Clean run', text: 'Finish one lesson with every prediction right and no “Show me”.' },
    { id: 'own-hands', title: 'Own hands', text: 'Solve ten tasks with the sliders, without “Show me”.' },
    { id: 'five-tours', title: 'Five lessons', text: 'Finish the challenges of five lessons.' },
    { id: 'all-tours', title: 'Full process flow', text: 'Finish the challenges of every lesson.' },
    { id: 'fine-print', title: 'Fine print', text: 'Open “Sources & model notes” in five lessons.' },
    ...MODULES.filter(m => m.pages.some(p => p.slug !== GAME_SLUG)).map(m => ({ id: 'mod-' + m.id, title: `${m.title}: module done`, text: `Finish every lesson of module ${m.no}.`, module: m })),
    { id: 'game-done', title: 'Lot released', text: 'Take a wafer through the lithography run to the electrical test.' },
    { id: 'game-90', title: 'On target', text: 'Score 90 or more in the lithography run.' },
    { id: 'game-first', title: 'First-pass yield', text: 'Score 80 or more with the first wafer, without strip and recoat.' },
    { id: 'game-docs', title: 'By the book', text: 'Enter all nine document values of the lithography run correctly.' },
    { id: 'game-scrap', title: 'Scrap bin', text: 'Use three new wafers in one lithography run.' },
  ];
  // rank by total points: a cleanroom career. A finished tour is worth roughly 60–100 points.
  const RANKS = [[0, 'Visitor'], [100, 'Trainee'], [300, 'Operator'], [600, 'Technician'], [1000, 'Process engineer'], [1400, 'Senior process engineer']];
  // what stands on each badge (letters and digits only) and which colour family it takes
  const MARK = { 'first-answer': '?', 'first-tour': '1', 'clean-tour': '0×', 'own-hands': '10', 'five-tours': '5', 'all-tours': 'all', 'fine-print': 'i',
    'game-done': 'run', 'game-90': '90', 'game-first': '1st', 'game-docs': '9/9', 'game-scrap': '×3' };
  ACHIEVEMENTS.forEach(a => { a.mark = a.module ? String(a.module.no) : MARK[a.id]; a.family = a.module ? a.module.id : a.id.startsWith('game-') ? 'game' : 'all'; });
  const progress = {
    POINTS, ACHIEVEMENTS, RANKS,
    /** Rank for a number of points: { name, from, next (points of the next rank or null), nextName, frac (0…1 towards it) }. */
    rank(total) {
      let i = 0;
      while (i < RANKS.length - 1 && total >= RANKS[i + 1][0]) i++;
      const nx = RANKS[i + 1];
      return { index: i, name: RANKS[i][1], from: RANKS[i][0], next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, frac: nx ? (total - RANKS[i][0]) / (nx[0] - RANKS[i][0]) : 1 };
    },
    /** Most points a lesson with the given tour steps can give. */
    lessonMax: steps => steps.reduce((a, st) => a + (st.ask ? POINTS.right : st.goal ? POINTS.solved : 0), 0) + (steps.some(st => st.ask || st.goal) ? POINTS.tour : 0),
    empty: () => ({ v: 1, off: false, mute: false, steps: {}, need: {}, src: {}, game: { best: 0, runs: 0, first: false, docs: false, scrap: false }, ach: {} }),
    /** Apply one event to the state (in place). Returns the points gained by it.
        { type: 'need', slug, n } – the lesson has n scoring steps;
        { type: 'step', slug, i, kind: 'right' | 'wrong' | 'solved' | 'hint' } – the better result of a step is kept;
        { type: 'source', slug }; { type: 'game', score, reworks, scraps, docs (all document values right) }. */
    record(st, ev) {
      const before = progress.total(st);
      if (ev.type === 'need') st.need[ev.slug] = ev.n;
      else if (ev.type === 'step') {
        const l = st.steps[ev.slug] || (st.steps[ev.slug] = {}), old = l[ev.i];
        if (!old || POINTS[ev.kind] > POINTS[old]) l[ev.i] = ev.kind;
      } else if (ev.type === 'source') st.src[ev.slug] = 1;
      else if (ev.type === 'game') {
        const g = st.game;
        g.runs++; g.best = Math.max(g.best, ev.score);
        if (ev.score >= 80 && !ev.reworks && !ev.scraps) g.first = true;
        if (ev.docs) g.docs = true;
        if (ev.scraps >= 3) g.scrap = true;
      }
      return progress.total(st) - before;
    },
    stepsDone: (st, slug) => Object.keys(st.steps[slug] || {}).length,
    lessonDone: (st, slug) => st.need[slug] > 0 && progress.stepsDone(st, slug) >= st.need[slug],
    lessonPoints: (st, slug) => Object.values(st.steps[slug] || {}).reduce((a, k) => a + POINTS[k], 0) + (progress.lessonDone(st, slug) ? POINTS.tour : 0),
    total: st => Object.keys(st.steps).reduce((a, slug) => a + progress.lessonPoints(st, slug), 0) + st.game.best,
    toursDone: st => LESSONS.filter(p => progress.lessonDone(st, p.slug)).length,
    /** Ids of the achievements the state has earned. */
    earned(st) {
      const done = slug => progress.lessonDone(st, slug), kinds = Object.values(st.steps).flatMap(l => Object.values(l)), n = progress.toursDone(st), g = st.game;
      const clean = Object.keys(st.steps).some(slug => done(slug) && Object.values(st.steps[slug]).every(k => k === 'right' || k === 'solved'));
      const is = {
        'first-answer': kinds.some(k => k === 'right' || k === 'wrong'), 'first-tour': n >= 1, 'clean-tour': clean,
        'own-hands': kinds.filter(k => k === 'solved').length >= 10, 'five-tours': n >= 5, 'all-tours': n >= LESSONS.length,
        'fine-print': Object.keys(st.src).length >= 5,
        'game-done': g.runs >= 1, 'game-90': g.best >= 90, 'game-first': g.first, 'game-docs': g.docs, 'game-scrap': g.scrap,
      };
      return ACHIEVEMENTS.filter(a => (a.module ? a.module.pages.filter(p => p.slug !== GAME_SLUG).every(p => done(p.slug)) : is[a.id])).map(a => a.id);
    },
  };
  const escH = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const PKEY = 'mfw-progress';
  progress.load = () => {
    const st = progress.empty();
    try { const raw = JSON.parse(store.get(PKEY) || 'null'); if (raw && raw.v === 1) { Object.assign(st, raw); st.game = { ...progress.empty().game, ...(raw.game || {}) }; } } catch (e) { /* damaged entry: start again */ }
    return st;
  };
  progress.save = st => store.set(PKEY, JSON.stringify(st));
  progress.on = () => !progress.load().off;
  /** Record an event, save, refresh what the page shows and announce new achievements. Returns the points gained. */
  progress.emit = ev => {
    if (!isBrowser) return 0;
    const st = progress.load();
    if (st.off) return 0;
    const wasDone = ev.slug ? progress.lessonDone(st, ev.slug) : true;
    const gained = progress.record(st, ev), today = new Date().toISOString().slice(0, 10), fresh = [];
    for (const id of progress.earned(st)) if (!st.ach[id]) { st.ach[id] = today; fresh.push(ACHIEVEMENTS.find(a => a.id === id)); }
    progress.save(st);
    progress.refresh();
    const pg = ev.slug && PAGES.find(p => p.slug === ev.slug);
    if (ev.slug && !wasDone && progress.lessonDone(st, ev.slug)) toast('Lesson finished', `+${POINTS.tour} points`, pg && { mark: pg.no, family: pg.module.id });
    fresh.forEach(a => toast(`Achievement: ${a.title}`, a.text, a));
    const r0 = progress.rank(progress.total(st) - gained), r1 = progress.rank(progress.total(st));
    const ranked = r1.index > r0.index;
    if (ranked) toast(`New rank: ${r1.name}`, r1.next ? `${r1.next - progress.total(st)} points to ${r1.nextName}` : 'The highest rank.', { mark: String(r1.from), family: 'all' });
    const big = ranked || fresh.length > 0 || (ev.slug && !wasDone && progress.lessonDone(st, ev.slug));
    if (!st.mute && (big || gained > 0) && ev.type !== 'need') chime(big ? 'badge' : 'point');
    // points gained: the chip in the band and the bar of the lesson answer once (mfw.css; nothing moves around them)
    if (gained > 0) for (const e of document.querySelectorAll('.progress-chip, .mfw-tourpts')) { const c = e.matches('.progress-chip') ? 'is-bump' : 'is-gain'; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
    return gained;
  };
  /** Short synthesised sounds (no audio files): a soft tick for points, a three-note chime for a badge, a finished tour
      or a new rank. Only after a click of the reader (browsers allow sound then), never when muted or hidden. */
  let audio = null;
  function chime(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime, notes = kind === 'badge' ? [[659.25, 0], [987.77, 0.11], [1318.5, 0.22]] : kind === 'warn' ? [[311.13, 0], [233.08, 0.12]] : kind === 'tick' ? [[1567.98, 0]] : [[880, 0]];
      for (const [f, dt] of notes) {
        const o = audio.createOscillator(), g = audio.createGain(), len = kind === 'badge' ? 0.55 : kind === 'warn' ? 0.28 : kind === 'tick' ? 0.05 : 0.16;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(kind === 'badge' ? 0.12 : kind === 'tick' ? 0.03 : 0.07, t0 + dt + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + len);
        o.connect(g); g.connect(audio.destination); o.start(t0 + dt); o.stop(t0 + dt + len + 0.02);
      }
    } catch (e) { /* no sound: fine */ }
  }
  /** Sound for a page's own events ('point', 'badge', 'warn', 'tick'); silent when the reader muted or hid the layer. */
  progress.sound = kind => { if (!isBrowser) return; const st = progress.load(); if (!st.off && !st.mute) chime(kind); };
  let toastBox = null;
  const badge = (a, on = true) => `<span class="badge${on ? ' is-on' : ''}" data-family="${a.family}" aria-hidden="true"><span>${escH(a.mark)}</span></span>`;
  // pop-ups wait in a queue and one is on screen at a time: at the top, over the header band, where it covers neither
  // the figure nor the answer buttons or sliders (mfw.css). A click or tap closes it; the next one follows.
  const toastQ = []; let toastShown = 0;
  function toast(title, text, a) { toastQ.push([title, text, a]); pumpToasts(); }
  function pumpToasts() {
    if (toastShown >= 1 || !toastQ.length) return;
    const [title, text, a] = toastQ.shift();
    if (!toastBox) { toastBox = document.createElement('div'); toastBox.className = 'mfw-toasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    const t = document.createElement('div'); t.className = 'mfw-toast'; t.title = STRINGS.dismiss;
    if (a) t.setAttribute('data-family', a.family);                       // the top rule takes the colour of the badge
    t.innerHTML = `${a ? badge(a) : ''}<div><b>${escH(title)}</b> <span>${escH(text)}</span></div>`;
    toastBox.appendChild(t); toastShown++;
    let gone = false;
    const leave = () => { if (gone) return; gone = true; t.classList.add('is-leaving'); setTimeout(() => { t.remove(); toastShown--; pumpToasts(); }, reduceMotion() ? 0 : 170); };
    t.addEventListener('click', leave);
    setTimeout(leave, toastQ.length ? 3200 : 6500);
  }
  /** Header chip, hub section and tile marks – redrawn after every change. */
  progress.refresh = () => {
    if (!isBrowser) return;
    const st = progress.load(), total = progress.total(st), got = Object.keys(st.ach).length, rk = progress.rank(total);
    const inWidgets = /\/widgets\/[^/]+\/(?:index\.html)?$/.test(location.pathname.replace(/\\/g, '/')), root = inWidgets ? '../../' : '';
    const header = document.querySelector('.site-header');
    let chip = header && header.querySelector('.progress-chip');
    if (header && !chip) { chip = document.createElement('a'); chip.className = 'progress-chip'; header.insertBefore(chip, header.querySelector('.theme-toggle')); }
    if (chip) {
      chip.hidden = !!st.off; chip.href = `${root}index.html#progress`;
      if (!chip._b) {
        chip.innerHTML = '<span class="chip-rank"></span><b></b><span class="chip-pts">pts</span><span class="chip-bar"><i></i></span>';
        chip._rank = chip.querySelector('.chip-rank'); chip._b = chip.querySelector('b'); chip._bar = chip.querySelector('i');
      }
      chip._rank.textContent = rk.name; chip._bar.style.width = `${Math.round(100 * rk.frac)}%`;
      // new points count up in under half a second (at once with reduced motion, in a hidden tab and on the first draw)
      const from = chip._shown, b = chip._b;
      cancelAnimationFrame(chip._raf); chip._shown = total;
      if (from === undefined || total <= from || reduceMotion() || document.hidden) b.textContent = total;
      else {
        const t0 = now(), step = () => {
          const k = Math.min(1, (now() - t0) / 450), n = Math.round(from + (total - from) * (1 - (1 - k) ** 3));
          b.textContent = n;
          if (k < 1) chip._raf = requestAnimationFrame(step);
        };
        step();
      }
      chip.setAttribute('aria-label', `${rk.name} ${total} pts – your progress: ${got} of ${ACHIEVEMENTS.length} badges`); chip.title = `Your progress: ${rk.name}, ${total} points, ${got} of ${ACHIEVEMENTS.length} badges`;
    }
    document.querySelectorAll('a.tile').forEach(t => {
      const slug = (t.getAttribute('href') || '').replace(/\/index\.html$/, '').split('/').pop();
      let m = t.querySelector('.tile-prog');
      if (!m) { m = document.createElement('span'); m.className = 'tile-prog'; t.appendChild(m); }
      const game = slug === GAME_SLUG, pts = game ? st.game.best : progress.lessonPoints(st, slug), done = game ? st.game.runs > 0 : progress.lessonDone(st, slug);
      const frac = game ? st.game.best / 100 : st.need[slug] ? progress.stepsDone(st, slug) / st.need[slug] : 0;
      m.hidden = !!st.off || !(pts > 0 || progress.stepsDone(st, slug));
      m.classList.toggle('is-done', done);
      m.innerHTML = `<span class="tile-bar"><i style="width:${Math.round(100 * Math.min(1, frac))}%"></i></span><span>${game ? `Best run ${st.game.best} of 100` : `${done ? 'Finished' : `${progress.stepsDone(st, slug)} of ${st.need[slug] || '?'} challenges`} · ${pts} pts`}</span>`;
    });
    document.querySelectorAll('section.module[data-module]').forEach(box => {
      const md = LESSON_MODULES.find(x => x.id === box.getAttribute('data-module')), grid = box.querySelector(':scope > .grid');
      if (!md || !grid) return;
      const done = md.pages.filter(p => progress.lessonDone(st, p.slug)).length, begun = md.pages.some(p => progress.stepsDone(st, p.slug) > 0);
      let m = box.querySelector(':scope > .module-prog');
      if (!m) { m = document.createElement('p'); m.className = 'module-prog'; box.insertBefore(m, grid); }
      m.hidden = !!st.off || !begun;
      m.classList.toggle('is-done', done === md.pages.length);
      m.innerHTML = `<span class="tile-bar"><i style="width:${Math.round(100 * done / md.pages.length)}%"></i></span><span>${done} of ${md.pages.length} lessons finished</span>`;
    });
    widgets.forEach(w => w._tourPoints && w._tourPoints());
    const sec = document.getElementById('progress');
    if (!sec) return;
    if (st.off) {
      sec.innerHTML = '<h2 class="contents-h" id="progress-h">Your progress <span>hidden</span></h2><p class="progress-how">Points, ranks and badges are switched off. What you collected before is kept.</p><p class="progress-actions"><button type="button" data-act="show">Show points and badges</button></p>';
    } else {
      const tours = progress.toursDone(st);
      sec.innerHTML = `<h2 class="contents-h" id="progress-h">Your progress <span>stored only in this browser</span></h2>
        <div class="rank-card">
          <div class="rank-now"><small>Rank</small><b>${escH(rk.name)}</b></div>
          <div class="rank-bar" role="img" aria-label="${rk.next ? `${total} of ${rk.next} points to ${rk.nextName}` : `${total} points, highest rank`}"><i style="width:${Math.round(100 * rk.frac)}%"></i></div>
          <div class="rank-next">${rk.next ? `<b>${total}</b> / ${rk.next} points · next: ${escH(rk.nextName)}` : `<b>${total}</b> points · highest rank`}</div>
          <ol class="rank-steps">${RANKS.map(([n, name], i) => `<li class="${i <= rk.index ? 'is-on' : ''}"><span>${n}</span>${escH(name)}</li>`).join('')}</ol>
        </div>
        <ul class="stat-row">
          <li><b>${tours}</b><span>of ${LESSONS.length} lessons finished</span></li>
          <li><b>${got}</b><span>of ${ACHIEVEMENTS.length} badges</span></li>
          <li><b>${st.game.runs ? st.game.best : '–'}</b><span>best lithography run, of 100</span></li>
        </ul>
        <ul class="ach-grid">${ACHIEVEMENTS.map(a => `<li class="ach${st.ach[a.id] ? ' is-on' : ''}">${badge(a, !!st.ach[a.id])}<div><b>${escH(a.title)}</b><span>${escH(a.text)}</span><small>${st.ach[a.id] ? 'earned ' + st.ach[a.id] : 'not yet'}</small></div></li>`).join('')}</ul>
        <p class="progress-how">A prediction gives ${POINTS.right} points if it is right and ${POINTS.wrong} if not; a task solved with the sliders gives ${POINTS.solved}, with “Show me” ${POINTS.hint}; a finished lesson adds ${POINTS.tour}. The lithography run counts with its best score.</p>
        <p class="progress-actions"><button type="button" data-act="sound" aria-pressed="${!st.mute}">Sound: ${st.mute ? 'off' : 'on'}</button> <button type="button" data-act="hide">Hide points and badges</button> <button type="button" data-act="reset">Reset my progress</button></p>`;
    }
    sec.querySelectorAll('button[data-act]').forEach(b => b.addEventListener('click', () => {
      const s2 = progress.load(), act = b.getAttribute('data-act');
      if (act === 'reset') { if (!window.confirm('Delete all points and badges stored in this browser?')) return; progress.save(progress.empty()); }
      else if (act === 'sound') { s2.mute = !s2.mute; progress.save(s2); if (!s2.mute) chime('badge'); }
      else { s2.off = act === 'hide'; progress.save(s2); }
      progress.refresh();
    }));
  };
  /** Lesson menu in the header, previous / next links under the widget and the page footer – inserted on every page. */
  function buildNav() {
    const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
    const header = document.querySelector('.site-header');
    if (!header || header.querySelector('.lesson-menu')) return;
    const m = location.pathname.replace(/\\/g, '/').match(/\/widgets\/([^/]+)\/(?:index\.html)?$/);
    const slug = m ? m[1] : null, root = m ? '../../' : '';
    const href = p => `${root}widgets/${p.slug}/index.html`;
    const idx = PAGES.findIndex(p => p.slug === slug);
    const cur = PAGES[idx];
    if (cur) document.body.setAttribute('data-module', cur.module.id);
    // lesson pages: equations, exercises and limitations fold away under their headings; the reader's choice is
    // remembered per kind of card, so equations opened once are open on every lesson
    if (cur) {
      let open = {};
      try { open = JSON.parse(store.get('mfw-cards') || '{}') || {}; } catch (e) { open = {}; }
      document.querySelectorAll('.article > .card:not(#report), .card[data-fold]').forEach((card, i) => {
        const h = card.querySelector(':scope > h2');
        if (!h || card.querySelector(':scope > .card-body')) return;
        const kind = card.classList.contains('tasks') ? 'tasks' : card.classList.contains('refs') ? 'refs' : /limit/i.test(h.textContent) ? 'limits' : card.id || card.className.replace(/\s+/g, '-') + i;
        const body = el('div', 'card-body');
        while (h.nextSibling) body.appendChild(h.nextSibling);
        card.appendChild(body);
        const btn = el('button', 'card-toggle'); btn.type = 'button';
        btn.innerHTML = `<span>${h.innerHTML}</span>${icon('down')}`;
        h.textContent = ''; h.appendChild(btn);
        body.id = `card-body-${i}`; btn.setAttribute('aria-controls', body.id);
        const set = on => {
          card.classList.toggle('is-collapsed', !on); body.hidden = !on; btn.setAttribute('aria-expanded', String(on));
          if (on) { renderMath(body); body.querySelectorAll('.tex-display[data-done]').forEach(fitDisplay); }
        };
        set(kind in open ? !!open[kind] : card.getAttribute('data-fold') === 'open');
        btn.addEventListener('click', () => { open[kind] = body.hidden; store.set('mfw-cards', JSON.stringify(open)); set(open[kind]); });
      });
    }
    // keyboard: one step past the band and the course map (some twenty links) to the page itself
    const main = document.querySelector('main');
    if (main && !document.querySelector('.skip-link')) {
      if (!main.id) main.id = 'main';
      main.tabIndex = -1;
      const skip = el('a', 'skip-link'); skip.href = '#' + main.id; skip.textContent = cur ? 'Skip to the lesson' : 'Skip to the contents';
      document.body.insertBefore(skip, document.body.firstChild);
    }
    const menu = el('div', 'lesson-menu');
    const btn = el('button', 'lesson-btn', menu);
    btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'lesson-pop');
    btn.innerHTML = (cur ? `<span class="lesson-no">${cur.no}</span><span class="lesson-cur">${escH(cur.title)}</span>` : '<span class="lesson-cur">Lessons</span>')
      + `<span class="lesson-chev">${icon('down')}</span>`;
    btn.setAttribute('aria-label', cur ? `${cur.no} ${cur.title} – ${cur.module.game ? cur.module.title + ', ' + cur.label : cur.label}. Choose a lesson` : 'Lessons – choose a lesson');
    const pop = el('div', 'lesson-pop', menu);
    pop.hidden = true; pop.id = 'lesson-pop';
    pop.innerHTML = MODULES.map(md => `<div class="lesson-group${md.game ? ' is-game' : ''}" role="presentation"${md.game ? ` data-module="${md.id}"` : ''}>${md.game ? icon('game') : `<span>${md.no}</span>`}${escH(md.title)}</div>`
      + md.pages.map(p => `<a href="${href(p)}"${p === cur ? ' aria-current="page"' : ''}><span class="lesson-no">${p.no}</span>`
        + `<span class="lesson-txt">${escH(p.title)}</span></a>`).join('')).join('')
      + `<a class="lesson-all" href="${root}index.html">Contents – all lessons</a>`;
    const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', e => { e.stopPropagation(); pop.hidden = !pop.hidden; btn.setAttribute('aria-expanded', String(!pop.hidden)); if (!pop.hidden) (pop.querySelector('[aria-current]') || pop.querySelector('a')).focus(); });
    document.addEventListener('click', e => { if (!menu.contains(e.target)) close(); });
    menu.addEventListener('keydown', e => {
      const links = [...pop.querySelectorAll('a')], i = links.indexOf(document.activeElement);
      if (e.key === 'Escape') { if (!pop.hidden) { close(); btn.focus(); } }
      else if (!pop.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); links[(i + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length].focus(); }
      else if (!pop.hidden && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); links[e.key === 'Home' ? 0 : links.length - 1].focus(); }
    });
    menu.addEventListener('focusout', e => { if (!pop.hidden && e.relatedTarget && !menu.contains(e.relatedTarget)) close(); });
    const map = el('nav', 'course-map'); map.setAttribute('aria-label', 'Modules and lessons');
    const row = el('div', 'map-row', map);
    const mods = el('ol', 'map-modules', row);
    LESSON_MODULES.forEach(md => {
      const li = el('li', md === (cur && cur.module) ? 'is-current' : '', mods); li.setAttribute('data-module', md.id);
      li.innerHTML = `<a href="${cur ? href(md.pages[0]) : '#module-' + md.id}"${md === (cur && cur.module) ? ' aria-current="true"' : ''}><span>${md.no}</span>${escH(md.title)}</a>`;
    });
    // the game sits apart, at the right end, outside the scrolling row: always in view, also on a phone
    GAME_MODULES.forEach(md => {
      const a = el('a', 'map-game' + (md === (cur && cur.module) ? ' is-current' : ''), row);
      a.setAttribute('data-module', md.id);
      a.href = cur ? href(md.pages[0]) : '#module-' + md.id;
      if (md === (cur && cur.module)) a.setAttribute('aria-current', 'true');
      a.innerHTML = `${icon('game')}<span class="map-game-long">${escH(md.title)}</span><span class="map-game-short" aria-hidden="true">Game</span>`;
    });
    if (cur) {
      const les = el('ol', 'map-lessons', map); les.setAttribute('data-module', cur.module.id);
      cur.module.pages.forEach(pg => { el('li', pg === cur ? 'is-current' : '', les).innerHTML = `<a href="${href(pg)}"${pg === cur ? ' aria-current="page"' : ''}><span>${pg.no}</span>${escH(pg.title)}</a>`; });
    }
    header.insertAdjacentElement('afterend', map);
    // keyboard: a link at the cut edge of a scrolling row is brought into the row as a whole when it takes the focus
    map.addEventListener('focusin', e => { const a = e.target.closest && e.target.closest('a'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    for (const row of map.querySelectorAll('ol')) { const c = row.querySelector('.is-current'); if (c) row.scrollLeft = Math.max(0, c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2); }
    // the mark: µ as an etched trench under a mask opening (assets/logo.svg); on the band it is a light tile
    const brand = header.querySelector('.brand');
    if (brand && !brand.querySelector('.brand-mark')) brand.insertAdjacentHTML('afterbegin', '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#ffffff"/><path fill="#b35a00" d="M4 4h8v3H4zM18 4h10v3H18z"/><path fill="#1d3f73" d="M8 9h4v10h6V9h4v10h3.5v4H12v5H8z"/></svg>');
    const crumb = header.querySelector('.crumb');
    if (crumb) crumb.replaceWith(menu); else header.insertBefore(menu, header.querySelector('.header-spacer'));
    // previous / next under the widget
    const app = document.getElementById('app');
    if (cur && app) {
      const nav = el('nav', 'lesson-pager');
      nav.setAttribute('aria-label', 'Previous and next lesson');
      const prev = PAGES[idx - 1], next = PAGES[idx + 1];
      const link = (p, dir) => (p ? `<a class="pager-${dir}" href="${href(p)}"><small>${dir === 'prev' ? 'Previous' : 'Next'} · ${p.module.game ? `${escH(p.topic)}, ${p.label}` : `${p.no} ${escH(p.topic)}`}</small><span>${escH(p.title)}</span></a>`
        : `<a class="pager-${dir} pager-hub" href="${root}index.html"><small>${dir === 'prev' ? 'Previous' : 'Next'}</small><span>Contents</span></a>`);
      nav.innerHTML = link(prev, 'prev') + link(next, 'next');
      (document.querySelector('main .article') || app).insertAdjacentElement('afterend', nav);   // after the cards: the way on is at the end
      // and a slim copy above the title, so the way on is also found without scrolling past the cards
      const head = document.querySelector('main .page-head');
      if (head && !document.querySelector('.lesson-pager-top')) {
        const top = el('nav', 'lesson-pager-top');
        top.setAttribute('aria-label', 'Previous and next lesson (top)');
        const short = (p, dir) => {
          const t = p ? (p.module.game ? `${escH(p.topic)}, ${p.label}` : `${p.no} ${escH(p.title)}`) : 'Contents';
          return `<a class="pager-${dir}" href="${p ? href(p) : root + 'index.html'}"${p ? '' : ' data-hub=""'}>`
            + (dir === 'prev' ? `<b aria-hidden="true">←</b><small>Previous</small><span>${t}</span>` : `<small>Next</small><span>${t}</span><b aria-hidden="true">→</b>`) + '</a>';
        };
        top.innerHTML = short(prev, 'prev') + short(next, 'next');
        head.insertAdjacentElement('beforebegin', top);
      }
    }
    // suggestions and error reports: a button in the header band, before the points chip and the theme switch;
    // on a lesson page the form opens with that lesson filled in
    if (!header.querySelector('.feedback-link')) {
      const sug = el('a', 'feedback-link');
      let url = config.feedbackUrl;
      if (cur && config.feedbackLessonEntry) url += (url.includes('?') ? '&' : '?') + `usp=pp_url&entry.${config.feedbackLessonEntry}=${encodeURIComponent(`${cur.no} ${cur.title}`)}`;
      sug.href = url; sug.target = '_blank'; sug.rel = 'noopener';
      sug.title = 'Suggest a topic or report an error (opens a form in a new tab)';
      sug.setAttribute('aria-label', 'Feedback: suggest a topic or report an error (opens a form in a new tab)');
      sug.innerHTML = `${icon('chat')}<span>Feedback</span>`;
      header.insertBefore(sug, header.querySelector('.theme-toggle'));
    }
    // footer: work-in-progress note and licence
    let foot = document.querySelector('.footer');
    if (!foot) {
      foot = el('footer', 'footer');
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.insertAdjacentElement('afterend', foot); else document.body.appendChild(foot);
      foot.innerHTML = '<p>Work in progress: lessons are still being added and checked. Every model cites its sources and states its limitations.</p>';
    }
    if (!foot.querySelector('.licence-note')) {
      const lic = el('p', 'licence-note', foot);
      lic.innerHTML = `© 2026 the authors of Microfabrication Interactive · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="license noopener" target="_blank">CC BY-NC-SA 4.0</a>`;
    }
    // overview page: sort the entries into one section per module, numbered like the menu
    const count = document.querySelector('.contents-count');
    const nLessons = PAGES.filter(p => !p.module.game).length, nLevels = PAGES.length - nLessons;
    if (count) count.textContent = `${nLessons} lessons in ${LESSON_MODULES.length} modules` + (nLevels ? `, and one game` : '');
    const grid = !cur && document.querySelector('.grid');
    if (grid) {
      const tiles = new Map([...grid.querySelectorAll('a.tile')].map(t => [(t.getAttribute('href') || '').replace(/\/index\.html$/, '').split('/').pop(), t]));
      const frag = document.createDocumentFragment();
      MODULES.forEach(md => {
        const sec = el('section', 'module', frag);
        sec.setAttribute('aria-labelledby', 'module-' + md.id); sec.setAttribute('data-module', md.id);
        if (md.game) sec.classList.add('is-game');
        sec.innerHTML = `<h3 class="module-title" id="module-${md.id}">${md.game ? `<span class="module-no">${icon('game')}</span>` : `<span class="module-no">Module ${md.no}</span>`}${escH(md.title)}</h3>`;
        const g = el('div', 'grid', sec);
        md.pages.forEach(p => {
          const t = tiles.get(p.slug);
          if (!t) return;
          const no = t.querySelector('.tile-no');
          if (no) no.textContent = p.no;
          g.appendChild(t);
        });
      });
      grid.replaceWith(frag);
    }
    const ch = !cur && document.querySelector('.contents-h');
    if (ch && !document.getElementById('progress')) { const sec = el('section', 'progress'); sec.id = 'progress'; sec.setAttribute('aria-labelledby', 'progress-h'); const after = document.querySelector('main .article') || document.querySelector('main .footer'); (after ? after.parentNode : document.querySelector('main') || ch.parentNode).insertBefore(sec, after); }
    progress.refresh();
  }

  let startPage = null, printing = false;
  if (isBrowser) {
    applyPalette(currentTheme());
    const wire = () => {
      document.querySelectorAll('[data-mfw-theme-toggle]').forEach(btn => {
        if (btn._mfwWired) return;
        btn._mfwWired = true;
        updateToggle(btn);
        btn.addEventListener('click', () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'));
      });
      buildNav();
      renderMath(document);
      document.documentElement.classList.add('mfw-ready');
    };
    // the first call is at the end of this file (startPage), once every declaration below exists
    startPage = wire;
    // printing: the folded answers and notes are opened for the paper and closed again afterwards
    let printOpened = [];
    window.addEventListener('beforeprint', () => { printing = true; printOpened = [...document.querySelectorAll('main details:not([open])')]; printOpened.forEach(d => { d.open = true; }); });
    window.addEventListener('afterprint', () => { printOpened.forEach(d => { d.open = false; }); printOpened = []; setTimeout(() => { printing = false; }, 300); });
    document.addEventListener('DOMContentLoaded', () => { wire(); progress.refresh(); });
  }

  // ---------------------------------------------------------------- KaTeX
  let katexState = 'idle';
  const katexWaiters = [];
  const KATEX_WAIT = 8000;                                    // ms without an answer before the formulas are shown as plain text
  /** Loads KaTeX once and calls back when the formulas can be rendered – with KaTeX, or as plain text (texToText)
      when it cannot be had. KaTeX counts as there only when its script and its style sheet have both arrived:
      without the style sheet every formula would be shown twice (the MathML copy and the unstyled HTML copy), so
      window.katex stays unset until then. If one of the two is refused (CDN unreachable, integrity mismatch), or
      if nothing has answered after KATEX_WAIT, the callbacks run without KaTeX, also those of later calls; should
      both files arrive after that wait, the formulas already shown as text are rendered again. */
  function ensureKaTeX(cb) {
    if (!isBrowser) return;
    if (window.katex || katexState === 'failed') { cb(); return; }
    katexWaiters.push(cb);
    if (katexState !== 'idle') return;
    katexState = 'loading';
    let css = 0, js = 0, lib;                                 // 0 waiting, 1 arrived, −1 refused
    const flush = () => katexWaiters.splice(0).forEach(f => f());
    const settle = () => {
      if (css < 0 || js < 0) { if (katexState === 'loading') { katexState = 'failed'; flush(); } return; }
      if (!css || !js) return;
      const late = katexState === 'failed';
      window.katex = lib; katexState = 'ready'; flush();
      if (late) {
        document.querySelectorAll('.tex[data-done], .tex-display[data-done]').forEach(e => e.removeAttribute('data-done'));
        renderMath(document); widgets.forEach(w => w._renderTexAll());
      }
    };
    const link = document.createElement('link');
    const sri = config.katexIntegrity;
    link.rel = 'stylesheet'; link.href = config.katexBase + 'katex.min.css';
    if (sri && sri.css) { link.integrity = sri.css; link.crossOrigin = 'anonymous'; }
    link.onload = () => { css = 1; settle(); };
    link.onerror = () => { css = -1; settle(); };
    document.head.appendChild(link);
    const s = document.createElement('script');
    s.src = config.katexBase + 'katex.min.js'; s.defer = true;
    if (sri && sri.js) { s.integrity = sri.js; s.crossOrigin = 'anonymous'; }
    s.onload = () => { lib = window.katex; window.katex = undefined; js = 1; settle(); };
    s.onerror = () => { js = -1; settle(); };
    document.head.appendChild(s);
    setTimeout(() => { if (katexState === 'loading') { katexState = 'failed'; flush(); } }, KATEX_WAIT);
  }
  /** Render every element with class "tex" (inline) or "tex-display" (block) whose text is LaTeX. */
  function renderMath(rootEl) {
    if (!isBrowser) return;
    const els = rootEl.querySelectorAll('.tex:not([data-done]), .tex-display:not([data-done])');
    if (!els.length) return;
    ensureKaTeX(() => els.forEach(e => {
      const src = e.getAttribute('data-src') || e.textContent;
      e.setAttribute('data-src', src); e.setAttribute('data-done', '1');
      if (window.katex) {
        const display = e.classList.contains('tex-display');
        try { window.katex.render(src, e, { throwOnError: false, displayMode: display }); if (display) fitDisplay(e); return; } catch (err) { /* fall back */ }
      }
      e.textContent = texToText(src);
    }));
  }
  /** Split a LaTeX string at top-level (brace depth 0) occurrences of a separator. */
  function splitTop(src, sep) {
    const out = []; let depth = 0, start = 0;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === '\\' && src.startsWith(sep, i) && depth === 0 && !/[a-zA-Z]/.test(src[i + sep.length] || '')) { out.push(src.slice(start, i)); start = i + sep.length; i += sep.length - 1; continue; }
      if (ch === '\\') { i++; continue; }
      if (ch === '{') depth++; else if (ch === '}') depth--;
    }
    out.push(src.slice(start));
    return out.map(s => s.trim()).filter(Boolean);
  }
  /** A display equation wider than its card: first break it into lines at its top-level \qquad gaps,
      then shrink it (down to 75 %); only what still does not fit keeps the horizontal scroll bar. */
  function fitDisplay(e) {
    const src = e.getAttribute('data-src');
    if (!src || !window.katex || !e.clientWidth) return;
    const render = s => window.katex.render(s, e, { throwOnError: false, displayMode: true });
    e.style.fontSize = '';
    render(src);
    const over = () => e.scrollWidth > e.clientWidth + 1;
    if (!over()) return;
    const parts = splitTop(src, '\\qquad');
    if (parts.length > 1) render(`\\begin{gathered}${parts.join('\\\\[0.35em]')}\\end{gathered}`);
    if (over()) e.style.fontSize = `${Math.max(0.75, e.clientWidth / e.scrollWidth) * 100}%`;
  }
  if (isBrowser) {
    let fitTimer = null;
    const refit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => document.querySelectorAll('.tex-display[data-done]').forEach(fitDisplay), 150); };
    window.addEventListener('resize', refit);
    document.addEventListener('toggle', refit, true);                 // equations inside <details> get a width when opened
    window.addEventListener('load', () => { refit(); if (document.fonts) document.fonts.ready.then(refit); });   // KaTeX fonts change the widths
  }

  const reduceMotion = () => isBrowser && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const words = s => String(s).replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;

  class Widget {
    constructor(target, cfg) {
      if (!isBrowser) throw new Error('MFW.widget needs a browser; use MFW.renderStill in Node.');
      this.cfg = cfg;
      this.S = { ...STRINGS, ...(cfg.strings || {}) };
      this.root = typeof target === 'string' ? document.querySelector(target) : target;
      if (!this.root) throw new Error('MFW.widget: element not found: ' + target);
      this.root.classList.add('mfw');
      this.aspect = cfg.aspect || 16 / 9;
      this.root.style.setProperty('--mfw-aspect', String(this.aspect));
      this.P = initialValues(cfg);
      this.tweens = new Map();
      this.layerA = {}; this.layerT = new Map();
      for (const [n, vis] of Object.entries(cfg.layers || {})) this.layerA[n] = vis ? 1 : 0;
      const steps = cfg.steps || [];
      this.hasTour = steps.length > 0;
      // interactive tour: steps with a question to answer first (`ask`) or a task to do on the sliders (`goal`).
      // Then nothing is locked, there is no autoplay, and the steps are reached through numbered dots.
      this.interactive = steps.some(s => s.ask || s.goal);
      this._solved = new Set(); this._hinted = new Set();
      this._stepKeys = new Set(); this._stepLayers = new Set();
      steps.forEach(s => { Object.keys({ ...(s.from || {}), ...(s.set || {}) }).forEach(k => this._stepKeys.add(k));
        (s.show || []).concat(s.hide || []).forEach(n => this._stepLayers.add(n)); });
      // a lesson opens in Explore (every slider free, nothing asked); Challenges is the second tab.
      // `startMode: 'tour'` in the config or `#tour` at the end of the address opens the challenges directly.
      const wantTour = cfg.startMode === 'tour' || (typeof location !== 'undefined' && location.hash === '#tour');
      this.mode = this.hasTour && wantTour ? 'tour' : 'explore';
      const sp = parseFloat(store.get('mfw-speed'));
      this.speed = SPEEDS.includes(sp) ? sp : 1;
      this.step = -1; this.playing = false; this.playToken = 0; this.dirty = true; this.t0 = now();
      this._buildDOM();
      this._buildControls();
      this._buildTex();
      this.painter = new Painter(this.ctx, 10, 10);
      this._resize();
      if (typeof ResizeObserver !== 'undefined') {
        this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this.stage);
        this._roCol = new ResizeObserver(() => this._pin()); this._roCol.observe(this.figCol); this._roCol.observe(this.stageWrap); this._roCol.observe(this.stageScroll);
        if (this.charsEl) this._roCol.observe(this.charsEl);
      } else window.addEventListener('resize', () => this._resize());
      this._mqWide = window.matchMedia('(min-width: 1180px)');
      const lay = () => { this._placeChars(); this._pin(); this._dockApply(); };
      if (this._mqWide.addEventListener) this._mqWide.addEventListener('change', lay); else this._mqWide.addListener(lay);
      window.addEventListener('resize', () => this._pin());
      this._placeChars();
      if ((cfg.tex || []).length && cfg.katex !== false) ensureKaTeX(() => this._renderTexAll());
      if (document.fonts) {
        if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { this.dirty = true; });
        if (document.fonts.ready) document.fonts.ready.then(() => { this.dirty = true; if (this.readoutEl) { this.readoutEl._mfwH = 0; this.readoutEl.style.minHeight = ''; } this._primeReadout(); });
      }
      if (this.interactive && this.slug) progress.emit({ type: 'need', slug: this.slug, n: steps.filter(s => s.ask || s.goal).length });
      this._tourPoints();
      this._keys();
      this._applyMode();
      this._primeReadout();
      if (this.mode === 'tour' && cfg.startStep !== false) this.goStep(cfg.startStep || 0, { instant: true });
      else {
        const ex = cfg.explore || {};
        (ex.show || []).forEach(n => { this.layerA[n] = 1; });
        (ex.hide || []).forEach(n => { this.layerA[n] = 0; });
        this._setExplain(resolveText(cfg.freeText || cfg.intro || this.S.free, this.values));
        this.caption('');                                                // Explore has no step caption: the figure's title
      }
      // a slider is "held" from pointer down to pointer up, however long the hand rests (see _dragging)
      const release = () => { if (this._held) { this._held = false; this._inputT = now() - 230; } };
      for (const ev of ['pointerup', 'pointercancel', 'mouseup', 'touchend', 'touchcancel']) window.addEventListener(ev, release, true);
      // the window losing the focus ends a hold as well – only the window: in the capture phase this listener also
      // sees the blur of any element (the task box that had the focus when the slider was pressed), which let a
      // task complete under a held mouse button
      window.addEventListener('blur', e => { if (e.target === window) release(); }, true);
      document.addEventListener('visibilitychange', release);
      // a finger on the figure strip of a phone (or the mouse on its scrollbar): the strip is the reader's, see view().
      // Touch events, not pointer events: the browser cancels the pointer as soon as it starts to pan.
      const sc = this.stageScroll;
      for (const ev of ['touchstart', 'mousedown']) sc.addEventListener(ev, () => { this._stripHeld = true; }, { passive: true });
      for (const ev of ['touchend', 'touchcancel', 'mouseup']) window.addEventListener(ev, e => { if (!(e.touches && e.touches.length)) this._stripHeld = false; }, { capture: true, passive: true });
      widgets.add(this);
      this._raf = requestAnimationFrame(t => { this._stepView(true); this._frame(t); });   // a page opened in the tour: the strip exists only now
    }

    // ------------------------------------------------------------ public API
    get values() { return withDerived(this.cfg, this.P, (now() - this.t0) / 1000); }
    set(vals) { for (const [k, v] of Object.entries(vals)) { this._endTween(k); this.P[k] = v; } this._syncControls(true); this.dirty = true; return this; }
    /** Drops the running animation of a parameter (the reader or a script takes the value over). Its promise resolves:
        whoever waits for the animation – a task that starts checking its goal when the figure has arrived – must not
        wait for ever. */
    _endTween(k) { const tw = this.tweens.get(k); if (tw) { this.tweens.delete(k); tw.resolve(); } }
    /** Animate numeric parameters (non-numeric ones jump). Returns a Promise. Duration is in seconds at speed 1×. */
    animate(vals, duration = 1.5, easing = 'smooth') {
      const dur = reduceMotion() ? 0 : duration * 1000 / this.speed, fn = typeof easing === 'function' ? easing : (ease[easing] || ease.smooth);
      const promises = [];
      for (const [k, v] of Object.entries(vals)) {
        const old = this.tweens.get(k);
        if (old) { old.resolve(); this.tweens.delete(k); }
        if (typeof v !== 'number' || typeof this.P[k] !== 'number' || dur === 0 || this.P[k] === v) { this.P[k] = v; continue; }
        promises.push(new Promise(res => this.tweens.set(k, { from: this.P[k], to: v, t0: now(), dur, fn, resolve: res })));
      }
      this._syncControls(true); this.dirty = true;
      return Promise.all(promises);
    }
    show(name, duration = 0.5) { return this._fadeLayer(name, 1, duration); }
    hide(name, duration = 0.5) { return this._fadeLayer(name, 0, duration); }
    alpha(name) { return this.layerA[name] === undefined ? 1 : this.layerA[name]; }
    /** Set the caption under the stage. fade = true only when the step changes; live value updates replace the text in place. */
    caption(text, fade = false) {
      const c = this.captionEl;
      text = text || this.cfg.title || '';                             // no step caption: the figure's title
      if (this._cap === text) return;
      const first = this._cap === undefined;
      this._cap = text;
      if (this._capT) return;                                         // a cross-fade is running – it will show the latest text
      if (first || !fade || reduceMotion()) { c.innerHTML = richToHTML(text || ''); c.style.opacity = 1; return; }
      c.style.opacity = 0;
      this._capT = setTimeout(() => { this._capT = null; c.innerHTML = richToHTML(this._cap || ''); c.style.opacity = 1; }, 200);
    }
    /** Smallest value of the ascending list `list` that holds `need` – an axis range, a zoom step or a scale bar – with
        hysteresis, so a slider held near a step boundary cannot make the axis flip back and forth (flicker): the
        choice grows as soon as `need` no longer fits, and shrinks only when `need` is 10 % (o.h) below the next smaller
        step. Without a list, the 1–1.5–2–3–4–5–6–8 series over all decades is used.
        While the user is dragging a slider the range only grows, and then with 2× headroom (o.grow), so a fast drag
        gives a few deliberate zoom-outs instead of a sawtooth of small ones (the plotted point climbing, being pushed
        down by the next step, climbing again – it reads as shaking); it settles to the tight fit once the slider rests. */
    nice(key, list, need, o = {}) {
      if (!list) list = NICE_SERIES;
      if (!isFinite(need)) return list[list.length - 1];
      const s = this._nice || (this._nice = new Map()), h = o.h === undefined ? 0.1 : o.h;
      const cur = s.get(key);
      if (cur !== undefined && this._dragging()) {
        this._niceHeld = true;
        if (need <= cur) return cur;                                             // no zoom-in while dragging
        const g = list.find(n => n >= need * (o.grow || 2));
        const v = g === undefined ? list[list.length - 1] : g;
        s.set(key, v);
        return v;
      }
      const fit = list.find(n => n >= need);
      const pickV = fit === undefined ? list[list.length - 1] : fit;
      if (cur !== undefined && cur > pickV && need <= cur) {
        const lower = list[list.indexOf(cur) - 1];
        if (lower !== undefined && need > lower * (1 - h)) return cur;          // still close to the boundary: keep
      }
      s.set(key, pickV);
      return pickV;
    }
    /** True while the user is moving a slider: from pointer down to pointer up on it (a hand that rests on the thumb is
        still dragging – a task must not complete under it), and for 350 ms after an input without a pointer (arrow
        keys, tests). Never in tests that settle (renderNow). */
    _dragging() { return !this._settle && (!!this._held || (this._inputT !== undefined && now() - this._inputT < 350)); }
    /** Value that glides towards target over a few frames (for auto-zoom and axis ranges, so the picture does not jump).
        Call it from draw() as w.smooth('key', target, {log: true}). */
    smooth(key, target, o = {}) {
      const s = this._sm || (this._sm = new Map()), t = now();
      const cur = s.get(key);
      if (!cur || this._settle || reduceMotion() || !isFinite(target)) { s.set(key, { v: target, t }); return target; }
      const tau = (o.tau || 0.22) * 1000, a = Math.exp(-Math.min(t - cur.t, 100) / tau);
      const f = o.log ? x => Math.log(x) : x => x, g = o.log ? x => Math.exp(x) : x => x;
      let v = g(f(target) + (f(cur.v) - f(target)) * a);
      const tol = o.log ? 2e-3 : Math.abs(target) * 2e-3 + 1e-12;
      if (Math.abs(f(v) - f(target)) < tol) v = target; else this.dirty = true;
      s.set(key, { v, t });
      return v;
    }
    /** Phone: brings a part of the figure into view. Below 700 px the figure is drawn wider than the screen in a strip
        that is swiped sideways. `where` says which part:
        - 'left', 'right': an end of the strip;
        - { left: x }: the scene coordinate x at the left edge of the window; { right: x }: x at its right edge;
          { left: a, right: b }: the part from a to b, centred if the window is wider and from a if it is narrower.
          This is the form that means the same on every phone (the scene is 14.22 units wide, x = 0 in the middle);
        - a fraction 0 … 1 of the way from the left end to the right end, as it looks on a 390 × 844 px phone: what
          stands at the left edge of the window there stands at the left edge on every phone (see _viewLeft).
        The strip never goes past its ends. Smooth, at once with `{ instant: true }` and where the system asks for
        reduced motion. Does nothing where the whole figure is in view (wide screen, "Whole figure", a phone held
        sideways) and nothing while a finger is on the strip. A tour step asks for it with `view: …` (see _stepView). */
    view(where, opt = {}) {
      const sc = this.stageScroll, max = sc.scrollWidth - sc.clientWidth;
      if (max <= 1 || this._stripHeld || getComputedStyle(sc).overflowX === 'visible') return this;
      const left = this._viewLeft(where);
      this._viewGoal = { where, t: now() };                              // where the strip is heading (see fullscreen)
      if (Math.abs(sc.scrollLeft - left) < 1) return this;
      if (opt.instant || reduceMotion() || !sc.scrollTo) sc.scrollLeft = left;
      else sc.scrollTo({ left, behavior: 'smooth' });
      return this;
    }
    /** Scroll position of the strip for `where` (see view), for the size the strip and its window have now.
        A fraction used to be taken of the scroll range, strip minus window: on a narrower phone the same fraction then
        stood further right, and the tick labels at the left edge of a plot, in view at 390 px, were cut at 360 px.
        It is now read as the place it is on the phone the tours were tuned on (390 × 844 px: a window of 390 px less
        the page margins on a strip of min(720 px, 52 % of the height × aspect), as mfw.css lays it out) and kept as a
        place in the figure. The ends, 0 and 1, stay the ends. */
    _viewLeft(where) {
      const sc = this.stageScroll, S = sc.scrollWidth, c = sc.clientWidth, max = Math.max(0, S - c);
      const px = x => (x / config.frameWidth + 0.5) * S;                 // scene x → px from the left end of the strip
      let left;
      if (where === 'left' || where === undefined || where === null) left = 0;
      else if (where === 'right') left = max;
      else if (typeof where === 'object') {
        const a = where.left, b = where.right;
        left = a === undefined ? (b === undefined ? 0 : px(b) - c) : b === undefined || px(b) - px(a) > c ? px(a) : (px(a) + px(b) - c) / 2;
      } else {
        const f = Math.min(1, Math.max(0, +where || 0));
        const cRef = c + 390 - document.documentElement.clientWidth, sRef = Math.max(cRef, Math.min(720, 0.52 * 844 * this.aspect));
        left = f >= 1 ? max : f * (sRef - cRef) / sRef * S;
      }
      return Math.round(Math.min(max, Math.max(0, left)));
    }
    /** The strip goes to the part of the figure the current step is about (`view` of the step; a step without it is
        about the left part or the whole figure, and the strip opens on its left part). Only in a tour that uses
        `view` at all, and only when a step is entered: what the reader swipes afterwards stays until the next step. */
    _stepView(instant) {
      const steps = this.cfg.steps || [], st = steps[this.step];
      if (!st || this.mode !== 'tour' || !steps.some(s => s.view !== undefined)) return;
      this.view(st.view === undefined ? 'left' : st.view, { instant });
    }
    /** Go to step i of the tour. Only parameters that steps set are changed; everything else stays as the user left it. */
    goStep(i, opt = {}) {
      const steps = this.cfg.steps || [];
      if (i < 0 || i >= steps.length) return Promise.resolve();
      if (this.mode !== 'tour') { this.mode = 'tour'; this._applyMode(); }
      const st = steps[i], target = stepState(this.cfg, i);
      // Back onto the first step or Next onto the last disables the button that was pressed: the keyboard focus would
      // fall to the page (see _focusStep)
      const act = document.activeElement, nav = !opt.instant && act && act.matches && act.matches('.mfw-nav') && this.root.contains(act) ? act : null;
      this.step = i; this._markStep(i);
      this._stepView(!!opt.instant);
      if (this.interactive) { const pr = this._goInteractive(i, st, target, opt); if (nav && nav.disabled) this._focusStep(nav); return pr; }
      this._stepLayers.forEach(n => this._fadeLayer(n, target.layers[n] || 0, opt.instant ? 0 : 0.6));
      const vals = {};
      this._stepKeys.forEach(k => { vals[k] = k in target.P ? target.P[k] : this.cfg.params[k].value; });
      const pr = this.animate(vals, opt.instant ? 0 : (st.duration === undefined ? 2.5 : st.duration), st.ease || 'smooth');
      const v = this.values;
      this._capSrc = target.caption; this.caption(resolveText(target.caption, v), !opt.instant);
      this._resetHeights();
      this._textSrc = st.text; this._setExplain(resolveText(st.text, v));
      if (!opt.instant) this._say(`${this.S.stepOf(i + 1, steps.length)}: ${st.name || ''}. ${resolveText(st.text, v)}`);
      if (st.enter) st.enter(this);
      if (nav && nav.disabled) this._focusStep(nav);
      return pr;
    }
    /** The tour button that had the keyboard focus was disabled by the step it led to (Back on the first step, Next on
        the last): the focus goes to what the step shows – its question or task, or else its text – so that Tab and
        the arrow keys go on from there, as after any other step that needs the reader (_toTask). In the enlarged
        view, where neither is on screen, it goes to the other arrow. */
    _focusStep(from) {
      const a = document.activeElement;
      if (a && a !== from && a !== document.body && this.root.contains(a)) return;       // _toTask has placed it already
      if (this.isFull) { const b = [...this.root.querySelectorAll('.mfw-fsnav')].find(x => !x.disabled); if (b) b.focus(); return; }
      const box = this.taskEl && this.taskEl.childNodes.length ? this.taskEl : this.explainEl;
      box.focus({ preventScroll: true });
      const r = box.getBoundingClientRect(), top = parseFloat(document.documentElement.style.scrollPaddingTop) || 60;
      if (r.top < top || r.top > window.innerHeight - 40) box.scrollIntoView({ block: 'nearest' });   // rarely: the text is under the pinned figure or below the window
    }
    /** One step of an interactive tour.
        - `ask: { q, options: [...], correct: index }` – predict: the question comes first, the figure moves to the state
          of the step only after an answer, then the explanation (`text`) appears. `from: {…}` sets the state the
          question is asked about.
        - `goal: v => boolean`, `task: 'what to do'`, `solution: {…}` – try: the figure goes to the state of the step and
          the student works the sliders until the goal holds; "Show me" plays the solution.
        - neither: a plain step, shown with its explanation.
        `opt.instant` (tests, thumbnails) goes straight to the answered / solved state. */
    _goInteractive(i, st, target, opt) {
      const S = this.S, box = this.taskEl;
      // the values in a state of the step (its start or its end), whatever the figure shows at this moment
      const valuesIn = P => withDerived(this.cfg, { ...this.P, ...P }, (now() - this.t0) / 1000);
      const end = {};
      this._stepKeys.forEach(k => { end[k] = k in target.P ? target.P[k] : this.cfg.params[k].value; });
      const reveal = (instant, extra, minDur = 0) => {
        this._stepLayers.forEach(n => this._fadeLayer(n, target.layers[n] || 0, instant ? 0 : 0.6));
        return this.animate({ ...end, ...(extra || {}) }, instant ? 0 : Math.max(minDur, st.duration === undefined ? 2.5 : st.duration), st.ease || 'smooth');
      };
      const caption = fade => { this._capSrc = target.caption; this.caption(resolveText(target.caption, this.values), fade); };
      const explain = keep => { if (!keep) this._resetHeights(); this._textSrc = st.text; this._setExplain(resolveText(st.text, this.values)); };
      const hush = () => { this._textSrc = null; this._setExplain(''); };
      const solved = () => { this._solved.add(i); this._markStep(i); };
      const award = kind => {                                              // text for the step's own points (the tour bonus is announced apart)
        if (!this.slug || !progress.on()) return '';
        const old = (progress.load().steps[this.slug] || {})[i], g = POINTS[kind] - (old ? POINTS[old] : 0);
        progress.emit({ type: 'step', slug: this.slug, i, kind });
        return g > 0 ? ` +${g} points` : '';
      };
      this._dockWant = null; this._dockApply();                            // controls lent to the last task go back before the box is emptied
      this._goalFn = null; this._goalReached = null; box.innerHTML = ''; box.removeAttribute('aria-labelledby');
      this._capHold(null);
      // for screen readers: where we are, then the question, the task or the explanation; later the verdict
      const head = `${S.stepOf(i + 1, (this.cfg.steps || []).length)}: ${st.name || ''}.`;
      const say = t => { if (!opt.instant) this._say(t); };
      const qId = `${this._uid}-q`;
      // a marked line says that the reader has to act here, and what the step is worth
      const need = (label, pts) => { const e = el('p', 'mfw-need', box); e.innerHTML = `<b>${label}</b>${this.slug && progress.on() ? `<span>${pts}</span>` : ''}`; return e; };
      if (st.ask) {
        const q = st.ask, was = this._answers && this._answers[i], answered = opt.instant || was !== undefined;
        // the question is asked about the state of the previous step (plus `from`), wherever the student came from
        const before = i > 0 ? stepState(this.cfg, i - 1) : { P: {}, layers: {} }, start = {};
        this._stepKeys.forEach(k => { start[k] = k in before.P ? before.P[k] : this.cfg.params[k].value; });
        Object.assign(start, st.from || {});
        // does the answer set the figure in motion? If the step ends where the question was asked, there is nothing to watch
        const moves = Object.keys(end).some(k => start[k] !== end[k]) || [...this._stepLayers].some(n => (before.layers[n] || 0) !== (target.layers[n] || 0));
        const qEl = el('p', 'mfw-q', box); qEl.id = qId; box.setAttribute('aria-labelledby', qId);
        qEl.innerHTML = richToHTML(resolveText(q.q, valuesIn(start)));   // the text belongs to the state of the question
        const needEl = need(S.needAsk, `${POINTS.right} points if right, ${POINTS.wrong} if not`);
        const opts = el('div', 'mfw-opts', box), verdict = el('p', 'mfw-verdict', box);
        opts.setAttribute('role', 'group'); opts.setAttribute('aria-labelledby', qId);
        const btns = q.options.map(o => { const b = el('button', 'mfw-opt', opts); b.type = 'button'; b.innerHTML = richToHTML(o); return b; });
        const mark = (k, live) => {
          if (live) needEl.style.visibility = 'hidden'; else needEl.hidden = true;   // answered under the finger: hidden, not removed, so the options stay where they are
          btns.forEach((b, j) => {
            b.disabled = true; b.classList.toggle('is-right', j === q.correct); b.classList.toggle('is-wrong', j === k && k !== q.correct);
            // the marks ✓ and ✗ are drawn by the style sheet: say them in words as well
            if (j === q.correct) b.setAttribute('aria-label', `${b.textContent} (the right answer${j === k ? ', your answer' : ''})`);
            else if (j === k) b.setAttribute('aria-label', `${b.textContent} (your answer, not right)`);
          });
          if (k !== undefined) verdict.textContent = k === q.correct ? S.right : moves ? S.wrong : S.wrongStill;
        };
        // after the answer the figure shows what happens – slowly enough to follow, and again on request.
        // The button has its place from the start (invisible), so nothing moves when the verdict appears.
        const SLOW = 4;
        let rb = null;
        if (moves && !opt.instant) {
          rb = el('button', 'mfw-replay', box, S.replay); rb.type = 'button'; rb.style.visibility = 'hidden';
          rb.addEventListener('click', () => { if (this.step !== i) return; this.animate(start, 0.5).then(() => { if (this.step === i) reveal(false, null, SLOW); }); });
        }
        const replay = () => { if (rb) rb.style.visibility = ''; };
        if (answered) { mark(was); caption(!opt.instant); explain(); solved(); const pr = reveal(opt.instant); replay(); say(`${head} ${qEl.textContent} ${verdict.textContent} ${resolveText(st.text, this.values)}`); if (st.enter) st.enter(this); return pr; }
        hush(); this._capSrc = null; this.caption('', true);
        this._capHold(resolveText(target.caption, valuesIn(end)));        // room for the caption that comes with the answer
        this._stepLayers.forEach(n => this._fadeLayer(n, before.layers[n] || 0, 0.4));
        const pr = this.animate(start, 0.8);
        btns.forEach((b, k) => b.addEventListener('click', () => {
          (this._answers || (this._answers = {}))[i] = k;
          const focused = document.activeElement === b;
          mark(k, true); verdict.textContent += award(k === q.correct ? 'right' : 'wrong'); caption(true); explain(); solved(); replay();
          say(`${verdict.textContent} ${resolveText(st.text, this.values)}`);
          if (focused) box.focus({ preventScroll: true });                // the button is disabled now: keep the keyboard in the tour
          setTimeout(() => { if (this.step === i && this.mode === 'tour') reveal(false, null, SLOW); }, 500);   // a moment to look up from the buttons to the figure
          if (st.enter) st.enter(this);
        }));
        say(`${head} ${S.question}: ${qEl.textContent} ${S.answers(btns.length)}.`);
        this._toTask();
        return pr;
      }
      caption(!opt.instant);
      if (st.goal) {
        // the controls the task is solved with (those of its solution) decide the wording of the tag
        const keys = Object.keys(st.solution || {}).filter(k => this.controls[k]);
        const sliders = keys.filter(k => !this.controls[k].d.options && typeof this.controls[k].d.value !== 'boolean').length;
        const needText = !keys.length ? S.needGoal : sliders === keys.length ? (sliders === 1 ? S.needSlider : S.needGoal)
          : sliders === 0 ? (keys.length === 1 ? S.needSetting : S.needSettings) : S.needControls;
        const qEl = el('p', 'mfw-q', box); qEl.id = qId; box.setAttribute('aria-labelledby', qId);
        qEl.innerHTML = richToHTML(resolveText(st.task, valuesIn(end)));   // the text belongs to the state the task starts in
        const needEl = need(needText, `${POINTS.solved} points, ${POINTS.hint} with “${S.showMe}”`);
        const slot = el('div', 'mfw-taskctl', box);
        const row = el('div', 'mfw-taskrow', box), status = el('span', 'mfw-status', row, S.todo);
        let show = null;
        // hidden, not removed: nothing below may move. The button gives its place in the row to the status text.
        const reached = () => {
          this._goalFn = null; needEl.style.visibility = 'hidden'; status.textContent = S.reached; status.classList.add('is-done');
          if (show) { row.style.minHeight = row.offsetHeight + 'px'; show.style.display = 'none'; }
          explain(true); solved();
        };
        if (st.solution) {
          show = el('button', 'mfw-showme', row, S.showMe); show.type = 'button';
          show.addEventListener('click', () => { this._hinted.add(i); this.animate(st.solution, 2); });
        }
        if (opt.instant) { const pr = reveal(true, st.solution); reached(); return pr; }
        hush();
        // a control of the task that sits in a folded group is brought out, and the controls of the task come up
        // under its text, so that the task and the slider are seen together (see _dockApply)
        keys.forEach(k => { const det = this.controls[k].lab.closest('details'); if (det) det.open = true; });
        this._dockWant = { slot, keys }; this._dockApply();
        // keep room for the explanation that appears when the task is solved, so the sliders do not move under the hand
        try {
          const e = this.explainEl, probe = withDerived(this.cfg, { ...this.P, ...target.P, ...(st.solution || {}) }, 0);
          e.style.minHeight = ''; e.innerHTML = richToHTML(resolveText(st.text, probe));
          const h = Math.ceil(e.getBoundingClientRect().height); e.innerHTML = ''; this._explain = '';
          e._mfwH = h; e.style.minHeight = h + 'px';
        } catch (err) { /* no reserve: the text simply appears */ }
        const pr = reveal(false);
        pr.then(() => { if (this.step === i && this.mode === 'tour') {
          this._goalReached = () => {
            // a step on which "Show me" was used stays at its points, also when it is solved by hand later in the visit: say so
            reached();
            const hinted = this._hinted.has(i), gain = award(hinted ? 'hint' : 'solved');
            const kept = this.slug && progress.on() ? (progress.load().steps[this.slug] || {})[i] : null;
            status.textContent += !hinted ? gain : gain ? `${gain} (${S.withHint})` : kept === 'hint' ? ` – ${S.hintKept} ${POINTS.hint} points` : '';
            this._sayDue = false; say(`${status.textContent}. ${resolveText(st.text, this.values)}`);
          };
          this._goalFn = st.goal;
        } });
        say(`${head} ${S.task}: ${qEl.textContent}`);
        if (st.enter) st.enter(this);
        this._toTask();
        return pr;
      }
      explain(); solved();
      say(`${head} ${resolveText(st.text, this.values)}`);
      const pr = reveal(opt.instant);
      if (st.enter) st.enter(this);
      return pr;
    }
    /** A step that needs the reader (a question, a task): the enlarged view shows neither the question nor the
        controls, so it is left and the task is brought into view. The keyboard focus follows from a tour button to the
        task, so that Tab reaches the answers or the slider next; ← and → keep stepping through the tour from there. */
    _toTask() {
      const box = this.taskEl, a = document.activeElement, wasFull = !!this.isFull;
      const fromNav = !!a && this.root.contains(a) && !!a.matches && a.matches('.mfw-nav, .mfw-dot');
      if (!wasFull && !fromNav) return;
      const step = this.step;
      const go = () => {
        if (this.mode !== 'tour' || this.step !== step || this.isFull) return;
        if (wasFull) {
          const narrow = !(this._mqWide && this._mqWide.matches), r = box.getBoundingClientRect();
          const free = (narrow && getComputedStyle(this.stageScroll).position === 'sticky' ? this.stageScroll.getBoundingClientRect().bottom : 56) + 10;
          if (r.top < free || r.bottom > window.innerHeight) window.scrollBy(0, r.top - free);
        }
        box.focus({ preventScroll: true });
      };
      if (!wasFull) return go();
      this.fullscreen(false);
      // the window takes a moment to come back from full screen (its size, and with it the height of the figure, settle
      // a few frames later): place the task once the view is back and again when the window has its final size
      if (document.fullscreenElement) document.addEventListener('fullscreenchange', () => setTimeout(go, 50), { once: true });
      else requestAnimationFrame(go);
      window.addEventListener('resize', go);
      setTimeout(() => { go(); window.removeEventListener('resize', go); }, 700);
    }
    /** The controls a task needs (those of its `solution`) are lent to the task box, under its text: in the panel they
        sit below the explanation – on a phone a screen or two from the task, on a desktop about 350 px, which at
        1280 × 720 is below the window. They go back to their place when the step is left and in Explore.
        (Until 2026-12-24 only below 1180 px. Measured there on 13 lessons at three desktop sizes: nothing moves
        while a docked slider is held or the task is solved, and the controls return to their place.) */
    _dockApply() {
      const want = this._dockWant, on = !!want && this.mode === 'tour';
      if (on === !!this._docked) return;
      if (on) {
        this._docked = want.keys.map(k => this.controls[k]).filter(c => c && c.lab.parentNode).map(c => {
          const mark = document.createComment('lent to the task');
          c.lab.parentNode.insertBefore(mark, c.lab); want.slot.appendChild(c.lab);
          return { c, mark };
        });
      } else {
        this._docked.forEach(({ c, mark }) => { if (mark.parentNode) { mark.parentNode.insertBefore(c.lab, mark); mark.remove(); } });
        this._docked = null;
      }
    }
    /** Reserve the height of the caption line for a text that will come (the caption of an answered question), so the
        page below the caption does not move when it does. null clears the reserve. */
    _capHold(text) {
      const cap = this.captionEl.parentNode;
      cap.style.minHeight = '';
      if (!text || !cap.offsetParent) return;
      const keep = this.captionEl.innerHTML;
      this.captionEl.innerHTML = richToHTML(text);
      const h = Math.ceil(cap.getBoundingClientRect().height);
      this.captionEl.innerHTML = keep;
      cap.style.minHeight = h + 'px';
    }
    next() { this.stop(); return this.goStep(Math.min(this.step + 1, (this.cfg.steps || []).length - 1)); }
    prev() { this.stop(); return this.goStep(Math.max(this.step - 1, 0)); }
    async play() {
      const steps = this.cfg.steps || [];
      if (!steps.length) return;
      const token = ++this.playToken;
      this.playing = true; this._playLabel();
      let i = this.step >= 0 && this.step < steps.length - 1 ? this.step + 1 : 0;
      if (this.step === steps.length - 1 || this.step < 0) { await this.goStep(0); i = 1; if (token !== this.playToken) return; await this._hold(steps[0], token); }
      for (; i < steps.length; i++) {
        if (token !== this.playToken) return;
        await this.goStep(i);
        if (token !== this.playToken) return;
        if (i < steps.length - 1) await this._hold(steps[i], token);
      }
      if (token === this.playToken) this.stop();
    }
    /** Pause long enough to read the step text (≈ 3 words per second at 1×), shown as a progress bar. */
    _hold(st, token) {
      const text = resolveText(st.text, this.values);
      // reading time does not depend on prefers-reduced-motion (that setting only removes animation)
      const sec = (st.hold === undefined ? Math.max(4, 2 + words(text) / 3) : st.hold) / this.speed;
      const bar = this.holdBar;
      bar.style.transition = 'none'; bar.style.width = '0%';
      void bar.offsetWidth;
      bar.style.transition = `width ${sec}s linear`; bar.style.width = '100%';                  // progress bar is information, not decoration
      return new Promise(res => {
        const t = setTimeout(res, sec * 1000);
        this._holdCancel = () => { clearTimeout(t); res(); };
      }).then(() => { if (token === this.playToken) { bar.style.transition = 'none'; bar.style.width = '0%'; } });
    }
    stop() {
      this.playToken++; this.playing = false;
      if (this._holdCancel) { this._holdCancel(); this._holdCancel = null; }
      if (this.holdBar) { this.holdBar.style.transition = 'none'; this.holdBar.style.width = '0%'; }
      this._playLabel();
    }
    /** Buttons on the figure (run, restart, pause …). items: [{ icon, label, title, onClick }]; o.right puts the bar in
        the upper right corner. On a narrow screen the bar moves below the figure, so it never covers the drawing:
        into the strip that holds the stage, which stays in view while the panel scrolls (see mfw.css).
        Returns one handle per button: { el, set({ icon, label, title, pressed }) }. */
    stageBar(items, o = {}) {
      const bar = el('div', 'mfw-stagebar' + (o.right ? ' mfw-stagebar-right' : ''), this.stage);
      const mq = window.matchMedia('(max-width: 700px)');
      const dock = () => {
        const below = mq.matches;
        bar.classList.toggle('is-below', below);
        (below ? this.stageScroll : this.stage).appendChild(bar);
      };
      if (mq.addEventListener) mq.addEventListener('change', dock); else mq.addListener(dock);
      dock();
      return items.map(it => {
        const b = el('button', null, bar); b.type = 'button';
        const ic = el('span', 'mfw-sb-ico', b), tx = el('span', 'mfw-sb-txt', b);
        ic.setAttribute('aria-hidden', 'true');
        const set = s => {
          if (s.icon !== undefined) ic.textContent = s.icon;
          if (s.label !== undefined) tx.textContent = ' ' + s.label;
          if (s.title !== undefined) b.title = s.title;
          if (tx.textContent.trim()) b.removeAttribute('aria-label'); else if (b.title) b.setAttribute('aria-label', b.title);   // icon only: the title names it
          if (s.pressed !== undefined) b.setAttribute('aria-pressed', String(s.pressed));
        };
        set(it);
        if (it.onClick) b.addEventListener('click', it.onClick);
        return { el: b, set };
      });
    }
    setMode(mode) {
      if (mode === this.mode || !this.hasTour) return;
      this.stop();
      this.mode = mode;
      this._applyMode();
      if (mode === 'tour') {
        // layers that only Explore names (cfg.explore.show / hide) go back to their own state, as when the page is
        // opened with #tour; the steps set the layers they name themselves
        const ex = this.cfg.explore || {}, own = this.cfg.layers || {};
        (ex.show || []).concat(ex.hide || []).forEach(n => { if (!this._stepLayers.has(n)) this._fadeLayer(n, n in own ? (own[n] ? 1 : 0) : 1, 0.5); });
        if (this._tourHidden) { Object.assign(this.P, this._tourHidden); this._tourHidden = null; }   // see below
        this.goStep(this.step >= 0 ? this.step : 0);
      } else {
        const ex = this.cfg.explore || {};
        (ex.show || []).forEach(n => this._fadeLayer(n, 1, 0.5));
        (ex.hide || []).forEach(n => this._fadeLayer(n, 0, 0.5));
        this.caption('', true); this._capSrc = null; this._textSrc = null; this._goalFn = null;
        this._dockWant = null; this._dockApply(); this._capHold(null);
        // parameters without a control that the steps drive (`hidden: true`: what a question covers, how far a scan
        // has come) belong to the tour: Explore shows the figure with their declared values. They are kept for the
        // way back, so that the step is found as it was left. And the figure is drawn again: a page may draw
        // differently in the two modes (w.mode), and nothing else here would ask for a frame.
        const P = this.cfg.params || {};
        this._tourHidden = {};
        this._stepKeys.forEach(k => { if (P[k] && P[k].hidden) { this._endTween(k); this._tourHidden[k] = this.P[k]; this.P[k] = P[k].value; } });
        this.dirty = true;
        this._resetHeights();
        this._setExplain(resolveText(this.cfg.freeText || this.S.free, this.values));
      }
    }
    destroy() { cancelAnimationFrame(this._raf); if (this._ro) this._ro.disconnect(); this.stop(); widgets.delete(this); this.root.innerHTML = ''; this.root.classList.remove('mfw'); }

    // ------------------------------------------------------------ DOM
    _buildDOM() {
      const r = this.root, cfg = this.cfg;
      r.innerHTML = '';
      this._uid = `mfw${widgets.size + 1}`;                         // prefix of the ids this widget needs (tabs, panel, question)
      this.figCol = el('div', 'mfw-figcol', r);                    // figure plate (+ characteristics on wide screens)
      this.stageWrap = el('div', 'mfw-stagewrap', this.figCol);
      // on a phone the stage is drawn wider than the screen inside this strip and swiped sideways (see mfw.css)
      this.stageScroll = el('div', 'mfw-stagescroll', this.stageWrap);
      this.stage = el('div', 'mfw-stage', this.stageScroll);
      this.canvas = el('canvas', null, this.stage);
      this.canvas.setAttribute('role', 'img');
      this.canvas.setAttribute('aria-label', (typeof cfg.alt === 'string' && cfg.alt) || cfg.title || 'interactive illustration');
      this.ctx = this.canvas.getContext('2d');
      // figure caption "Fig. 3.2 …" below the plate, with the full-screen switch
      const bar = el('div', 'mfw-figbar', this.stageWrap);
      const cap = el('div', 'mfw-caption', bar);
      const path = location.pathname.replace(/\\/g, '/');
      const page = PAGES.find(p => path.includes(`/widgets/${p.slug}/`));
      if (page) el('span', 'mfw-figno', cap, `Fig. ${page.no}`);
      this.slug = page ? page.slug : null;
      this.captionEl = el('span', 'mfw-captext', cap);
      if (this.hasTour) {
        for (const d of ['prev', 'next']) {
          const b = el('button', 'mfw-nav mfw-fsnav', bar);
          b.type = 'button'; b.innerHTML = d === 'prev' ? icon('left') + this.S.prev : this.S.next + icon('right');
          b.addEventListener('click', () => (d === 'prev' ? this.prev() : this.next()));
        }
      }
      // phones only (CSS): the figure is zoomed to a readable size by default; this switches to the whole figure
      el('span', 'mfw-swipe', bar, this.S.swipe).setAttribute('aria-hidden', 'true');
      if (cfg.loop) {
        this.motionBtn = el('button', 'mfw-full mfw-motion', bar);
        this.motionBtn.type = 'button';
        this.motionBtn.addEventListener('click', () => { store.set('mfw-motion', this._still ? 'on' : 'off'); widgets.forEach(w => w._applyMotion()); });
      }
      this._applyMotion();
      this.zoomBtn = el('button', 'mfw-full mfw-zoom', bar);
      this.zoomBtn.type = 'button';
      this.zoomBtn.addEventListener('click', () => { store.set('mfw-fit', this.stageWrap.classList.contains('is-fit') ? '0' : '1'); widgets.forEach(w => { w._applyFit(); w._stepView(true); }); });
      this._applyFit();
      this.fullBtn = el('button', 'mfw-full', bar);
      this.fullBtn.type = 'button';
      this.fullBtn.addEventListener('click', () => this.fullscreen(!this.isFull));
      this._fullLabel();
      this.panel = this.panelBox = el('div', 'mfw-panel', r);
      if (cfg.panel === false) this.panel.style.display = 'none';
      // one polite announcer for screen readers: the step, the verdict, and the key values once a slider rests
      // (texts that change with every slider move are not live regions themselves – that floods a screen reader)
      this.liveEl = el('div', 'mfw-sr', r);
      this.liveEl.setAttribute('role', 'status'); this.liveEl.setAttribute('aria-live', 'polite'); this.liveEl.setAttribute('aria-atomic', 'true');
    }
    _buildControls() {
      const cfg = this.cfg, S = this.S;
      this.controls = {};
      if (this.hasTour) {
        const tabs = el('div', 'mfw-tabs', this.panelBox), uid = this._uid;
        tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', S.modes);
        this.tabBtns = {};
        for (const m of ['explore', 'tour']) {
          const b = el('button', 'mfw-tab', tabs, m === 'tour' ? S.tour : S.explore);
          b.type = 'button'; b.setAttribute('role', 'tab'); b.id = `${uid}-tab-${m}`; b.setAttribute('aria-controls', `${uid}-panel`);
          b.addEventListener('click', () => this.setMode(m));
          this.tabBtns[m] = b;
        }
        // ← → Home End move between the tabs and select (the tablist is one tab stop)
        tabs.addEventListener('keydown', e => {
          const to = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? (this.mode === 'tour' ? 'explore' : 'tour') : e.key === 'Home' ? 'explore' : e.key === 'End' ? 'tour' : null;
          if (!to) return;
          e.preventDefault(); this.setMode(to); this.tabBtns[to].focus();
        });
        // everything under the tabs is the panel of the selected tab; it takes no box of its own (mfw.css), so the
        // controls stay grid items of .mfw-panel
        this.panel = el('div', 'mfw-tabpanel', this.panelBox);
        this.panel.id = `${uid}-panel`; this.panel.setAttribute('role', 'tabpanel');
        this.tourBox = el('div', 'mfw-tour', this.panel);
        const stepper = el('div', 'mfw-stepper', this.tourBox);
        this.prevBtn = el('button', 'mfw-nav', stepper); this.prevBtn.type = 'button';
        this.prevBtn.innerHTML = icon('left') + S.prev; this.prevBtn.addEventListener('click', () => this.prev());
        const count = el('div', 'mfw-count', stepper);
        this.countN = el('span', 'mfw-count-n', count); this.countT = el('span', 'mfw-count-t', count);
        this.nextBtn = el('button', 'mfw-nav', stepper); this.nextBtn.type = 'button';
        this.nextBtn.innerHTML = S.next + icon('right'); this.nextBtn.addEventListener('click', () => this.next());
        if (this.interactive) {
          this.dotsEl = el('div', 'mfw-dots', this.tourBox);
          this.dots = cfg.steps.map((st, i) => {
            const b = el('button', 'mfw-dot', this.dotsEl, String(i + 1));
            b.type = 'button'; b.title = plainLabel(st.name); b.setAttribute('aria-label', `Step ${i + 1}: ${plainLabel(st.name)}`);
            b.addEventListener('click', () => this.goStep(i));
            return b;
          });
          this.tourPtsEl = el('div', 'mfw-tourpts', this.tourBox);
          this.taskEl = el('div', 'mfw-task', this.tourBox);
          this.taskEl.setAttribute('role', 'group');                       // named by its question or task (see _goInteractive)
          this.taskEl.tabIndex = -1;                                       // takes the focus after Next (see _toTask), not a tab stop
        } else {
        const row = el('div', 'mfw-transport', this.tourBox);
        this.playBtn = el('button', 'mfw-play', row);
        this.playBtn.type = 'button';
        this.playBtn.addEventListener('click', () => (this.playing ? this.stop() : this.play()));
        this._playLabel();
        const spl = el('label', 'mfw-speed', row);
        el('span', null, spl, S.speed);
        const sel = el('select', null, spl);
        SPEEDS.forEach(s => { const o = el('option', null, sel, s + '×'); o.value = String(s); });
        sel.value = String(this.speed);
        sel.addEventListener('change', () => { this.speed = parseFloat(sel.value); store.set('mfw-speed', sel.value); });
        const track = el('div', 'mfw-holdtrack', this.tourBox);
        this.holdBar = el('div', 'mfw-holdbar', track);
        }
      }
      this.explainEl = el('div', 'mfw-explain', this.panel);
      this.explainEl.tabIndex = -1;                                        // takes the focus on the first and the last tour step (see _focusStep), not a tab stop
      if (this.hasTour && !this.interactive) {
        this.stepsBox = el('details', 'mfw-stepsbox', this.panel);
        el('summary', null, this.stepsBox, `${S.steps} (${cfg.steps.length})`);
        const list = el('ol', 'mfw-steps', this.stepsBox);
        list.setAttribute('aria-label', S.steps);
        this.chips = cfg.steps.map((st, i) => {
          const li = el('li', null, list);
          const b = el('button', 'mfw-chip', li);
          b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          el('span', 'mfw-chip-n', b, String(i + 1));
          el('span', 'mfw-chip-t', b, st.name || `Step ${i + 1}`);
          b.addEventListener('click', () => { this.stop(); this.goStep(i); });
          return b;
        });
      }
      if (cfg.readout) {
        const chars = this.charsEl = el('section', 'mfw-chars', this.panel);
        this._charsSlot = this.panel.appendChild(document.createComment('characteristics'));   // its place in the panel
        el('h2', 'mfw-chars-h', chars, S.chars);
        this.readoutEl = el('div', 'mfw-readout', chars);
      }
      const params = Object.entries(cfg.params || {}).filter(([, d]) => !d.hidden);
      if (params.length) {
        this.paramBox = el('div', 'mfw-params', this.panel);
        // parameters with d.group go into a collapsible <details> section (opened with d.groupOpen)
        const groups = {};
        const box = d => {
          if (!d.group) return this.paramBox;
          if (!groups[d.group]) {
            const det = el('details', 'mfw-group', this.paramBox);
            el('summary', null, det).innerHTML = richToHTML(d.group);
            if (d.groupOpen) det.open = true;
            groups[d.group] = el('div', 'mfw-params mfw-group-body', det);
          }
          return groups[d.group];
        };
        for (const [name, d] of params) {
          let lab, inp, val = null, tag = null, toIn = null;
          if (typeof d.value === 'boolean') {
            lab = el('label', 'mfw-check', box(d));
            inp = el('input', null, lab); inp.type = 'checkbox'; inp.checked = d.value;
            el('span', null, lab).innerHTML = richToHTML(d.label || name);
            inp.addEventListener('change', () => this._userInput(name, inp.checked));
          } else if (d.options) {
            lab = el('label', 'mfw-param', box(d));
            const head = el('span', 'mfw-param-head', lab);
            el('span', null, head).innerHTML = richToHTML(d.label || name);
            tag = el('span', 'mfw-lock', head); tag.innerHTML = icon('lock') + S.locked;
            inp = el('select', null, lab);
            for (const [v, text] of Object.entries(d.options)) { const o = el('option', null, inp, text); o.value = v; }
            inp.value = d.value;
            inp.addEventListener('change', () => this._userInput(name, inp.value));
          } else {
            lab = el('label', 'mfw-param', box(d));
            const head = el('span', 'mfw-param-head', lab);
            const nameEl = el('span', null, head);
            nameEl.innerHTML = richToHTML(d.label || name);
            val = el('span', 'mfw-val', head);
            tag = el('span', 'mfw-lock', head); tag.innerHTML = icon('lock') + S.locked;
            inp = el('input', null, lab);
            // A log slider counts whole steps 0 … n (300, or the decades divided by d.step) and the value is computed
            // from the step number: the two ends are then d.min and d.max exactly. (With the logarithm itself as the
            // slider value, min + 300 × step overshot the maximum by rounding for most ranges, and the browser stopped
            // one step short of it.)
            const lo = d.log ? Math.log10(d.min) : 0, span = d.log ? Math.log10(d.max) - lo : 0;
            const n = d.log ? Math.max(1, Math.round(d.step ? span / d.step : 300)) : 0;
            toIn = d.log ? x => n * (Math.log10(x) - lo) / span : x => x;
            const fromIn = d.log ? k => (k <= 0 ? d.min : k >= n ? d.max : 10 ** (lo + span * k / n)) : x => x;
            Object.assign(inp, d.log
              ? { type: 'range', min: 0, max: n, step: 1, value: toIn(d.value) }
              : { type: 'range', min: d.min, max: d.max, step: d.step || (d.max - d.min) / 200, value: d.value });
            inp.setAttribute('aria-label', plainLabel(d.label || name));
            inp.addEventListener('input', () => this._userInput(name, fromIn(parseFloat(inp.value))));
            for (const ev of ['pointerdown', 'mousedown', 'touchstart']) inp.addEventListener(ev, () => { this._held = true; }, { passive: true });
          }
          if (d.help) { lab.title = d.help; }
          this.controls[name] = { inp, val, d, lab, tag, toIn };
        }
        if (this.hasTour && [...this._stepKeys].some(k => this.controls[k])) {
          this.lockHint = el('div', 'mfw-lockhint', this.panel);
          this.lockHint.innerHTML = S.lockedHint;
          this.panel.insertBefore(this.lockHint, this.paramBox);
        }
      }
      if (!this.readoutEl) this.readoutEl = el('div', 'mfw-readout', this.panel);
      if (cfg.source) {
        const det = el('details', 'mfw-source', this.panel);
        det.addEventListener('toggle', () => { if (det.open && this.slug && !printing) progress.emit({ type: 'source', slug: this.slug }); });
        el('summary', null, det, S.source);
        el('div', null, det).innerHTML = cfg.source;
      }
    }
    _applyMode() {
      const tour = this.mode === 'tour';
      this.root.setAttribute('data-mode', this.mode);
      if (this.tabBtns) for (const [m, b] of Object.entries(this.tabBtns)) {
        b.setAttribute('aria-selected', String(m === this.mode)); b.tabIndex = m === this.mode ? 0 : -1;
        if (m === this.mode) this.panel.setAttribute('aria-labelledby', b.id);
      }
      if (this.tourBox) this.tourBox.hidden = !tour;
      if (this.stepsBox) this.stepsBox.hidden = !tour;
      if (this.lockHint) this.lockHint.hidden = !tour || this.interactive;
      for (const [name, c] of Object.entries(this.controls)) {
        const locked = tour && !this.interactive && this._stepKeys.has(name);
        c.inp.disabled = locked;
        c.lab.classList.toggle('is-locked', locked);
      }
    }
    _buildTex() {
      this.texEls = (this.cfg.tex || []).map(t => {
        const d = el('div', 'mfw-tex', this.stage);
        const fw = config.frameWidth, fh = fw / this.aspect;
        d.style.left = ((t.at[0] + fw / 2) / fw * 100) + '%';
        d.style.top = ((fh / 2 - t.at[1]) / fh * 100) + '%';
        const al = t.align || 'center';
        d.style.transform = `translate(${al === 'left' ? '0' : al === 'right' ? '-100%' : '-50%'}, -50%)`;
        d.style.fontSize = `calc(var(--u) * ${t.size || 0.4})`;
        d.style.color = col(t.color || 'text');
        return { t, d, last: null };
      });
    }
    _renderTex(item, force) {
      const v = this._v, src = typeof item.t.tex === 'function' ? item.t.tex(v) : item.t.tex, s = fillTemplate(src, v, item.t.digits);
      if (!force && s === item.last) return;
      item.last = s;
      if (window.katex && katexState !== 'failed') {
        try { window.katex.render(s, item.d, { throwOnError: false, displayMode: false }); return; } catch (e) { /* fall through */ }
      }
      item.d.textContent = texToText(s);
    }
    _renderTexAll() { this._texForce = true; this.dirty = true; }
    _themeChanged() {
      this.texEls.forEach(it => { it.d.style.color = col(it.t.color || 'text'); });
      this.dirty = true;
    }
    /** Points collected in this lesson's tour, as a bar under the step dots. */
    _tourPoints() {
      const e = this.tourPtsEl;
      if (!e || !this.slug) return;
      const st = progress.load(), max = progress.lessonMax(this.cfg.steps || []), pts = progress.lessonPoints(st, this.slug);
      e.hidden = !!st.off || !max;
      this.root.toggleAttribute('data-points-open', !st.off && max > 0 && pts < max);   // a dot on the tab "Challenges" (mfw.css)
      if (!e._bar) {
        e.innerHTML = `<span class="tp-bar"><i></i></span><span class="tp-txt"><b></b> of ${max} points in this lesson</span>`;
        e._bar = e.querySelector('i'); e._b = e.querySelector('b');
      }
      const key = `${pts}/${max}`;
      if (e._key !== key) { e._key = key; e._bar.style.width = `${Math.round(100 * Math.min(1, pts / (max || 1)))}%`; e._b.textContent = pts; e.classList.toggle('is-full', max > 0 && pts >= max); }
    }
    _setExplain(html) { if (this._explain === html) return; this._explain = html; this.explainEl.innerHTML = richToHTML(html); this._holdHeight(this.explainEl); }
    /** Grow-only min-height: live numbers in a text may change its line count, but must not push the controls around. */
    _holdHeight(e) {
      const h = e.offsetHeight;
      if (h > (e._mfwH || 0)) { e._mfwH = h; e.style.minHeight = h + 'px'; }
    }
    _resetHeights() {
      for (const e of [this.explainEl, this.readoutEl]) if (e) { e._mfwH = 0; e.style.minHeight = ''; }
      this._primeReadout();
    }
    /** In the tour the characteristics table sits above the sliders. Sliders the tour does not set stay free,
        so dragging one must not change the table's height: reserve the tallest height the current step takes over the
        extremes (and options) of those free sliders. In Explore the table sits below the sliders and needs no reserve. */
    /** Explore: the text above the sliders may depend on the live values (cfg.freeText as a function) and change its
        number of lines at some slider value, which would push every control down by a line. Reserve the tallest height
        the text takes at the extremes and options of each control. Stops after about 120 ms on pages with a slow model. */
    _primeExplain() {
      const e = this.explainEl, cfg = this.cfg;
      if (!e || !e.offsetParent || this.mode !== 'explore' || typeof cfg.freeText !== 'function') return;
      const P0 = { ...this.P }, states = [], t0 = now();
      for (const [k, d] of Object.entries(cfg.params || {})) {
        if (d.hidden) continue;
        if (d.options) Object.keys(d.options).forEach(o => states.push({ ...P0, [k]: o }));
        else if (typeof d.value === 'boolean') states.push({ ...P0, [k]: !P0[k] });
        else if (typeof d.value === 'number' && d.min !== undefined) states.push({ ...P0, [k]: d.min }, { ...P0, [k]: d.max });
      }
      const keep = e.innerHTML;
      let h = 0;
      for (const P of states) {
        if (now() - t0 > 120) break;
        try { e.innerHTML = richToHTML(cfg.freeText(withDerived(cfg, P, 0))); h = Math.max(h, Math.ceil(e.getBoundingClientRect().height)); } catch (err) { /* a state the model rejects */ }
      }
      e.innerHTML = keep;
      if (h > (e._mfwH || 0)) { e._mfwH = h; e.style.minHeight = h + 'px'; }
    }
    _primeReadout() {
      this._primeExplain();
      const e = this.readoutEl, cfg = this.cfg;
      if (!cfg.readout || !e || !e.offsetParent || this.mode !== 'tour' || !this.panel.contains(e)) return;
      const P0 = { ...this.P };
      if (this.step >= 0 && cfg.steps && cfg.steps[this.step]) {
        const t = stepState(cfg, this.step).P;
        this._stepKeys.forEach(k => { P0[k] = k in t ? t[k] : cfg.params[k].value; });
      }
      const states = [P0];
      for (const [k, d] of Object.entries(cfg.params || {})) {
        if (d.hidden || this._stepKeys.has(k)) continue;
        if (d.options) Object.keys(d.options).forEach(o => states.push({ ...P0, [k]: o }));
        else if (typeof d.value === 'boolean') states.push({ ...P0, [k]: !d.value });
        else if (typeof d.value === 'number' && d.min !== undefined) states.push({ ...P0, [k]: d.min }, { ...P0, [k]: d.max });
      }
      const keep = e.innerHTML;
      let h = 0;
      for (const P of states) {
        try { e.innerHTML = cfg.readout(withDerived(cfg, P, 0), this); h = Math.max(h, e.offsetHeight); } catch (err) { /* a state the model rejects */ }
      }
      e.innerHTML = keep;
      h = Math.max(h, e.offsetHeight);
      if (h > (e._mfwH || 0)) { e._mfwH = h; e.style.minHeight = h + 'px'; }
    }
    /** Wide screens: the characteristics table sits under the figure (a datasheet plate with its table), the panel keeps
        the tour and the sliders. Narrow screens: the table goes back into the panel. */
    _placeChars() {
      if (!this.charsEl) return;
      const wide = this._mqWide && this._mqWide.matches;
      if (wide && this.charsEl.parentNode !== this.figCol) { this.figCol.appendChild(this.charsEl); this._resetHeights(); }
      else if (!wide && this.charsEl.parentNode !== this.panel) { this.panel.insertBefore(this.charsEl, this._charsSlot); this._resetHeights(); }
    }
    /** Wide screens: keep the figure in view while the panel scrolls. The whole column (plate and characteristics
        table) is pinned when it fits the window; otherwise the plate with its caption alone, and the table scrolls
        away under it (the column then takes the height of the row, so the plate can stay for the whole panel). */
    _pin() {
      const wide = !!(this._mqWide && this._mqWide.matches), room = window.innerHeight - 66 - 12;
      const plate = this.stageWrap.offsetHeight, ch = this.charsEl && this.charsEl.parentNode === this.figCol ? this.charsEl.offsetHeight : 0;
      const all = wide && plate + (ch ? ch + 22 : 0) <= room;
      this.figCol.classList.toggle('is-pinned', all);
      this.figCol.classList.toggle('is-pinned-stage', wide && !all && plate <= room);
      this._scrollPad(); this._stripA11y();
    }
    /** The header band, and on a narrow screen the figure strip under it, stay at the top of the window. A control
        that takes the keyboard focus must not end up under them (WCAG 2.4.11): tell the browser how much of the top
        is taken, so that it scrolls a focused control (or the target of a link) below it. */
    _scrollPad() {
      const head = document.querySelector('.site-header'), sc = this.stageScroll;
      let top = (head ? head.offsetHeight : 48) + 12;
      if (!this.isFull && sc.offsetParent && getComputedStyle(sc).position === 'sticky') top = (parseFloat(getComputedStyle(sc).top) || 48) + sc.offsetHeight + 10;
      if (top > window.innerHeight * 0.7) top = (head ? head.offsetHeight : 48) + 12;
      if (this._pad !== top) { this._pad = top; document.documentElement.style.scrollPaddingTop = top + 'px'; }
    }
    /** On a phone the figure is wider than its strip and swiped sideways: the strip is then also a keyboard stop with a
        name, so that the arrow keys scroll it (WCAG 2.1.1). Not a stop where the whole figure is in view. */
    _stripA11y() {
      const scroller = (e, label) => {
        if (!e) return;
        const over = e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible';
        if (over === !!e._mfwScroll) return;
        e._mfwScroll = over;
        if (over) { e.tabIndex = 0; e.setAttribute('role', 'group'); e.setAttribute('aria-label', label); }
        else { e.removeAttribute('tabindex'); e.removeAttribute('role'); e.removeAttribute('aria-label'); }
      };
      scroller(this.stageScroll, this.S.strip);
      scroller(this.readoutEl, this.S.charsScroll);                 // the table of a narrow phone, when it has to scroll in its box
    }
    /** Figures that move by themselves (cfg.loop) can be stopped: with the button under the figure, and from the start
        where the system asks for reduced motion. The choice holds for every lesson (localStorage, mfw-motion). */
    _applyMotion() {
      const pref = store.get('mfw-motion');
      this._still = pref === 'off' || (pref !== 'on' && reduceMotion());
      this.dirty = true;
      if (!this.motionBtn) return;
      const t = this._still ? this.S.motionOn : this.S.motionOff;
      this.motionBtn.innerHTML = icon(this._still ? 'play' : 'pause') + `<span>${t}</span>`;
      this.motionBtn.setAttribute('aria-label', t); this.motionBtn.title = t;
    }
    /** Says a text to screen readers (politely, the last one wins). */
    _say(text) {
      const t = plainLabel(text);
      clearTimeout(this._sayT);
      this._sayT = setTimeout(() => { if (this.liveEl.textContent === t) this.liveEl.textContent = ''; this.liveEl.textContent = t; }, 200);
    }
    /** The state in a sentence for the announcer: the key rows of the characteristics table (highlighted value,
        warnings); without them, the alt text of the figure. */
    _stateText() {
      const cell = td => { const c = td.cloneNode(true); c.querySelectorAll('.mfw-cf, .mfw-cnote').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
      const rows = this.readoutEl ? [...this.readoutEl.querySelectorAll('tr')].filter(tr => tr.querySelector('.hl, .warn')) : [];
      const txt = rows.slice(0, 3).map(tr => [...tr.cells].filter(td => !td.classList.contains('sym')).map(cell).filter(Boolean).join(' ')).join('. ');
      return txt || (typeof this.cfg.alt === 'function' && this._v ? this.cfg.alt(this._v) : '');
    }
    _markStep(i) {
      const got = this.slug && progress.on() ? (progress.load().steps[this.slug] || {}) : null, all = this.cfg.steps || [];
      (this.dots || []).forEach((b, j) => {
        if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.classList.toggle('is-done', this._solved.has(j));
        const open = !!got && !!(all[j].ask || all[j].goal) && !(j in got);
        b.classList.toggle('has-points', open);
        b.title = plainLabel(all[j].name) + (open ? ` – ${all[j].ask ? POINTS.right : POINTS.solved} points to collect` : '');
        b.setAttribute('aria-label', `Step ${j + 1}: ${b.title}${this._solved.has(j) ? ' (done)' : ''}`);
      });
      (this.chips || []).forEach((b, j) => { b.setAttribute('aria-pressed', String(j === i)); b.classList.toggle('is-done', j < i); });
      const steps = this.cfg.steps || [];
      if (!this.countN || !steps[i]) return;
      this.countN.textContent = `Step ${i + 1} / ${steps.length}`;
      this.countT.textContent = steps[i].name || '';
      this.prevBtn.disabled = i <= 0; this.nextBtn.disabled = i >= steps.length - 1;
      this.root.querySelectorAll('.mfw-fsnav').forEach((b, k) => { b.disabled = k === 0 ? i <= 0 : i >= steps.length - 1; });
    }
    _playLabel() {
      if (!this.playBtn) return;
      this.playBtn.innerHTML = icon(this.playing ? 'pause' : 'play') + (this.playing ? this.S.pause : this.S.play);
      this.playBtn.setAttribute('aria-pressed', String(!!this.playing));
    }
    _applyFit() {
      const fit = store.get('mfw-fit') === '1', t = fit ? this.S.zoom : this.S.fit;
      this.stageWrap.classList.toggle('is-fit', fit);
      this.zoomBtn.innerHTML = icon(fit ? 'zoomin' : 'zoomout') + `<span>${t}</span>`;
      this.zoomBtn.setAttribute('aria-label', t); this.zoomBtn.title = t;
    }
    _fullLabel() {
      const t = this.isFull ? this.S.exitFull : this.S.full;
      this.fullBtn.innerHTML = icon(this.isFull ? 'exit' : 'full') + `<span>${t}</span>`;
      this.fullBtn.setAttribute('aria-label', t); this.fullBtn.title = t;
    }
    /** Figure alone on the whole screen (projector, phone in landscape). Uses the Fullscreen API where it exists,
        otherwise (iPhone) a fixed overlay; Escape or the button leaves it. */
    fullscreen(on) {
      if (on === !!this.isFull) return;
      // a phone held upright swipes the figure sideways in both views: keep the part that was in view
      // (a strip that view() has just set gliding is kept at its goal: the change of layout stops the glide half-way)
      const sc = this.stageScroll, goal = this._viewGoal && now() - this._viewGoal.t < 700 ? this._viewGoal : null;
      const frac = sc.scrollWidth > sc.clientWidth + 1 ? sc.scrollLeft / (sc.scrollWidth - sc.clientWidth) : 0;
      requestAnimationFrame(() => { if (sc.scrollWidth > sc.clientWidth + 1) sc.scrollLeft = goal ? this._viewLeft(goal.where) : frac * (sc.scrollWidth - sc.clientWidth); });
      this.isFull = on;
      this.stageWrap.classList.toggle('is-full', on);
      document.body.classList.toggle('mfw-noscroll', on);
      const d = document, fsOk = d.fullscreenEnabled && this.stageWrap.requestFullscreen;
      if (on) {
        if (fsOk) this.stageWrap.requestFullscreen().catch(() => {});
        this._fsEsc = e => { if (e.key === 'Escape') this.fullscreen(false); };
        d.addEventListener('keydown', this._fsEsc);
        this._fsChange = () => { if (!d.fullscreenElement && this.isFull) this.fullscreen(false); };
        d.addEventListener('fullscreenchange', this._fsChange);
      } else {
        if (d.fullscreenElement === this.stageWrap) d.exitFullscreen().catch(() => {});
        d.removeEventListener('keydown', this._fsEsc); d.removeEventListener('fullscreenchange', this._fsChange);
      }
      this._fullLabel();
      this.fullBtn.focus();
    }
    _userInput(name, value) {
      if (this.mode === 'tour' && !this.interactive && this._stepKeys.has(name)) return;   // locked (should not happen: input disabled)
      if (this.playing) this.stop();
      if (typeof value === 'number') this._inputT = now();                     // slider moving: ranges hold (see nice)
      this._editing = name;
      if (typeof value === 'number' && this.cfg.glide) this.animate({ [name]: value }, this.cfg.glide);
      else { this._endTween(name); this.P[name] = value; this.dirty = true; this._syncControls(false); }
      this._editing = null;
      this._sayDue = true;                                                     // announced once the control rests (_frame)
      if (this.cfg.onInput) this.cfg.onInput(this, name, value);
    }
    _syncControls(force) {
      for (const [name, c] of Object.entries(this.controls || {})) {
        const v = this.P[name];
        if (name === this._editing && !c.d.options && typeof c.d.value !== 'boolean') {   // the user is dragging it: only the value label
          const txt = (c.d.format ? c.d.format(v) : fmt.num(v, c.d.digits === undefined ? 2 : c.d.digits)) + (c.d.unit ? ' ' + c.d.unit : '');
          if (c.val.textContent !== txt) { c.val.textContent = txt; c.inp.setAttribute('aria-valuetext', c.val.textContent); }
          continue;
        }
        if (name === this._editing) continue;
        if (c.d.options) { if (force || document.activeElement !== c.inp) c.inp.value = v; }
        else if (typeof c.d.value === 'boolean') c.inp.checked = !!v;
        else {
          if (document.activeElement !== c.inp && (force || this.tweens.has(name))) c.inp.value = c.toIn(v);
          const txt = (c.d.format ? c.d.format(v) : fmt.num(v, c.d.digits === undefined ? 2 : c.d.digits)) + (c.d.unit ? ' ' + c.d.unit : '');
          if (c.val.textContent !== txt) { c.val.textContent = txt; c.inp.setAttribute('aria-valuetext', c.val.textContent); }   // what a screen reader says for the slider: the value with its unit
        }
      }
    }
    _fadeLayer(name, target, duration) {
      const dur = reduceMotion() ? 0 : duration * 1000 / this.speed;
      if (dur === 0 || this.alpha(name) === target) { this.layerA[name] = target; this.layerT.delete(name); this.dirty = true; return Promise.resolve(); }
      return new Promise(res => { this.layerT.set(name, { from: this.alpha(name), to: target, t0: now(), dur, res }); this.dirty = true; });
    }
    _keys() {
      this.root.addEventListener('keydown', e => {
        const tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'select' || tag === 'button' && e.key === ' ') return;
        if (e.target === this.stageScroll || e.target === this.readoutEl || (e.target.closest && e.target.closest('[role="tablist"]'))) return;   // arrows scroll the strip / move between the tabs
        if (!this.hasTour || this.mode !== 'tour') return;
        if (e.key === ' ') { if (this.interactive) return; e.preventDefault(); this.playing ? this.stop() : this.play(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); }
      });
    }
    _resize() {
      // drawable area = the stage's inner box (its border is not part of the canvas); the bitmap gets whole device
      // pixels and the canvas is sized to exactly that, so one bitmap pixel lands on one screen pixel (no resampling blur)
      const dpr = window.devicePixelRatio || 1, cw = this.stage.clientWidth;
      if (cw < 2) return;
      const bw = Math.round(cw * dpr), bh = Math.round(cw / this.aspect * dpr);
      this.W = bw / dpr; this.H = bh / dpr;
      if (this.canvas.width !== bw) this.canvas.width = bw;
      if (this.canvas.height !== bh) this.canvas.height = bh;
      this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.painter.resize(this.W, this.H);
      this.stage.style.setProperty('--u', (this.W / config.frameWidth) + 'px');
      if (this._lastW !== undefined && Math.abs(this._lastW - this.W) > 1) this._resetHeights();
      this._lastW = this.W;
      this.dirty = true;
      this._stripA11y();
    }
    /** Finish all running animations and draw synchronously (tests, overlap audit). */
    renderNow() {
      for (const [k, tw] of this.tweens) { this.P[k] = tw.to; tw.resolve(); }
      this.tweens.clear();
      for (const [n, tw] of this.layerT) { this.layerA[n] = tw.to; tw.res(); }
      this.layerT.clear();
      this._settle = true; this.dirty = true;
      try { this._draw(); } finally { this._settle = false; }
      return this._v;
    }
    _frame() {
      const t = now();
      for (const [k, tw] of this.tweens) {
        const u = tw.dur ? Math.min(1, (t - tw.t0) / tw.dur) : 1;
        this.P[k] = tw.from + (tw.to - tw.from) * tw.fn(u);
        if (u >= 1) { this.P[k] = tw.to; this.tweens.delete(k); tw.resolve(); }
        this.dirty = true;
      }
      for (const [n, tw] of this.layerT) {
        const u = Math.min(1, (t - tw.t0) / tw.dur);
        this.layerA[n] = tw.from + (tw.to - tw.from) * ease.smooth(u);
        if (u >= 1) { this.layerA[n] = tw.to; this.layerT.delete(n); tw.res(); }
        this.dirty = true;
      }
      if (this._niceHeld && !this._dragging()) { this._niceHeld = false; this.dirty = true; }   // slider at rest: ranges settle
      if (this.dirty || (this.cfg.loop && !this._still)) this._draw();
      if (this._sayDue && !this._dragging() && !this.tweens.size) { this._sayDue = false; const t = this._stateText(); if (t) this._say(t + (this._goalFn && this.mode === 'tour' ? `. ${this.S.todo}` : '')); }
      if (this._goalFn && this.mode === 'tour' && this._v && !this._dragging() && !this.tweens.size && this._goalFn(this._v)) { const g = this._goalReached; this._goalFn = null; if (g) g(); }
      this._raf = requestAnimationFrame(x => this._frame(x));
    }
    _draw() {
      {
        this.dirty = false;
        const v = this.values;
        this._v = v;
        const p = this.painter;
        p.layers = this.layerA;
        try {
          p.clear(this.cfg.background || C.bg);
          this.cfg.draw(p, v, this);
          if (this.errEl) { this.errEl.remove(); this.errEl = null; }
        } catch (e) {
          if (!this.errEl) this.errEl = el('div', 'mfw-error', this.stage);
          this.errEl.textContent = 'Error in draw(): ' + e.message;
          console.error(e);
        }
        this.texEls.forEach(it => {
          const vis = (it.t.layer ? this.alpha(it.t.layer) : 1) * (it.t.when && !it.t.when(v) ? 0 : 1);
          if (vis > 0.01 || this._texForce) this._renderTex(it, this._texForce);
          it.d.style.opacity = vis;
        });
        this._texForce = false;
        this._syncControls(false);
        for (const c of Object.values(this.controls)) if (c.d.when) c.lab.hidden = !c.d.when(v);
        if (typeof this._textSrc === 'function') this._setExplain(this._textSrc(v));
        if (typeof this._capSrc === 'function') this.caption(this._capSrc(v), false);
        if (this.mode === 'explore' && typeof this.cfg.freeText === 'function') this._setExplain(this.cfg.freeText(v));
        if (this.cfg.readout) {
          const html = this.cfg.readout(v, this);
          if (html !== this._lastReadout) { this.readoutEl.innerHTML = html; this._lastReadout = html; this._holdHeight(this.readoutEl); }
        }
        if (this.cfg.alt && typeof this.cfg.alt === 'function') this.canvas.setAttribute('aria-label', this.cfg.alt(v));
      }
    }
  }

  function widget(target, cfg) { return new Widget(target, cfg); }

  // The pages load this script at the end of <body>, so the header, the cards and #app already exist: build the
  // navigation now, before the browser's first paint of the page, not at DOMContentLoaded (that left a bare page,
  // raw LaTeX and a jump of the content for a moment on every page switch). The DOMContentLoaded call only refreshes.
  if (startPage && document.querySelector('.site-header') && document.querySelector('main')) startPage();

  return { VERSION, config, C, MAT, DARK, LIGHT, M, K, ease, fmt, mix, rgba, col, texToText, richToHTML, renderMath, chars,
    Painter, Axes, Widget, widget, renderStill, stepState, fillTemplate, setTheme, currentTheme, instances: widgets, PAGES, MODULES, progress };
}));
