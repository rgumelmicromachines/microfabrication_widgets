/* Physics regression checks for the MFW widgets.  Run:  node tests/verify.js
   Every check compares a model against an independent value (closed-form result, textbook number,
   published chart) with a stated tolerance. Exit code 1 if any check fails. */
'use strict';
const path = require('path');
const W = n => require(path.join(__dirname, '..', 'widgets', n, 'model.js'));
const SEG = W('segregation'), OX = W('oxidation'), DF = W('diffusion'), LI = W('lithography'), ET = W('etching');

let fails = 0, n = 0;
function check(name, got, want, relTol, absTol = 0) {
  n++;
  const ok = Math.abs(got - want) <= Math.max(relTol * Math.abs(want), absTol);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}: got ${fmtN(got)}, expected ${fmtN(want)} (±${relTol ? (relTol * 100).toFixed(0) + ' %' : absTol})`);
}
const fmtN = v => (typeof v === 'number' ? (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-2 && v !== 0) ? v.toExponential(3) : v.toPrecision(4)) : String(v));
function section(s) { console.log(`\n== ${s}`); }

// ------------------------------------------------------------------ segregation
section('Segregation (Scheil equation)');
check('tail/seed ratio, P, f = 0.9', SEG.CL(0.35, 0.9), 0.1 ** -0.65, 1e-12);
check('dopant left in melt, P, f = 0.9  [(1−f)^k]', (1 - 0.9) * SEG.CL(0.35, 0.9), 0.4467, 1e-3);
// mass balance: ∫0^f Cs df' + (1−f) CL = 1 (C0 = 1)
{ let s = 0; const N = 20000, f = 0.9, k = 0.023; for (let i = 0; i < N; i++) s += SEG.CS(k, (i + 0.5) / N * f) * f / N; check('mass balance Sb, f = 0.9', s + (1 - f) * SEG.CL(k, f), 1, 1e-4); }
check('task: P within +20 % up to f', 1 - 1.2 ** (1 / (0.35 - 1)), 0.2446, 2e-3);
check('task: B within +20 % up to f', 1 - 1.2 ** (1 / (0.8 - 1)), 0.598, 2e-3);
check('task: B at f = 0.9 from 1e15', 1e15 * SEG.CL(0.8, 0.9), 1.585e15, 2e-3);
// figure: the plot's concentration axis ends at 30 C0 – the highest melt value (Sb at the slider's end, f = 0.95) must stay inside
check('figure: Sb melt at f = 0.95 (C0) stays below the axis maximum of 30', SEG.CL(SEG.K_SEG.Sb, 0.95), 18.7, 0.005);

// ------------------------------------------------------------------ oxidation
section('Oxidation (Deal–Grove) vs EPFL CMI furnace charts (Si(100); read by eye, ±15 %)');
const ox = (amb, T, ori, t, x0 = 0) => { const r = OX.rates(amb, T, ori); return OX.thickness(r, t, OX.tauOf(r, OX.startThickness(amb, x0))) * 1000; };
check('dry 1000 °C 1 h (nm)', ox('dry', 1000, '100', 1), 54, 0.15);
check('dry 1000 °C 3 h (nm)', ox('dry', 1000, '100', 3), 110, 0.15);
check('dry 1050 °C 1 h (nm)', ox('dry', 1050, '100', 1), 90, 0.15);
check('wet 1000 °C 1 h (nm)', ox('wet', 1000, '100', 1), 385, 0.15);
check('wet 900 °C 1 h (nm)', ox('wet', 900, '100', 1), 150, 0.15);
check('wet 1000 °C 4 h (nm)', ox('wet', 1000, '100', 4), 930, 0.15);
console.log('note  dry 900 °C 1 h: model', ox('dry', 900, '100', 1).toFixed(0), 'nm vs chart ≈ 20 nm – known overestimate of the 25 nm convention (documented on the page)');
section('Oxidation – internal consistency and page answers');
{ const r = OX.rates('wet', 1100, '100'); const t = OX.timeTo(r, 0.5, 0); check('timeTo inverts thickness', OX.thickness(r, t, 0), 0.5, 1e-9);
  check('page task 1: wet 1100 °C 500 nm (min)', t * 60, 38.7, 0.01);
  check('page task 1: B (µm²/h)', r.B, 0.529, 0.005); check('page task 1: B/A (µm/h)', r.BA, 2.90, 0.005); check('page task 1: A (µm)', r.A, 0.182, 0.01); }
{ const r = OX.rates('dry', 1000, '100'); const tau0 = OX.tauOf(r, 0.025), tau1 = OX.tauOf(r, 0.1);
  check('page task 2: τ(25 nm) (h)', tau0, 0.62, 0.01); check('page task 2: bare → 100 nm (h)', OX.timeTo(r, 0.1, tau0), 2.58, 0.01);
  check('page task 2: τ(100 nm) (h)', tau1, 3.19, 0, 0.005); check('page task 2: 100 → 200 nm (h)', OX.timeTo(r, 0.2, tau1), 5.10, 0, 0.005); }
check('(111)/(100) linear-rate ratio', OX.rates('dry', 1000, '111').BA / OX.rates('dry', 1000, '100').BA, 1.68, 1e-9);
check('wet/dry B ratio at 1000 °C (tour says ~30)', OX.rates('wet', 1000, '100').B / OX.rates('dry', 1000, '100').B, 30, 0.05);
check('n(SiO2) at 550 nm (Malitson)', OX.nSiO2(550), 1.4599, 2e-4);
check('n(SiO2) at 400 nm (Malitson)', OX.nSiO2(400), 1.4701, 2e-4);
check('bare Si reflectance at 600 nm, ((n−1)²+k²)/((n+1)²+k²)', OX.reflectance(0, 600), ((3.94 - 1) ** 2 + 0.0199 ** 2) / ((3.94 + 1) ** 2 + 0.0199 ** 2), 1e-6);
// quarter-wave: reflectance minimum near d = λ/(4n) for λ = 600 nm
{ let best = 0, bv = 9; for (let d = 50; d < 150; d += 0.5) { const R = OX.reflectance(d, 600); if (R < bv) { bv = R; best = d; } } check('first reflectance minimum at 600 nm = λ/4n (nm)', best, 600 / (4 * OX.nSiO2(600)), 0.02); }
section('Oxide colour vs Pliskin–Conrad chart (hue family check)');
const hue = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1e-6) return -1; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };
const CHART = [[120, 'royal blue', 200, 240], [150, 'light blue', 195, 230], [200, 'light gold / yellow', 40, 75], [225, 'gold', 30, 55],
  [275, 'red-violet', 250, 300], [300, 'blue / violet-blue', 205, 245], [350, 'green / yellow-green', 140, 175], [390, 'yellow', 50, 75],
  [440, 'violet-red', 290, 330], [490, 'blue', 200, 235], [520, 'green', 150, 180]];
for (const [d, name, lo, hi] of CHART) { n++; const h = hue(OX.oxideRGB(d)); const ok = h >= lo && h <= hi; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${d} nm “${name}”: hue ${h.toFixed(0)}° (accepted ${lo}–${hi}°)`); }

// ------------------------------------------------------------------ diffusion
section('Diffusion');
check('D_B(1100 °C), Plummer (cm²/s)', DF.D('B', 1100), 1.43e-13, 0.02);
check('D_P(1100 °C), Plummer (cm²/s)', DF.D('P', 1100), 1.55e-13, 0.03);
check('D_As(1100 °C), Plummer (cm²/s)', DF.D('As', 1100), 2.1e-14, 0.05);
check('D_B vs Fair set at 1100 °C (should agree within 10 %)', DF.D('B', 1100), 0.037 * Math.exp(-3.46 / (8.617333e-5 * 1373.15)) + 0.72 * Math.exp(-3.46 / (8.617333e-5 * 1373.15)), 0.10);
check('n_i(300 K) order of magnitude', DF.ni(26.85), 1.0e10, 0.5);
check('n_i(1000 °C) (cm⁻³)', DF.ni(1000), 7.1e18, 0.05);
{ const Cs = 2e20, Dt = 0.01; let s = 0; const N = 40000, L = 2; for (let i = 0; i < N; i++) s += DF.predep((i + 0.5) / N * L, Cs, Dt) * L / N * 1e-4;
  check('erfc dose integral = 2Cs√(Dt/π)', s, DF.predepDose(Cs, Dt), 1e-4); }
{ const Cs = 2e20, Dt1 = 0.005, Dt2 = 0.2; let s = 0; const N = 4000, L = 4; for (let i = 0; i < N; i++) s += DF.driveIn((i + 0.5) / N * L, Cs, Dt1, Dt2) * L / N * 1e-4;
  check('drive-in conserves the dose', s, DF.predepDose(Cs, Dt1), 2e-3);
  const Q = DF.predepDose(Cs, Dt1);
  check('drive-in → Gaussian when Dt2 ≫ Dt1 (surface)', DF.driveIn(0, Cs, Dt1, Dt2), DF.gaussian(0, Q, Dt2), 0.03);
  check('drive-in → Gaussian when Dt2 ≫ Dt1 (x = 0.6 µm)', DF.driveIn(0.6, Cs, Dt1, Dt2), DF.gaussian(0.6, Q, Dt2), 0.05); }
for (const [ratioName, Dt1, Dt2] of [['~2e3', 1e-4, 0.23], ['~1e5', 1e-5, 1.1]]) {          // review E1: thin predeposit, long drive-in
  const Cs = 1e20, L = 10 * Math.sqrt(Dt2) + 0.5, N = 6000; let s = 0;
  for (let i = 0; i < N; i++) s += DF.driveIn((i + 0.5) / N * L, Cs, Dt1, Dt2) * L / N * 1e-4;
  check(`drive-in conserves the dose at D2t2/D1t1 ${ratioName}`, s, DF.predepDose(Cs, Dt1), 2e-3);
  check(`drive-in surface = Gaussian at D2t2/D1t1 ${ratioName}`, DF.driveIn(0, Cs, Dt1, Dt2), DF.gaussian(0, DF.predepDose(Cs, Dt1), Dt2), 5e-3);
}
{ const Cs = 1e20, Dt = 0.04, NB = 1e16; check('erfc junction depth formula', DF.crossing(x => DF.predep(x, Cs, Dt), NB, 5), 2 * Math.sqrt(Dt) * DF.erfcinv(NB / Cs), 1e-4); }
check('Arora μn(1e17) ≈ 777 (agent recomputation)', DF.mobility('n', 1e17), 777, 0.01);
check('Arora μp(1e19) ≈ 69', DF.mobility('p', 1e19), 69, 0.02);
// uniform-slab check of the sheet-resistance integral: Rs = 1/(q μ N x)
check('Rs of a uniform 1 µm, 1e18 p-layer', DF.sheetResistance(() => 1e18 + 1e15, 1e15, 1, 'p'), 1 / (1.602177e-19 * DF.mobility('p', 1e18 + 2e15) * 1e18 * 1e-4), 1e-3);
// page answers
const diffCase = (dop, NB, T1, t1, T2, t2) => {
  const D1 = DF.D(dop, T1), D2 = DF.D(dop, T2), Dt1 = D1 * t1 * 60 * 1e8, Dt2 = D2 * t2 * 60 * 1e8, Cs = DF.solubility(dop, T1);
  const prof = x => DF.driveIn(x, Cs, Dt1, Dt2), xj = DF.crossing(prof, NB, 10);
  return { D1, D2, Dt1, Dt2, Cs, Q: DF.predepDose(Cs, Dt1), xj, xjPre: 2 * Math.sqrt(Dt1) * DF.erfcinv(NB / Cs), Rs: DF.sheetResistance(prof, NB, xj, dop === 'B' ? 'p' : 'n'),
    xjGauss: Math.sqrt(4 * Dt2 * Math.log(DF.predepDose(Cs, Dt1) / (NB * Math.sqrt(Math.PI * Dt2 * 1e-8)))) };
};
const tour = diffCase('B', 1e15, 950, 30, 1100, 60);
console.log('info  tour case B 950 °C/30 min + 1100 °C/60 min into 1e15:', JSON.stringify(Object.fromEntries(Object.entries(tour).map(([k, v]) => [k, +v.toPrecision(3)]))));
const pre = diffCase('B', 1e15, 950, 30, 1100, 0);
console.log('info  predep only:', JSON.stringify(Object.fromEntries(Object.entries(pre).map(([k, v]) => [k, +v.toPrecision(3)]))));
check('predep xj numeric = erfc formula', pre.xj, pre.xjPre, 1e-4);
check('tour: Gaussian xj ≈ exact xj (D2t2/D1t1 large)', tour.xjGauss, tour.xj, 0.03);

// ------------------------------------------------------------------ lithography
section('Lithography');
const img = o => { const p = 2 * o.hp, xs = []; for (let i = 0; i <= 360; i++) xs.push(-p + 2 * p * i / 360); const I = LI.aerialImage({ ...o, xs }); return { xs, I, max: Math.max(...I), min: Math.min(...I) }; };
{ const a = img({ mode: 'projection', lambda: 0.365, NA: 0.5, sigma: 0.5, defocus: 0, hp: 0.22 }); check('below cut-off: flat image I = c0² = 0.25 (max)', a.max, 0.25, 1e-9); check('below cut-off: flat image (min)', a.min, 0.25, 1e-9); }
{ const a = img({ mode: 'projection', lambda: 0.365, NA: 0.9, sigma: 0, defocus: 0, hp: 0.5 });
  // coherent, orders −1, 0, +1 pass (and ±2 = 0, ±3 needs NA ≥ 3λ/p = 1.095): I(0) = (0.5 + 2/π)²
  check('coherent 3-beam image at x = 0: (1/2 + 2/π)²', a.I[180], (0.5 + 2 / Math.PI) ** 2, 1e-9); check('coherent 3-beam image at line centre: (1/2 − 2/π)²', a.I[90], (0.5 - 2 / Math.PI) ** 2, 1e-9); }
{ const a = img({ mode: 'proximity', lambda: 0.365, gap: 0, resist: 0, collimation: 0, hp: 5 }); check('contact, z = 0: space intensity ≈ 1 (Gibbs ripple)', a.I[180], 1, 0.1); check('contact, z = 0: line intensity ≈ 0', a.min, 0, 0, 0.02); }
{ const o = { mode: 'projection', lambda: 0.193, NA: 0.85, sigma: 0.5, hp: 0.12 }; const d = z => { const a = img({ ...o, defocus: z }); return (a.max - a.min) / (a.max + a.min); };
  console.log('info  ArF NA0.85 hp120 contrast vs defocus:', [0, 0.05, 0.1, 0.13, 0.15, 0.2].map(z => `${z}: ${d(z).toFixed(2)}`).join(', '));
  check('defocus symmetry (scalar, no aberrations)', d(0.1), d(-0.1), 1e-9); }
{ const a = img({ mode: 'projection', lambda: 0.365, NA: 0.5, sigma: 0.5, defocus: 0, hp: 0.5 }); const cd = LI.clearedWidth(a.xs, a.I, 0.4); console.log('info  i-line NA0.5 hp0.5 cleared width at thr 0.4:', cd.toFixed(3), 'µm'); }
// tour-step claims (review E2, E3)
{ const a = img({ mode: 'projection', lambda: 0.193, NA: 0.85, sigma: 0.5, defocus: 0.2, hp: 0.12 }); n++; const cd = LI.clearedWidth(a.xs, a.I, 0.4); const ok = cd === 0; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  tour “Depth of focus”: nothing prints at 0.2 µm defocus, dose 2.5 (cleared width ${cd})`); }
{ const a = img({ mode: 'proximity', lambda: 0.365, gap: 20, resist: 1.4, collimation: 2, hp: 2 }); n++; const c = (a.max - a.min) / (a.max + a.min); const ok = c < 0.2; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  tour “Too large a gap”: contrast < 0.2 at s = 20 µm (got ${c.toFixed(2)})`); }
{ // contact/proximity verdict of the page: the image must give one clean opening per period at the depths d/6, d/2 and 5d/6
  // (the model images at gap + resist/2, so the depth f·d is asked for as resist = 2·f·d)
  const plane = (hp, f, gap = 0, d = 1.4) => { const a = img({ mode: 'proximity', lambda: 0.365, gap, resist: 2 * f * d, collimation: 2, hp }); let runs = 0;
    for (let i = 90; i <= 270; i++) if (a.I[i] >= 0.4 && !(i > 90 && a.I[i - 1] >= 0.4)) runs++;
    const cd = LI.clearedWidth(a.xs, a.I, 0.4), rev = a.I[180] < a.I[90] - 0.02; return { cd, runs, rev, ok: !rev && cd > 0 && isFinite(cd) && a.min < 0.4 && runs === 1 }; };
  const three = (hp, gap) => [1 / 6, 1 / 2, 5 / 6].map(f => plane(hp, f, gap));
  const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  { const q = three(0.2, 0); yes('contact, 200 nm lines, i-line, d = 1.4 µm, dose 2.5: the mid-plane alone would print, the plane at d/6 is reversed → not printable', q[1].ok && q[0].rev && !q.every(x => x.ok)); }
  yes('same for 220 nm lines (reversed at d/6 and at 5d/6)', (q => q[1].ok && q[0].rev && q[2].rev)(three(0.22, 0)));
  yes('contact, 2 µm lines: one clean opening at all three depths', three(2, 0).every(x => x.ok));
  yes('tour “Proximity gap”: 2 µm lines at s = 10 µm still print at all three depths', three(2, 10).every(x => x.ok));
  yes('tour “Too large a gap”: at s = 20 µm no depth prints', three(2, 20).every(x => !x.ok));
  yes('contact: lines of 0.7 µm and wider print at all depths, 0.6 µm and narrower do not (rule of thumb b_min = 0.76 µm)', [0.7, 0.8, 1, 1.5].every(hp => three(hp, 0).every(x => x.ok)) && [0.3, 0.4, 0.5, 0.6].every(hp => !three(hp, 0).every(x => x.ok)));
  check('projection sketch: true cone half-angle for NA = 0.5 (°)', Math.asin(0.5) * 180 / Math.PI, 30, 1e-9); }
check('page task: proximity contact b_min (µm)', LI.proximityLimit(0.365, 0, 1.4), 0.76, 0.01);
check('page task: proximity 10 µm b_min (µm)', LI.proximityLimit(0.365, 10, 1.4), 2.96, 0.01);
check('page task: i-line NA0.5 σ0.5 min pitch (µm)', LI.minPitch(0.365, 0.5, 0.5), 0.487, 0.005);
check('DTU worked example: i-line, d = 2 µm, s = 0 → 0.91 µm', LI.proximityLimit(0.365, 0, 2), 0.91, 0.01);
// second numerical check (2026-12-24): wavelengths, and the image against two independent calculations
// mercury lines in air, NIST Handbook of Basic Atomic Spectroscopic Data, Hg I: 3650.153, 4046.563, 4358.328 Å
check('i-line vs NIST 365.0153 nm (µm)', LI.LAMBDA.i, 0.3650153, 0, 5e-5); check('h-line vs NIST 404.6563 nm (µm)', LI.LAMBDA.h, 0.4046563, 0, 5e-5); check('g-line vs NIST 435.8328 nm (µm)', LI.LAMBDA.g, 0.4358328, 0, 5e-5);
{ // contact/proximity, coherent: the angular-spectrum sum of the model against a real-space Rayleigh–Sommerfeld integral
  // (Hankel kernel, 2 µm lines and spaces, grating 1200 µm long with tapered ends; python/scipy, values pinned here)
  const at = z => Array.from(LI.aerialImage({ mode: 'proximity', lambda: 0.365, hp: 2, xs: [0, 0.5, 1, 1.5, 2], gap: z, resist: 0, collimation: 0 }));
  [0.79611, 0.89806, 0.25, 0.14804, 0.28797].forEach((v, i) => check(`proximity image 10.7 µm below the mask at x = ${i * 0.5} µm vs real-space integral`, at(10.7)[i], v, 0, 2e-4));
  [1.37388, 0.59864, 0.25, 0.18557, 0.03634].forEach((v, i) => check(`proximity image 3 µm below the mask at x = ${i * 0.5} µm vs real-space integral`, at(3)[i], v, 0, 2e-3));
  check('under the mask edge of an equal line/space grating the intensity is exactly 1/4 (half the amplitude)', at(27.3)[2], 0.25, 1e-9); }
{ // projection: the source average of the model against a much finer source grid (81 × 81 points on a square, those inside the disk)
  const ref = (o, xs) => { const p = 2 * o.hp, r = o.sigma * o.NA / o.lambda, fc = 1 / o.lambda, G = 81, I = xs.map(() => 0); let cnt = 0;
    for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) { const sx = r * (2 * a / (G - 1) - 1), sy = r * (2 * b / (G - 1) - 1); if (sx * sx + sy * sy > r * r * (1 + 1e-12)) continue; cnt++;
      const re = xs.map(() => 0), im = xs.map(() => 0);
      for (let m = -9; m <= 9; m++) { const c = LI.coef(m), fx = sx + m / p, f2 = fx * fx + sy * sy; if (c === 0 || f2 > (o.NA / o.lambda) ** 2) continue;
        const ph = 2 * Math.PI * o.defocus * (Math.sqrt(fc * fc - f2) - fc); xs.forEach((x, j) => { const q = 2 * Math.PI * m / p * x + ph; re[j] += c * Math.cos(q); im[j] += c * Math.sin(q); }); }
      xs.forEach((x, j) => { I[j] += re[j] * re[j] + im[j] * im[j]; }); }
    return I.map(v => v / cnt); };
  const worst = o => { const xs = Array.from({ length: 41 }, (_, i) => -2 * o.hp + 4 * o.hp * i / 40), a = LI.aerialImage({ mode: 'projection', ...o, xs }), b = ref(o, xs); return Math.max(...xs.map((x, j) => Math.abs(a[j] - b[j]))); };
  check('projection image vs fine source grid: i-line, NA 0.5, σ 0.5, 0.3 µm lines (largest difference, open frame = 1)', worst({ lambda: 0.365, hp: 0.3, NA: 0.5, sigma: 0.5, defocus: 0 }), 0, 0, 0.006);
  check('same for ArF, NA 0.85, 120 nm lines, 0.13 µm defocus', worst({ lambda: 0.193, hp: 0.12, NA: 0.85, sigma: 0.5, defocus: 0.13 }), 0, 0, 0.006);
  check('same for KrF, NA 0.7, σ 0.3, 0.2 µm lines, 0.2 µm defocus', worst({ lambda: 0.248, hp: 0.2, NA: 0.7, sigma: 0.3, defocus: 0.2 }), 0, 0, 0.006);
  // page task 3 and tour: printed width of 120 nm lines against defocus (dose 2.5)
  const cdAt = z => { const a = img({ mode: 'projection', lambda: 0.193, NA: 0.85, sigma: 0.5, defocus: z, hp: 0.12 }); return LI.clearedWidth(a.xs, a.I, 0.4); };
  check('page task 3: printed width in focus (nm)', 1000 * cdAt(0), 107, 0.005);
  check('page task 3: 5.5 % narrower at 0.10 µm defocus', 100 * (1 - cdAt(0.1) / cdAt(0)), 5.5, 0, 0.3);
  check('page task 3: 12 % narrower at 0.13 µm', 100 * (1 - cdAt(0.13) / cdAt(0)), 12, 0, 0.6);
  check('page task 3: 10 % narrower at about 0.12 µm', 100 * (1 - cdAt(0.124) / cdAt(0)), 10, 0, 0.6);
  { const a = img({ mode: 'projection', lambda: 0.365, NA: 0.5, sigma: 0.5, defocus: 0, hp: 0.3 }); check('tour “Shrinking the features”: 0.3 µm spaces print about 0.10 µm wide (fine source grid: 0.100 µm)', LI.clearedWidth(a.xs, a.I, 0.4), 0.1, 0, 0.006); } }

// ------------------------------------------------------------------ etching
section('Etching');
check('{100}/{111} angle (deg)', ET.ANGLE * 180 / Math.PI, 54.7356, 1e-5);
{ const s0 = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: 1, T: 80, rate: 2 });
  const s = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: s0.tClose * 1.0001, T: 80, rate: 2 });
  check('V-groove depth = W′/√2 (W′ includes undercut)', s.depth, (100 / 2 + s.undercut) * Math.SQRT2, 1e-6);
  check('V-groove at closing ≈ W/√2 = 70.7 µm for W = 100 (+ {111} undercut with R100:R111 = 40)', s.depth, 70.7, 0.06);
  check('closing time consistent: R·t* = depth', s0.dClose, ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: s0.tClose, T: 80, rate: 2 }).depth, 1e-6);
  const late = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: 480, T: 80, rate: 2 });
  console.log('info  after self-termination the {111} walls keep receding: depth at 8 h', late.depth.toFixed(1), 'µm'); }
{ const s = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: 20, T: 80, rate: 2 }); check('bottom width = W′ − √2 d', 2 * s.bottom, 2 * s.top - Math.SQRT2 * s.depth, 1e-9); check('KOH 80 °C depth after 20 min (µm)', s.depth, 22, 1e-9); }
check('KOH rate 60 °C / 80 °C (Ea 0.59 eV)', ET.siRate('koh', 60, 0) / ET.siRate('koh', 80, 0), Math.exp(-0.59 / 8.617333e-5 * (1 / 333.15 - 1 / 353.15)), 1e-9);
console.log('info  tour: KOH 80→60 °C slow-down', (ET.siRate('koh', 80, 0) / ET.siRate('koh', 60, 0)).toFixed(2), '×');
{ const s = ET.etchState({ etch: 'koh', mask: 'sio2', tm: 500, W: 100, t: 90, T: 80, rate: 2 }); check('SiO2 500 nm in KOH lasts 500/7.7 min', s.tFail, 500 / 7.7, 1e-9); }
{ const s = ET.etchState({ etch: 'iso', mask: 'sio2', tm: 500, W: 100, t: 60, T: 25, rate: 2 }); check('isotropic: undercut = depth', s.undercut, s.depth, 1e-12); }
{ const s = ET.etchState({ etch: 'iso', mask: 'sio2', tm: 1000, W: 100, t: 60, T: 25, rate: 2 }); n++; const ok = s.tFail > 60; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  tour “Isotropic etching”: 1 µm SiO2 mask survives 60 min (lasts ${s.tFail.toFixed(0)} min)`); }
{ const s = ET.etchState({ etch: 'koh', mask: 'sio2', tm: 500, W: 100, t: 90, T: 80, rate: 2 }); n++; const ok = s.tFail < 90; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  tour “Mask selectivity”: 500 nm SiO2 fails before 90 min`); }
{ const s = ET.etchState({ etch: 'drie', mask: 'si3n4', tm: 2000, W: 50, t: 480, T: 20, rate: 15 });
  check('DRIE stops at the wafer back side (525 µm)', s.depth, 525, 1e-12); n++; const ok = s.through && Math.abs(s.tThrough - 35) < 1e-9; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  DRIE 15 µm/min etches through 525 µm after 35 min`); }
{ const s = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 1000, t: 480, T: 95, rate: 2 });
  n++; const ok = s.through && s.depth === 525 && !s.closed && 2 * s.bottom > 0; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  KOH 95 °C, 1 mm window, 8 h: etched through, opening at the back ${(2 * s.bottom).toFixed(0)} µm`); }
{ const s = ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: 480, T: 95, rate: 2 });
  n++; const ok = !s.through && s.depth < 525; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  KOH 100 µm window self-terminates, never through`); }
{ // a V-groove that closes just below the wafer thickness breaks through later, by the slow recession of its {111} walls
  const o = { etch: 'koh', mask: 'si3n4', tm: 100, W: 700, T: 95, rate: 2 }, s = ET.etchState({ ...o, t: 480 }), R111 = s.R / ET.ETCH.koh.ratio111;
  check('KOH 95 °C, 700 µm window: the groove closes at 517 µm, below the wafer thickness', s.dClose, 517.4, 1e-3);
  check('… closes after 213 min', s.tClose, 213.5, 1e-3);
  check('… and breaks through after 286 min, not after 525 µm / R = 217 min', s.tThrough, 286.1, 1e-3);
  check('break-through time solves (W/2 + R111·t/sin θ)·tan θ = 525 µm', (350 + R111 * s.tThrough / Math.sin(ET.ANGLE)) * Math.tan(ET.ANGLE), 525, 1e-12);
  n++; const ok = !ET.etchState({ ...o, t: s.tThrough - 1 }).through && ET.etchState({ ...o, t: s.tThrough + 1 }).through && ET.etchState({ ...o, t: s.tThrough - 1 }).closed; if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  the flag "through" switches at the break-through time; before it the groove is closed`);
  const w = ET.etchState({ ...o, W: 1000, T: 80, t: 480 }); check('wide window (floor arrives first): break-through after 525 µm / R', w.tThrough, 525 / w.R, 1e-12);
  const c = ET.etchState({ ...o, W: 742, T: 85, t: 480 }), d = ET.etchState({ ...o, W: 743, T: 85, t: 480 });
  check('break-through time is continuous where the groove closes exactly at the back side', d.tThrough, c.tThrough, 0.02); }
{ const s = ET.etchState({ etch: 'tmah', mask: 'sio2', tm: 100, W: 100, t: 90, T: 80, rate: 2 }), sel = s.R * 1000 / s.mr;
  n++; const ok = sel > 2000 && sel < 9000 && Math.abs(s.maskLeft - 91) < 0.5; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  tour “TMAH”: SiO₂ etches several thousand times slower than Si (${sel.toFixed(0)}:1), 100 nm of oxide keeps ${s.maskLeft.toFixed(1)} nm after 90 min`); }
{ const s = ET.etchState({ etch: 'koh', mask: 'sio2', tm: 800, W: 100, t: 90, T: 80, rate: 2 }); check('tour “Mask selectivity”: 800 nm of oxide keeps 107 nm after 90 min of KOH', s.maskLeft, 107, 1e-9); }
check('page task: 360 µm at 1.1 µm/min (h)', 360 / ET.siRate('koh', 80, 0) / 60, 5.45, 0.01);
check('page task: oxide for 5.45 h (µm)', 360 / ET.siRate('koh', 80, 0) * 7.7 / 1000, 2.52, 0.01);
// second, numerical check of this lesson (2026-12-24): constants against the tables that were opened again, the etch front
// marched in time steps, and the numbers that the tour and the exercises state
{ const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const st = o => ET.etchState({ etch: 'koh', mask: 'si3n4', tm: 100, W: 100, t: 30, T: 80, rate: 2, ...o });
  check('KOH 30 %, 80 °C: Si(100) 1100 nm/min (Williams et al. 2003, Table II, read as a scan)', ET.ETCH.koh.R100 * 1000, 1100, 1e-12);
  check('… wet thermal oxide 7.7 nm/min (Table III)', ET.ETCH.koh.mask.sio2.r, 7.7, 1e-12);
  yes('… stoichiometric LPCVD nitride 0 (Table IV), resist gone at once (S1822: > 17 900 nm/min, Table VII)', ET.ETCH.koh.mask.si3n4.r === 0 && ET.ETCH.koh.mask.resist === null);
  check('Si iso etch: Si(100) 150 nm/min (Table II)', ET.ETCH.iso.R100 * 1000, 150, 1e-12); check('… wet thermal oxide 8.7 nm/min (Table III)', ET.ETCH.iso.mask.sio2.r, 8.7, 1e-12);
  yes('… no rate for stoichiometric nitride in that table (the model says "no data")', ET.ETCH.iso.mask.si3n4 === undefined);
  yes('Bosch DRIE: default Si rate within the 1500–2400 nm/min of Table II, oxide 24 nm/min (Table III), resist within 30–35 nm/min (Table VII)',
    ET.ETCH.drie.R100 >= 1.5 && ET.ETCH.drie.R100 <= 2.4 && ET.ETCH.drie.mask.sio2.r === 24 && ET.ETCH.drie.mask.resist.r >= 30 && ET.ETCH.drie.mask.resist.r <= 35);
  check('KOH: E_a of Si(100) 0.59 eV and of SiO₂ 0.84 eV (Seidel, as printed in Williams & Muller 1996, p. 259)', ET.ETCH.koh.Ea + ET.ETCH.koh.mask.sio2.Ea, 0.59 + 0.84, 1e-12);
  check('TMAH: oxide rate carried back to 90 °C vs Tabata 2001, Table 2 (0.23 nm/min at 22 wt %)', ET.maskRate('tmah', 'sio2', 90, 0), 0.23, 0.03);
  check('TMAH: Si(100) carried to 90 °C vs Tabata, Table 2 (1.0 µm/min at 22 wt %; 25 wt % is a little slower)', ET.siRate('tmah', 90, 0), 1.0, 0.1);
  check('page: Tabata’s two rates give a ratio of about 4300', 1000 / 0.23, 4300, 0.02);
  yes('TMAH: (100):(111) = 20 lies in Tabata’s 10–35 (Table 2: 1/0.033 = 30 at 90 °C, 22 wt %)', ET.ETCH.tmah.ratio111 >= 10 && ET.ETCH.tmah.ratio111 <= 35);
  { // independent method: the floor goes down at R, the two {111} walls go back at R/40 along their normal; marched in 0.001 min steps
    const R = 1.1, R111 = R / 40, th = Math.atan(Math.SQRT2), N = 90000, dt = 90 / N; let d = 0, tc = 0;
    for (let i = 1; i <= N; i++) { const wall = (50 + R111 * i * dt / Math.sin(th)) * Math.tan(th); if (!tc && d + R * dt >= wall) tc = i * dt; d = Math.min(d + R * dt, wall); }
    check('etch front marched in time steps: depth after 90 min (µm)', st({ t: 90 }).depth, d, 1e-5);
    check('… and the time at which the walls meet (min)', st({ t: 90 }).tClose, tc, 1e-4);
    check('tour “Self-termination” (ask): about 75 µm after 90 min', d, 75, 0.005); }
  check('tour “Self-termination” (ask): 33 µm after 30 min', st({}).depth, 33, 1e-9);
  check('tour “Isotropic etching” (ask): 9 µm deep after 60 min …', ET.etchState({ etch: 'iso', mask: 'sio2', tm: 1000, W: 100, t: 60, T: 25, rate: 2 }).depth, 9, 1e-9);
  check('… and undercut by the same 9 µm', ET.etchState({ etch: 'iso', mask: 'sio2', tm: 1000, W: 100, t: 60, T: 25, rate: 2 }).undercut, 9, 1e-9);
  check('tour “Temperature” (ask): about 3× slower at 60 °C', ET.siRate('koh', 80, 0) / ET.siRate('koh', 60, 0), 3, 0.08);
  { const d = o => ET.etchState({ etch: 'drie', mask: 'resist', tm: 2000, W: 20, T: 20, rate: 2, ...o });
    check('tour “Deep reactive ion etching” (task): 100 µm after 50 min at 2 µm/min', d({ t: 50 }).depth, 100, 1e-9);
    yes('… the goal (aspect ratio 5 ± 0.25) holds at the solution and not at the start (10 min)', Math.abs(d({ t: 50 }).depth / 20 - 5) <= 0.25 && Math.abs(d({ t: 10 }).depth / 20 - 5) > 0.25);
    check('… Si : resist about 60 : 1', 2000 / ET.maskRate('drie', 'resist', 20, 2), 60, 0.02);
    check('DRIE: the mask rates follow the rate slider (constant selectivity): resist at 6 µm/min (nm/min)', ET.maskRate('drie', 'resist', 20, 6), 99, 1e-9);
    check('… Si : thermal oxide about 80 : 1', 2000 / ET.maskRate('drie', 'sio2', 20, 2), 80, 0.05); }
  check('page task 1: the {111} walls recede by about 11 µm per side in 5.45 h', st({ W: 1000, t: 360 / 1.1 }).undercut, 11, 0.01);
  check('page task 3: 20 µm window, 40 min of KOH: 16 µm, not 80 µm (µm)', st({ W: 20, t: 40 }).depth, 16, 0.01);
  check('page task 3: the groove closes near 20/√2 = 14 µm (15 µm with the receding walls)', st({ W: 20, t: 40 }).dClose, 14.8, 0.01);
}

// ------------------------------------------------------------------ CVD (Grove model)
const CV = W('cvd');
section('CVD growth rate (Grove model) vs Grove 1967 figure (read by eye, ±8 %) and an illustrative parameter set (E_a 1.9 eV, h_G 2 cm/s, Y 1 %)');
{ const T = x => 1000 / x - 273.15, Y = 0.005;
  check('Grove 1967 fig.: h_G = 1 cm/s at 10³/T = 0.625 (µm/min)', CV.rate(T(0.625), 1, Y), 0.25, 0.08);
  check('Grove 1967 fig.: h_G = 5 cm/s at 0.625', CV.rate(T(0.625), 5, Y), 0.95, 0.08);
  check('Grove 1967 fig.: h_G = 10 cm/s at 0.625', CV.rate(T(0.625), 10, Y), 1.43, 0.08);
  check('Grove 1967 fig.: h_G = 1 cm/s at 0.70', CV.rate(T(0.70), 1, Y), 0.20, 0.08);
  check('Grove 1967 fig.: h_G → ∞ at 0.70', CV.rate(T(0.70), Infinity, Y), 0.61, 0.08);
  check('Grove 1967 fig.: h_G = 1 cm/s at 0.765', CV.rate(T(0.765), 1, Y), 0.11, 0.1); }
{ const a = CV.growth({ T: 1250, hG: 2, Y: 0.01 }), b = CV.growth({ T: 850, hG: 2, Y: 0.01 });
  check('illustrative set: combined rate at 1250 °C (µm/min)', a.V, 0.83, 0.05);
  check('illustrative set: transport limit at 1250 °C', a.Vtrans, 1.16, 0.05);
  check('illustrative set: reaction limit at 1250 °C', a.Vreact, 3.0, 0.05);
  check('illustrative set: rate at 850 °C', b.V, 0.023, 0.08);
  check('illustrative set: transport limit at 850 °C', b.Vtrans, 1.57, 0.05);
  check('illustrative set: limits cross near 1150 °C', CV.Tstar(2), 1150, 0.01); }
{ const g = CV.growth({ T: 1100, hG: 5, Y: 0.005 });
  check('steady state F₁ = F₂: h_G(C_G − C_S) = k_S·C_S', 5 * (g.CG - g.CS), g.ks * g.CS, 1e-12);
  check('series law 1/V = (1/k_S + 1/h_G)·N₁/(C_G) (µm/min)', g.V, 1 / (1 / g.ks + 1 / 5) * g.CG / CV.N1 * CV.UM_PER_MIN, 1e-12);
  const s = CV.growth({ T: CV.Tstar(5), hG: 5, Y: 0.005 });
  check('at T* the rate is half of either limit', s.V, s.Vreact / 2, 1e-9);
  check('page task 1: T* for h_G = 5 cm/s (°C)', CV.Tstar(5), 1247, 1e-3);
  check('page task 2: rate at 1100 °C, h_G 5, Y 0.5 % (µm/min)', g.V, 0.28, 0.01);
  check('page task 2: k_S at 1100 °C (cm/s)', g.ks, 1.06, 0.01);
  check('page task 2: 10 µm takes (min)', 10 / g.V, 36, 0.02);
  const d = Math.log(CV.rate(901, Infinity, 0.005) / CV.rate(899, Infinity, 0.005)) / 2;
  check('page task 3: d ln V/dT at 900 °C, reaction limit (1/K)', d, 0.0152, 0.01);
  check('page task 4: gain when h_G grows √2× at 1320 °C, h_G 2', CV.rate(1320, 2 * Math.SQRT2, 0.01) / CV.rate(1320, 2, 0.01), 1.32, 0.01);
  check('tour: Y doubles → rate doubles', CV.rate(1250, 10, 0.01) / CV.rate(1250, 10, 0.005), 2, 1e-12);
  check('tour step 3: k_S/h_G at 1320 °C, h_G 2', CV.growth({ T: 1320, hG: 2, Y: 0.01 }).ratio, 4.88, 0.01); }
// second, numerical check (2026-12-24): the steady state found numerically, and the numbers of the tour
{ const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  { // independent method: bisection on the surface concentration until the two fluxes are equal
    const T = 1250, hG = 10, Y = 0.005, k = CV.ks(T), CG = CV.CT(T) * Y; let a = 0, b = CG;
    for (let i = 0; i < 200; i++) { const c = (a + b) / 2; if (hG * (CG - c) > k * c) a = c; else b = c; }
    check('steady state by bisection on C_S (F₁ = F₂): same rate as the closed form (µm/min)', k * (a + b) / 2 / CV.N1 * CV.UM_PER_MIN, CV.rate(T, hG, Y), 1e-9); }
  check('units: C_T at 1100 °C and 1 atm = 5.35 × 10¹⁸ cm⁻³ (p/kT in m⁻³, × 10⁻⁶)', CV.CT(1100), 5.345e18, 1e-3);
  check('units: 1 cm/s of film = 6 × 10⁵ µm/min', CV.UM_PER_MIN, 6e5, 1e-12);
  check('N₁ = 5 × 10²² cm⁻³ against 8 atoms per cubic cell of 0.5431 nm', CV.N1, 8 / (5.431e-8) ** 3, 2e-3);
  check('tour step 2: k_S ≈ h_G at 1150 °C for h_G = 2 cm/s (ratio)', CV.growth({ T: 1150, hG: 2, Y: 0.01 }).ratio, 1, 0.08);
  yes('tour step 2 (task): k_S below a quarter of h_G at the solution (900 °C), not at the start (1150 °C)', CV.growth({ T: 900, hG: 2, Y: 0.01 }).ratio < 0.25 && CV.growth({ T: 1150, hG: 2, Y: 0.01 }).ratio > 0.25);
  check('tour step 3 (ask): k_S grows about 140× between 900 and 1320 °C', CV.ks(1320) / CV.ks(900), 140, 0.02);
  check('tour step 3 (ask): the rate grows only about 18× (h_G 2, Y 1 %)', CV.rate(1320, 2, 0.01) / CV.rate(900, 2, 0.01), 18, 0.03);
  { const g = CV.growth({ T: 1155, hG: 2, Y: 0.01 }); check('tour step 4: at 1155 °C the rate is half of the transport limit', g.V / g.Vtrans, 0.5, 0.01); }
  check('tour step 5 (task): about 0.42 µm/min at 1250 °C, h_G 2, Y 0.5 %', CV.rate(1250, 2, 0.005), 0.42, 0.01);
  check('tour step 5 (task): the solution h_G = 6 cm/s gives 0.8 µm/min (goal ± 0.06)', CV.rate(1250, 6, 0.005), 0.8, 0, 0.06);
  check('tour step 6 (ask): about 1 µm/min at h_G = 10 cm/s, 1250 °C, Y 0.5 %', CV.rate(1250, 10, 0.005), 1, 0.02);
  check('limitation: the transport limit of the model falls with T as 1/T (C_T only)', CV.growth({ T: 1330, hG: 5, Y: 0.005 }).Vtrans / CV.growth({ T: 820, hG: 5, Y: 0.005 }).Vtrans, 1093.15 / 1603.15, 1e-9);
}

// ------------------------------------------------------------------ spin coating
const SP = W('spincoating');
section('Spin coating (empirical spin curve t = k·p²/√w, t in Å)');
check('typical values: k 90, 20 %, 4000 rpm → 1.8 µm (within the quoted 1–2 µm)', SP.thickness(4000, 20, 90), 1.8, 1e-12);
check('20 % at 3000 rpm (µm)', SP.thickness(3000, 20, 90), 2.078, 1e-3);
check('20 % at 6000 rpm (µm)', SP.thickness(6000, 20, 90), 1.470, 1e-3);
// standard spin speeds "of approx. 2000 - 4000 rpm" (MicroChemicals, "Spin-coating", p. 6); AZ 1518: 1.8 µm at 4000 rpm (p. 2)
check('standard speed range, lower end (rpm)', SP.STD_RPM[0], 2000, 0); check('standard speed range, upper end (rpm)', SP.STD_RPM[1], 4000, 0);
check('source text: k = 80, 20 % at 4000 rpm (µm)', SP.thickness(4000, 20, 80), 1.6, 1e-9);
check('source text: k = 100, 20 % at 2000 rpm (µm)', SP.thickness(2000, 20, 100), 2.83, 2e-3);
check('tour “Choosing resist and speed”: 18 % at 3800 rpm gives 1.5 µm (µm)', SP.thickness(3800, 18, 90), 1.5, 0, 0.08);
check('tour “Choosing resist and speed”: the 30 % resist at 8000 rpm (µm)', SP.thickness(8000, 30, 90), 2.86, 2e-3);
check('page task 1: solids for 2.5 µm at 4000 rpm (%)', Math.sqrt(25000 * 2 / 90), 23.6, 2e-3);
check('double speed → 1/√2', SP.thickness(8000, 20) / SP.thickness(4000, 20), Math.SQRT1_2, 1e-12);
check('30 % vs 20 % solids → 2.25×', SP.thickness(4000, 30) / SP.thickness(4000, 20), 2.25, 1e-12);
check('speedFor inverts thickness', SP.thickness(SP.speedFor(1.5, 20, 90), 20, 90), 1.5, 1e-12);
check('page task 1: 2.5 µm with 25 %, k 90 (rpm)', SP.speedFor(2.5, 25, 90), 5063, 1e-3);
check('page task 2: 1.2 µm with 20 % needs (rpm)', SP.speedFor(1.2, 20, 90), 9000, 1e-9);
check('page task 2: solids for 1.2 µm at 4000 rpm (%)', 20 * Math.sqrt(1.2 / 1.8), 16.33, 1e-3);
check('page task 3: edge bead ≈ film thickness (µm)', SP.state({ rpm: 4000, p: 20, k: 90 }).bead, 1.8, 1e-12);
{ const bmin = (s, d) => LI.proximityLimit(0.365, s, d);           // same formula as the lithography lesson
  check('page task 3: b_min hard contact, i-line, 1.8 µm resist (µm)', bmin(0, 1.8), 0.86, 0.005);
  check('page task 3: b_min on a 1.8 µm edge bead (µm)', bmin(1.8, 1.8), 1.49, 0.005); }
check('tour: soft bake 1.8 µm → 1.35 µm', SP.state({ rpm: 4000, p: 20, k: 90 }).tBaked, 1.35, 1e-12);
{ // the animated recipe: phase times, ramps, speed profile, time-lapse mapping, warnings
  const D = { rpm: 4000, spinTime: 60, spreadRpm: 500, spreadTime: 8, accel: 2000, ebr: true, ebrRpm: 500, ebrTime: 5, dryRpm: 2000, dryTime: 15 };
  const R = SP.recipe(D), T = R.T;
  check('recipe: coating spin lasts spinTime', T.spin1 - T.spin0, 60, 1e-12);
  check('recipe: ramp 500 → 4000 rpm at 2000 rpm/s takes 1.75 s', T.spin0 - T.spread1, 1.75, 1e-12);
  check('recipe: speed in the middle of the spin', R.rpmAt((T.spin0 + T.spin1) / 2), 4000, 1e-12);
  check('recipe: speed during the rinse (edge bead removal “at about 500 rpm”, MicroChemicals p. 3)', R.rpmAt((T.ebrOn + T.ebrOff) / 2), 500, 1e-12);
  check('recipe: edge bead removal is shown about 3× faster', R.lapseAt((T.ebrOn + T.ebrOff) / 2), 3.2, 1e-9);
  check('recipe: speed during the spin dry', R.rpmAt((T.dry0 + T.dry1) / 2), 2000, 1e-12);
  check('recipe: spin dry lasts dryTime', T.dry1 - T.dry0, 15, 1e-12);
  let e = 0; for (let i = 0; i <= 400; i++) { const tp = T.end * i / 400; e = Math.max(e, Math.abs(R.procAt(R.dispAt(tp)) - tp)); }
  check('recipe: display ↔ process time mapping is consistent (max error, s)', e, 0, 0, 1e-9);
  check('recipe: the 60 s spin is shown 8× faster', R.lapseAt((T.spin0 + T.spin1) / 2), 8, 1e-12);
  const N = SP.recipe({ ...D, spreadRpm: 0, ebr: false });
  check('recipe without spread: spin-up starts right after dispensing', N.T.spin0 - N.T.disp, 2, 1e-12);
  check('recipe without EBR: no rinse phase', N.T.dry1 - N.T.spin1, 0, 0, 1e-12);
  n++; const okW = !R.warn && SP.recipe({ ...D, rpm: 1500 }).warn; if (!okW) fails++;
  console.log(`${okW ? 'ok  ' : 'FAIL'}  recipe: warning only when the spin-dry or rinse speed is not below the coating speed`);
  const Sp = SP.recipe({ ...D, rpm: 1000, spreadRpm: 1500 });
  n++; const okS = !R.warnSpread && Sp.warnSpread && !SP.recipe({ ...D, rpm: 1000, spreadRpm: 1000 }).warnSpread && !SP.recipe({ ...D, rpm: 1000, spreadRpm: 0 }).warnSpread; if (!okS) fails++;
  console.log(`${okS ? 'ok  ' : 'FAIL'}  recipe: a spread speed above the coating speed is flagged (and only that)`);
  check('recipe: with spread 1500 rpm and coating 1000 rpm the chuck slows down after the spread', Sp.rpmAt(Sp.T.spread1 - 0.01) - Sp.rpmAt(Sp.T.spin0 + 0.01), 500, 1e-9); }
{ // second numerical check (2026-12-24): the Emslie–Bonner–Peck shape quoted on the page, h = h₀/√(1 + t/τ) with
  // τ = 3η/(4ρω²h₀²), against a Runge–Kutta solution of dh/dt = −2ρω²h³/(3η) (SI units; 30 mPa·s, 1000 kg/m³, 50 µm)
  const rho = 1000, eta = 0.03, h0 = 50e-6, run = rpm => { const om = rpm * 2 * Math.PI / 60, K = 2 * rho * om * om / (3 * eta), f = h => -K * h * h * h; let h = h0; const dt = 1e-4;
    for (let i = 0; i < 300000; i++) { const k1 = f(h), k2 = f(h + dt * k1 / 2), k3 = f(h + dt * k2 / 2), k4 = f(h + dt * k3); h += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6; }
    const tau = 3 * eta / (4 * rho * om * om * h0 * h0); return { h, closed: h0 / Math.sqrt(1 + 30 / tau), tau }; };
  const a = run(2000), b = run(4000);
  check('liquid film after 30 s at 2000 rpm: closed form vs Runge–Kutta (m)', a.closed, a.h, 1e-6); check('same at 4000 rpm (m)', b.closed, b.h, 1e-6);
  check('τ ∝ 1/ω²: four times shorter at twice the speed', a.tau / b.tau, 4, 1e-12);
  check('long after τ a liquid film (no evaporation) would thin as 1/ω: half at twice the speed', b.h / a.h, 0.5, 5e-3);
  check('page: the spin dry of the default recipe is shown 4× faster', SP.recipe({ rpm: 4000, spinTime: 60, spreadRpm: 500, spreadTime: 8, accel: 2000, ebr: true, ebrRpm: 500, ebrTime: 5, dryRpm: 2000, dryTime: 15 }).lapseAt(90), 4, 1e-9);
  check('soft-bake band of the page: 10–35 % solvent down to about 4 % thins the film by 6 % (thin) to 32 % (thick), mass balance', 1 - 0.65 / 0.96, 0.32, 0.02); }

// ------------------------------------------------------------------ dry etching
const DE = W('dryetch');
section('Dry etching (geometric etch front, laser-interferometric end point)');
{ const o = { hf: 1000, Rv: 100, Rl: 15, W: 2000, t: 12, Ssi: 15, Sr: 4, hr: 1500 };
  const s = DE.state(o);
  check('end point t_c = h_f/R_v (min)', s.tc, 10, 1e-12);
  check('undercut U = R_l·t (nm)', s.U, 180, 1e-12);
  check('bias B = d_f − d_m = 2U (nm)', s.cd - o.W, 2 * s.U, 1e-12);
  check('anisotropy A = 1 − R_l/R_v', s.A, 0.85, 1e-12);
  check('Si recess = R_v/S · overetch time (nm)', s.recess, 100 / 15 * 2, 1e-12);
  check('resist left = h_r − R_v t/S_r (nm)', s.resist, 1500 - 1200 / 4, 1e-12);
  const iso = DE.state({ ...o, Rl: 100, t: 10 });
  check('complete isotropic etch at the end point: B = 2h_f (nm)', iso.B, 2000, 1e-12);
  check('complete isotropic etch: A = 0', iso.A, 0, 0, 1e-12);
  const an = DE.state({ ...o, Rl: 0, t: 10 });
  check('complete anisotropic etch: B = 0', an.B, 0, 0, 1e-12);
  check('anisotropic etch: vertical wall (edge at top = edge at bottom)', an.edge(0), an.edge(999), 1e-12);
  check('isotropic etch: rounded wall – at the film bottom the edge is back at the mask edge', iso.edge(1000), o.W / 2, 1e-9);
  // partly anisotropic: a wall point at depth y is etched sideways only for t − y/R_v (Huygens envelope)
  { const pa = DE.state({ ...o, Rv: 100, Rl: 30, t: 10 }), a = 0.3;
    check('tapered wall: undercut at 600 nm depth = (D − y)·a/√(1 − a²) (nm)', pa.edge(600) - o.W / 2, 400 * a / Math.sqrt(1 - a * a), 1e-12);
    check('tapered wall: continuous where the circle meets the taper (y = a·r)', pa.edge(90 - 1e-7), pa.edge(90 + 1e-7), 1e-6);
    check('tapered wall: full undercut R_l·t only at the top (nm)', pa.edge(0) - o.W / 2, 300, 1e-12);
    check('tapered wall: reaches the mask edge at the floor', pa.edge(1000), o.W / 2, 1e-9); }
  check('bare Si reflectance at 632.8 nm (Green 2008: n = 3.88, k = 0.016)', DE.reflectance(0), ((3.877 - 1) ** 2 + 0.0163 ** 2) / ((3.877 + 1) ** 2 + 0.0163 ** 2), 1e-3);
  check('one fringe per λ/2n: R(d + λ/2n) = R(d)', DE.reflectance(400 + s.period), DE.reflectance(400), 1e-9);
  check('fringe period for SiO₂ at 632.8 nm (nm)', s.period, 217.2, 1e-3);
  check('page task 1: bias (nm)', DE.state({ hf: 500, Rv: 50, Rl: 5, W: 1000, t: 12, Ssi: 20, Sr: 3, hr: 1000 }).B, 120, 1e-12);
  check('page task 1: Si recess (nm)', DE.state({ hf: 500, Rv: 50, Rl: 5, W: 1000, t: 12, Ssi: 20, Sr: 3, hr: 1000 }).recess, 5, 1e-12);
  check('page task 2: fringes in 800 nm', DE.state({ ...o, hf: 800 }).fringes, 3.68, 0.01);
  check('a lateral rate above the vertical one is taken as R_v (the slider is held there)', DE.state({ ...o, Rl: 300 }).U, DE.state({ ...o, Rl: 100 }).U, 1e-12);
  check('end point beyond the 40 min time slider: h_f 2000, R_v 20 (min)', DE.state({ ...o, hf: 2000, Rv: 20, Rl: 15 }).tc, 100, 1e-12);
  check('the recess is etched in the mask opening only: floor of the film wider than d_m when undercut (nm)', 2 * DE.state({ ...o, Rl: 60, t: 16 }).floorHalf - o.W, 900, 0.01);
  // second, numerical check (2026-12-24): the wall by brute force, the signal minimum in closed form, tour numbers
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    { // independent method: the wall is the envelope of circles of radius R_l·(t − y₁/R_v) centred on the mask-edge line at every depth y₁
      const pa = DE.state({ ...o, Rl: 30, t: 10 }); let worst = 0;
      for (const y of [0, 40, 90, 200, 500, 800, 1000]) { let x = 0;
        for (let i = 0; i <= 20000; i++) { const y1 = 1000 * i / 20000, rad = 30 * (10 - y1 / 100), dy = y - y1; if (Math.abs(dy) <= rad) x = Math.max(x, Math.sqrt(rad * rad - dy * dy)); }
        worst = Math.max(worst, Math.abs(x - (pa.edge(y) - o.W / 2))); }
      check('wall vs the envelope of 20 001 circles drawn one by one: largest difference (nm)', worst, 0, 0, 0.05); }
    { const n1 = OX.nSiO2(DE.HENE), [n2, k2] = OX.nkSi(DE.HENE), q = n1 * n1;
      check('signal minimum with a quarter wave of oxide left: |(N − n₁²)/(N + n₁²)|²', DE.reflectance(DE.HENE / (4 * n1)), ((n2 - q) ** 2 + k2 * k2) / ((n2 + q) ** 2 + k2 * k2), 1e-9);
      check('the signal never rises above bare Si by more than 10⁻⁴ (k of Si is small) and stays inside the plotted range 0–0.45', Math.max(...Array.from({ length: 2001 }, (_, i) => DE.reflectance(i))), DE.reflectance(0), 0, 1e-4);
      // Green 2008 as read on refractiveindex.info on 2026-12-24: 630 nm 3.879 + 0.016444i, 640 nm 3.861 + 0.015432i
      check('Si at 632.8 nm: n from the 50 nm table vs Green’s rows at 630 and 640 nm', n2, 3.879 + 0.28 * (3.861 - 3.879), 1e-3);
      check('… and k', k2, 0.016444 + 0.28 * (0.015432 - 0.016444), 0.01); }
    yes('tour “Chemical component” (task): bias 600 nm at the solution R_l = 30 nm/min, t = 10 min; goal ± 40 nm not met at the start', Math.abs(DE.state({ ...o, Rl: 30, t: 10 }).B - 600) <= 40 && Math.abs(DE.state({ ...o, Rl: 0, t: 10 }).B - 600) > 40);
    check('tour “Isotropic limit” (ask): opening twice as wide as the 2 µm mask opening', (o.W + DE.state({ ...o, Rl: 100, t: 10 }).B) / o.W, 2, 1e-12);
    yes('tour “End point” (task): the solution 10.2 min lies between t_c and t_c + 0.5 min', 10.2 >= s.tc && 10.2 <= s.tc + 0.5);
    check('tour “End point”: 4.6 fringes in 1 µm of oxide', s.fringes, 4.6, 0.01); check('… one every 2.2 min at 100 nm/min', s.periodT, 2.17, 0.01);
    { const ov = DE.state({ ...o, t: 13 });
      check('tour “Overetch” (ask): 13 min is 30 % overetch', ov.overPct, 30, 1e-9); check('… Si recess 20 nm', ov.recess, 20, 1e-9); check('… bias 390 nm, up from 300 nm at the end point', ov.B, 390, 1e-12); }
    yes('tour “Mask selectivity” (task): 600 nm of resist at 1.5 : 1 is gone after 13 min, the solution 1000 nm survives', DE.state({ ...o, Sr: 1.5, hr: 600, t: 13 }).maskGone && !DE.state({ ...o, Sr: 1.5, hr: 1000, t: 13 }).maskGone);
    check('… with 133 nm to spare', DE.state({ ...o, Sr: 1.5, hr: 1000, t: 13 }).resist, 133.3, 1e-3); }
}

// ------------------------------------------------------------------ ion implantation
section('Ion implantation (Gaussian, SRIM-2013 ranges)');
{ const IM = W('implant');
  { // figure rule: under a thin mask the peak in the Si lies at (R_p,mask − d)·R_p,Si/R_p,mask, never deeper than in the window
    const r = IM.range('B', 'Si', 30), rm = IM.range('B', 'resist', 30), d = 50, under = x => IM.gauss(d + x * rm.Rp / r.Rp, 1e15, rm.Rp, rm.dRp);
    let best = 0; for (let x = 0; x <= 600; x += 0.5) if (under(x) > under(best)) best = x;
    check('B 30 keV under 50 nm of resist: peak depth in Si (nm)', best, (rm.Rp - d) * r.Rp / rm.Rp, 0.01);
    n++; const ok = best <= r.Rp; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  under the mask the peak (${best.toFixed(0)} nm) is not deeper than in the open window (${r.Rp.toFixed(0)} nm)`);
    check('concentration continuous at the mask/Si interface', under(0), IM.mask(1e15, rm, d, 1e15).atInterface, 1e-12); }
  check('erfc(1)', IM.erfc(1), 0.1572992070, 1e-6); check('erfc(0.5)', IM.erfc(0.5), 0.4795001222, 1e-6);
  // dose transmitted through Rp + m·ΔRp of mask: ½ erfc(m/√2)
  [[2, 2.275e-2], [3, 1.350e-3], [4, 3.167e-5], [5, 2.867e-7]].forEach(([m, T]) => check(`transmitted fraction at Rp + ${m}ΔRp`, IM.mask(1, { Rp: 100, dRp: 10 }, 100 + 10 * m, 1).pass, T, 2e-3));
  // area under the Gaussian = dose (deep implant, no truncation at the surface)
  { let s = 0; const dx = 0.05; for (let x = 0; x < 2000; x += dx) s += IM.gauss(x + dx / 2, 1e15, 500, 60) * dx * 1e-7; check('∫N dx = Q', s, 1e15, 1e-6); }
  check('peak = 0.3989 Q/ΔRp', IM.peak(1e15, 50) * 50e-7 / 1e15, 0.398942, 1e-5);
  // table points are reproduced, interpolation agrees with an independent graph read-off (P 30 keV in Si ≈ 43 / 18.6 nm)
  check('B 100 keV in Si: Rp (nm)', IM.range('B', 'Si', 100).Rp, 318.0, 1e-9); check('B 100 keV in Si: ΔRp (nm)', IM.range('B', 'Si', 100).dRp, 88.6, 1e-9);
  check('As 100 keV in Si: Rp (nm)', IM.range('As', 'Si', 100).Rp, 69.2, 1e-9);
  check('P 30 keV in Si, interpolated Rp vs graph (nm)', IM.range('P', 'Si', 30).Rp, 43, 0.04); check('P 30 keV in Si, interpolated ΔRp vs graph (nm)', IM.range('P', 'Si', 30).dRp, 18.6, 0.04);
  // resist ≈ 1.8 × Si, SiO2 ≈ Si (100 keV) – the rules of thumb quoted on the page
  check('Rp resist / Rp Si, B 100 keV', IM.range('B', 'resist', 100).Rp / IM.range('B', 'Si', 100).Rp, 1.79, 0.01);
  check('P in SiO2 at 20 keV: range re-read from the graph (nm)', IM.range('P', 'sio2', 20).Rp, 27.5, 1e-9); check('P in SiO2: ΔRp/Rp about 0.4 at 10 and 20 keV', IM.range('P', 'sio2', 10).dRp / IM.range('P', 'sio2', 10).Rp, 0.4, 0.03);
  check('Rp SiO2 / Rp Si, P 100 keV', IM.range('P', 'sio2', 100).Rp / IM.range('P', 'Si', 100).Rp, 0.99, 0.01);
  // page exercises
  { const r = IM.range('B', 'Si', 50); check('page task 1: peak (cm⁻³)', IM.peak(1e15, r.dRp), 6.21e19, 0.003); check('page task 1: x_j (nm)', IM.junctions(1e15, r.Rp, r.dRp, 1e16)[1], 443, 0.002); }
  { const rm = IM.range('P', 'resist', 100); check('page task 2: resist needed (nm)', IM.mask(1e15, rm, 500, 1e16).need, 449, 0.002); check('page task 2: rule Rp + 5ΔRp (nm)', rm.Rp + 5 * rm.dRp, 486, 1e-9); }
  { const m = IM.mask(3.39e12, IM.range('B', 'resist', 130), 143, 1e14); n++; const ok = !m.ok && m.inSi > 1e17; if (!ok) fails++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  too-thin mask (ions overshoot it) is reported as insufficient: inSi ${m.inSi.toExponential(2)}, ok = ${m.ok}`); }
  check('page task 3: beam time (s)', IM.beamTime(5e15, Math.PI * 100, 0.01), 25.2, 0.002);
  { const r = IM.range('B', 'Si', 100); const j = IM.junctions(1e13, r.Rp, r.dRp, 1e17); check('buried layer: shallow junction (nm)', j[0], 164.3, 0.002); check('buried layer: deep junction (nm)', j[1], 471.7, 0.002); }
}

// ------------------------------------------------------------------ PVD
section('PVD (cosine law, mean free path, shadowing)');
{ const PV = W('pvd');
  check('point source, r = h: [1+1]^(−3/2)', PV.thickness(10, 10, 0), 2 ** -1.5, 1e-12);
  check('cosine source, r = h: [1+1]^(−2)', PV.thickness(10, 10, 1), 0.25, 1e-12);
  check('distanceFor inverts thickness', PV.thickness(7.5, PV.distanceFor(7.5, 1, 0.95), 1), 0.95, 1e-12);
  // a cosine source deposits ∝ cos φ cos θ /(π L²); numerical integral over a disc of radius R vs the closed form R²/(R²+h²)
  { const R = 5, h = 20; let num = 0; const N = 4000; for (let i = 0; i < N; i++) { const r = (i + 0.5) / N * R, L2 = r * r + h * h; num += (h * h / L2) / (Math.PI * L2) * 2 * Math.PI * r * R / N; }
    check('cosine source: fraction collected = R²/(R²+h²)', num, R * R / (R * R + h * h), 1e-4); }
  check('λ(air, 0.1 Pa, 22 °C) vs O’Hanlon Table 2.1 (6.6 cm)', PV.meanFreePath(0.1, PV.GAS.air.d, 295.15), 6.6, 0.02);
  check('page task 1: distance for ±5 %, 150 mm (cm)', PV.distanceFor(7.5, 1, 0.95), 46.5, 0.002);
  check('page task 2: collision-free over 40 cm at 1e-3 Pa', PV.unscattered(40, PV.meanFreePath(1e-3, PV.GAS.air.d, 295.15)), 0.94, 0.005);
  check('page task 2: λ(Ar, 0.5 Pa) (cm)', PV.meanFreePath(0.5, PV.GAS.Ar.d, 295.15), 1.36, 0.01);
  check('page task 3: angle (deg)', PV.incidence(10, 50), 11.31, 0.001); check('page task 3: shadow (µm)', PV.shadow(1.5, 10, 50), 0.3, 1e-12);
  // second, numerical check (2026-12-24): mass balance over the whole plane, and the numbers of the tour
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    // a cosⁿ source that emits the mass M puts t₀ = (n+1)·M/(2π h²) at the centre; with t/t₀ = [1+(r/h)²]^(−(n+3)/2) the deposit
    // on an infinite plane must add up to M again: ∫ (t/t₀)·2r dr/h² = 2/(n+1). Integrated in the angle φ, r = h·tan φ.
    for (const nn of [0, 1, 3]) { let sum = 0; const N = 20000;
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * Math.PI / 2, r = Math.tan(u); sum += PV.thickness(r, 1, nn) * 2 * r / Math.cos(u) ** 2 * (Math.PI / 2 / N); }
      check(`mass balance, cosⁿ source with n = ${nn}: ∫ (t/t₀)·2r dr/h² = 2/(n+1)`, sum, 2 / (nn + 1), 1e-6); }
    check('units: k_B·T/(√2·π·d²·p) in m, × 100 → cm: air at 1 Pa and 22 °C (cm)', PV.meanFreePath(1, 3.74e-10, 295.15), 1.380649e-23 * 295.15 / (Math.SQRT2 * Math.PI * 3.74e-10 ** 2) * 100, 1e-12);
    check('page: λ ≈ 0.66 cm·Pa / p for air', PV.meanFreePath(1, PV.GAS.air.d), 0.66, 0.01);
    check('page: 100 mTorr is about 13 Pa', 0.1 * 101325 / 760, 13, 0.03); check('… and 4 mTorr about 0.5 Pa', 0.004 * 101325 / 760, 0.5, 0.07);
    check('tour “Thinner towards the edge” (ask): edge of a 100 mm wafer at 40 cm gets 97 %', PV.thickness(5, 40, 1), 0.97, 0.002);
    check('… and 81 % at 15 cm', PV.thickness(5, 15, 1), 0.81, 0.002);
    check('tour “Point or surface source” (ask): the point source gives 85 % there – more uniform', PV.thickness(5, 15, 0), 0.85, 0.006);
    yes('tour “Distance buys uniformity” (task): edge ≥ 95 % at the solution h = 32 cm, not at 31 cm or at the start (15 cm)', PV.thickness(5, 32, 1) >= 0.95 && PV.thickness(5, 31, 1) < 0.95 && PV.thickness(5, 15, 1) < 0.95);
    check('tour “Pressure and mean free path” (ask): about 66 m at 10⁻⁴ Pa of air (cm)', PV.meanFreePath(1e-4, PV.GAS.air.d), 6600, 0.01);
    yes('… and much shorter than the 60 cm path in 0.5 Pa of argon', PV.meanFreePath(0.5, PV.GAS.Ar.d) < 60 / 3);
    yes('tour “Shadowing and lift-off” (task): 95 % collision-free over 40 cm at the solution 10⁻⁴ Pa of Ar, under 5 % of that at 0.5 Pa', PV.unscattered(40, PV.meanFreePath(1e-4, PV.GAS.Ar.d)) >= 0.95 && PV.unscattered(40, PV.meanFreePath(0.5, PV.GAS.Ar.d)) < 0.05);
    check('… shadow of a 2 µm step at the edge of the 100 mm wafer, 40 cm away (µm)', PV.shadow(2, 5, 40), 0.25, 1e-12); check('… at 7.1°', PV.incidence(5, 40), 7.1, 0.005); }
}

// ------------------------------------------------------------------ image reversal
section('Image reversal (Dill exposure, bake bookkeeping, flood exposure, Mack development)');
{ const IRV = W('imagereversal'), DVm = W('development'), LIm = W('lithography');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const hp = 3, d = 1.4, NX = 41, NZ = 32, xs = Array.from({ length: NX }, (_, i) => hp * i / (NX - 1));
  const I = LIm.aerialImage({ mode: 'proximity', lambda: 0.365, hp, xs, gap: 0, resist: d, collimation: 2 }), Irev = Float64Array.from(I).reverse();
  const go = (o, t, pos) => IRV.measure(IRV.process({ I: pos ? Irev : I, X: hp, d, E1: 90, eta: 1, E2: 400, nz: NZ, ...o }), t, pos);
  // the flood march against the exact reduced Dill equation for a fresh film
  { const ex = DVm.pacProfile(120, d, NZ), fl = IRV.flood(new Float64Array(NZ + 1).fill(1), 120, d / NZ, 400);
    check('flood exposure of an unexposed film = Dill profile, surface', fl[0], ex[0], 0.01); check('… at mid depth', fl[NZ / 2], ex[NZ / 2], 0.02); check('… at the substrate', fl[NZ], ex[NZ], 0.03); }
  truth('no flood dose leaves the film as it was', IRV.flood([1, 0.5, 0.2], 0, 0.1).every((x, i) => x === [1, 0.5, 0.2][i]));
  { const R = IRV.process({ I, X: hp, d, E1: 90, eta: 0.8, E2: 400, nz: NZ }); let bad = 0, badc = 0;
    for (let k = 0; k < R.m.length; k++) { if (Math.abs(R.p[k] + R.a[k] + R.c[k] - 1) > 1e-12 || R.a[k] < -1e-12) bad++; if (Math.abs(R.c[k] - 0.8 * (1 - R.m1[k])) > 1e-12) badc++; }
    truth('photoactive + soluble + converted = 1 everywhere, none negative', bad === 0); truth('converted share = η·(1 − m₁)', badc === 0);
    check('exposed share at the surface of the line, 90 mJ/cm²', 1 - R.m1[0], 1 - Math.exp(-0.0239 * 90 * I[0]), 1e-9);
    truth('the first exposure reaches the substrate weaker than the surface', R.m1[NZ * NX] > R.m1[0] + 0.2); }
  { const A = IRV.process({ I: Irev, X: hp, d, E1: 90, nz: NZ, mode: 'positive' }), B = DVm.develop2D({ I: Irev, E: 90, d, S: DVm.MACK.pb100, X: hp, nz: NZ }); let dm = 0;
    for (let k = 0; k < A.T.length; k++) dm = Math.max(dm, Math.abs(A.T[k] - B.T[k]));
    check('positive mode reproduces the development lesson (largest difference in arrival time, s)', dm, 0, 0, 1e-9); }
  truth('fast-sweeping front reaches every node', Array.from(IRV.process({ I, X: hp, d, E1: 90, eta: 1, E2: 400, nz: NZ }).T).every(isFinite));
  check('developer reaches the substrate in the opening (s)', go({}, 120).tClear, 61, 0.03);
  truth('a lower first dose gives more undercut (75 against 250 mJ/cm², 120 s)', go({ E1: 75 }, 120).under > go({ E1: 250 }, 120).under + 0.2 && go({ E1: 250 }, 120).under < 0.05);
  truth('the undercut grows with over-development (70, 90, 120, 150 s)', [70, 90, 120, 150].map(t => go({}, t).under).every((u, i, a) => i === 0 || u > a[i - 1]));
  truth('too low a first dose: the film is removed', go({ E1: 40 }, 90).gone && go({ E1: 90 }, 90).left > 1);
  truth('too low a flood dose: the opening does not clear', !go({ E2: 40 }, 120).open && go({ E2: 400 }, 120).open);
  truth('a bake that converts less thins the film', go({ eta: 0.8 }, 90).left < go({ eta: 1 }, 90).left - 0.2);
  truth('positive mode: positive slope, no undercut', go({ mode: 'positive' }, 90, true).gamma < -5);
  truth('long development lifts the 3 µm line', go({}, 200).lifted && !go({}, 150).lifted);
  check('page task 1: exposed share at 90 mJ/cm²', 1 - Math.exp(-0.0239 * 90), 0.88, 0.005); check('page task 1: at 40 mJ/cm²', 1 - Math.exp(-0.0239 * 40), 0.62, 0.01);
  check('page task 2: time for 30 % over-development (s)', 61 / 0.7, 87, 0.005);
  // second numerical check (2026-12-24): pinned from an independent calculation (python/scipy: ODE solver for the first
  // exposure, flood exposure on a grid 8× finer in depth with 4000 dose steps, fast marching for the front)
  check('developer reaches the substrate (s; independent 60.9)', go({}, 120).tClear, 60.9, 0.003);
  check('undercut after 120 s (µm; independent 0.489)', go({}, 120).under, 0.489, 0, 0.005);
  check('undercut after 150 s (µm; independent 0.894)', go({}, 150).under, 0.894, 0, 0.005);
  check('undercut at 75 mJ/cm², 120 s (µm; independent 0.724)', go({ E1: 75 }, 120).under, 0.724, 0, 0.005);
  check('PAC left at the bottom of the opening after the 400 mJ/cm² flood (independent 0.0029)', IRV.process({ I, X: hp, d, E1: 90, eta: 1, E2: 400, nz: NZ }).p[NZ * NX + NX - 1], 0.0029, 0, 5e-4);
  check('page task 1: a surface with 62 % inhibitor dissolves at about 10 of 21 nm/s', 1000 * DVm.rate(0.62, DVm.MACK.pb100), 10, 0.03);
  { // "Model & limitations": what the Dill set that the MicroChemicals table lists for AZ 5214E at 365 nm would give
    // (A = 0.6181 /µm, B = 0.0314 /µm, C = 0.0284 cm²/mJ; the page uses the AZ 1500 set)
    const keep = { ...DVm.DILL }, R0 = IRV.process({ I, X: hp, d, E1: 90, eta: 1, E2: 400, nz: NZ });
    check('page: AZ 1500 set, 90 mJ/cm²: 89 % exposed at the surface', 1 - R0.m1[0], 0.89, 0.006); check('page: and 52 % at the substrate', 1 - R0.m1[NZ * NX], 0.52, 0.01);
    try { Object.assign(DVm.DILL, { A: 0.6181, B: 0.0314, C: 0.0284 });
      const R = IRV.process({ I, X: hp, d, E1: 90, eta: 1, E2: 400, nz: NZ });
      check('page: AZ 5214E set: about 92 % at the surface', 1 - R.m1[0], 0.92, 0.01); check('page: and 82 % at the substrate', 1 - R.m1[NZ * NX], 0.82, 0.01);
      const best = () => { let b = 0; for (let E1 = 40; E1 <= 120; E1 += 5) { const Rr = IRV.process({ I, X: hp, d, E1, eta: 1, E2: 400, nz: NZ }); for (let t = 60; t <= 240; t += 6) { const q = IRV.measure(Rr, t); if (!q.gone && !q.lifted && q.open && q.left >= 1) b = Math.max(b, q.under); } } return b; };
      truth('page: with the AZ 5214E set this model gives no undercut at 90 mJ/cm² (120, 150 and 200 s)', [120, 150, 200].every(t => IRV.measure(R, t).under < 0.01));
      check('page: AZ 5214E set, largest undercut at any dose and time that leaves 1 µm of resist (µm)', best(), 0.15, 0, 0.02);
      Object.assign(DVm.DILL, keep);
      check('page: the AZ 1500 set of the page reaches about 1 µm under the same condition', best(), 1.0, 0.05);
      check('AZ 5214E: penetration depth 1/(A + B) lies in the 1–2 µm of the note (µm)', 1 / (0.6181 + 0.0314), 1.54, 0.01);
    } finally { Object.assign(DVm.DILL, keep); }
    check('the AZ 1500 set is back in place', DVm.DILL.A, 1.0133, 1e-12);
    check('AZ 1500 absorbs about twice as strongly: (A + B) ratio', (1.0133 + 0.2177) / (0.6181 + 0.0314), 1.9, 0.01); }
}

// ------------------------------------------------------------------ negative resist
section('Negative resist (Beer–Lambert dose, gel threshold, development front)');
{ const NG = W('negative'), LIm = W('lithography');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const NX = 41, NZ = 32;
  const go = (o, tau = 1.5) => { const q = { hp: 4, d: 3, E: 8, kappa: 1, delta: 1.5, ...o }, xs = Array.from({ length: NX }, (_, i) => q.hp * i / (NX - 1));
    const I = LIm.aerialImage({ mode: 'proximity', lambda: 0.365, hp: q.hp, xs, gap: 0, resist: q.d, collimation: 2 });
    const R = NG.process({ I, X: q.hp, d: q.d, E: q.E, kappa: q.kappa, delta: q.delta, nz: NZ }); return { R, I, m: NG.measure(R, tau) }; };
  check('depth of cross-linking: δ·ln(κE)', NG.depthX(8, 0.5, 1.5), 1.5 * Math.log(4), 1e-12);
  check('dose for a depth inverts it', NG.depthX(NG.doseFor(4.2, 0.7, 1.3), 0.7, 1.3), 4.2, 1e-12);
  truth('below the gel dose nothing is cross-linked', NG.depthX(0.9, 1, 1.5) === 0 && NG.depthX(8, 0.1, 1.5) === 0);
  { const { R, I } = go({}); let bad = 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, e = 8 * Math.max(0, I[i]) * Math.exp(-j * 3 / NZ / 1.5); if (Math.abs(R.e[k] - e) > 1e-12 || R.g[k] !== (e >= 1 ? 1 : 0)) bad++; }
    truth('dose field follows the Beer–Lambert law, threshold at one gel dose', bad === 0);
    check('unexposed film is cleared after the time 1 (in units of d)', R.T[NZ * NX + NX - 1] / 3, 1, 0.01);
    truth('cross-linked resist is never reached by the developer', Array.from(R.g).every((gk, k) => !gk || R.T[k] === Infinity)); }
  truth('undercut: the line is wider at the top than at the substrate', go({}).m.under > 0.3 && !go({}).m.lifted);
  truth('development time does not change a profile that is cross-linked to the substrate', Math.abs(go({}, 1.5).m.under - go({}, 3).m.under) < 1e-9);
  truth('no bake: nothing stays', go({ kappa: 0 }).m.gone);
  truth('5 µm film: 8 gel doses do not reach the substrate and the lines lift, 32 do', go({ d: 5 }, 2).m.lifted && !go({ d: 5, E: 32 }, 2).m.lifted && NG.doseFor(5, 1, 1.5) > 8 && NG.doseFor(5, 1, 1.5) < 32);
  truth('more dose: wider lines, narrower openings (2 µm lines, 8 → 100 gel doses)', go({ hp: 2, E: 100 }).m.tip > go({ hp: 2 }).m.tip + 0.4 && go({ hp: 2, E: 100 }).m.wTop < 1);
  truth('a weaker bake undercuts more and finally lifts the line', go({ kappa: 0.7 }).m.under > go({}).m.under && go({ kappa: 0.3 }).m.lifted);
  check('page task 1: share at the bottom of 3 µm', Math.exp(-2), 0.14, 0.04); check('page task 1: of 6 µm', Math.exp(-4), 0.018, 0.02);
  check('page task 2: gel doses for 3 µm', NG.doseFor(3, 1, 1.5), 7.4, 0.005); check('page task 2: for 5 µm', NG.doseFor(5, 1, 1.5), 28, 0.005);
  check('page task 3: depth at κ = 0.5 (µm)', NG.depthX(8, 0.5, 1.5), 2.1, 0.01);
  truth('tour task "Thick films": at 22 gel doses the 5 µm lines hold on columns, but the film is not cross-linked to the substrate', !go({ d: 5, E: 22 }, 2).m.lifted && go({ d: 5, E: 20 }, 2).m.lifted && NG.depthX(22, 1, 1.5) < 5);
  truth('tour task "Thick films": the solution of 32 gel doses reaches the substrate and the lines stay open', NG.depthX(32, 1, 1.5) >= 5 && !go({ d: 5, E: 32 }, 2).m.lifted && go({ d: 5, E: 32 }, 2).m.open);
  { // second numerical check (2026-12-24): which resist stays, found without the front solver – flood fill of the soluble
    // resist from the soluble part of the surface (4-neighbours); a line holds if a cross-linked or unreachable node is left
    // at the substrate under it
    const holds = q => { const { R } = go(q, 2), seen = new Uint8Array(R.g.length), st = [];
      for (let i = 0; i < NX; i++) if (!R.g[i]) { seen[i] = 1; st.push(i); }
      while (st.length) { const k = st.pop(), i = k % NX, j = (k - i) / NX;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, m = b * NX + a; if (a < 0 || a >= NX || b < 0 || b > NZ || seen[m] || R.g[m]) continue; seen[m] = 1; st.push(m); } }
      return !seen[NZ * NX]; };
    truth('tour “Thick films”: by connectivity alone the 5 µm lines hold from 21 gel doses and are loose at 20', holds({ d: 5, E: 21 }) && !holds({ d: 5, E: 20 }) && holds({ d: 5, E: 32 }) && !holds({ d: 5, E: 8 }));
    truth('… and the front solver says the same', [8, 20, 21, 22, 32].every(E => holds({ d: 5, E }) === !go({ d: 5, E }, 2).m.lifted));
    check('page task 2: two more micrometres cost almost four times the dose', NG.doseFor(5, 1, 1.5) / NG.doseFor(3, 1, 1.5), 3.8, 0.01);
    check('page task 4: undercut at 8 and at 60 gel doses is similar (µm apart)', go({ E: 60 }).m.under - go({}).m.under, 0.1, 0, 0.05); }
  { const TFm = W('interference'), FP = W('fourpoint'), STm = W('stress');
    const low = (d, a, b) => { let best = [0, 9]; for (let l = a; l <= b; l += 0.1) { const r = TFm.reflectance('sio2', d, l, 0); if (r < best[1]) best = [l, r]; } return best[0]; };
    check('interference page: lowest point of R(λ) for 100 nm oxide (nm), red of the condition at 583', low(100, 450, 700), 609, 0.003);
    check('interference page: for 300 nm oxide (nm)', low(300, 500, 680), 587, 0.002);
    check('four-point page: C(d/s = 5) in the table', FP.cCircle(5), 3.362, 0.0002);
    check('alignment page: mean expansion of Si over 20–300 °C (10⁻⁶ /K)', STm.intAlphaSi(20, 300) / 280 * 1e6, 3.3, 0.01); }
}

// ------------------------------------------------------------------ lift-off
section('Lift-off (line-of-sight deposition into a resist opening)');
{ const LO = W('liftoff'), d2r = Math.PI / 180;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const g0 = { h: 1.5, w: 4, gamma: 12, t: 0.3, psi: 2, th0: 0 };
  check('open flat surface collects the full thickness', LO.flux(-90, 90, 0, 7, 20), 1, 1e-12);
  // the closed form against a brute-force integral over the arrival directions (cosine law of incidence)
  { const a = -35, b = 50, phin = 60, th0 = 10, psi = 55; let num = 0, den = 0; const N = 200000;
    for (let i = 0; i < N; i++) { const phi = th0 - psi + (i + 0.5) / N * 2 * psi; den += Math.cos(phi * d2r); if (phi > a && phi < b) num += Math.max(0, Math.cos((phi - phin) * d2r)); }
    check('flux formula vs numerical integration (tilted surface, partly hidden)', LO.flux(a, b, phin, th0, psi), num / den, 1e-4); }
  check('whole half-space, vertical wall: top of the sidewall gets t/2', LO.onWall(-1, 1e-9, { ...g0, gamma: 0, psi: 90 }), 0.5, 1e-6);
  check('whole half-space: middle of the opening gets (w/2)/√((w/2)² + h²)', LO.onSubstrate(2, { ...g0, gamma: 0, psi: 90 }), 2 / Math.hypot(2, 1.5), 1e-12);
  check('parallel beam along the normal on a 10° positive slope: t·sin 10°', LO.onWall(-1, 0.5, { ...g0, gamma: -10, psi: 0.01 }), Math.sin(10 * d2r), 1e-3);
  check('parallel beam at θ₀ on a vertical wall: tan θ₀', LO.onWall(-1, 0.5, { ...g0, gamma: 0, psi: 0.01, th0: 15 }), Math.tan(15 * d2r), 1e-3);
  { const s = LO.state({ ...g0, th0: 10 }); check('shift of the line = −h·tan θ₀ (µm)', s.centre, -1.5 * Math.tan(10 * d2r), 2e-3); check('line keeps the width of the top opening (µm)', s.cd, 4, 1e-3); }
  truth('bare sidewalls exactly from γ = ψ + |θ₀|', LO.state({ ...g0, gamma: 12, psi: 2, th0: 10 }).nCoated === 0 && LO.state({ ...g0, gamma: 11, psi: 2, th0: 10 }).nCoated === 1 && LO.state({ ...g0, gamma: 1, psi: 2, th0: 0 }).nCoated === 2);
  truth('the exact condition agrees with the sampled sidewall profile', [-15, -3, 0, 2, 5, 12, 25].every(gm => [0, 6, 14].every(th => [1, 8, 40, 90].every(ps => { const g = { ...g0, gamma: gm, psi: ps, th0: th }; return [-1, 1].every(sd => { let mx = 0; for (let i = 1; i < 60; i++) mx = Math.max(mx, LO.onWall(sd, i / 60, g)); return (mx < 1e-9) === LO.wallBare(sd, g); }); }))));
  truth('whole half-space: sidewalls coated under any undercut', LO.state({ ...g0, gamma: 30, psi: 90 }).nCoated === 2);
  truth('symmetric at normal incidence', Math.abs(LO.state(g0).centre) < 1e-9);
  check('page task 1: arrival angle at the edge (deg)', Math.atan(5 / 40) / d2r, 7.1, 0.005); check('page task 1: shift (µm)', -LO.state({ ...g0, h: 2, gamma: 9, psi: 1.4, th0: Math.atan(5 / 40) / d2r }).shift, 0.25, 1e-9);
  check('page task 1: undercut for γ = 8.6° (µm)', LO.undercut(2, 8.6), 0.30, 0.01);
  check('page task 2: sidewall film (nm)', 300 * Math.sin(10 * d2r), 52, 0.005);
  truth('tour “Undercut”: solution clean, start coated', LO.state({ ...g0, gamma: 5 }).nCoated === 0 && LO.state({ ...g0, gamma: -8 }).nCoated === 2);
  truth('tour “Away from the wafer centre”: one wall coated at 12°', LO.state({ ...g0, gamma: 5, th0: 12 }).nCoated === 1 && !LO.state({ ...g0, gamma: 5, th0: 12 }).walls[0].bare);
  // edge blur: exact for θ₀ = 0 and γ ≥ ψ, 2h·tan(asin(0.8·sin ψ)), whatever the width of the opening (it was a grid artefact)
  { const exact = (h, psi) => 2 * h * Math.tan(Math.asin(0.8 * Math.sin(psi * d2r)));
    check('edge blur at the default (µm)', LO.state(g0).blur, 0.0838, 1e-3);
    for (const w of [4, 5.5, 7, 9.6]) check(`edge blur does not depend on the opening, w = ${w} µm`, LO.state({ ...g0, w }).blur, exact(1.5, 2), 1e-9);
    check('edge blur, ψ = 1°, h = 0.5 µm, w = 10 µm (µm)', LO.state({ ...g0, h: 0.5, w: 10, psi: 1 }).blur, exact(0.5, 1), 1e-9);
    check('… which is 14.0 nm', LO.state({ ...g0, h: 0.5, w: 10, psi: 1 }).blur * 1000, 14.0, 5e-3);
    check('line width at half height stays the opening (bisection)', LO.state({ ...g0, w: 9.6 }).cd, 9.6, 1e-9); }
  truth('no undercut angle below 90° keeps the walls bare for ψ = 90° (read-out: “never”)', LO.gammaClean({ psi: 90, th0: 0 }) >= 90 && LO.gammaClean({ psi: 90, th0: 20 }) >= 90 && LO.gammaClean({ psi: 60, th0: 20 }) < 90);
  { const s = LO.state({ ...g0, gamma: -20, h: 5, w: 2 }); check('closed opening: the walls meet at the fraction w/(2|u|) of their length', s.sMeet, 2 / (2 * 5 * Math.tan(20 * d2r)), 1e-12);
    truth('closed opening: no wall sample lies below the crossing, nothing reaches the substrate', s.closed && s.walls.every(wl => wl.profile.every(q => q[0] <= s.sMeet)) && s.fMax === 0 && LO.state(g0).sMeet === 1); }
  truth('tour “Thick films”: buried at h = 1.5, free at h = 3', LO.state({ ...g0, t: 1.6 }).buried && !LO.state({ ...g0, t: 1.6, h: 3 }).buried);
  { // second numerical check (2026-12-24): the window formulas against ray casting – every arrival direction is traced from
    // the surface point towards the source and tested against the resist (top surfaces and both walls as segments)
    const cast = (P, nrm, g, skip) => { const u = g.h * Math.tan(g.gamma * d2r), S = [[[-1e3, g.h], [0, g.h]], [[0, g.h], [-u, 0]], [[g.w, g.h], [1e3, g.h]], [[g.w, g.h], [g.w + u, 0]]];
      const lo = Math.max(-90, g.th0 - g.psi), hi = Math.min(90, g.th0 + g.psi), N = 6000; let tot = 0, norm = 0;
      for (let i = 0; i < N; i++) { const th = (lo + (hi - lo) * (i + 0.5) / N) * d2r, c = Math.cos(th - nrm * d2r), dx = Math.sin(th), dz = Math.cos(th); norm += Math.cos(th); if (c <= 0) continue;
        let hit = false; for (let k = 0; k < 4 && !hit; k++) { if (k === skip) continue; const [a, b] = S[k], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-14) continue;
          const sv = ((a[0] - P[0]) * ez - (a[1] - P[1]) * ex) / den, q = ((a[0] - P[0]) * dz - (a[1] - P[1]) * dx) / den; if (sv > 1e-9 && q >= -1e-12 && q <= 1 + 1e-12) hit = true; }
        if (!hit) tot += c; }
      return tot / norm; };
    for (const g of [{ ...g0, gamma: 5, th0: 12 }, { ...g0, gamma: 15, psi: 90 }, { h: 2, w: 1, gamma: 10, t: 0.3, psi: 30, th0: 8 }, { h: 3, w: 2, gamma: -15, t: 0.5, psi: 20, th0: 15 }]) {
      const u = LO.undercut(g.h, g.gamma), tag = `γ ${g.gamma}°, ψ ${g.psi}°, θ₀ ${g.th0}°`;
      for (const f of [0.1, 0.45, 0.8]) { const x = Math.max(0, -u) + f * (g.w - 2 * Math.max(0, -u)) + (f - 0.5) * 2 * Math.max(0, u) * 0.9; check(`substrate deposit vs ray casting, ${tag}, x = ${x.toFixed(2)} µm`, LO.onSubstrate(x, g), cast([x, 0], 0, g, -1), 0, 2e-3); }
      for (const side of [-1, 1]) for (const sv of [0.2, 0.7]) { if (g.w + 2 * u < 0 && sv > 0.5) continue; const z = g.h * (1 - sv), x = side < 0 ? -u * sv : g.w + u * sv;
        check(`sidewall deposit vs ray casting, ${tag}, ${side < 0 ? 'left' : 'right'} wall at ${sv} of its length`, LO.onWall(side, sv, g), cast([x, z], side < 0 ? 90 + g.gamma : -(90 + g.gamma), g, side < 0 ? 1 : 3), 0, 2e-3); } }
    check('page task 1: the far edge of a 1 cm source 40 cm away is seen at 8.5° from the wafer edge (ψ + θ₀ = 8.6°)', Math.atan(6 / 40) / d2r, 8.6, 0.01); }
}

// ------------------------------------------------------------------ film stress
section('Film stress (Stoney, thermal mismatch)');
{ const ST = W('stress');
  check('Si(100) biaxial modulus from C11, C12 (GPa)', ST.M_SI, 180.2, 0.002);
  check('… equals 1/(S11 + S12) with Hall compliances 7.691, −2.142 (GPa)', 1 / (7.691e-3 - 2.142e-3), ST.M_SI, 0.002);
  check('α_Si at 300 K (Okada & Tokumaru: 2.57 ppm/K)', ST.alphaSi(26.85) * 1e6, 2.57, 0.005);
  check('∫α dT of a constant equals α·ΔT', ST.thermalStress({ E: 100, nu: 0, a: 2.6 }, 25, 25), 0, 0, 1e-9);
  check('thermal SiO2 after 1200 °C vs measured −310 MPa (Jaccodine & Schlegel; bulk data, ±25 %)', ST.thermalStress(ST.FILMS.sio2, 1200), -310, 0.25);
  check('Si3N4 default: measured total +1 GPa reproduced', ST.state({ film: 'si3n4', D: '100', Tdep: 750, sigI: ST.defaultIntrinsic('si3n4'), hf: 0.1 }).sig, 1000, 1e-9);
  check('stressFrom inverts curvature', ST.stressFrom(ST.curvature(500, 0.3, 725), 0.3, 725), 500, 1e-12);
  check('bow of a 100 mm wafer for R = 41.4 m (µm)', ST.bow(1 / 41.39, 100), 30.2, 0.002);
  check('page task 1: R (m)', 1 / ST.curvature(1000, 0.2, 525), 41.4, 0.002); check('page task 1: bow (µm)', ST.bow(ST.curvature(1000, 0.2, 525), 100), 30.2, 0.002);
  check('page task 2: stress from R = −40 m (MPa)', ST.stressFrom(-1 / 40, 0.5, 675), -684, 0.002);
  check('page task 3: Al from 400 °C (MPa)', ST.thermalStress(ST.FILMS.al, 400), 790, 0.002);
  check('page task 3: mean α_Si 25–400 °C (ppm/K)', ST.intAlphaSi(400, 25) / (25 - 400) * 1e6, 3.45, 0.002);
  check('tour: α_Si at 1000 °C ≈ 4.4 ppm/K', ST.alphaSi(1000) * 1e6, 4.43, 0.005);
  // deposition temperature of a metal film ends at its melting point (PubChem element pages, quoting Jefferson Lab)
  check('melting point of Al (°C)', ST.maxTdep('al'), 660.32, 1e-12); check('melting point of Au (°C)', ST.maxTdep('au'), 1064.18, 1e-12); check('melting point of Cr (°C)', ST.maxTdep('cr'), 1907, 1e-12);
  n++; { const ok = ['sio2', 'si3n4', 'lsn'].every(k => ST.maxTdep(k) === Infinity) && ST.maxTdep('cr') > 1200 && ['al', 'cr', 'au'].every(k => ST.FILMS[k].Tdep < ST.maxTdep(k)); if (!ok) fails++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  no limit for the dielectrics, Cr melts above the slider range, default temperatures lie below the limits`); }
  check('tour “Metals on silicon”: the solution (300 °C) lies below the Al limit and gives ≥ 300 MPa (MPa)', ST.state({ film: 'al', hf: 1, Tdep: 300, sigI: -74, D: '100' }).sig, 510.3, 1e-3);
  // second, numerical check (2026-12-24)
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    // C. A. Swenson, J. Phys. Chem. Ref. Data 12 (1983) 179, Table 2 (opened 2026-12-24): recommended expansivity of Si, an
    // evaluation that is independent of Okada & Tokumaru's measurement. The fit lies 0.3–2 % below it up to 850 K.
    [[300, 2.618], [400, 3.251], [500, 3.610], [600, 3.844], [700, 4.017], [800, 4.159]].forEach(([T, a]) =>
      check(`α_Si(${T} K): Okada–Tokumaru fit vs Swenson’s recommended ${a} ppm/K`, ST.alphaSi(T - 273.15) * 1e6, a, 0.02));
    check('ΔL/L of Si from 20 °C to 800 K: integral of the fit vs Swenson’s 1835 ppm', ST.intAlphaSi(20, 526.85) * 1e6, 1835, 0.012);
    check('page: α_Si at 25 °C rounds to 2.6 ppm/K', ST.alphaSi(25) * 1e6, 2.6, 0.02);
    { let sum = 0; const N = 20000; for (let i = 0; i < N; i++) sum += ST.alphaSi(25 + (i + 0.5) / N * 975) * 975 / N;   // midpoint rule against the model's Simpson rule
      check('∫α_Si dT from 25 to 1000 °C: midpoint rule with 20 000 steps vs the model', ST.intAlphaSi(25, 1000), sum, 1e-9); }
    { // independent method: force and moment balance of the two-layer plate (strain ε₀ + κz; film stress σ when flat), solved as
      // a 2×2 system; Stoney is its limit for a thin film. κ/κ_Stoney = (1+h)/(1 + 4hm + 6h²m + 4h³m + h⁴m²), h = h_f/h_s, m = M_f/M_s
      const exact = (sig, hf, hs, Mf, Ms) => { const A = Ms * hs + Mf * hf, t = hs + hf, B = Ms * hs * hs / 2 + Mf * (t * t - hs * hs) / 2, C = Ms * hs ** 3 / 3 + Mf * (t ** 3 - hs ** 3) / 3;
        const f1 = -sig * hf, f2 = -sig * (t * t - hs * hs) / 2; return Math.abs((A * f2 - B * f1) / (A * C - B * B)); };
      const Mn = ST.biax(ST.FILMS.si3n4) * 1e9, Ms = ST.M_SI * 1e9;
      check('Stoney vs the exact two-layer balance, 0.1 µm of nitride on 525 µm (1/m)', ST.curvature(1000, 0.1, 525), exact(1e9, 0.1e-6, 525e-6, Mn, Ms), 2e-3);
      check('… 2 µm of nitride (end of the slider): Stoney is 2.2 % too high', ST.curvature(1000, 2, 525) / exact(1e9, 2e-6, 525e-6, Mn, Ms), 1.022, 2e-3);
      const h = 2 / 525, m = Mn / Ms; check('… and the closed form of that ratio', exact(1e9, 2e-6, 525e-6, Mn, Ms) / ST.curvature(1000, 2, 525), (1 + h) / (1 + 4 * h * m + 6 * h * h * m + 4 * h ** 3 * m + h ** 4 * m * m), 1e-9); }
    { const R = 1 / ST.curvature(1000, 0.2, 525), r = 0.05; check('bow as r²/2R vs the exact sag of a circular arc, R = 41 m (µm)', ST.bow(1 / R, 100), (R - Math.sqrt(R * R - r * r)) * 1e6, 1e-6); }
    check('units: MPa·µm = N/m (force per width of 0.1 µm at 1 GPa)', ST.state({ film: 'si3n4', D: '100', Tdep: 750, sigI: ST.defaultIntrinsic('si3n4'), hf: 0.1 }).F, 100, 1e-9);
    check('tour “Tensile or compressive” (ask): oxide grown at 1000 °C ends up compressive (MPa)', ST.thermalStress(ST.FILMS.sio2, 1000), -295, 0.005);
    check('tour: thermal mismatch from 1200 °C, the −366 MPa of the page (MPa)', ST.thermalStress(ST.FILMS.sio2, 1200), -366, 0.002);
    check('tour “Metals on silicon”: aluminium expands about nine times more than silicon at room temperature', ST.FILMS.al.a / (ST.alphaSi(25) * 1e6), 9, 0.02);
    { const b = sigI => ST.state({ film: 'si3n4', hf: 0.2, Tdep: 750, sigI, D: '100' }).bow, d0 = Math.round(ST.defaultIntrinsic('si3n4'));
      yes('tour “Measuring stress” (task): bow 20 ± 1.5 µm at the solution σ_int = 950 MPa, not at the start', Math.abs(b(950) - 20) <= 1.5 && Math.abs(b(d0) - 20) > 1.5);
      check('tour “Consequences” (ask): the film of the question carries +1 GPa (MPa)', ST.state({ film: 'si3n4', hf: 0.2, Tdep: 750, sigI: d0, D: '150' }).sig, 1000, 1e-3);
      check('… and bows the 150 mm wafer 1.36 times as much as the 100 mm wafer', ST.state({ film: 'si3n4', hf: 0.2, Tdep: 750, sigI: d0, D: '150' }).bow / b(d0), (75 / 50) ** 2 * (525 / 675) ** 2, 1e-9); }
    check('limitation: α = 0.54 instead of 0.49 ppm/K changes the oxide stress by about 1.5 %', 1 - ST.thermalStress({ ...ST.FILMS.sio2, a: 0.54 }, 1200) / ST.thermalStress(ST.FILMS.sio2, 1200), 0.015, 0.1); }
}

// ------------------------------------------------------------------ semiconductor basics
section('Carriers and the pn junction');
{ const SC = W('semiconductor');
  check('n_i(300 K) vs Misiakos & Tsamakis 9.7e9', SC.ni(300), 9.7e9, 0.005);
  check('n_i(300 K) vs Altermatt 9.65e9 (accepted value)', SC.ni(300), 9.65e9, 0.01);
  check('E_g(300 K) (Alex et al.: 1.1230 eV)', SC.Eg(300), 1.1230, 1e-4);
  check('n·p = n_i² (N_D = 1e16)', SC.carriers(1e16, 0, 300).n * SC.carriers(1e16, 0, 300).p, SC.ni(300) ** 2, 1e-9);
  check('compensated: n = N_D − N_A (1e16 − 4e15)', SC.carriers(1e16, 4e15, 300).n, 6e15, 1e-6);
  check('intrinsic: n = n_i (N = 0)', SC.carriers(0, 0, 300).n, SC.ni(300), 1e-12);
  { const j = SC.junction(1e17, 1e16, 0, 300);
    check('charge balance N_A·x_p = N_D·x_n', 1e17 * j.xp, 1e16 * j.xn, 1e-12);
    check('E_max = q N_D x_n / ε_s = 2 V_bi / W', SC.Q * 1e16 * j.xn * 1e-4 / SC.EPS_S, j.Emax, 1e-9);
    check('page task 1: V_bi (V)', j.Vbi, 0.775, 0.002); check('page task 1: W (µm)', j.W, 0.332, 0.003);
    check('page task 1: x_n (µm)', j.xn, 0.302, 0.003); check('page task 1: E_max (kV/cm)', j.Emax / 1e3, 46.7, 0.003); }
  { const j = SC.junction(1e19, 1e15, -5, 300);
    check('page task 2: V_bi (V)', j.Vbi, 0.835, 0.002); check('page task 2: W (µm)', j.W, 2.75, 0.003);
    check('page task 2: C for 100 µm × 100 µm (pF)', j.Cj * 1e-4 * 1e12, 0.377, 0.005); }
  check('page task 3: n_i(400 K)', SC.ni(400), 5.47e12, 0.005);
  check('page task 3: V_bi at 400 K (V)', SC.junction(1e17, 1e16, 0, 400).Vbi, 0.597, 0.002);
  // breakdown approximations agree with each other within ~15 % and give ~60 V at 1e16
  { const b = SC.junction(1e18, 1e16, 0, 300).VB; check('breakdown 1e16: Baliga (V)', b[0], 53.4, 0.005); check('breakdown 1e16: Sze–Gibbons fit (V)', b[1], 61.9, 0.005); }
  // V ≥ V_bi: the depletion approximation has no solution and says so (the page shows "–", not the 3.77 nm placeholder)
  check('400 K, V = 0.6 V ≥ V_bi = 0.597 V: not defined', SC.junction(1e17, 1e16, 0.6, 400).defined ? 1 : 0, 0, 0);
  check('400 K, V = 0.55 V < V_bi: defined', SC.junction(1e17, 1e16, 0.55, 400).defined ? 1 : 0, 1, 0);
  check('300 K, V = 0.6 V < V_bi = 0.775 V: defined, W (µm)', SC.junction(1e17, 1e16, 0.6, 300).defined ? SC.junction(1e17, 1e16, 0.6, 300).W : NaN, 0.158, 0.005);
  // near-intrinsic corner: V_bi comes from n_n·p_p and stays positive where (kT/q)·ln(N_A·N_D/n_i²) is negative
  { const j = SC.junction(1e14, 1e14, 0, 500), plain = SC.kT(500) * Math.log(1e28 / SC.ni(500) ** 2);
    check('1e14/1e14 at 500 K: V_bi from n_n·p_p (V)', j.Vbi, 0.0154, 0.01); check('… where the N_A·N_D form is negative', plain < 0 ? 1 : 0, 1, 0);
    check('… defined at V = 0 (no forward-bias warning there)', j.defined ? 1 : 0, 1, 0);
    const d = SC.junction(1e17, 1e16, 0, 300); check('300 K default: both forms of V_bi agree (V)', d.Vbi, SC.kT(300) * Math.log(1e33 / SC.ni(300) ** 2), 1e-6); }
  // one-sided estimate: at the same junction voltage a symmetric junction has a field lower by √2 than a one-sided one with the same lighter doping
  { const s = SC.junction(1e16, 1e16, -10, 300), o1 = SC.junction(1e19, 1e16, -10, 300);
    check('symmetric vs one-sided field at equal junction voltage: 1/√2', (s.Emax / Math.sqrt(s.Vj)) / (o1.Emax / Math.sqrt(o1.Vj)), Math.SQRT1_2, 0.001); }
}

// ------------------------------------------------------------------ inside the pn junction (exact Poisson–Boltzmann)
section('Inside the pn junction (exact solution vs depletion approximation)');
{ const PN = W('pnjunction'), SC = W('semiconductor'), Qe = SC.Q;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  // Gauss's law and charge neutrality: the charge on each side, integrated numerically, equals ε_s·E(0)
  for (const [NA, ND, V] of [[1e17, 1e16, 0], [1e16, 1e16, 0.6], [1e18, 1e14, -10], [1e14, 1e18, 0.3], [1e15, 1e15, -5]]) {
    const j = PN.junction(NA, ND, V); let qp = 0, qn = 0; const N = 100000, X = 2 * j.X;
    for (let i = 0; i < N; i++) { const x = X * (i + 0.5) / N; qp += PN.at(j.sol, -x).rho * X / N * 1e-4; qn += PN.at(j.sol, x).rho * X / N * 1e-4; }
    check(`neutrality ${NA.toExponential(0)}/${ND.toExponential(0)} at ${V} V: −Q_p/Q_n`, -qp / qn, 1, 2e-3);
    check(`Gauss ${NA.toExponential(0)}/${ND.toExponential(0)} at ${V} V: q∫ρ = ε_s·E(0)`, Qe * qn, j.Qs, 2e-3);
  }
  // far from the junction: neutral bulk in equilibrium
  { const j = PN.junction(1e17, 1e16, 0), aN = PN.at(j.sol, 3 * j.X), aP = PN.at(j.sol, -3 * j.X);
    check('n-side bulk: n = N_D', aN.n, 1e16, 1e-6); check('n-side bulk: p = n_i²/N_D', aN.p, SC.ni(300) ** 2 / 1e16, 1e-5);
    check('p-side bulk: p = N_A', aP.p, 1e17, 1e-6); check('potential step = V_bi (V)', aN.psi - aP.psi, j.Vbi, 1e-6);
    // Shockley eq. 2.13: the tail decays as exp(−x/L_D)
    const x1 = 0.5, x2 = 0.55, r = PN.at(j.sol, x1).w / PN.at(j.sol, x2).w;
    check('n-side tail decays with L_D (Shockley 2.13)', Math.log(r) / 0.05, 1 / j.LDn, 0.01); }
  // large reverse bias: the depletion approximation becomes exact (the tails are a small part of W)
  { const j = PN.junction(1e16, 1e16, -10); check('reverse −10 V: E_max exact / depletion', j.Emax / j.dep.Emax, 1, 0.005); }
  // pseudo-equilibrium: barrier = V_bi − V at low injection; minority density raised by e^(V/V_t)
  { const j = PN.junction(1e17, 1e16, 0.3); check('barrier at +0.3 V = V_bi − V', j.barrier, j.Vbi - 0.3, 1e-4);
    check('electrons in the p bulk = n_p0·e^(V/V_t) (Hu 4.6.2)', PN.at(j.sol, -j.X).n, j.npEdge, 1e-3); }
  // tour
  { const j = PN.junction(1e17, 1e16, 0);
    check('tour 1: W (µm)', j.dep.W, 0.332, 0.003);
    check('tour 2: x_n/x_p = N_A/N_D', j.dep.xn / j.dep.xp, 10, 1e-9);
    check('tour 2 / page task 1: exact Q/q (cm⁻²)', j.Qs / Qe, 2.93e11, 0.005);
    check('page task 1: depletion approximation Q/q (cm⁻²)', j.QsDep / Qe, 3.02e11, 0.005);
    check('page task 2: L_D p side (nm)', j.LDp * 1000, 12.9, 0.005); check('page task 2: L_D n side (nm)', j.LDn * 1000, 40.9, 0.005); }
  { const W1 = PN.junction(1e17, 9.5e14, 0).dep.W; truth(`tour 3: solution N_D = 9.5e14 gives W within 1 ± 0.05 µm (${W1.toFixed(3)})`, Math.abs(W1 - 1) <= 0.05); }
  { const j = PN.junction(1e16, 1e15, 0); truth('tour 4: the lightly doped side has the longer Debye length', j.LDn > 3 * j.LDp);
    truth('tour 4: the depletion approximation overestimates the charge', j.QsDep > j.Qs); }
  check('tour 5: e^(0.5 V/V_t) ≈ 2.5e8', Math.exp(0.5 / PN.Vt), 2.5e8, 0.03);
  check('tour 5: 0.5 V ≈ 19 kT/q', 0.5 / PN.Vt, 19.3, 0.005);
  { const q0 = PN.junction(1e17, 1e16, 0).Qs, q = PN.junction(1e17, 1e16, -2.4).Qs; truth(`tour 6: solution −2.4 V doubles Q within ±0.08 (${(q / q0).toFixed(3)})`, Math.abs(q / q0 - 2) <= 0.08); }
  check('page task 3: n_p at 0.6 V, N_A = 1e17 (cm⁻³)', PN.junction(1e17, 1e16, 0.6).npEdge, 1.1e13, 0.03);
  // forward bias at or above V_bi (the tour's last step sends students there): no depletion approximation, exact curves only
  { const j = PN.junction(1e17, 1e16, 0.8);
    check('0.8 V ≥ V_bi: depletion approximation not defined', j.dep.defined ? 1 : 0, 0, 0);
    check('0.8 V: exact peak field (kV/cm)', j.Emax / 1e3, 10.4, 0.01);
    check('0.8 V: exact barrier (V), not V_bi − V < 0', j.barrier, 0.025, 0.03);
    check('0.8 V: readout n_p is the plotted bulk value', j.npEx, PN.at(j.sol, -3 * j.X).n, 1e-6); }
  { const j = PN.junction(1e14, 1e14, 0.8);
    check('1e14/1e14 at 0.8 V: plotted n_p (cm⁻³)', j.npEx, 5.1e16, 0.01); check('… the low-injection law would give 2.6e19', j.npEdge, 2.6e19, 0.01); }
  { const j = PN.junction(1e17, 1e16, 0.3); check('low injection: plotted n_p = n_p0·e^(V/V_t)', j.npEx, j.npEdge, 1e-6); check('low injection: plotted p_n = p_n0·e^(V/V_t)', j.pnEx, j.pnEdge, 1e-6); }
  truth('reverse −10 V: n_p below 1 cm⁻³ (printed as ≈ 0)', PN.junction(1e17, 1e16, -10).npEx < 1);
  // thin-sheet note: only for strongly one-sided junctions; at 10 : 1 the ratio E_max/E_dep passes 1.3 merely because E_dep collapses near V_bi
  { const a = PN.junction(1e17, 1e16, 0.72), b = PN.junction(1e18, 1e14, 0);
    truth(`10 : 1 at 0.72 V: E_max/E_dep = ${(a.Emax / a.dep.Emax).toFixed(2)} > 1.3 without a sheet (note needs a ratio > 30)`, a.Emax / a.dep.Emax > 1.3 && a.dep.valid === false);
    truth(`10⁴ : 1 at 0 V: sheet, E_max/E_dep = ${(b.Emax / b.dep.Emax).toFixed(1)}`, b.Emax / b.dep.Emax > 1.3 && b.dep.valid); }
  // breakdown warnings use the one-sided estimates of the semiconductor model
  { const a = PN.junction(1e18, 1e18, -10).dep.VB, b = PN.junction(1e17, 1e17, -10).dep.VB, c = PN.junction(1e17, 1e16, -10).dep.VB, EG4 = 4 * SC.Eg(300);
    truth('1e18/1e18: estimate below 4E_g/q (tunnelling), −10 V warns', a[1] < EG4 && 10 > EG4);
    truth('1e17/1e17 at −10 V: above the lower avalanche estimate', b[0] < 10 && b[1] >= EG4);
    truth('default doping at −10 V: no breakdown warning', c[0] > 10); }
  // light-side spike of spilled carriers leaves the space-charge plot (axis capped at about 12× the light doping) for a ratio of 100
  { const j = PN.junction(1e18, 1e16, 0); truth('1e18/1e16: spilled holes at x = 0⁺ exceed 1.5e17 cm⁻³', PN.at(j.sol, 0).rho > 1.5e17); }
  // tour 3 text: the factors it prints
  { const a = PN.junction(1e17, 1e16, 0), b = PN.junction(1e17, 9.5e14, 0);
    check('tour 3: 10.5× less doping widens W by (×)', b.dep.W / a.dep.W, 3.0, 0.02); check('tour 3: V_bi falls to (V)', b.Vbi, 0.714, 0.003);
    check('a hundred times less doping (1e16 → 1e14): 8.8×, not 10×', PN.junction(1e17, 1e14, 0).dep.W / a.dep.W, 8.8, 0.01); }
  // robustness: no NaN anywhere in the slider ranges
  { let bad = 0; for (let i = 0; i < 400; i++) { const NA = 10 ** (14 + 4 * (i * 0.618 % 1)), ND = 10 ** (14 + 4 * (i * 0.382 % 1)), V = -10 + 10.8 * (i * 0.137 % 1), j = PN.junction(NA, ND, V);
      for (const x of [-j.X, -j.X / 7, 0, j.X / 5, j.X]) { const a = PN.at(j.sol, x); if (![a.n, a.p, a.rho, a.E, a.psi].every(Number.isFinite)) bad++; } }
    check('no NaN over 400 random states', bad, 0, 0, 0); }
}

// ------------------------------------------------------------------ four-point probe
section('Four-point probe and van der Pauw');
{ const FP = W('fourpoint');
  check('π/ln 2', FP.K_INF, 4.532360, 1e-6);
  // Smits 1958, Table I (circular slice) – printed values, ±0.0005 (the printed table rounds)
  [[3, 2.2662], [4, 2.9289], [5, 3.3625], [7.5, 3.9273], [10, 4.1716], [20, 4.4364], [40, 4.5076]].forEach(([d, c]) => check(`C(d/s = ${d}) vs Smits Table I`, FP.cCircle(d), c, 0, 6e-4));
  // Smits 1958, Table III (thickness, non-conducting bottom)
  [[0.4, 0.9995], [0.5, 0.9974], [0.7143, 0.9798], [1.0, 0.9214], [1.4286, 0.7938], [2.0, 0.6336]].forEach(([ws, f]) => check(`F(w/s = ${ws}) vs Smits Table III`, FP.fThick(ws), f, 0, 2e-4));
  check('thick limit: (π/ln2)·w·F → 2πs', FP.K_INF * 20 * FP.fThick(20), 2 * Math.PI, 0.01);
  // Thurber et al. 1981, 300 K fits (values recomputed from the published coefficients)
  [['P', 1e14, 44.2], ['P', 1e16, 0.537], ['P', 1e18, 0.02356], ['B', 1e14, 134.7], ['B', 1e16, 1.485], ['B', 1e18, 0.04374]].forEach(([d, N, r]) => check(`ρ(${d}, ${N.toExponential(0)}) vs Thurber (Ω·cm)`, FP.rho(d, N), r, 0.003));
  check('dopingFor inverts rho', FP.dopingFor('P', FP.rho('P', 3e17)), 3e17, 1e-6);
  { const pr = FP.vdpPair(100, 3); check('vdP: pair satisfies the equation', Math.exp(-Math.PI * pr.RA / 100) + Math.exp(-Math.PI * pr.RB / 100), 1, 1e-9); check('vdP: Rs recovered', FP.vdpRs(pr.RA, pr.RB), 100, 1e-9); }
  check('vdP f-factor at ratio 10 (exact 0.6993)', FP.vdpRs(10, 1) / (Math.PI * 5.5 / Math.LN2), 0.6993, 1e-3);
  check('page task 1: R_s (Ω/□)', FP.K_INF * 20, 90.6, 0.002);
  check('page task 2: C(8) and R_s (Ω/□)', FP.cCircle(8) * 20, 79.8, 0.002);
  check('page task 3: N for 1.485 Ω·cm boron', FP.dopingFor('B', 1.485), 1e16, 0.002);
  check('page task 4: symmetric vdP (Ω/□)', FP.vdpRs(10, 10), 45.32, 0.001);
  check('ASTM current for 1.5 Ω·cm (A)', FP.recCurrent(1.5), 1e-3, 1e-12);
}

// ------------------------------------------------------------------ vacuum
section('Vacuum: conductance, pump-down, outgassing');
{ const VA = W('vacuum');
  check('λ at 0.1 Pa (O’Hanlon: 6.6 cm)', VA.lambda(0.1), 6.6, 1e-9);
  check('monolayer time at 1e-4 Pa (O’Hanlon ≈ 2.5 s)', VA.monolayer(1e-4), 2.5, 1e-9);
  // Knudsen formula → molecular limit 12.1 d³/l at low pressure (long pipe, entrance term negligible)
  check('Knudsen formula → 12.1 d³/l (molecular, l = 1000 d)', VA.conductance(1, 1000, 1e-6), 12.1 / (1000 + 4 / 3), 1e-4);
  // … and the viscous term dominates at high pressure: 135 d⁴ p̄/l (mbar)
  check('Knudsen formula, viscous limit 135 d⁴ p̄/l at 10 mbar', VA.conductance(5, 100, 1000), 135 * 625 * 10 / 100, 0.01);
  check('S_eff = S·C/(S + C)', VA.sEff(500, 14), 13.62, 0.001);
  // pump-down without gas load is exponential: compare the integrator with p0·exp(−S t/V)
  { const o = { V: 50, S: 100, d: 30, l: 5, mat: 'baked' }; const c = VA.pumpDown(o, 10); const Seff = VA.sEff(100, VA.conductance(30, 5, 1e-3));
    check('integrator: exponential decay while the volume dominates (p after 2 s)', VA.pAt(c, 2), Math.exp(-Seff * 2 / 50), 0.05); }
  check('regime: Kn < 0.01 viscous', VA.regime(0.005) === 'viscous' ? 1 : 0, 1, 0); check('regime: Kn > 1 molecular', VA.regime(2) === 'molecular' ? 1 : 0, 1, 0);
  check('ISO 3529-1: 1e-4 Pa is high vacuum', VA.rangeName(1e-4) === 'high vacuum' ? 1 : 0, 1, 0);
  check('page task 1: C (L/s)', VA.molecularConductance(4, 50), 14.0, 0.002); check('page task 1: S_eff (L/s)', VA.sEff(500, VA.molecularConductance(4, 50)), 13.6, 0.003);
  check('page task 2: t = τ ln 1000 (s)', 0.5 * Math.log(1000), 3.45, 0.002);
  check('page task 3: Q from 3e-10 mbar·L/(s·cm²) on 1 m² (Pa·L/s)', 3e-10 * 1e4 * 100, 3e-4, 1e-9);
  check('unbaked metal: CERN eq. 13 gives 3e-10 mbar·L/(s·cm²) after 10 h', VA.MAT.ss.q1h / 10, 3e-10, 1e-12);
  check('gas load of 1 m² after 10 h of pumping (Pa·L/s)', VA.gasLoad('ss', 1000 * (1e4 / 6) ** 1.5 / 1e6, 36000 - VA.T_ROUGH), 3e-4, 1e-6);
  { const o = { V: 100, S: 300, d: 10, l: 30 }, c = VA.pumpDown({ ...o, mat: 'ss' }, 3.6e5), b = VA.pumpDown({ ...o, mat: 'baked' }, 3.6e5);
    check('tour: unbaked chamber reaches 1e-5 Pa after about 2.6 h (min)', VA.timeTo(c, 1e-5) / 60, 156, 0.02);
    check('tour task: 9700 s is at the target of 1e-5 Pa', VA.pAt(c, 9700), 1e-5, 0.05);
    check('tour: baked chamber reaches 1e-5 Pa within seconds (s)', VA.timeTo(b, 1e-5), 8, 0.2);
    check('tour: after 1 h the baked chamber is about a thousand times lower than the unbaked one', VA.pAt(c, 3600) / VA.pAt(b, 3600), 1000, 0.15);
    check('tour: unbaked after 1 min (Pa)', VA.pAt(c, 60), 2.7e-4, 0.05); check('tour: monolayer after 1 min, about a second (s)', VA.monolayer(VA.pAt(c, 60)), 0.93, 0.05);
    check('tour: unbaked after 1 h (Pa)', VA.pAt(c, 3600), 2.5e-5, 0.03);
    check('tour: unbaked after 10 h (Pa)', VA.pAt(c, 36000), 2.7e-6, 0.03);
    check('tour: 10 h is about a hundred times lower than 1 min', VA.pAt(c, 60) / VA.pAt(c, 36000), 100, 0.05);
    check('tour: monolayer time there, about 1.5 min (s)', VA.monolayer(VA.pAt(c, 36000)), 94, 0.03);
    // integrator: once the volume is empty the pressure is the quasi-steady Q(t)/S_eff (a frozen Q left it 3.5 % high)
    for (const t of [600, 3600, 36000, 3.6e5]) { const p = VA.pAt(c, t);
      check(`quasi-steady: p = Q/S_eff after ${t} s`, p / (VA.gasLoad('ss', o.V, t) / VA.sEff(o.S, VA.conductance(o.d, o.l, p))), 1, 0.003); }
    // … and against a fine RK4 integration of V·dp/dt = −S_eff(p)·p + Q(t) (values computed once with h = 1 ms)
    check('integrator vs RK4 reference after 3 s (Pa)', VA.pAt(c, 3), 9.9696e-3, 0.01); check('integrator vs RK4 reference after 10 s (Pa)', VA.pAt(c, 10), 3.1263e-4, 0.002);
    check('integrator vs RK4 reference after 60 s (Pa)', VA.pAt(c, 60), 2.6877e-4, 0.001);
    // the "volume only" curve (Q = 0, same pipe) never lies above the full curve, and falls faster than the molecular exponential
    { const z = VA.pumpDown({ ...o, mat: 'ss' }, 3.6e5, false); let above = 0; for (let i = 0; i < c.length; i++) if (z[i].p > c[i].p * (1 + 1e-12)) above++;
      check('volume-only curve never above the full curve (samples)', above, 0, 0, 0);
      check('volume-only at 5 s is below the molecular exponential', VA.pAt(z, 5) < Math.exp(-VA.sEff(o.S, VA.molecularConductance(o.d, o.l)) * 5 / o.V) ? 1 : 0, 1, 0); }
    check('baked aluminium ends below baked steel after 100 h', VA.pAt(VA.pumpDown({ ...o, mat: 'albaked' }, 3.6e5), 3.6e5) < VA.pAt(b, 3.6e5) ? 1 : 0, 1, 0); }
}

// ------------------------------------------------------------------ second numerical pass over eight lessons
// Reference values come from code that does not load the models: Python with scipy (CODATA 2022 constants in SI units,
// LSODA for the rate equations, a Crank–Nicolson solver for Fick's law, a finite-difference Newton solver for the
// Poisson–Boltzmann equation, a characteristic-matrix calculation for the oxide film, a Hankel-integral form of the
// thickness factor), and from the tables of sources re-opened for this pass (named at each check).
section('Independent recomputation (carriers, pn junction, vacuum, segregation, diffusion, implantation, oxidation, four-point probe)');
{ const SC = W('semiconductor'), PN = W('pnjunction'), VA = W('vacuum'), IM = W('implant'), FP = W('fourpoint');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const rk4 = (f, y, x0, x1, N) => { const h = (x1 - x0) / N; let x = x0; for (let i = 0; i < N; i++) { const k1 = f(x, y), k2 = f(x + h / 2, y + h / 2 * k1), k3 = f(x + h / 2, y + h / 2 * k2), k4 = f(x + h, y + h * k3); y += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); x += h; } return y; };

  // ---- carriers and the pn junction: depletion approximation recomputed in SI units
  { const a = SC.junction(1e18, 1e15, -10, 300), b = SC.junction(3e14, 5e18, -20, 250);
    check('1e18/1e15 at −10 V: W (µm)', a.W, 3.7348, 2e-4); check('… C_j (nF/cm²)', a.Cj * 1e9, 2.7738, 2e-4); check('… E_max (kV/cm)', a.Emax / 1e3, 57.704, 2e-4);
    check('3e14/5e18 at −20 V, 250 K: V_bi (V)', b.Vbi, 0.86809, 2e-4); check('… W (µm)', b.W, 9.4846, 2e-4); check('… E_max (kV/cm)', b.Emax / 1e3, 44.004, 2e-4);
    check('1e17/1e16 at 450 K: V_bi (V)', SC.junction(1e17, 1e16, 0, 450).Vbi, 0.50369, 2e-4);
    // Poisson's equation integrated numerically over the box charge gives back the junction voltage
    const j = SC.junction(1e17, 1e16, 0, 300), N = 22000, xp = j.xp * 1e-4, xn = j.xn * 1e-4, h = (xp + xn) / N; let E = 0, V = 0;
    for (let i = 0; i < N; i++) { const x = -xp + (i + 0.5) * h, rho = x < 0 ? -1e17 : 1e16, E1 = E + SC.Q * rho * h / SC.EPS_S; V -= (E + E1) / 2 * h; E = E1; }
    check('∫∫ρ/ε_s over the depletion charge = V_bi (V)', V, j.Vbi, 1e-4); check('… and the field returns to zero at x_n (V/cm)', E, 0, 0, 1e-3 * j.Emax); }
  // tour of “Carriers and the pn junction”
  { const j0 = SC.junction(1e18, 1e15, 0, 300), j1 = SC.junction(1e18, 1e15, -10, 300);
    check('tour “Reverse bias”: junction voltage at zero bias (V)', j0.Vj, 0.78, 0, 0.005); check('… and at −10 V (V)', j1.Vj, 10.8, 0, 0.05);
    check('… rises about 14-fold', j1.Vj / j0.Vj, 14, 0, 0.5); check('… the width grows about 3.7×', j1.W / j0.W, 3.7, 0, 0.05);
    check('tour “Junction capacitance”: 10.3 nF/cm² at zero bias', j0.Cj * 1e9, 10.3, 0, 0.05);
    check('… solution −2.35 V halves it (ratio)', SC.junction(1e18, 1e15, -2.35, 300).Cj / j0.Cj, 0.5, 0, 0.025);
    check('… exact answer 3·V_bi (V)', 3 * j0.Vbi, 2.33, 0, 0.005);
    truth('tour “Temperature”: V_bi falls from 300 K to 450 K', SC.junction(1e18, 1e15, 0, 450).Vbi < 0.7 * j0.Vbi);
    truth('tour “Turning intrinsic”: n_i reaches a tenth of 1e15 between 465 K and 470 K; the solution 480 K is past it', SC.ni(465) < 1e14 && SC.ni(470) >= 1e14 && SC.ni(480) >= 1e14);
    check('page task 3: n_i grows about 560× from 300 K to 400 K', SC.ni(400) / SC.ni(300), 564, 0.005);
    check('page task 2: one-sided W (µm)', Math.sqrt(2 * SC.EPS_S * (SC.junction(1e19, 1e15, 0, 300).Vbi + 5) / (SC.Q * 1e15)) * 1e4, 2.75, 0, 0.005);
    check('n_i fit as quoted by PVEducation (re-opened): 5.29e19·(T/300)^2.54·exp(−6726/T) at 350 K', SC.ni(350), 5.29e19 * (350 / 300) ** 2.54 * Math.exp(-6726 / 350), 1e-12); }

  // ---- inside the pn junction: finite-difference Newton solution of the Poisson–Boltzmann equation (40001 nodes)
  { const j = PN.junction(1e17, 1e16, 0);
    check('1e17/1e16 at 0 V: peak field vs finite differences (kV/cm)', j.Emax / 1e3, 45.365, 1e-3);
    check('… potential 0.1 µm into the n side (V)', PN.at(j.sol, 0.1).psi, 0.46558, 5e-4); check('… electrons 0.3 µm into the n side (cm⁻³)', PN.at(j.sol, 0.3).n, 6.0834e15, 1e-3);
    check('… holes 30 nm into the p side (cm⁻³)', PN.at(j.sol, -0.03).p, 5.6740e16, 1e-3);
    check('1e16/1e16 at +0.6 V: peak field (kV/cm)', PN.junction(1e16, 1e16, 0.6).Emax / 1e3, 10.741, 1e-3); check('… barrier (V)', PN.junction(1e16, 1e16, 0.6).barrier, 0.1165, 0, 2e-4);
    check('1e15/1e15 at −5 V: peak field (kV/cm)', PN.junction(1e15, 1e15, -5).Emax / 1e3, 29.283, 1e-3);
    check('1e17/1e16 at −2.4 V: peak field (kV/cm)', PN.junction(1e17, 1e16, -2.4).Emax / 1e3, 93.719, 1e-3);
    check('tour “Forward bias”: barrier at +0.5 V (eV)', PN.junction(1e17, 1e16, 0.5).barrier, 0.28, 0, 0.005);
    check('tour “Soft edges”: Debye lengths differ by √10', PN.junction(1e16, 1e15, 0).LDn / PN.junction(1e16, 1e15, 0).LDp, Math.sqrt(10), 1e-9); }

  // ---- vacuum
  { // kinetic theory: molecular pipe and aperture conductances, v̄ = √(8RT/πM) for air (M = 28.96 g/mol) at 20 °C
    const vbar = Math.sqrt(8 * 8.314462618 * 293.15 / (Math.PI * 28.96e-3));                       // m/s
    check('pipe: (π/12)·v̄·d³/l in L/s for cm (source: 12.1)', VA.molecularConductance(1, 1e9) * 1e9, Math.PI / 12 * vbar * 0.1, 0.003);
    check('aperture: v̄/4 per cm² (source: 11.6), in the entrance term 12.1·d³/(4d/3)', VA.molecularConductance(1, 0) / (Math.PI / 4), vbar / 4 * 0.1, 0.005);
    const o = { V: 100, S: 300, d: 10, l: 30 }, c = VA.pumpDown({ ...o, mat: 'ss' }, 3.6e5), b = VA.pumpDown({ ...o, mat: 'baked' }, 3.6e5);
    // V·dp/dt = −S_eff(p)·p + Q(t) integrated with LSODA (rtol 1e-10)
    for (const [t, p] of [[600, 1.0736e-4], [3600, 2.4757e-5], [9700, 9.6541e-6], [36000, 2.6594e-6], [3.6e5, 2.6792e-7]]) check(`pump-down vs LSODA after ${t} s (Pa)`, VA.pAt(c, t), p, 2e-3);
    check('baked steel: plateau Q/S_eff vs LSODA (Pa)', VA.pAt(b, 3600), 2.6815e-8, 2e-3);
    { const s = VA.pumpDown({ V: 1000, S: 10, d: 1, l: 200, mat: 'ss' }, 3.6e5); check('smallest pump on the largest chamber: pressure first rises above 1 Pa (LSODA: 1.035 Pa after 10 min)', VA.pAt(s, 600), 1.0352, 2e-3); }
    // limitation on the page: the mean pipe pressure instead of the chamber pressure (pump-end pressure solved for in every step)
    check('with the mean pipe pressure the tour chamber is 8 % higher after 2 s (LSODA 4.356e-2 Pa)', 4.356e-2 / VA.pAt(c, 2), 1.08, 0, 0.015);
    check('… and the same after 10 s', 3.126e-4 / VA.pAt(c, 10), 1, 0, 0.002);
    // tour
    check('tour “The pipe limits the pump”: 10 cm × 30 cm leaves about 140 L/s', VA.sEff(300, VA.molecularConductance(10, 30)), 145, 0, 1);
    check('… 3 cm × 100 cm leaves about 3 L/s', VA.sEff(300, VA.molecularConductance(3, 100)), 3.1, 0, 0.05);
    truth('tour “A wider pipe”: 16 cm reaches half the pump speed, 14 cm does not', VA.sEff(300, VA.molecularConductance(16, 100)) >= 150 && VA.sEff(300, VA.molecularConductance(14, 100)) < 150);
    // Chiggiato 2017 (re-opened): Table 3 and the 1 m², 100 L/s example ("in the order of 10⁻⁸ mbar" after 10 h)
    check('Table 3: unbaked steel after 100 h (mbar·L/(s·cm²))', VA.MAT.ss.q1h / 100, 3e-11, 1e-12); check('Table 3: baked steel', VA.MAT.baked.q1h, 3e-12, 1e-12); check('Table 3: baked aluminium alloys', VA.MAT.albaked.q1h, 1e-13, 1e-12);
    check('example: 1 m², 100 L/s, 10 h (mbar)', 3e-10 * 1e4 / 100, 3e-8, 1e-12); }

  // ---- segregation: the mass balance d[(1 − f)·C_L]/df = −k₀·C_L integrated with RK4
  for (const [d, tab] of [['B', 1.58], ['P', 4.47], ['As', 5.01], ['Sb', 9.48]]) { const k = SEG.K_SEG[d];
    check(`Scheil ${d}: melt at f = 0.9 from the differential mass balance`, rk4((f, C) => (1 - k) * C / (1 - f), 1, 0, 0.9, 4000), SEG.CL(k, 0.9), 1e-8);
    check(`page table: C_s(0.9)/C_s(0) for ${d}`, SEG.CS(k, 0.9) / SEG.CS(k, 0), tab, 0, 0.005); }
  check('tour “Tail of the ingot”: P, 10 % of the melt holds 45 % of the dopant', 0.1 ** SEG.K_SEG.P, 0.447, 0, 0.001);

  // ---- diffusion: Crank–Nicolson solution of Fick's law (6001 nodes, 4000 steps per stage), trapezoidal R_s
  { const st = (dop, NB, T1, t1, T2, t2) => { const Dt1 = DF.D(dop, T1) * t1 * 60 * 1e8, Dt2 = DF.D(dop, T2) * t2 * 60 * 1e8, Cs = DF.solubility(dop, T1), pr = x => DF.driveIn(x, Cs, Dt1, Dt2), xj = DF.crossing(pr, NB, 2 * Math.sqrt(Dt1 + Dt2) * 6 + 0.01);
      return { Dt1, Dt2, Cs, xj, Cs2: pr(0), Rs: DF.sheetResistance(pr, NB, xj, dop === 'B' ? 'p' : 'n'), Q: DF.predepDose(Cs, Dt1) }; };
    const a = st('B', 1e15, 950, 30, 1100, 0), b = st('B', 1e15, 950, 30, 1100, 60), c = st('B', 1e15, 950, 30, 1150, 60), d = st('B', 1e15, 950, 30, 1100, 130), e = st('B', 1e15, 950, 30, 960, 60), f = st('P', 1e17, 1000, 60, 1200, 240);
    check('predeposition B 950 °C 30 min: x_j (µm)', a.xj, 0.1667, 1e-3); check('… R_s (Ω/□)', a.Rs, 234.7, 2e-3); check('… dose (cm⁻²)', a.Q, 4.567e14, 1e-3);
    check('+ 60 min at 1100 °C: x_j (µm)', b.xj, 1.391, 1e-3); check('… surface concentration (cm⁻³)', b.Cs2, 1.132e19, 2e-3); check('… R_s (Ω/□)', b.Rs, 174.1, 2e-3);
    check('+ 60 min at 1150 °C: x_j (µm)', c.xj, 2.266, 1e-3); check('… R_s (Ω/□)', c.Rs, 152.0, 2e-3);
    check('+ 60 min at 960 °C (D₂t₂ = 2.6·D₁t₁): x_j (µm)', e.xj, 0.3170, 2e-3); check('… surface concentration (cm⁻³)', e.Cs2, 5.460e19, 2e-3);
    check('P 1000 °C 60 min + 1200 °C 4 h into 1e17: x_j (µm)', f.xj, 6.688, 1e-3); check('… R_s (Ω/□)', f.Rs, 6.45, 3e-3);
    // tour and page
    check('tour “Gaussian approximation”: solution 960 °C gives D₂t₂/D₁t₁ below 4', e.Dt2 / e.Dt1, 2.62, 0, 0.02);
    check('tour “Temperature”: D(1150 °C)/D(1100 °C), boron (about 3×)', DF.D('B', 1150) / DF.D('B', 1100), 2.83, 0, 0.01); check('… phosphorus', DF.D('P', 1150) / DF.D('P', 1100), 3.00, 0, 0.01);
    check('tour “Sheet resistance”: solution 130 min gives x_j = 2 µm', d.xj, 2.0, 0, 0.1);
    check('page task 3: x_j grows 1.6–1.7×', c.xj / b.xj, 1.63, 0, 0.01);
    check('page table: D_B(1000 °C) (cm²/s)', DF.D('B', 1000), 1.4e-14, 0, 0.05e-14); check('page table: D_P(1000 °C)', DF.D('P', 1000), 1.3e-14, 0, 0.05e-14); check('page table: D_P(1100 °C)', DF.D('P', 1100), 1.6e-13, 0, 0.05e-13);
    check('page task 1: D_B(950 °C)', DF.D('B', 950), 3.8e-15, 0, 0.05e-15); check('page task 1: C_s(950 °C)', a.Cs, 1.55e20, 0, 0.005e20);
    // Plummer, Deal & Griffin, class handout no. 12 (1999), table of intrinsic diffusivities (re-opened)
    truth('diffusivity table equals the handout (B, P, As, Sb)', JSON.stringify(DF.DIFF) === JSON.stringify({ B: [[0.05, 3.5], [0.95, 3.5]], P: [[3.85, 3.66], [4.44, 4.00], [44.2, 4.37]], As: [[0.011, 3.44], [31.0, 4.15]], Sb: [[0.214, 3.65], [15.0, 4.08]] }));
    // solid solubility: the curves of the figure in the same handout (p. 4), read again from a 300 dpi rendering by their colour
    for (const [dop, T, C] of [['B', 900, 1.25e20], ['B', 950, 1.59e20], ['B', 1000, 2.06e20], ['B', 1100, 2.71e20], ['B', 1200, 2.72e20], ['P', 900, 6.82e20], ['P', 1000, 1.22e21], ['P', 1100, 1.35e21], ['P', 1200, 1.43e21]])
      check(`solubility of ${dop} at ${T} °C vs the figure (cm⁻³)`, DF.solubility(dop, T), C, 0.05);
    // limitations on the page
    { let worst = 0; for (let ex = 14; ex <= 20.0001; ex += 0.05) for (const [dp, cr] of [['P', 'n'], ['B', 'p']]) worst = Math.max(worst, Math.abs(1 / (1.602176634e-19 * 10 ** ex * DF.mobility(cr, 10 ** ex)) / FP.rho(dp, 10 ** ex) - 1));
      check('Arora mobility vs Thurber resistivity, 1e14–1e20: within 12 % (worst, at 1e20)', worst, 0.119, 0, 0.001); }
    check('Morin & Maita n_i vs Misiakos & Tsamakis at 300 K: 42 % higher', DF.ni(26.85) / SC.ni(300), 1.42, 0, 0.005); check('… at 700 K: 3 % higher', DF.ni(426.85) / SC.ni(700), 1.03, 0, 0.005); }

  // ---- implantation
  { // Ben Saleh et al., Tables 2, 3, 5 (re-opened; µm in the paper)
    for (const [ion, E, Rp, dRp] of [['B', 10, 40.0, 23.1], ['B', 50, 174.6, 64.2], ['B', 200, 574.9, 116.9], ['As', 20, 19.6, 6.9], ['As', 150, 99.7, 28.2], ['As', 200, 130.3, 35.5], ['P', 10, 16.9, 8.3], ['P', 80, 108.4, 39.9], ['P', 100, 134.2, 47.0], ['P', 200, 261.2, 76.1]]) {
      const r = IM.range(ion, 'Si', E); check(`${ion} ${E} keV in Si: R_p (nm)`, r.Rp, Rp, 1e-9); check(`${ion} ${E} keV in Si: ΔR_p (nm)`, r.dRp, dRp, 1e-9); }
    let lo = 9, hi = 0, slo = 9, shi = 0;
    for (const ion of ['B', 'P', 'As']) for (let E = 10; E <= 200; E += 1) { const s = IM.range(ion, 'Si', E).Rp, r = IM.range(ion, 'resist', E).Rp / s, x = IM.range(ion, 'sio2', E).Rp / s; lo = Math.min(lo, r); hi = Math.max(hi, r); slo = Math.min(slo, x); shi = Math.max(shi, x); }
    check('page note: range in resist / range in Si, lowest', lo, 1.7, 0, 0.03); check('… highest', hi, 2.0, 0, 0.03);
    check('page note: range in SiO₂ / range in Si, lowest (−12 %)', slo, 0.88, 0, 0.01); check('… highest (+10 %)', shi, 1.10, 0, 0.01);
    // limitation on the page: the part of the Gaussian above the surface, ½·erfc(R_p/(√2·ΔR_p))
    { const above = (ion, E) => { const r = IM.range(ion, 'Si', E); return 0.5 * IM.erfc(r.Rp / (Math.SQRT2 * r.dRp)); };
      check('boron 10 keV: 4 % of the Gaussian lies above the surface', above('B', 10), 0.042, 0, 0.002); check('phosphorus 10 keV: 2 %', above('P', 10), 0.021, 0, 0.002); check('arsenic 10 keV: 0.4 %', above('As', 10), 0.0042, 0, 0.0003);
      truth('… and less at every higher energy', ['B', 'P', 'As'].every(ion => { let prev = above(ion, 10); for (let E = 11; E <= 200; E++) { const a = above(ion, E); if (a > prev) return false; prev = a; } return true; })); }
    // tour
    check('tour “Energy sets the depth”: solution 93 keV (nm)', IM.range('B', 'Si', 93).Rp, 300, 0, 25);
    const rm = IM.range('B', 'resist', 30), m3 = IM.mask(1e15, rm, 300, 1e16), m45 = IM.mask(1e15, rm, 450, 1e16);
    check('tour “Masking”: B 30 keV in resist, R_p ≈ 200 nm', rm.Rp, 200, 0, 2); check('… ΔR_p ≈ 50 nm', rm.dRp, 50, 0, 1);
    truth('… 300 nm is not enough, 450 nm is', !m3.ok && m45.ok); check('… 2.3 % of the dose passes 300 nm (numerical integral of the Gaussian)', m3.pass, 2.275e-2, 2e-3);
    check('… needed thickness (nm, root of N(d) = N_B)', m3.need, 410.9, 1e-3);
    check('tour “Heavy and light ions”: arsenic is almost seven times heavier than boron-11', 74.92 / 11.01, 6.8, 0, 0.05); }

  // ---- oxidation: dx/dt = B/(A + 2x) integrated with LSODA; the same equation with RK4 here
  { const ox = (amb, T, ori, t, x0 = 0) => { const r = OX.rates(amb, T, ori); return OX.thickness(r, t, OX.tauOf(r, OX.startThickness(amb, x0))); };
    for (const [amb, T, ori, t, x0, x] of [['dry', 1000, '100', 1, 0, 0.05807], ['dry', 1000, '100', 30, 0, 0.46090], ['wet', 1000, '100', 1, 0, 0.38845], ['wet', 1080, '100', 1, 0, 0.59436], ['wet', 1100, '100', 0.25, 0, 0.28389],
      ['wet', 1100, '111', 0.25, 0, 0.31356], ['dry', 800, '111', 100, 0.5, 0.58110], ['wet', 1200, '111', 100, 0, 9.07442]]) {
      check(`${amb} ${T} °C (${ori}) ${t} h from ${x0 * 1000} nm vs LSODA (µm)`, ox(amb, T, ori, t, x0), x, 0, 6e-6);
      const r = OX.rates(amb, T, ori); check('… and vs RK4 of dx/dt = B/(A + 2x)', rk4((tt, xx) => r.B / (r.A + 2 * xx), OX.startThickness(amb, x0), 0, t, 40000), x, 0, 6e-6); }
    check('tour “Long oxidation”: 30 h gives about 8× the 1 h oxide', ox('dry', 1000, '100', 30) / ox('dry', 1000, '100', 1), 7.94, 0, 0.01);
    check('tour “Temperature”: 1 h of steam at 1000 °C grows about 390 nm', ox('wet', 1000, '100', 1) * 1000, 390, 0, 5); check('… solution 1080 °C grows about 600 nm', ox('wet', 1080, '100', 1) * 1000, 600, 0, 50);
    check('tour “Wafer orientation”: 15 min at 1100 °C, (100) (nm)', ox('wet', 1100, '100', 0.25) * 1000, 280, 0, 5); check('… (111) is 1.10× thicker, not 1.68×', ox('wet', 1100, '111', 0.25) / ox('wet', 1100, '100', 0.25), 1.10, 0, 0.01);
    check('tour “Time to a target”: solution 0.645 h reaches 500 nm (µm)', ox('wet', 1100, '100', 0.645), 0.5, 0, 0.001);
    { const r = OX.rates('dry', 1000, '100'); check('tour “Two rate limits”: where the limits cross the curve is at 0.62 A', OX.thickness(r, r.A * r.A / r.B, 0) / r.A, (Math.sqrt(5) - 1) / 2, 1e-12); }
    // Plummer, Deal & Griffin, class handout no. 10 (1999), table of rate constants (re-opened)
    truth('rate constants equal the handout (dry O₂ and H₂O rows)', OX.DG.dry.C1 === 7.72e2 && OX.DG.dry.E1 === 1.23 && OX.DG.dry.C2 === 6.23e6 && OX.DG.dry.E2 === 2.0 && OX.DG.wet.C1 === 3.86e2 && OX.DG.wet.E1 === 0.78 && OX.DG.wet.C2 === 1.63e8 && OX.DG.wet.E2 === 2.05);
    // air / SiO₂ / Si by the characteristic matrix (N = n − ik convention), same n and k
    for (const [d, l, R] of [[0, 550, 0.367336], [100, 550, 0.102025], [300, 450, 0.417173], [490, 633, 0.233619], [1000, 405, 0.358265]]) check(`reflectance, ${d} nm oxide at ${l} nm vs characteristic matrix`, OX.reflectance(d, l), R, 0, 2e-6);
    // M. A. Green 2008 as tabulated by refractiveindex.info (re-opened): the seven rows of the model
    for (const [l, nn, k] of [[400, 5.613, 0.296], [450, 4.691, 0.086302], [500, 4.294, 0.044165], [550, 4.077, 0.027968], [600, 3.940, 0.019934], [650, 3.844, 0.014431], [700, 3.772, 0.010528]]) {
      check(`Si n at ${l} nm (Green 2008)`, OX.nkSi(l)[0], nn, 1e-9); check(`Si k at ${l} nm (Green 2008)`, OX.nkSi(l)[1], k, 0, 6e-5); }
    // Wyman, Sloan & Shirley 2013, Listing 1 (re-opened; the listing uses reciprocal widths rounded to three figures)
    for (const [l, x, y, z] of [[450, 0.34375, 0.03341, 1.78139], [520, 0.06984, 0.70711, 0.08499], [550, 0.43371, 0.99446, 0.00876], [600, 1.05593, 0.63414, 0.00004], [650, 0.28363, 0.11005, 0]]) {
      check(`x̄(${l} nm) vs the published listing`, OX.cmf.xbar(l), x, 0, 3e-3); check(`ȳ(${l} nm)`, OX.cmf.ybar(l), y, 0, 3e-3); check(`z̄(${l} nm)`, OX.cmf.zbar(l), z, 0, 3e-3); }
    // limitation on the page: silicon n and k held constant outside 400–700 nm. With Green's rows at 380, 390, 750 and 780 nm (re-opened) the colour moves by at most 1 step in 255
    { const EXT = [[380, 6.616, 0.946], [390, 6.039, 0.445], [400, 5.613, 0.296], [450, 4.691, 0.0863], [500, 4.294, 0.0442], [550, 4.077, 0.0280], [600, 3.940, 0.0199], [650, 3.844, 0.0144], [700, 3.772, 0.0105], [750, 3.717, 0.0078185], [780, 3.691, 0.0063933]];
      const nk = l => { let i = 1; while (i < EXT.length - 1 && EXT[i][0] < l) i++; const a = EXT[i - 1], b = EXT[i], u = Math.min(1, Math.max(0, (l - a[0]) / (b[0] - a[0]))); return [a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2])]; };
      const Rext = (d, l) => { const n1 = OX.nSiO2(l), [n2, k2] = nk(l), r01 = (1 - n1) / (1 + n1), den = (n1 + n2) ** 2 + k2 * k2, re = ((n1 - n2) * (n1 + n2) - k2 * k2) / den, im = -2 * n1 * k2 / den, ph = 4 * Math.PI * n1 * d / l, c = Math.cos(ph), sn = Math.sin(ph), er = re * c - im * sn, ei = re * sn + im * c; return ((r01 + er) ** 2 + ei * ei) / ((1 + r01 * er) ** 2 + (r01 * ei) ** 2); };
      check('extended Si table reproduces the model inside 400–700 nm', Rext(300, 520), OX.reflectance(300, 520), 1e-12);
      let worst = 0; for (let d = 0; d <= 1000; d += 5) { const a = OX.oxideRGB(d), b = OX.rgbOf(l => Rext(d, l)); worst = Math.max(worst, ...a.map((x, i) => Math.abs(x - b[i]))); }
      check('oxide colour with Si data from 380 to 780 nm instead of 400–700 nm: largest change (steps of 255)', worst, 1, 0, 1); }
    check('Si consumed per oxide grown: (ρ/M)_SiO₂ / (ρ/M)_Si for 2.27 and 2.329 g/cm³', 2.27 / 60.084 / (2.329 / 28.0855), OX.SI_CONSUMED, 0.012); }

  // ---- four-point probe
  { // thin disc with an insulating edge: image sources at R²/x (two-dimensional potential), probes at ±s/2 and ±3s/2
    const cImg = ds => { const R = ds / 2, src = [[-1.5, 1], [1.5, -1]], all = src.concat(src.map(([x, s]) => [R * R / x, s])), phi = x => all.reduce((a, [x0, s]) => a - s * Math.log(Math.abs(x - x0)), 0) / (2 * Math.PI); return 1 / (phi(-0.5) - phi(0.5)); };
    for (const ds of [3.5, 5, 8, 12.6, 40]) check(`C(d/s = ${ds}) vs the image solution for a disc`, FP.cCircle(ds), cImg(ds), 1e-9);
    // thickness factor from the Hankel form V = (Iρ/π)·∫[J₀(ks) − J₀(2ks)]·coth(kw) dk (scipy quad), not the image series
    for (const [ws, F] of [[0.4, 0.99951], [0.5, 0.99736], [1.0, 0.92146], [1.25, 0.84905], [2.0, 0.63366]]) check(`F(w/s = ${ws}) vs the Hankel integral`, FP.fThick(ws), F, 0, 2e-5);
    // Thurber et al. 1981, Tables 9 and 12 (re-opened): 300 K coefficients are those of the model; the 23 °C columns give the page's "2–3 % lower"
    const rhoP23 = N => { const x = Math.log10(N / 1e16); return 10 ** ((-3.0769 + 2.2108 * x - 0.62272 * x * x + 0.057501 * x ** 3) / (1 - 0.68157 * x + 0.19833 * x * x - 0.018376 * x ** 3)) / (FP.Q * N); };
    const rhoB23 = N => (0.00209 + (0.02024 - 0.00209) / (1 + (N / 3.88e18) ** -0.737)) / (FP.Q * N);
    check('phosphorus, 1e14: 23 °C fit / 300 K fit', rhoP23(1e14) / FP.rho('P', 1e14), 0.969, 0, 0.002); check('boron, 1e14: 23 °C fit / 300 K fit', rhoB23(1e14) / FP.rho('B', 1e14), 0.972, 0, 0.002);
    check('phosphorus, 1e16: 23 °C fit / 300 K fit', rhoP23(1e16) / FP.rho('P', 1e16), 0.973, 0, 0.002);
    // NBS TN 555, Table 2 (re-opened)
    truth('ASTM F84-68T currents: 100, 10, 1, 0.1, 0.01 mA with limits 0.012, 0.6, 60, 1200 Ω·cm', JSON.stringify(FP.CURRENTS) === JSON.stringify([[0.012, 0.1], [0.6, 0.01], [60, 1e-3], [1200, 1e-4], [null, 1e-5]]));
    // tour and page
    const m0 = FP.measure({ dop: 'B', N: 1e16, w: 0.5, d: 300, s: 1.59, I: 1e-3 }), m8 = FP.measure({ dop: 'B', N: 1e16, w: 2, d: 8, s: 1.59, I: 1e-3 });
    check('tour start / page: 6.5 V across the 0.5 µm layer at 1 mA', m0.V, 6.55, 0, 0.05);
    check('tour “Small samples”: 8 mm is five probe spacings', m8.ds, 5, 0, 0.05); check('… C', m8.C, 3.373, 0, 0.002); check('… 4.532·V/I is 34 % too high', m8.naive / m8.Rs - 1, 0.34, 0, 0.01);
    check('… below 1 % from d/s = 40', FP.K_INF / FP.cCircle(40) - 1, 0.0054, 0, 0.0005);
    truth('tour “Thick samples”: F > 0.9 at s = 1.59 mm, F ≤ 0.9 at the solution s = 0.8 mm (w = 1 mm)', FP.fThick(1 / 1.59) > 0.9 && FP.fThick(1 / 0.8) <= 0.9);
    check('… correction under 0.3 % at w/s = 0.5', 1 - FP.fThick(0.5), 0.0026, 0, 0.0003);
    check('tour “From resistivity to doping”: 10 Ω·cm boron (cm⁻³)', FP.dopingFor('B', 10), 1.376e15, 2e-3); check('… the solution 1.38e15 gives (Ω·cm)', FP.rho('B', 1.38e15), 10, 0, 1.5);
    check('… boron/phosphorus resistivity at 1e14', FP.rho('B', 1e14) / FP.rho('P', 1e14), 3.05, 0, 0.02); check('… at 1e17', FP.rho('B', 1e17) / FP.rho('P', 1e17), 2.42, 0, 0.02); check('… at 1e19', FP.rho('B', 1e19) / FP.rho('P', 1e19), 1.53, 0, 0.02); check('… at 1e20', FP.rho('B', 1e20) / FP.rho('P', 1e20), 1.52, 0, 0.02);
    { const pr = FP.vdpPair(100, 4); check('tour “Van der Pauw”: R_A = 4·R_B, the simple average is 16 % too high', Math.PI * (pr.RA + pr.RB) / (2 * Math.LN2) / 100 - 1, 0.162, 0, 0.002); }
    check('page: depletion width in a 1e16 layer against 1e19, zero bias (µm)', SC.junction(1e19, 1e16, 0, 300).W, 0.34, 0, 0.005); check('… in a 1e14 layer (µm)', SC.junction(1e19, 1e14, 0, 300).W, 3.17, 0, 0.01); }
}

section('Edge cases found in the audit');
{
  const SC = W('semiconductor'), IM = W('implant'), FP = W('fourpoint');
  const j = SC.junction(1e14, 1e14, 0, 500);
  n++; { const ok = j.Vbi > 0 && j.Vbi < 0.05; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  V_bi stays positive when n_i exceeds the doping (1e14, 500 K): ${j.Vbi.toFixed(4)} V`); }
  check('V_bi unchanged for N ≫ n_i (1e17/1e16, 300 K) (V)', SC.junction(1e17, 1e16, 0, 300).Vbi, SC.kT(300) * Math.log(1e33 / SC.ni(300) ** 2), 1e-9);
  check('implant: no mask needed when the peak is below N_B (nm)', IM.mask(1e11, IM.range('B', 'resist', 200), 50, 1e18).need, 0, 0, 1e-12);
  n++; { const ok = Number.isNaN(FP.measure({ dop: 'B', N: 1e16, w: 1, d: 3, s: 1.59, I: 1e-3 }).C); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  four-point: no correction factor when the probe does not fit (d < 3s)`); }
}

section('Thin-film interference (Airy formula, colour, reflectometry)');
{
  const TF = W('interference');
  check('normal incidence equals the oxidation-page formula (300 nm SiO₂, 550 nm)', TF.reflectance('sio2', 300, 550, 0), OX.reflectance(300, 550), 1e-12);
  check('s and p agree at normal incidence', TF.stack('sio2', 300, 550, 0).Rs, TF.stack('sio2', 300, 550, 0).Rp, 1e-12);
  check('no film: bare Si, R = |(N − 1)/(N + 1)|² at 550 nm (Green 2008: 4.077 + 0.028i)', TF.reflectance('sio2', 0, 550), ((4.077 - 1) ** 2 + 0.028 ** 2) / ((4.077 + 1) ** 2 + 0.028 ** 2), 1e-9);
  check('half-wave film is absent: R = R(bare Si)', TF.reflectance('sio2', 550 / (2 * OX.nSiO2(550)), 550), TF.reflectance('sio2', 0, 550), 1e-9);
  check('n(Si₃N₄) at 632.8 nm (Philipp 1973: 2.01)', TF.nSi3N4(632.8), 2.01, 0.002);
  // quarter-wave film on a (nearly) real substrate: R = ((n₀n₂ − n₁²)/(n₀n₂ + n₁²))²
  { const n1 = TF.nSi3N4(600), n2 = OX.nkSi(600)[0]; check('quarter-wave nitride at 600 nm vs closed form (k of Si neglected)', TF.reflectance('si3n4', TF.quarterWave('si3n4', 600), 600), ((n2 - n1 * n1) / (n2 + n1 * n1)) ** 2, 0, 2e-4); }
  // Brewster angle of bare Si at 650 nm: tan θ_B = n → R_p almost zero (k is small)
  { const thB = Math.atan(OX.nkSi(650)[0]) * 180 / Math.PI; n++; const rp = TF.stack('sio2', 0, 650, thB).Rp; const ok = rp < 1e-4; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  bare Si at the Brewster angle ${thB.toFixed(1)}°: R_p = ${rp.toExponential(1)} < 1e-4`); }
  check('energy: R_s ≥ R_p at oblique incidence (bare Si, 60°)', Math.sign(TF.stack('sio2', 0, 550, 60).Rs - TF.stack('sio2', 0, 550, 60).Rp), 1, 0);
  { const e = TF.extrema('sio2', 1000).min; check('reflectometry: two neighbouring minima return the thickness (nm)', TF.thicknessFromPair('sio2', e[0].lambda, e[1].lambda), 1000, 1e-9);
    check('minima of the 1000 nm oxide (nm)', e[0].lambda, 647.4, 2e-4); check('… second', e[1].lambda, 531.2, 2e-4);
    // the analytic minimum is a minimum of the computed spectrum (the dispersion of Si shifts it by < 2 nm)
    let lm = 0, rm = 1; for (let l = 600; l <= 690; l += 0.1) { const r = TF.reflectance('sio2', 1000, l); if (r < rm) { rm = r; lm = l; } }
    check('numerical minimum of R(λ) vs interference condition (nm)', lm, e[0].lambda, 0, 2); }
  check('page task 1: λ/4n at 550 nm, SiO₂ (nm)', TF.quarterWave('sio2', 550), 94.2, 1e-3);
  check('page task 2: constant-index estimate (nm)', 647 * 531 / (2 * 1.46 * 116), 1014, 1e-3);
  check('page task 3: cos θ₁ at 60° in SiO₂', TF.stack('sio2', 300, 550, 60).cos1, 0.805, 1e-3);
  check('page task 3: minimum moves 583 → 472 nm', TF.extrema('sio2', 300, 60).min[0].lambda, 472, 2e-3);
  check('page task 4: quarter-wave nitride for 600 nm (nm)', TF.quarterWave('si3n4', 600), 74.4, 1e-3);
  check('page task 4: quarter-wave oxide still reflects 9 %', TF.reflectance('sio2', TF.quarterWave('sio2', 600), 600), 0.09, 0.02);
  // Pliskin & Conrad colour chart: ~100 nm oxide is violet/blue (blue channel dominant), ~200 nm light gold (blue lowest)
  { const a = TF.rgb('sio2', 100), b = TF.rgb('sio2', 200); n++; const ok = a[2] > a[0] && a[2] > a[1] && b[2] < b[0] && b[2] < b[1]; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  colour chart: 100 nm bluish (${a}), 200 nm yellowish (${b})`); }
  // second, numerical check (2026-12-24)
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    // independent method: characteristic matrix of the film (Born & Wolf §1.6.2) with complex arithmetic written out here,
    // for both polarisations at oblique incidence on the absorbing substrate
    const C = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
      div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
      sqrt: a => { const r = Math.hypot(a[0], a[1]), re = Math.sqrt((r + a[0]) / 2), im = Math.sqrt(Math.max(0, (r - a[0]) / 2)); return [re, a[1] < 0 ? -im : im]; } };
    const matrix = (film, d, l, th, pol) => {
      const n1 = TF.FILMS[film].n(l), N2 = OX.nkSi(l), s0 = Math.sin(th * Math.PI / 180), c0 = Math.cos(th * Math.PI / 180), c1 = Math.sqrt(1 - (s0 / n1) ** 2);
      const c2 = C.sqrt(C.sub([1, 0], C.div([s0 * s0, 0], C.mul(N2, N2))));
      const e0 = pol === 's' ? [c0, 0] : [1 / c0, 0], e1 = pol === 's' ? n1 * c1 : n1 / c1, e2 = pol === 's' ? C.mul(N2, c2) : C.div(N2, c2);
      const del = 2 * Math.PI * n1 * d * c1 / l, co = Math.cos(del), si = Math.sin(del);
      const B = C.add([co, 0], C.mul([0, -si / e1], e2)), Cc = C.add([0, -e1 * si], C.mul([co, 0], e2));      // [B; C] = M·[1; η₂]
      const r = C.div(C.sub(C.mul(e0, B), Cc), C.add(C.mul(e0, B), Cc)); return r[0] * r[0] + r[1] * r[1]; };
    for (const [film, d, l, th] of [['sio2', 300, 472, 60], ['si3n4', 300, 450, 45], ['si3n4', 500, 700, 75], ['sio2', 100, 550, 0]]) {
      const st = TF.stack(film, d, l, th);
      check(`characteristic matrix vs Airy sum, ${film} ${d} nm, ${l} nm, ${th}°: R_s`, st.Rs, matrix(film, d, l, th, 's'), 1e-9);
      check('… R_p', st.Rp, matrix(film, d, l, th, 'p'), 1e-9); }
    check('Sellmeier constants of Malitson and of Bååk as read on refractiveindex.info: n(SiO₂, 550 nm)', OX.nSiO2(550), 1.4599, 1e-4); check('… n(Si₃N₄, 550 nm)', TF.nSi3N4(550), 2.0232, 1e-4);
    // Green 2008, rows between the 50 nm rows of the site's table (read on refractiveindex.info on 2026-12-24): the straight
    // lines of the table lie above the curve in the blue. Pinned as an upper bound, so that a finer table will pass too.
    for (const [l, ng, kg, tol] of [[430, 4.949, 0.138, 0.025], [470, 4.497, 0.062086, 0.01], [530, 4.151, 0.033108, 0.005], [580, 3.988, 0.022524, 0.003], [630, 3.879, 0.016444, 0.002]])
      check(`Si table at ${l} nm: n within ${100 * tol} % of Green’s ${ng}`, OX.nkSi(l)[0], ng, tol);
    { const bare = (nn, k) => ((nn - 1) ** 2 + k * k) / ((nn + 1) ** 2 + k * k);
      check('… effect on the reflectance of bare Si at 430 nm: below 0.01 (absolute)', TF.reflectance('sio2', 0, 430), bare(4.949, 0.138), 0, 0.01);
      check('… at 470 nm: 0.003', TF.reflectance('sio2', 0, 470) - bare(4.497, 0.062086), 0.003, 0, 5e-4);
      check('… at 530 nm: below 0.002', TF.reflectance('sio2', 0, 530), bare(4.151, 0.033108), 0, 0.002); }
    yes('tour “Growing the film” (ask): one minimum in the visible range at 300 nm, three at 900 nm', TF.extrema('sio2', 300).min.length === 1 && TF.extrema('sio2', 900).min.length === 3);
    check('… the one at 300 nm lies at 583 nm', TF.extrema('sio2', 300).min[0].lambda, 583, 1e-3);
    check('tour “A denser film”: 300 nm of nitride hold 2.2 wavelengths of path difference at 550 nm', 2 * TF.nSi3N4(550) * 300 / 550, 2.2, 0.01); check('… the oxide 1.6', 2 * OX.nSiO2(550) * 300 / 550, 1.6, 0.01);
    yes('tour “Antireflection coating” (task): under 5 % at 550 nm at the solution 68 nm, not at 300 nm or without a film', TF.reflectance('si3n4', 68, 550) < 0.05 && TF.reflectance('si3n4', 300, 550) > 0.05 && TF.reflectance('si3n4', 0, 550) > 0.05);
    check('… 68 nm is the quarter-wave thickness at 550 nm', TF.quarterWave('si3n4', 550), 68, 0.002);
    { const e = TF.extrema('sio2', 520).min;
      yes('tour “Reflectometry” (task): the solution 520 nm has exactly two minima, within 10 nm of 606 and 436 nm; the start (1000 nm) has three', e.length === 2 && Math.abs(e[0].lambda - 606) <= 10 && Math.abs(e[1].lambda - 436) <= 10 && TF.extrema('sio2', 1000).min.length === 3); }
    yes('tour “Reflectometry”: below about 70 nm of oxide no minimum is left in the visible range', TF.extrema('sio2', 67).min.length === 0 && TF.extrema('sio2', 70).min.length === 1);
    { const low = (d, a, b) => { let lm = 0, rm = 1; for (let l = a; l <= b; l += 0.1) { const r = TF.reflectance('sio2', d, l); if (r < rm) { rm = r; lm = l; } } return lm; };
      check('limitation: lowest point of the spectrum of 100 nm of oxide at 609 nm (condition: 583 nm)', low(100, 450, 700), 609, 0, 1.5);
      check('… of 300 nm at 587 nm', low(300, 500, 700), 587, 0, 1.5); }
    check('page task 2: the pair formula with dispersion gives 1000 nm for 647 and 531 nm', TF.thicknessFromPair('sio2', 647, 531), 1000, 2e-3);
    check('page task 4: quarter-wave nitride at 600 nm reflects about 0.02 %', TF.reflectance('si3n4', TF.quarterWave('si3n4', 600), 600), 0.0002, 0, 1e-4);
    check('page task 4: bare silicon 35 % at 600 nm', TF.reflectance('sio2', 0, 600), 0.35, 0.02); }
}

section('Electromigration (Black, lognormal, Blech)');
{
  const EM = W('electromigration');
  check('n = 2: twice the current density, a quarter of the life', EM.accel(0.84, 2, 2, 250, 1, 250), 4, 1e-12);
  check('temperature term 250 → 125 °C, 0.84 eV (hand: exp(9748·(1/398.15 − 1/523.15)))', EM.accel(0.84, 2, 1, 250, 1, 125), Math.exp(0.84 / 8.617333e-5 * (1 / 398.15 - 1 / 523.15)), 1e-12);
  check('page task 1: acceleration factor', EM.accel(0.84, 2, 2, 250, 0.2, 125), 3.47e4, 2e-3);
  check('Φ⁻¹(0.001) = −3.0902', EM.PhiInv(0.001), -3.0902, 1e-4);
  check('Φ(Φ⁻¹(0.3)) = 0.3', EM.Phi(EM.PhiInv(0.3)), 0.3, 1e-6);
  check('lognormal: half failed at t50', EM.failed(100, 100, 0.5), 0.5, 1e-7);
  check('lognormal: Φ(1) = 0.8413 failed at t50·e^σ', EM.failed(100 * Math.exp(0.5), 100, 0.5), 0.8413, 1e-4);
  const e = EM.evaluate({ metal: 'alLarge', jT: 2, TT: 250, t50T: 100, jU: 0.2, TU: 125, sigma: 0.5, L: 100, F: 0.001, life: 10 });
  check('page task 1: median life in use (years)', e.t50U / EM.HOURS_PER_YEAR, 396, 2e-3);
  check('page task 2: 0.1 % life (years)', e.tFU / EM.HOURS_PER_YEAR, 84.5, 2e-3);
  check('page task 2: j_max for 10 years (MA/cm²)', e.jMax, 0.58, 5e-3);
  check('j_max really gives the target life', EM.timeAt(0.001, EM.t50At(0.84, 2, 100, 2, 250, e.jMax, 125), 0.5), 10 * EM.HOURS_PER_YEAR, 1e-9);
  const f = EM.evaluate({ metal: 'alFine', jT: 2, TT: 250, t50T: 100, jU: 0.2, TU: 125, sigma: 0.5, L: 100, F: 0.001, life: 10 });
  check('page task 3: fine-grained Al, temperature factor', f.AFT, 28.3, 2e-3);
  check('page task 3: 0.1 % life (years)', f.tFU / EM.HOURS_PER_YEAR, 6.9, 5e-3);
  check('page task 4: Blech length Cu at 1 MA/cm² (µm)', EM.blechLength(3700, 1), 37, 1e-12);
  check('page task 4: Blech length Al at 0.2 MA/cm² (µm)', EM.blechLength(1260, 0.2), 63, 1e-12);
  check('j·L of 0.2 MA/cm² × 100 µm (A/cm)', EM.jL(0.2, 100), 2000, 1e-12);
  // second, numerical check (2026-12-24)
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    { // independent of the erf and Φ⁻¹ approximations: Simpson integration of the normal density up to ln(t/t50)/σ
      const z = Math.log(e.tFU / e.t50U) / 0.5, N = 20000, a = -12, h = (z - a) / N, f = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); let sum = f(a) + f(z);
      for (let i = 1; i < N; i++) sum += f(a + i * h) * (i % 2 ? 4 : 2);
      check('the 0.1 % life really leaves 0.1 % failed (normal density integrated by Simpson’s rule)', sum * h / 3, 0.001, 1e-5); }
    check('units: 1 MA/cm² × 1 µm = 100 A/cm', EM.jL(1, 1), 100, 1e-12);
    check('k_B in eV/K from the SI values k/e', EM.K_EV, 1.380649e-23 / 1.602176634e-19, 1e-7);
    check('a year of 365.25 days in hours', EM.HOURS_PER_YEAR, 365.25 * 24, 1e-12);
    yes('Blech products as tabulated by Liu & Lin (arXiv:1908.01170, Table I, opened 2026-12-24): Al 1260 A/cm at 350 °C', EM.METALS.alLarge.jLc === 1260 && EM.METALS.alFine.jLc === 1260 && EM.METALS.alGlass.jLc === 1260);
    check('tour “The electron wind”: 2 MA/cm² is some two thousand times 16 A in 1.5 mm²', 2e6 / (16 / 0.015), 2000, 0.1);
    check('tour “Failure and its statistics” (ask): 15 % failed after 60 h (t₅₀ 100 h, σ 0.5)', EM.failed(60, 100, 0.5), 0.15, 0.03);
    check('tour “Current density” (ask): twice the current density, a quarter of the 0.1 % life', EM.evaluate({ metal: 'alLarge', jT: 2, TT: 250, t50T: 100, jU: 0.4, TU: 125, sigma: 0.5, L: 100, F: 0.001, life: 10 }).tFU / e.tFU, 0.25, 1e-9);
    { const g = EM.evaluate({ metal: 'alLarge', jT: 2, TT: 250, t50T: 100, jU: 0.5, TU: 125, sigma: 0.5, L: 100, F: 0.001, life: 10 });
      yes('tour “The current limit” (task): at the solution 0.5 MA/cm² the 0.1 % life lies between 10 and 20 years; at the start (0.2) it is above 20', g.ok && g.tFU <= 2 * g.target && e.tFU > 2 * e.target);
      check('… 13.5 years', g.tFU / EM.HOURS_PER_YEAR, 13.5, 0.005); }
    check('tour “Microstructure” (ask): fine-grained Al with the same test result lives 12 times shorter in use', e.t50U / f.t50U, e.AFT / f.AFT, 1e-9); check('… 32 years', f.t50U / EM.HOURS_PER_YEAR, 32, 0.02);
    check('tour “Copper lines”: (j_test/j_use)^1.2 = 15.8 for a factor of ten in current density', EM.evaluate({ metal: 'cu', jT: 2, TT: 250, t50T: 100, jU: 0.2, TU: 125, sigma: 0.5, L: 200, F: 0.001, life: 10 }).AFj, 15.8, 0.005);
    yes('tour “Short lines live forever” (task): 20 µm at 0.2 MA/cm² is below the threshold of 1260 A/cm, 100 µm is not', EM.evaluate({ metal: 'alLarge', jT: 2, TT: 250, t50T: 100, jU: 0.2, TU: 125, sigma: 0.5, L: 20, F: 0.001, life: 10 }).immortalU && !e.immortalU); }
}

section('Soft bake (residual solvent, PAC decomposition)');
{
  const SB = W('softbake');
  check('D(70 °C) from E_d = 5.62 kcal/mol vs fitted 8.22e-11 cm²/s', SB.diffusivity(70), 8.22e-11, 0.03);
  check('D(110 °C) vs fitted 1.94e-10 cm²/s', SB.diffusivity(110), 1.94e-10, 0.03);
  check('plateau at 90 °C = start of the series − M∞ (wt%)', SB.W0 - SB.desorbable(90), 28.3 - 12.3, 1e-9);
  check('as-spun solvent: mean start of the three series (wt%)', SB.W_START.reduce((a, b) => a + b) / 3, SB.W0, 1e-9);
  check('slab desorption: series and √t limit agree where they meet', SB.slabFraction(1e-10, 1.3), SB.slabFraction(1e-10, 1.35), 0.03);
  check('slab desorption: complete for t ≫ l²/D', SB.slabFraction(1.32e-10, 5000), 1, 1e-9);
  // the law against the measured points of Gardiner et al. 1997, Fig. 2 (read from the figure, ±0.5 wt%)
  for (const [T, mn, w] of [[90, 1, 18.2], [90, 1.5, 17.9], [90, 2.5, 16.4], [90, 4, 16.5], [90, 7, 15.6], [110, 0.75, 14.5], [110, 1, 13.2], [110, 1.5, 12.5], [110, 2.5, 11.8], [70, 1, 22.2], [70, 2, 20.6], [70, 3, 20.4], [70, 6, 20.1], [70, 10, 19]]) check(`solvent after ${mn} min at ${T} °C vs measurement (wt%)`, SB.solvent(T, mn * 60), w, 0, 0.95);
  check('PAC lost in a 30 min oven bake at 100 °C (Inside PROLITH: 11 %)', 1 - SB.pacLeft(100, 1800), 0.11, 0.02);
  check('page task 1: solvent after 60 s at 100 °C (wt%)', SB.solvent(100, 60), 15.6, 5e-3);
  check('page task 1: relative thickness', SB.thickness(15.6), 0.858, 1e-3);
  check('tour: plateau at 100 °C (wt%)', SB.W0 - SB.desorbable(100), 13.8, 1e-3); check('tour: 90 s at 125 °C (wt%)', SB.solvent(125, 90), 8.5, 5e-3);
  check('tour task: 110 °C for 60 s dries to 13.5 wt% or less', SB.solvent(110, 60) <= 13.5 ? 1 : 0, 1, 0);
  check('page task 2: K_T at 100 °C (1/min)', SB.kPac(100) * 60, 3.8e-3, 0.02);
  check('page task 2: 1 min at 100 °C (%)', 100 * (1 - SB.pacLeft(100, 60)), 0.38, 0.02);
  check('page task 3: rate ratio 110/100 °C', SB.kPac(110) / SB.kPac(100), 2.9, 0.01);
  check('page task 4: plateau at 70 °C (wt%)', SB.state({ mode: 'hotplate', T: 70, t: 600 }).plateau, 19.8, 3e-3);
  check('oven: nothing happens during the warm-up', SB.state({ mode: 'oven', T: 90, t: 200, warmup: 300 }).w, SB.W0, 1e-12);
  check('tour “Fresh from the spinner”: solvent after the first 5 s at 100 °C (wt%)', SB.solvent(100, 5), 23.7, 3e-3);
  check('“Run bake” in the oven (default 100 °C, warm-up 300 s) ends 600 s past the warm-up: at the plateau (wt%)', SB.state({ mode: 'oven', T: 100, t: 900, warmup: 300 }).w, 13.8, 5e-3);
  check('the default 60 s lie inside the warm-up of the oven: film unchanged (wt%)', SB.state({ mode: 'oven', T: 100, t: 60, warmup: 300 }).w, SB.W0, 1e-12);
  check('as-spun film: relative thickness 1', SB.thickness(SB.W0), 1, 1e-12);
  { // second numerical check (2026-12-24): the series against a finite-volume solution of the diffusion equation in the
    // film (no flux into the wafer, zero concentration at the surface), and the numbers that were corrected on the page
    const fv = (D, t, l, N = 60) => { const dz = l / N, dt = 0.2 * dz * dz / D, c = new Float64Array(N).fill(1); let tt = 0;
      while (tt < t) { const h = Math.min(dt, t - tt), q = new Float64Array(N + 1); for (let i = 1; i < N; i++) q[i] = -D * (c[i] - c[i - 1]) / dz; q[N] = D * c[N - 1] / (dz / 2);
        for (let i = 0; i < N; i++) c[i] -= h * (q[i + 1] - q[i]) / dz; tt += h; }
      return 1 - c.reduce((x, y) => x + y) / N; };
    for (const [T, t] of [[100, 60], [70, 60], [110, 90], [130, 5], [100, 5]]) check(`slab series vs numerical diffusion equation, ${T} °C, ${t} s (fraction desorbed)`, SB.slabFraction(SB.diffusivity(T), t), fv(SB.diffusivity(T), t, SB.L_FILM), 2e-3);
    check('gas constant in kcal/(mol·K) = 8.314462618 J/(mol·K) / 4184', SB.R, 8.314462618 / 4184, 1e-6);
    check('page task 2: the 30 min oven bake costs 28 times the 1 min hotplate bake', (1 - SB.pacLeft(100, 1800)) / (1 - SB.pacLeft(100, 60)), 28, 0.02);
    check('tour “Too hot”: 90 s at 125 °C destroys almost twenty times as much as 60 s at 100 °C', (1 - SB.pacLeft(125, 90)) / (1 - SB.pacLeft(100, 60)), 19, 0.02);
    check('E_d from the two fitted D of the paper (70 and 110 °C) = 5.62 kcal/mol', Math.log(1.94e-10 / 8.22e-11) * SB.R / (1 / 343.15 - 1 / 383.15), 5.62, 0.005);
    check('diffusion time l²/D at 100 °C (s): cm² / (cm²/s)', SB.state({ mode: 'hotplate', T: 100, t: 60 }).tau, 81, 0.01); }
}

section('Stress migration (McPherson–Dunn creep model)');
{
  const SM = W('stressmigration'), cu = SM.PRESETS.cu, al = SM.PRESETS.alsi;
  check('Cu: maximum rate at ≈ 190 °C (Ogawa et al. 2002)', SM.peak(cu.T0, cu.N, cu.Ea), 190, 0, 1);
  check('McPherson 2019, example: Q = n·k·T²/(T0 − T) = 0.74 eV for 3.2, 190 °C, 270 °C', 3.2 * SM.K_EV * 463.15 ** 2 / 80, 0.74, 5e-3);
  check('E_eff is zero at the maximum', SM.eaEff(SM.peak(cu.T0, cu.N, cu.Ea), cu.T0, cu.N, cu.Ea), 0, 0, 1e-9);
  { const Tp = SM.peak(cu.T0, cu.N, cu.Ea); n++; const ok = SM.rate(Tp, 270, 3.2, 0.74) > SM.rate(Tp - 2, 270, 3.2, 0.74) && SM.rate(Tp, 270, 3.2, 0.74) > SM.rate(Tp + 2, 270, 3.2, 0.74); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  the analytic maximum is a maximum of R(T)`); }
  // McPherson 2019, ch. 12 problem: n = 3, Q = 0.75 eV, T0 = 270 °C → apparent activation energy 0.37 eV between 190 and 105 °C
  check('apparent E_a between 190 and 105 °C (textbook problem: 0.37 eV)', Math.log(SM.rate(190, 270, 3, 0.75) / SM.rate(105, 270, 3, 0.75)) * SM.K_EV / (1 / 378.15 - 1 / 463.15), 0.37, 0.02);
  check('no voiding at or above T0', SM.rate(270, 270, 3.2, 0.74), 0, 0, 0);
  check('page: Al–Si maximum (°C)', SM.peak(al.T0, al.N, al.Ea), 165, 0, 1);
  check('page task 2: AF of a 190 °C bake against 105 °C', SM.lifeRatio(105, 190, 270, 3.2, 0.74), 6.4, 0.01);
  check('page task 3: AF of a 250 °C bake', SM.lifeRatio(105, 250, 270, 3.2, 0.74), 0.63, 0.01);
  check('page task 4: E_eff of Al–Si at 105 °C (eV)', SM.eaEff(105, al.T0, al.N, al.Ea), 0.35, 0.02);
  // second, numerical check (2026-12-24)
  { const yes = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
    for (const p of [cu, al]) { let Tm = 0, rm = 0; for (let T = 25; T < p.T0; T += 0.01) { const r = SM.rate(T, p.T0, p.N, p.Ea); if (r > rm) { rm = r; Tm = T; } }
      check(`${p.short}: the maximum found by scanning R(T) in 0.01 K steps vs the root of the quadratic (°C)`, SM.peak(p.T0, p.N, p.Ea), Tm, 0, 0.02); }
    { const T = 105, h = 0.01, x = t => 1 / (SM.K_EV * (t + 273.15));
      check('apparent activation energy as the slope −d ln R/d(1/kT), taken numerically at 105 °C (eV)', -(Math.log(SM.rate(T + h, 270, 3.2, 0.74)) - Math.log(SM.rate(T - h, 270, 3.2, 0.74))) / (x(T + h) - x(T - h)), SM.eaEff(T, 270, 3.2, 0.74), 1e-6); }
    check('page task 1: N/(T₀ − T) at 190 °C (1/K)', 3.2 / 80, 0.74 / (SM.K_EV * 463.15 ** 2), 2e-3);
    check('page task 2: stress factor (80/165)^3.2', (80 / 165) ** 3.2, 0.099, 0.01); check('… diffusion factor', SM.diffusionTerm(190, 0.74) / SM.diffusionTerm(105, 0.74), 64.5, 2e-3);
    check('… 1000 h of bake stand for about nine months of use (months of 730.5 h)', 1000 * SM.lifeRatio(105, 190, 270, 3.2, 0.74) / 730.5, 9, 0.05);
    check('page task 3: diffusion gains a factor 541 at 250 °C', SM.diffusionTerm(250, 0.74) / SM.diffusionTerm(105, 0.74), 541, 2e-3);
    check('model header: the 0.4 eV of the 1987 abstract is the apparent energy of Al–Si near 87 °C (eV)', SM.eaEff(87, al.T0, al.N, al.Ea), 0.4, 0.005);
    yes('tour “The worst temperature” (task): the solution 190 °C lies within 5 K of the maximum, the start (150 °C) does not', Math.abs(190 - SM.peak(cu.T0, cu.N, cu.Ea)) <= 5 && Math.abs(150 - SM.peak(cu.T0, cu.N, cu.Ea)) > 5);
    yes('tour “Hotter is slower” (task): at the solution 250 °C the bake is slower than use at 105 °C; at 190 °C it is faster', SM.lifeRatio(105, 250, 270, 3.2, 0.74) < 1 && SM.lifeRatio(105, 190, 270, 3.2, 0.74) > 1);
    check('tour “A slow test” (ask): about 6× at 190 °C against 105 °C', SM.lifeRatio(105, 190, 270, 3.2, 0.74), 6, 0.07);
    yes('tour “Aluminium lines” (ask): the Al–Si maximum (165 °C) lies below the copper one (190 °C)', SM.peak(al.T0, al.N, al.Ea) < SM.peak(cu.T0, cu.N, cu.Ea)); }
}

section('Development (Dill exposure, Mack rate, front propagation)');
{
  const DV = W('development'), S = DV.MACK.pb70, S2 = DV.MACK.pb100;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  check('surface: m = exp(−C·E), 100 mJ/cm²', DV.mSurface(100), Math.exp(-2.39), 1e-12);
  check('page task 1: dose for m = 0.5 (mJ/cm²)', Math.log(2) / DV.DILL.C, 29.0, 2e-3);
  // the reduced equation in depth against stepping Dill's two equations through the exposure
  { const a = DV.pacProfile(60, 1.2, 40), b = DV.pacBrute(60, 1.2, 400, 8000); check('m at the substrate: reduced equation vs brute force', a[40], b[400], 2e-3); }
  { const a = DV.pacProfile(200, 3, 80), b = DV.pacBrute(200, 3, 400, 8000); check('same for 3 µm, 200 mJ/cm²', a[80], b[400], 3e-3); }
  // weak exposure: Beer–Lambert with the unbleached absorption A + B → 1 − m(d) ≈ C·E·exp(−(A+B)·d)
  check('weak-exposure limit (E = 0.01)', 1 - DV.pacProfile(0.01, 1.2, 80)[80], DV.DILL.C * 0.01 * Math.exp(-(DV.DILL.A + DV.DILL.B) * 1.2), 2e-3);
  check('page task 2: unbleached transmission of 1.2 µm', Math.exp(-(DV.DILL.A + DV.DILL.B) * 1.2), 0.23, 0.01);
  check('page task 2: bleached transmission', Math.exp(-DV.DILL.B * 1.2), 0.77, 0.01);
  truth('no exposure leaves m = 1 at every depth', DV.pacProfile(0, 1.2, 40).every(m => m === 1));
  // Mack rate: limits, and the inflection point at m_TH (the meaning of the parameter)
  check('r(m = 1) = r_min', DV.rate(1, S), S.rmin, 1e-12);
  check('r(m = 0) = r_max + r_min', DV.rate(0, S), S.rmax + S.rmin, 1e-12);
  { const h = 1e-3, d2 = m => (DV.rate(m + h, S) - 2 * DV.rate(m, S) + DV.rate(m - h, S)); truth('inflection of r(m) at m_TH = 0.61', d2(0.61 - 0.02) * d2(0.61 + 0.02) < 0 && Math.abs(d2(0.61)) < Math.abs(d2(0.55)) / 5); }
  check('Mack 1987: r_max/r_min, prebake 70 °C', S.rmax / S.rmin, 367, 2e-3);
  check('Mack 1987: r_max/r_min, prebake 100 °C', S2.rmax / S2.rmin, 10.5, 1e-9);
  check('page task 3: a (70 °C set)', 7 / 5 * 0.39 ** 6, 0.0049, 0.01);
  check('page task 3: r(0.3) (nm/s)', 1000 * DV.rate(0.3, S), 53, 0.01);
  check('page task 3: r(0.61) (nm/s)', 1000 * DV.rate(0.61, S), 23, 0.01);
  check('page task 3: r(0.8) (nm/s)', 1000 * DV.rate(0.8, S), 0.86, 0.01);
  // development of a large open area
  check('unexposed film: depth = r_min·t (dark erosion, 60 s, nm)', 1000 * DV.depth(0, 1.2, 60, S), 9, 1e-6);
  check('page task 4: dark erosion, 100 °C set (nm)', 1000 * DV.depth(0, 1.2, 60, S2), 120, 1e-6);
  check('saturated exposure: clear time → d/(r_max + r_min) (s)', DV.clearTime(1e4, 1.2, S), 1.2 / (S.rmax + S.rmin), 1e-3);
  { const Dc = DV.doseToClear(1.2, 60, S); check('dose to clear inverts the clear time (s)', DV.clearTime(Dc, 1.2, S), 60, 1e-4);
    const c = DV.contrast(1.2, 60, S); check('γ = 1/log10(D_c/D_0)', 1 / Math.log10(c.Dc / c.D0), c.gamma, 1e-9);
    check('page task 5 and tour: D_c, 1.2 µm, 60 s (mJ/cm²)', c.Dc, 44, 0.02); check('page task 5: D_0', c.D0, 14, 0.03); check('page task 5: γ', c.gamma, 2.1, 0.03);
    check('page task 5: D_c for 2 µm', DV.doseToClear(2, 60, S), 85, 0.01);
    check('tour “Time against dose”: D_c at 120 s is a seventh lower', 1 - DV.doseToClear(1.2, 120, S) / c.Dc, 1 / 7, 0.05);
    check('tour “Too little dose”: 25 mJ/cm², 60 s develops about half (µm)', DV.depth(25, 1.2, 60, S), 0.6, 0.1);
    truth('more time never raises the dose to clear', DV.doseToClear(1.2, 120, S) < c.Dc && DV.doseToClear(1.2, 30, S) > c.Dc); }
  // front propagation on the grid
  { const flat = new Array(21).fill(1);
    const R = DV.develop2D({ I: flat, E: 0, d: 1.2, S, X: 2, nz: 32 }); check('uniform resist: front arrives at d after d/r_min (s)', R.T[32 * 21 + 10], 1.2 / S.rmin, 1e-9);
    const R2 = DV.develop2D({ I: flat, E: 60, d: 1.2, S, X: 2, nz: 32 }); check('uniform exposure: grid solver vs ∫dz/r (s)', R2.T[32 * 21 + 10], DV.clearTime(60, 1.2, S), 0.03);
    check('profile() of a uniform film = depth() (µm)', DV.profile(R2, 15)[5], DV.depth(60, 1.2, 15, S), 0.03);
    truth('nothing cleared → foot edge 0; everything cleared → X', DV.footEdge(R, 60) === 0 && DV.footEdge(R2, 60) === 2);
    // a sharp, fully exposed half next to an unexposed half: the edge creeps sideways at r_min
    const step = flat.map((x, i) => (i <= 10 ? 1e3 : 0)), R3 = DV.develop2D({ I: step, E: 1, d: 0.6, S, X: 2, nz: 32 });
    const t0 = 0.6 / (S.rmax + S.rmin), tt = 600; check('sharp edge: lateral creep r_min·(t − t_clear) (µm)', DV.footEdge(R3, tt) - 1.0, S.rmin * (tt - t0), 0.15, 0.02); }
  // tour claims with the real image of a 2 µm line in contact
  // (the page uses columns 0.025 µm wide: 81 across half a period of 2 µm lines)
  { const HX = 0.025, image = (hp, nx, gap = 0, d = 1.2) => { const xs = []; for (let i = 0; i < nx; i++) xs.push(hp * i / (nx - 1)); return LI.aerialImage({ mode: 'proximity', lambda: 0.365, hp, xs, gap, resist: d, collimation: 2 }); };
    const nxOf = hp => Math.max(41, Math.round(hp / HX) + 1);
    const run = (hp, E, nx = nxOf(hp), SS = S) => DV.develop2D({ I: image(hp, nx), E, d: 1.2, S: SS, X: hp, nz: 32 });
    const cdw = (hp, E, t, nx) => 2 * (hp - DV.footEdge(run(hp, E, nx), t)), cd = (E, t) => cdw(2, E, t);
    check('tour “Dose to size”: 140 mJ/cm² prints 2 µm (µm)', cd(140, 60), 2, 0.005);
    check('tour “Dose to size”: 140 mJ/cm² is 3.2 times the dose to clear', 140 / DV.doseToClear(1.2, 60, S), 3.2, 0.01);
    check('tour “Too long in the developer”: 180 s narrows the 140 mJ/cm² line by ≈ 0.1 µm', cd(140, 60) - cd(140, 180), 0.1, 0.25);
    truth('the line narrows with dose', cd(100, 60) > cd(200, 60) && cd(200, 60) > cd(400, 60));
    // grid: with columns of fixed width the line-width bias no longer grows with the mask width
    const bias = [2, 3, 5].map(hp => cdw(hp, 60, 60) - hp);
    check('bias cd − hp at 60 mJ/cm², 60 s: 3 µm lines against 2 µm lines (µm)', bias[1], bias[0], 0, 0.02);
    check('bias cd − hp: 5 µm lines against 2 µm lines (µm)', bias[2], bias[0], 0, 0.02);
    check('page (limitations): columns four times narrower make the default line 0.02 µm narrower (µm)', cdw(2, 60, 60) - cdw(2, 60, 60, 321), 0.02, 0, 0.005);
    truth('the old fixed 41 columns gave 5 µm lines a bias 0.1 µm larger than 2 µm lines', (cdw(5, 60, 60, 41) - 5) - (cdw(2, 60, 60, 41) - 2) > 0.1);
    // dose at which the resist first opens at the substrate (the break of the line-width curve), by bisection as on the page
    { const opens = E => DV.footEdge(run(2, E), 60) > 0; let lo = Math.log(20), hi = Math.log(60);
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (opens(Math.exp(mid))) hi = mid; else lo = mid; }
      const Eo = Math.exp(hi), R = run(2, Eo), row = Array.from(R.T.slice(32 * 81, 33 * 81)), iMin = row.indexOf(Math.min(...row)), I = image(2, 81);
      truth('2 µm lines in contact: the resist opens first under the diffraction fringe beside the mask edge, not in the middle of the space', iMin > 10 && iMin < 40 && I[iMin] > I[0]);
      check('opening dose × relative intensity at that place = dose to clear of an open area (mJ/cm²)', Eo * I[iMin], DV.doseToClear(1.2, 60, S), 0.06);
      truth('the line width jumps at the opening dose: just above it the line is narrower than the pitch by more than 1 µm', 4 - cdw(2, Eo * 1.001, 60) > 1 && cdw(2, Eo * 0.999, 60) === 4); }
    // reversed image (Talbot effect) with narrow lines and a gap: the page reports it instead of a line width
    { const rev = gap => { const I = image(1, 41, gap); return I[40] > I[0] + 0.02; };
      truth('1 µm lines: image reversed at gaps of 6, 8, 10 and 13 µm, not in contact and not at 20 µm', [6, 8, 10, 13].every(rev) && !rev(0) && !rev(20)); }
    // tour “A weaker rate ratio”: what the 100 °C set can do in 60 s and in 120 s
    check('100 °C set: fastest rate r(m = 0) (nm/s)', 1000 * DV.rate(0, S2), 23, 1e-9);
    check('100 °C set: 1.2 µm cannot clear in less than (s)', 1.2 / DV.rate(0, S2), 52, 0.005);
    check('100 °C set, 60 s: contrast', DV.contrast(1.2, 60, S2).gamma, 1.0, 0.05); check('100 °C set, 60 s: dose to clear (mJ/cm²)', DV.contrast(1.2, 60, S2).Dc, 70.2, 0.005);
    check('100 °C set, 120 s: contrast', DV.contrast(1.2, 120, S2).gamma, 1.8, 0.03); check('70 °C set, 120 s: contrast', DV.contrast(1.2, 120, S).gamma, 2.1, 0.03);
    // tour “Aluminium under the resist” (140 mJ/cm², 60 s): the middle of the space opens when the open area does
    { const tb0 = run(2, 140).T[32 * 81]; check('middle of the 2 µm space opens after (s)', tb0, 22, 0.02); check('large open area clears after (s)', DV.clearTime(140, 1.2, S), 22, 0.02);
      check('aluminium lost there at 70 nm/min (nm)', DV.alLoss('mif', 60 - tb0)[1], 45, 0.02); } }
  check('page task 6: Al lost in 65 s at 10 nm/min (nm)', DV.alLoss('mif', 65)[0], 11, 0.02);
  check('page task 6: Al lost in 65 s at 70 nm/min (nm)', DV.alLoss('mif', 65)[1], 76, 0.01);
  check('AZ Developer: no attack on Al', DV.alLoss('azdev', 600)[1], 0, 0, 0);
  { // second numerical check (2026-12-24). Values pinned from an independent calculation (python/scipy: adaptive ODE
    // solver for the reduced Dill equation, adaptive quadrature of ∫dz/r, root finding for the dose to clear, and a
    // heap-based fast-marching solver on the grid of the page in place of the sweeps)
    check('clear time, 46 mJ/cm², 1.2 µm, 70 °C set (s; scipy 49.386)', DV.clearTime(46, 1.2, S), 49.386, 1e-3);
    check('clear time, 25 mJ/cm² (s; scipy 838.7)', DV.clearTime(25, 1.2, S), 838.74, 1e-3);
    check('depth developed at 25 mJ/cm² in 60 s (µm; scipy 0.6488)', DV.depth(25, 1.2, 60, S), 0.64878, 1e-3);
    check('dose to clear, 1.2 µm, 60 s (mJ/cm²; scipy 43.55)', DV.doseToClear(1.2, 60, S), 43.55, 1e-3);
    check('dose to clear, 2 µm, 60 s (mJ/cm²; scipy 85.15)', DV.doseToClear(2, 60, S), 85.15, 1e-3);
    check('dose to clear, 100 °C set, 120 s (mJ/cm²; scipy 41.85)', DV.doseToClear(1.2, 120, S2), 41.85, 1e-3);
    check('contrast at the dose to clear, 1.2 µm, 60 s (scipy 2.05–2.06)', DV.contrast(1.2, 60, S).gamma, 2.055, 0.01);
    { const xs = []; for (let i = 0; i < 81; i++) xs.push(2 * i / 80); const I = LI.aerialImage({ mode: 'proximity', lambda: 0.365, hp: 2, xs, gap: 0, resist: 1.2, collimation: 2 });
      const w = (E, t) => 2 * (2 - DV.footEdge(DV.develop2D({ I, E, d: 1.2, S, X: 2, nz: 32 }), t));
      check('line width, 60 mJ/cm², 60 s: sweeps vs fast marching on the same grid (µm; 2.2970)', w(60, 60), 2.2970, 0, 1e-3);
      check('line width, 140 mJ/cm², 180 s (µm; fast marching 1.8856)', w(140, 180), 1.8856, 0, 1e-3);
      check('line width, 300 mJ/cm², 60 s (µm; fast marching 1.7306)', w(300, 60), 1.7306, 0, 1e-3); }
    // "Model & limitations": reflection at the bottom of the resist at 365 nm, Fresnel, normal incidence. Constants as in
    // the standing-wave lesson: resist 1.7123 + 0.0358i (MicroChemicals), Si 6.522 + 2.705i (Aspnes & Studna 1983),
    // Al 0.39877 + 4.3957i (Rakić 1995)
    const Rf = (n1, k1, n2, k2) => ((n1 - n2) ** 2 + (k1 - k2) ** 2) / ((n1 + n2) ** 2 + (k1 + k2) ** 2);
    check('page: silicon under the resist reflects about 40 % at 365 nm', Rf(1.7123, 0.0358, 6.522, 2.705), 0.40, 0.02);
    check('page: aluminium under the resist reflects about 86 %', Rf(1.7123, 0.0358, 0.39877, 4.3957), 0.86, 0.01);
    check('silicon in air at 365 nm: 59 % (the manufacturer\'s note says “about 30 %” without a wavelength)', Rf(1, 0, 6.522, 2.705), 0.59, 0.01); }
  truth('a saturating dose gives m = 0 at every depth, not NaN', DV.pacProfile(1e5, 1.2, 40).every(m => m === 0));
  truth('no dose clears the film in zero time, or faster than d/r_max: dose to clear is infinite', DV.doseToClear(1.2, 0, S) === Infinity && DV.doseToClear(1.2, 30, S2) === Infinity && isNaN(DV.contrast(1.2, 0, S).gamma));
}

section('Alignment and overlay (linear model, two marks, thermal run-out)');
{
  const AL = W('alignment');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const o = { Tx: 0.6, Ty: -0.4, th: 25, M: 12.9 };
  // the linear model against an exact rigid rotation and scaling of the point (30 mm, 40 mm)
  { const th = 25e-6, Mm = 12.9e-6, x = 30e3, y = 40e3, X = (1 + Mm) * (x * Math.cos(th) - y * Math.sin(th)) + 0.6, Y = (1 + Mm) * (x * Math.sin(th) + y * Math.cos(th)) - 0.4, d = AL.overlay(30, 40, o);
    check('Δx vs exact rotation + scaling (µm)', d.dx, X - x, 0, 1e-4); check('Δy vs exact rotation + scaling (µm)', d.dy, Y - y, 0, 1e-4); }
  check('pure rotation: 40 µrad at 50 mm (µm)', AL.overlay(50, 0, { Tx: 0, Ty: 0, th: 40, M: 0 }).dy, 2, 1e-12);
  check('pure rotation: no error at the centre', Math.hypot(AL.overlay(0, 0, { Tx: 0, Ty: 0, th: 40, M: 0 }).dx, AL.overlay(0, 0, { Tx: 0, Ty: 0, th: 40, M: 0 }).dy), 0, 0, 1e-15);
  // largest error on the wafer: closed form against a scan of the rim
  { let mx = 0; for (let i = 0; i < 3600; i++) { const a = i * Math.PI / 1800, d = AL.overlay(50 * Math.cos(a), 50 * Math.sin(a), o); mx = Math.max(mx, Math.hypot(d.dx, d.dy)); }
    check('|Δ|max = |T| + R·√(θ² + M²) vs scan of the wafer edge (µm)', AL.maxError(o), mx, 1e-5); }
  // two marks: residuals → parameters → residuals
  { const m = AL.marks(o, 60), back = AL.fromMarks(m.left, m.right, 60);
    check('fromMarks recovers T_x', back.Tx, o.Tx, 1e-12); check('fromMarks recovers T_y', back.Ty, o.Ty, 1e-12); check('fromMarks recovers θ', back.th, o.th, 1e-12); check('fromMarks recovers M', back.M, o.M, 1e-12);
    const q = AL.fromMarks({ dx: 0.1, dy: -0.4 }, { dx: 0.5, dy: 0.3 }, 70);
    check('page task 2: T_x (µm)', q.Tx, 0.3, 1e-9); check('page task 2: T_y (µm)', q.Ty, -0.05, 1e-9); check('page task 2: θ (µrad)', q.th, 10, 1e-9); check('page task 2: M (ppm)', q.M, 5.7, 0.01); }
  check('page task 1: 30 µrad in degrees', 30e-6 * 180 / Math.PI, 0.0017, 0.02);
  check('page task 1: 30 µrad at the edge (µm)', AL.maxError({ Tx: 0, Ty: 0, th: 30, M: 0 }), 1.5, 1e-12);
  // thermal run-out (the table on the page: µm over 100 mm per kelvin)
  check('soda-lime vs Si: run-out over 100 mm per K (µm)', AL.runout('soda', 1) * 100 * 1e-3, 0.64, 0.01);
  check('borosilicate vs Si (µm)', AL.runout('boro', 1) * 100 * 1e-3, 0.065, 1e-9);
  check('fused silica vs Si (µm)', AL.runout('fs', 1) * 100 * 1e-3, -0.21, 0.02);
  check('page task 3: soda-lime, 2 K (ppm)', AL.runout('soda', 2), 12.8, 2e-3);
  check('page task 3: at 45 mm (µm)', AL.runout('soda', 2) * 45e-3, 0.58, 0.01);
  check('page task 3: fused silica, 2 K (ppm)', AL.runout('fs', 2), -4.1, 0.01);
  check('page task 3: fused silica at 45 mm (µm)', Math.abs(AL.runout('fs', 2)) * 45e-3, 0.19, 0.03);
  check('tour “Run-out”: soda-lime, 3 K, at the edge (µm)', AL.maxError({ Tx: 0, Ty: 0, th: 0, M: AL.runout('soda', 3) }), 0.96, 0.01);
  truth('tour “Run-out”: only borosilicate brings the error below 0.2 µm at 3 K', AL.maxError({ Tx: 0, Ty: 0, th: 0, M: AL.runout('boro', 3) }) < 0.2 && AL.maxError({ Tx: 0, Ty: 0, th: 0, M: AL.runout('fs', 3) }) > 0.2);
  // reading error and mark separation
  check('page task 4: ±0.5 µm at marks 60 mm apart (µrad)', AL.rotationFromReading(0.5, 60), 17, 0.02);
  check('page task 4: that rotation at the edge (µm)', AL.rotationFromReading(0.5, 60) * 0.05, 0.83, 0.01);
  check('page task 4: marks 20 mm apart (µrad)', AL.rotationFromReading(0.5, 20), 50, 1e-12);
  { const m = AL.marks({ Tx: 0, Ty: 0, th: 100, M: 0 }, 10); check('tour “Marks too close”: 100 µrad reads +0.5 µm at marks 10 mm apart', m.right.dy, 0.5, 1e-12);
    truth('tour “Marks too close”: windows at the edge are lost with e = 3 µm', AL.map({ Tx: 0, Ty: 0, th: 100, M: 0 }, 3).yield < 1); }
  // vernier
  check('vernier: +0.8 µm reads +1.0 (0.5 µm steps)', AL.vernier(0.8).reading, 1.0, 1e-12);
  check('vernier: −0.2 µm reads 0', AL.vernier(-0.2).reading, 0, 0, 1e-12);
  truth('vernier: 3.2 µm is off a ±2.5 µm scale', !AL.vernier(3.2).inRange);
  { // geometry: with the offset n·r the n-th bars of a 4.0 and a 3.5 µm scale coincide
    const nB = 3, off = nB * 0.5; check('vernier geometry: bar 3 of both scales coincides at +1.5 µm', nB * 3.5 + off, nB * 4.0, 1e-12); }
  { // which bars line up: main bar m (pitch 4) on mask bar k (pitch 3.5, shifted by the offset). Offsets 3.5 µm apart
    // give the same coincidences, so the pair nearest zero is the true reading only within ±1.75 µm
    const pairs = off => { const out = []; for (let m = -5; m <= 5; m++) for (let k = -5; k <= 5; k++) if (Math.abs(4 * m - 3.5 * k - off) < 1e-9) out.push(0.5 * m); return out.join(','); };
    n++; const ok = pairs(0.5) === '0.5' && pairs(1) === '1' && pairs(2) === '-1.5,2' && pairs(-1.5) === '-1.5,2' && pairs(2.5) === '-1,2.5' && pairs(-3) === '0.5' && pairs(1.5) === '-2,1.5'; if (!ok) fails++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  vernier: one pair up to ±1 µm; +2.0 and −1.5 µm look alike; −3.0 µm shows a false +0.5 µm (got ${pairs(2)} | ${pairs(-3)})`); }
  // enclosure
  { const mp = AL.map({ Tx: 0.6, Ty: 0.4, th: 25, M: AL.runout('soda', 2) }, 2); truth('tour “Enclosure”: 2 µm covers every die, 0.5 µm does not', mp.yield === 1 && mp.need <= 2 && mp.need > 1.6 && AL.map({ Tx: 0.6, Ty: 0.4, th: 25, M: AL.runout('soda', 2) }, 0.5).yield < 1); }
  check('number of die sites (10 mm grid, r ≤ 45 mm)', AL.sites().length, 69, 0, 0);
  check('root sum of squares: 0.5, 0.5, 0.65 (µm)', AL.rss([0.5, 0.5, 0.65]), 0.96, 0.005);
  check('page task 5: plus 1.0 µm systematic (µm)', AL.rss([0.5, 0.5, 0.65]) + 1, 2.0, 0.03);
  // second numerical check (2026-12-24): numbers of "Model & limitations" and of the tour, and the sources re-read that day
  check('limitations: soda-lime with the 20–100 °C value 8.24 (DGG, laboratory D): run-out over 100 mm per K (µm)', (8.24 - AL.ALPHA_SI) * 0.1, 0.56, 0.01);
  check('limitations: fused silica 0.49 instead of 0.54 changes the run-out against silicon by less than 3 %', (AL.ALPHA_SI - 0.49) / (AL.ALPHA_SI - AL.MASKS.fs.alpha) - 1, 0.024, 0.02);
  check('Corning HPFS 5–35 °C (0.52) and 0–200 °C (0.57) bracket the 0.54 used', (0.52 + 0.57) / 2, AL.MASKS.fs.alpha, 0.01);
  check('tour “Rotation”: 40 µrad is about two thousandths of a degree', 40e-6 * 180 / Math.PI, 0.002, 0.15);
  check('tour “Rotation”: the marks read −1.7 and +0.7 µm in Δy', AL.marks({ Tx: 0.8, Ty: -0.5, th: 40, M: 0 }, 60).left.dy, -1.7, 1e-9);
  check('tour “Enclosure”: the worst die needs 1.86 µm, so the solution of 2 µm is within the 0.4 µm allowed', AL.map({ Tx: 0.6, Ty: 0.4, th: 25, M: AL.runout('soda', 2) }, 2).need, 1.856, 1e-3);
  check('tour “Run-out”: fused silica at 3 K leaves 0.31 µm, above the 0.2 µm asked for', AL.maxError({ Tx: 0, Ty: 0, th: 0, M: AL.runout('fs', 3) }), 0.31, 0.01);
  { // the largest error over the whole disc, not only its rim
    const o2 = { Tx: 0.6, Ty: 0.4, th: 25, M: 12.8 }; let mx = 0; for (let r = 0; r <= 50; r += 0.5) for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360, q = AL.overlay(r * Math.cos(a), r * Math.sin(a), o2); mx = Math.max(mx, Math.hypot(q.dx, q.dy)); }
    check('|Δ|max vs a scan of the whole wafer (µm)', AL.maxError(o2), mx, 1e-4); }
  check('marks: the 2 × 14 µm chrome cross leaves 1 µm of gap in the 4 × 16 µm wafer cross', (4 - 2) / 2 + (16 - 14) / 2, 2, 1e-12);
}

section('Cleanroom run (data-sheet values, chained lesson models, scoring)');
{
  const G = W('processgame'), SP = W('spincoating'), DVm = W('development'), ALm = W('alignment');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const good = { resist: 'az1512', rpm: 3500, sbT: 90, sbt: 60, ax: 0, ay: 0, ath: 0, mode: 'contact', gap: 20, dose: 140, dev: 'azdev', tdev: 60, hbT: 110, hbt: 60, etT: 't40', tet: 75 };
  const wf = { ox: 0, oy: 0, oth: 0 }, run = (ch, w = wf) => G.run({ ...good, ...ch }, w);
  const docs = rc => G.grade({ qThick: G.thickness(rc.resist, rc.rpm), qSbMin: 90, qSbMax: 110, qSensMin: 310, qSensMax: 450, qDev: 60, qHbMin: 100, qHbMax: 110, qRate: G.ETCH[rc.etT].As }, rc);
  const total = (ch, w = wf, rew = 0, scr = 0) => G.score(run(ch, w), docs({ ...good, ...ch }), rew, scr);   // score with every document value right
  // digitised spin curve
  check('spin curve returns the digitised point (AZ 1512 HS, 3000 rpm, µm)', G.thickness('az1512', 3000), 1.52, 1e-12);
  check('spin curve returns the digitised point (AZ 1518, 4000 rpm, µm)', G.thickness('az1518', 4000), 1.84, 1e-12);
  truth('thickness falls with speed and rises along the series', G.thickness('az1512', 2500) > G.thickness('az1512', 3500) && G.thickness('az1505', 3000) < G.thickness('az1512', 3000) && G.thickness('az1518', 3000) < G.thickness('az1529', 3000));
  check('digitised curve follows the ω^(−1/2) law of the spin-coating lesson (1000 → 4000 rpm, AZ 1512 HS)', G.thickness('az1512', 1000) / G.thickness('az1512', 4000), SP.thickness(1000, 20) / SP.thickness(4000, 20), 0.02);
  truth('only AZ 1512 HS reaches the 1.3–1.6 µm of the work order between 1000 and 4000 rpm', ['az1505', 'az1518', 'az1529'].every(k => [1000, 2000, 3000, 4000].every(r => { const t = G.thickness(k, r); return t < 1.3 || t > 1.6; })) && G.thickness('az1512', 3500) > 1.3 && G.thickness('az1512', 3500) < 1.6);
  // page tasks
  check('page task 1: target resistance (Ω)', G.R_TARGET, 1440, 1e-9);
  check('page task 1: sheet resistance (mΩ/□)', 1000 * G.RHO_AL / 500e-9, 96, 1e-9);
  check('page task 2: exposure time for 128 mJ/cm² (s)', run({ dose: 128 }).L.tExp, 15, 0.005);
  check('page task 3: 80 Å/s in nm/min', G.etchRate('t40'), 480, 1e-12);
  check('page task 3: time to clear the centre (s)', run({}).tc0, 62.5, 1e-12);
  check('page task 3 and work order: film at the edge (nm)', G.filmAt(50), 473, 0.002);
  check('page task 4: mean width when just cleared (µm)', G.lineSection(5, 500, 500).wEff, 5 - 2 * Math.PI / 4 * 0.5, 2e-3);
  check('page task 4: after 20 % more etch (µm)', G.lineSection(5, 500, 600).wEff, 3.96, 0.005);
  truth('before the film clears the lines are still connected', !G.lineSection(5, 500, 499).cleared);
  check('page task 5: run-out at 45 mm (µm)', ALm.runout('soda', 1.5) * 45e-3, 0.43, 0.01);
  check('page task 6: four-point probe V/I (mΩ)', 1000 * run({}).VI, 21.2, 0.005);
  // a careful run is on target
  { const r = run({}); check('careful run: mean resistance (Ω)', r.Rmean, G.R_TARGET, 0.02); check('careful run: all 69 dies pass', r.count.pass, 69, 0, 0);
    check('resist model = Development lesson (resist line width, µm)', r.L.cd, 2 * (5 - DVm.footEdge(DVm.develop2D({ I: r.L.I, E: r.L.E, d: r.L.d, S: DVm.MACK.pb70, X: 5, nz: 32 }), 60)), 1e-12);
    const sc = G.score(r, G.grade({ qThick: 1.4, qSbMin: 90, qSbMax: 110, qSensMin: 310, qSensMax: 450, qDev: 60, qHbMin: 100, qHbMax: 110, qRate: 80 }, good), 0, 0);
    check('careful run with every document value right scores 100', sc.total, 100, 0, 0);
    check('one rework and one new wafer cost 15 points', G.score(r, [{ ok: true }], 1, 1).eco, 0, 0, 0);
    check('one strip and recoat costs 5 points', total({}, wf, 1, 0).total, 95, 0, 0);
    check('one new wafer costs 10 points', total({}, wf, 0, 1).total, 90, 0, 0);
    check('one wrong document value of nine costs 20/9 points', G.score(r, G.grade({ qThick: 1.4, qSbMin: 90, qSbMax: 110, qSensMin: 310, qSensMax: 450, qDev: 45, qHbMin: 100, qHbMax: 110, qRate: 80 }, good), 0, 0).doc, 20 * 8 / 9, 1e-9); }
  // scoring: dead dies count, the design point gets full marks, the thickness window has a price
  { const r = run({}, { ox: 1.6, oy: -2.1, oth: 70 }), sc = total({}, { ox: 1.6, oy: -2.1, oth: 70 });
    check('unaligned mask: 20 of 69 dies pass', r.count.pass, 20, 0, 0);
    check('… the 49 dead dies count as 20 % deviation each', r.devAll, (20 * r.dev + 49 * 0.2) / 69, 1e-12);
    check('… resistance points', sc.acc, 35 * (0.2 - r.devAll) / 0.15, 1e-9);
    check('… yield points', sc.yld, 30 * 20 / 69, 1e-9);
    check('… total: no medal above bronze', sc.total, 56, 0, 0);
    check('a wafer without a working die earns no resistance points', total({ dose: 34 }).acc, 0, 0, 1e-9);
    check('a die further off than 20 % counts as 20 %', run({ tet: 130 }).devAll, 0.2, 1e-12);
    // design point of the work order: 5.00 µm resist line, 20 % more etch than the centre needs
    let s = 0; for (const d of r.dies) s += Math.abs(G.RHO_AL * 0.06 / (G.lineSection(5, d.h, 600).area * 1e-12) / G.R_TARGET - 1);
    check('page: design point of the work order, mean deviation over the 69 dies (%)', 100 * s / 69, 3.7, 0, 0.05);
    truth('design point lies inside the full-marks band', s / 69 < G.FULL);
    { const dp = run({ dose: 182 }); check('run at the design point: resist line (µm)', dp.L.cd, 5.0, 0, 0.01); check('run at the design point scores 100', total({ dose: 182 }).total, 100, 0, 0); check('… with full resistance points', total({ dose: 182 }).acc, 35, 0, 0); }
    check('full marks end at 5 %, none from 20 %', G.score({ devAll: 0.125, yield: 1, L: { inSpec: true } }, [{ ok: true }], 0, 0).acc, 17.5, 1e-9);
    // thickness window of the work order
    const thick = { resist: 'az1518', rpm: 2000, dose: 300, tdev: 120 };
    truth('AZ 1518 at 2000 rpm (2.70 µm) with adapted dose and time: all 69 dies pass', run(thick).count.pass === 69 && !run(thick).L.inSpec);
    check('… but the film is out of specification: 90 points', total(thick).total, 90, 0, 0);
    check('… the cost is the declared one', total(thick).spec, -G.SPEC_COST, 0, 0);
    truth('in specification costs nothing; the window is 1.3–1.6 µm', total({}).spec === 0 && run({ rpm: 4000 }).L.inSpec && !run({ rpm: 2500 }).L.inSpec && !run({ resist: 'az1505', rpm: 1000 }).L.inSpec);
    check('the score never falls below 0', G.score({ devAll: 0.2, yield: 0, L: { inSpec: false } }, [{ ok: false }], 3, 0).total, 0, 0, 0); }
  // mistakes carry forward
  truth('underexposure → spaces not open → every die shorted', run({ dose: 34 }).count.short === 69);
  truth('etch stopped early → shorts at the centre first', (() => { const r = run({ tet: 60 }); return r.centre.cls === 'short' && r.count.pass > 0 && r.count.short > 0; })());
  truth('long overetch → resistance too high', run({ tet: 110 }).count.high === 69);
  truth('underexposed but open → lines too wide → resistance too low on most dies', (() => { const r = run({ dose: 45 }); return r.count.low > 50 && r.count.short === 0 && r.count.high === 0; })());
  truth('underbaked film sticks to the mask → opens', (() => { const r = run({ sbT: 80, sbt: 30 }); return r.L.stick && r.count.open === 69; })());
  truth('a data-sheet bake (90 °C or 100 °C, 60 s) does not stick', !run({}).L.stick && !run({ sbT: 100 }).L.stick);
  // sticking rule: compared with the threshold bake chosen for the game (90 °C / 50 s) on a film of the same thickness
  truth('sticking: 90 °C / 50 s never sticks, whatever the film thickness', ['az1505', 'az1512', 'az1518', 'az1529'].every(k => [1000, 2000, 3000, 4000].every(rpm => !G.litho({ ...good, resist: k, rpm, sbT: 90, sbt: 50 }).stick)));
  truth('sticking: a shorter bake at 90 °C sticks, a longer or hotter one does not', run({ sbt: 45 }).L.stick && !run({ sbt: 90 }).L.stick && !run({ sbT: 110, sbt: 50 }).L.stick);
  check('sticking limit of the 1.43 µm film: solvent after 90 °C / 50 s in that film (wt%)', run({}).L.wStick, G.solvent(90, 50, G.thickness('az1512', 3500)), 1e-12);
  truth('a thicker film dries more slowly: its limit lies higher', G.stickLimit(2.7) > G.stickLimit(1.43) && G.stickLimit(1.43) > G.stickLimit(1.15));
  truth('no sticking in proximity printing', !run({ sbT: 80, sbt: 30, mode: 'prox' }).L.stick);
  // rate parameters follow the PAC lost in the soft bake (Mack 1987, Table I: prebake 70 °C and 100 °C, each placed at the PAC loss of one hour at its temperature)
  { const SBm = W('softbake'), P70 = DVm.MACK.pb70, P100 = DVm.MACK.pb100, keys = ['rmax', 'rmin', 'n', 'mth'];
    check('assumed bake time of Mack\'s sets (s)', G.ANCHOR_T, 3600, 0, 0);
    check('anchor of the 70 °C set: PAC lost in 1 h at 70 °C', G.X70, 1 - SBm.pacLeft(70, 3600), 1e-12);
    check('anchor of the 100 °C set: PAC lost in 1 h at 100 °C', G.X100, 1 - SBm.pacLeft(100, 3600), 1e-12);
    check('page: anchors at 0.6 % and 21 % PAC loss (70 °C set, %)', 100 * G.X70, 0.6, 0, 0.05); check('… (100 °C set, %)', 100 * G.X100, 21, 0, 0.5);
    truth('a bake with the conditions of a set returns that set', keys.every(k => G.devSet(70, 3600)[k] === P70[k] && Math.abs(G.devSet(100, 3600)[k] - P100[k]) < 1e-12));
    truth('less PAC lost than the 70 °C set → 70 °C set; more than the 100 °C set → 100 °C set (no extrapolation)', keys.every(k => G.devSet(60, 30)[k] === P70[k] && G.devSet(90, 60)[k] === P70[k] && G.devSet(130, 300)[k] === P100[k] && G.devSet(140, 300)[k] === P100[k]));
    { const S = G.devSet(140, 60), f = (S.x - G.X70) / (G.X100 - G.X70);
      check('140 °C / 60 s: 18 % of the PAC lost', S.x, 0.18, 0, 0.005);
      check('… r_max linear in the PAC loss (µm/s)', S.rmax, 0.055 + f * (0.021 - 0.055), 1e-12);
      check('… r_min linear in the PAC loss (µm/s)', S.rmin, 0.00015 + f * (0.002 - 0.00015), 1e-12);
      check('… n linear in the PAC loss', S.n, 6 + f * (5 - 6), 1e-12);
      check('… m_TH unchanged', S.mth, 0.61, 1e-12); }
    truth('both temperature and time of the bake enter', G.devSet(130, 300).rmax < G.devSet(130, 60).rmax && G.devSet(140, 60).rmax < G.devSet(130, 60).rmax && G.devSet(130, 60).rmax < G.devSet(110, 60).rmax);
    check('page: data-sheet bakes lose 0.1–1.7 % of the PAC (90 °C / 60 s, %)', 100 * G.pacLoss(90, 60), 0.1, 0, 0.05); check('… (110 °C / 90 s, %)', 100 * G.pacLoss(110, 90), 1.7, 0, 0.05);
    check('page: 130 °C / 300 s loses 33 %', 100 * G.pacLoss(130, 300), 33, 0, 0.5);
    // (a) the game does not contradict the data sheet: every bake in its range opens in its 60 s and can give 69 passing dies
    const sheet = [90, 100, 110].flatMap(T => [60, 75, 90].map(t => ({ sbT: T, sbt: t })));
    truth('data-sheet bakes (90–110 °C, 60–90 s) use the 70 °C set or lie within 6 % of the way to the 100 °C set', sheet.every(b => G.devSet(b.sbT, b.sbt).f < 0.06));
    truth('data-sheet bakes, 60 s development: none sticks, the spaces open, 69 dies pass at 80, 140 and 250 mJ/cm²', sheet.every(b => [80, 140, 250].every(dose => { const r = run({ ...b, dose }); return !r.L.stick && !r.L.notOpen && r.count.pass === 69; })));
    truth('data-sheet bakes with the careful recipe score 100', sheet.every(b => total(b).total === 100));
    { const r = run({ sbT: 100, sbt: 90 }); truth('the data sheet\'s own example (100 °C / 90 s, develop 60 s) works: 69 dies, 100 points', r.count.pass === 69 && total({ sbT: 100, sbt: 90 }).total === 100);
      check('… resist line (µm)', r.L.cd, 5.11, 0, 0.01); }
    const first = (ch, pred) => { for (let d = 10; d <= 400; d++) if (pred(run({ ...ch, dose: d }))) return d; return null; };
    const last = (ch, pred) => { for (let d = 400; d >= 10; d--) if (pred(run({ ...ch, dose: d }))) return d; return null; };
    check('page: data-sheet bake opens in 60 s from about 42 mJ/cm²', first({}, r => !r.L.notOpen), 42, 0, 1);
    check('page: … 69 dies pass from about 58 mJ/cm²', first({}, r => r.count.pass === 69), 58, 0, 1);
    check('page: … up to about 290 mJ/cm² (110 °C / 90 s)', last({ sbT: 110, sbt: 90 }, r => r.count.pass === 69), 290, 0, 1);
    // (b) a bake that is clearly too hot or too long costs something
    check('page: 140 °C / 60 s opens in 60 s only from about 64 mJ/cm²', first({ sbT: 140 }, r => !r.L.notOpen), 64, 0, 1);
    check('page: … and needs about 88 mJ/cm² for 69 dies', first({ sbT: 140 }, r => r.count.pass === 69), 88, 0, 1);
    check('page: dark erosion 9 nm after a data-sheet bake', 1000 * run({}).L.dark, 9, 0, 0.05); check('page: … 107 nm after 140 °C / 60 s', 1000 * run({ sbT: 140 }).L.dark, 107, 0, 0.5);
    check('dark erosion = r_min of the set · development time (µm)', run({ sbT: 140 }).L.dark, G.devSet(140, 60).rmin * 60, 1e-12);
    truth('140 °C / 60 s at a dose that suits a data-sheet bake (60 mJ/cm²): every die shorted, 35 points', run({ dose: 60 }).count.pass === 69 && run({ sbT: 140, dose: 60 }).count.short === 69 && total({ sbT: 140, dose: 60 }).total === 35);
    truth('hot soft bake → wider resist line after the 60 s of the data sheet (slower development)', run({ sbT: 140 }).L.cd > run({}).L.cd + 0.1 && run({ sbT: 140, dose: 100 }).L.cd > run({ dose: 100 }).L.cd + 0.1 && run({ sbT: 130, dose: 70 }).L.cd > run({ dose: 70 }).L.cd);
    truth('… with a longer development the higher rate of unexposed resist takes over: the line ends narrower (lower contrast)', run({ sbT: 140, tdev: 90 }).L.cd < run({ tdev: 90 }).L.cd);
    truth('hotter or longer soft bake → more dark erosion', run({ sbT: 140 }).L.dark > run({ sbT: 120 }).L.dark && run({ sbT: 120 }).L.dark > run({}).L.dark && run({ sbT: 130, sbt: 300 }).L.dark > run({ sbT: 130 }).L.dark);
    truth('page: baked at 130 °C for 300 s the film is closed after 60 s at every dose', [10, 60, 140, 250, 400].every(dose => run({ sbT: 130, sbt: 300, dose }).L.notOpen) && total({ sbT: 130, sbt: 300 }).total === 35);
    check('page: … at 140 mJ/cm² it prints the 5 µm lines after 90 s (µm)', run({ sbT: 130, sbt: 300, tdev: 90 }).L.cd, 5.1, 0, 0.02);
    // (c) no double counting of the PAC loss
    { const r = run({ sbT: 130, sbt: 300, tdev: 90 });
      check('PAC loss acts through the rate set only: line = Development lesson with the 100 °C set and pac = 1 (µm)', r.L.cd, 2 * (5 - DVm.footEdge(DVm.develop2D({ I: r.L.I, E: r.L.E, d: r.L.d, S: P100, X: 5, nz: 32 }), 90)), 1e-12);
      truth('… the PAC loss is still reported (33 %)', Math.abs(r.L.pac - 0.67) < 0.005); }
    truth('soft bake 140 °C / 60 s destroys 18 % of the PAC', Math.abs(run({ sbT: 140 }).L.pac - 0.82) < 0.005); }
  truth('hot, long soft bake: PAC lost, resist no longer opens', (() => { const r = run({ sbT: 140, sbt: 300 }); return r.L.pac < 0.5 && r.L.notOpen; })());
  truth('hard bake at 150 °C or more → no contact on any die; 145 °C still strips', run({ hbT: 150 }).count.nocontact === 69 && run({ hbT: 145 }).count.nocontact === 0);
  truth('skipped hard bake changes nothing (stated on the page)', run({ hbt: 0 }).Rmean === run({}).Rmean);
  truth('unaligned mask (3 µm off) → pads miss the windows', run({}, { ox: 3, oy: 0, oth: 0 }).count.nocontact === 69);
  truth('rotation of 100 µrad → only the dies near the edge lose contact', (() => { const r = run({}, { ox: 0, oy: 0, oth: 100 }); return r.count.nocontact > 0 && r.count.pass > 0 && r.centre.cls === 'pass'; })());
  truth('TMAH developer attacks the aluminium, AZ Developer does not', run({ dev: 'mif', tdev: 90 }).L.alLoss > 5 && run({}).L.alLoss === 0);
  truth('developer attack narrows the line slightly', run({ dev: 'naoh' }).Rmean > run({}).Rmean);
  // grading
  { const g = G.grade({ qThick: 1.9, qSbMin: 90 }, good); truth('grading: wrong thickness and empty answers are wrong, a right one is right', !g.find(x => x.id === 'qThick').ok && g.find(x => x.id === 'qSbMin').ok && !g.find(x => x.id === 'qDev').ok && g.length === 9); }
  { const g = run({}).reso, w = k => g.find(x => x.hp === k);
    truth('inspection, good recipe: the 5 µm and 2 µm groups print within 20 %', [5, 2].every(k => !w(k).notOpen && !w(k).gone && Math.abs(w(k).cd - k) <= 0.2 * k));
    truth('inspection, far too little dose: every group stays closed', run({ dose: 20 }).reso.every(x => x.notOpen));
    truth('inspection, more dose: the fine lines get thinner', run({ dose: 300 }).reso.find(x => x.hp === 1.5).cd < w(1.5).cd);
    check('inspection: the 5 µm group equals the resistor line (µm)', w(5).cd, run({}).L.cd, 0.02);
    truth('inspection, hard contact: no group is blurred', g.every(x => !x.blurred));
    const LIm = W('lithography'), px = gap => run({ mode: 'prox', gap }).reso, bl = (gap, k) => px(gap).find(x => x.hp === k).blurred;
    check('page: proximity limit at 10 µm gap, 1.43 µm resist (µm)', run({ mode: 'prox', gap: 10 }).L.proxLimit, 3.0, 0, 0.05);
    check('page: proximity limit at 20 µm gap (µm)', run({ mode: 'prox', gap: 20 }).L.proxLimit, 4.1, 0, 0.05);
    check('page: proximity limit at 30 µm gap (µm)', run({ mode: 'prox', gap: 30 }).L.proxLimit, 5.0, 0, 0.05);
    check('proximity limit = rule of the lithography lesson', run({ mode: 'prox', gap: 20 }).L.proxLimit, LIm.proximityLimit(0.365, 20, G.thickness('az1512', 3500)), 1e-12);
    truth('inspection through a 20 µm gap: the 3 µm group and all finer ones are blurred, the 1 µm self-image included', [3, 2, 1.5, 1].every(k => bl(20, k)) && !bl(20, 5));
    truth('inspection through a 10 µm gap: 3 µm still separate, 2 µm and finer blurred', !bl(10, 3) && [2, 1.5, 1].every(k => bl(10, k)));
    truth('the resistor group is never marked blurred', [10, 20, 30].every(gap => !bl(gap, 5))); }
  truth('cross-linked resist (hard bake at 150 °C): flagged for the run sheet, no die contacted, no resistance points', run({ hbT: 150 }).xlink && !run({ hbT: 149 }).xlink && !run({ hbT: 160, hbt: 0 }).xlink && total({ hbT: 150 }).acc < 1e-9);
  check('grading: etch-rate question follows the chosen temperature (Å/s)', G.questions({ ...good, etT: 't25' }).find(q => q.id === 'qRate').want, 30, 0, 0);
  { const w = G.newWafer(0, 1, 0.5); truth('new wafer: misalignment within ±3 µm and ±120 µrad', w.ox === -3 && w.oy === 3 && w.oth === 0); }
}

// ------------------------------------------------------------------ wet etching of metals
section('Wet etching of metals (isotropic undercut, Transene data sheet, Williams et al. 2003)');
{
  const ME = W('metaletch');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  // sourced values
  check('Type A data sheet: 30 Å/s at 25 °C (nm/min)', ME.alRate(25), 180, 1e-12);
  check('Type A data sheet: 80 Å/s at 40 °C (nm/min)', ME.alRate(40), 480, 1e-12);
  check('activation energy through the two points (eV)', ME.EA_AL, 8.617333e-5 * Math.log(80 / 30) / (1 / 298.15 - 1 / 313.15), 1e-12);
  check('activation energy, as printed on the page (eV)', ME.EA_AL, 0.53, 0.01);
  check('E_a/k as used in the exercise (K)', ME.EA_AL / ME.KB, 6105, 1e-3);
  check('data sheet: the rate doubles about every 10 °C (step at 25 °C, K)', ME.doublingStep(25), 10, 0.06);
  check('doubling step is exact: R(25 + ΔT)/R(25)', ME.alRate(25 + ME.doublingStep(25)) / ME.alRate(25), 2, 1e-9);
  check('cross-check: five Type F points give 0.49 eV by least squares', ME.eaFit(ME.AL_F), 0.49, 0.015);
  check('least squares through two points = two-point value', ME.eaFit(ME.AL_A), ME.EA_AL, 1e-12);
  truth('Type F data sheet points: 30, 80, 100, 240, 550 Å/s at 25, 40, 50, 65, 75 °C', JSON.stringify(ME.AL_F.map(q => [q.T, q.As])) === '[[25,30],[40,80],[50,100],[65,240],[75,550]]');
  check('page: the law gives 880 nm/min at 50 °C', ME.alRate(50), 880, 0.005);
  truth('… above Williams (530, evaporated Al; 660, Al + 2 % Si) and Type F (600 nm/min)', ME.AL_W.evap === 530 && ME.AL_W.alsi === 660 && ME.AL_W.T === 50 && ME.alRate(50) > 660 && ME.AL_F[2].As * 6 === 600);
  check('the law stays within a factor 1.5 of every Type F point (worst ratio)', Math.max(...ME.AL_F.map(q => Math.max(ME.alRate(q.T) / (q.As * 6), q.As * 6 / ME.alRate(q.T)))), 1.46, 0.02);
  { const S = ME.SYSTEMS;
    truth('Williams Table V–VII rates: Cr 170 (CR-7), Au 660 (AU-5), Cu 2500 (APS 100), Ti 1100 nm/min', S.cr.rate === 170 && S.au.rate === 660 && S.cu.rate === 2500 && S.ti.rate === 1100);
    truth('temperatures of Table I: 20, 20, 30, 20 °C', S.cr.T === 20 && S.au.T === 20 && S.cu.T === 30 && S.ti.T === 20);
    truth('resist: 0 nm/min, < 0.5 in the titanium etchant', S.al.resist === 0 && S.cr.resist === 0 && S.au.resist === 0 && S.cu.resist === 0 && S.ti.resist === 0.5 && S.ti.resistLim === true);
    truth('thermal oxide: 0 (Al Etch A), 0.02 (CR-7), 12 (Ti etch), no number for AU-5 and APS 100', S.al.sub === 0 && S.cr.sub === 0.02 && S.ti.sub === 12 && S.au.sub === null && S.cu.sub === null);
    truth('other metals in the table of the page', JSON.stringify(ME.CROSS) === JSON.stringify({ al: { Ti: 0, Ni: 29, Cu: 2900, CuLow: true }, cr: { Al: 3.8, Cu: 280, Au: 0, Ni: 1.7 }, au: { Cr: 0, Ni: 0 }, cu: { Al: 0.3, AlLim: true, Ni: 0, Cr: 0 }, ti: { Al: 150, Cr: 0 } })); }
  // geometry
  const base = { sys: 'al', T: 25, h: 500, W: 5000, u: 0.1, t: 0 }, st = o => ME.state({ ...base, ...o });
  { const s = st({ u: 0, t: 500 / 3 });
    check('film just cleared: top of the line W − 2h (nm)', s.top, 4000, 1e-9);
    check('film just cleared: foot = W (nm)', s.thin.foot, 5000, 1e-6);
    check('film just cleared: mean undercut π·h/4 per side (nm)', (5000 - s.thin.mean) / 2, Math.PI * 500 / 4, 1e-9);
    check('cleanroom-run exercise: mean width 4.21 µm when just cleared', s.thin.mean / 1000, 4.21, 0, 0.005);
    check('cleanroom-run exercise: mean width 3.96 µm at r = 0.6 µm', st({ u: 0, t: 200 }).thin.mean / 1000, 3.96, 0, 0.005); }
  { const s = st({ t: 190 }), DEm = W('dryetch');
    check('undercut at the top = r, from the etch front of the dry-etching lesson (nm)', s.thin.und(0), DEm.state({ hf: 450, Rv: 180, Rl: 180, W: 0, t: 190 / 60, Ssi: 1, Sr: 1, hr: 1 }).U, 1e-12);
    check('undercut at depth y: √(r² − y²) (nm)', s.thin.und(300), Math.sqrt(570 * 570 - 300 * 300), 1e-12);
    check('mean width = numerical mean of the wall (nm)', s.thick.mean, (() => { let a = 0; const N = 20000; for (let i = 0; i < N; i++) a += s.thick.und((i + 0.5) / N * 550); return 5000 - 2 * a / N; })(), 1e-6);
    truth('the line narrows with time and the thin place is narrower at the foot', st({ t: 200 }).top < s.top && s.thin.foot < s.thick.foot); }
  truth('trend: warmer bath → higher rate, shorter clearing time', ME.alRate(40) > ME.alRate(30) && st({ T: 40 }).tc < st({ T: 30 }).tc);
  truth('trend: the undercut never falls below the etched depth (top ≤ W − 2h once the film is clear)', [170, 190, 250, 400].every(t => { const s = st({ u: 0, t }); return !s.clearAll || s.top <= 5000 - 2 * 500 + 1e-6; }));
  check('oxide loss under titanium etchant: 12 nm/min × time since clearing (nm)', ME.state({ ...base, sys: 'ti', u: 0, t: 60 }).thin.subLoss, 12 * (60 - 500 / 1100 * 60) / 60, 1e-12);
  truth('no oxide number for copper etchant: loss is null, not 0', ME.state({ ...base, sys: 'cu', t: 30 }).thin.subLoss === null);
  // tour
  { const s = st({ u: 0, t: 167 });
    truth('tour “Undercut”: after 167 s the uniform 500 nm film is clear and the top is 1 µm narrower', s.clearAll && Math.abs(s.top - 4000) < 5 && Math.abs(s.tc - 166.7) < 0.05);
    check('tour “Undercut”: r = R·t = 501 nm after 167 s', s.r, 501, 1e-9); }
  { const R35 = ME.alRate(35), ok = T => ME.alRate(T) >= 340 && ME.alRate(T) <= 380;
    truth('tour “Temperature”: goal (rate 340–380 nm/min) false at 25 °C, reached at 35 °C', !ok(25) && ok(35) && !ok(34) && !ok(37));
    check('tour “Temperature”: 35 °C gives 350 nm/min', R35, 350, 0.002);
    check('tour “Temperature”: one degree near 25 °C changes the rate by 7 %', ME.alRate(26) / ME.alRate(25) - 1, 0.07, 0.03); }
  { const s = st({ t: 150 });
    truth('tour “Uneven film”: at 150 s the thinnest place (450 nm) is just clear', s.thin.clear && Math.abs(s.thin.h - 450) < 1e-9 && Math.abs(s.r - 450) < 1e-9);
    check('tour “Uneven film”: 100 nm left at the thickest place', s.thick.rem, 100, 1e-9); }
  { const goal = s => s.clearAll && s.over <= 0.2 + 1e-9, s = st({ t: 190 });
    truth('tour “Over-etch”: goal false at 150 s, reached by the solution 190 s, lost again at 201 s', !goal(st({ t: 150 })) && goal(s) && !goal(st({ t: 183 })) && goal(st({ t: 184 })) && goal(st({ t: 200 })) && !goal(st({ t: 201 })));
    check('tour “Over-etch”: 190 s is 14 % over-etch', s.over, 0.14, 1e-9);
    check('tour “Over-etch”: top 3.86 µm', s.top, 3860, 1e-9);
    check('tour “Over-etch”: foot 4.30 µm at the thinnest place', s.thin.foot, 4300, 1e-3);
    check('tour “Over-etch”: foot 4.70 µm at the thickest place', s.thick.foot, 4700, 1e-3); }
  { const s = st({ t: 190, W: 1000 });
    truth('tour “Narrow lines”: 2r = 1140 nm exceeds the 1 µm resist line, a ridge is left', s.gone && Math.abs(2 * s.r - 1140) < 1e-9 && s.thin.foot > 0 && !s.thin.none); }
  { const goal = s => s.clearAll && s.top >= 500, s = st({ W: 1000, h: 200, t: 75 });
    truth('tour “A thinner film”: goal false at the start, reached by h = 200 nm, t = 75 s', !goal(st({ t: 190, W: 1000 })) && goal(s));
    check('tour “A thinner film”: top 0.55 µm', s.top, 550, 1e-9);
    truth('tour “A thinner film”: no solution above h = 227 nm', !goal(st({ W: 1000, h: 230, t: 84 })) && !goal(st({ W: 1000, h: 230, t: 85 }))); }
  check('tour “Your turn”: 500 nm of copper is gone in 12 s', ME.state({ ...base, sys: 'cu', u: 0, t: 12 }).tc, 12, 1e-12);
  check('tour “Your turn”: 300 nm Al at 40 °C with 15 % over-etch (s)', 1.15 * ME.state({ ...base, T: 40, h: 300 }).tc, 43.1, 0.002);
  // exercises
  { const s = ME.state({ sys: 'al', T: 40, h: 500, W: 5000, u: 0, t: 75 });
    check('exercise 1: clearing time at 40 °C (s)', s.tc, 62.5, 1e-9);
    check('exercise 1: r after 75 s (nm)', s.r, 600, 1e-9);
    check('exercise 1: top 3.8 µm', s.top, 3800, 1e-9);
    check('exercise 1: foot 4.34 µm', s.thin.foot / 1000, 4.34, 0, 0.005);
    check('exercise 1: mean width 3.96 µm', s.thin.mean / 1000, 3.96, 0, 0.005); }
  check('exercise 2: rate at 30 °C (nm/min)', ME.alRate(30), 252, 0.002);
  check('exercise 2: 42 Å/s', ME.alRate(30) / 6, 42, 0.005);
  check('exercise 2: 2 °C too warm → +15 %', ME.alRate(27) / ME.alRate(25) - 1, 0.15, 0.03);
  check('exercise 2: 15 % over-etch becomes 32 %', 1.15 * ME.alRate(27) / ME.alRate(25) - 1, 0.32, 0.02);
  check('exercise 3: worst place needs 16 % over-etch', 1.10 / 0.95 - 1, 0.16, 0.02);
  check('exercise 3: top 3.84 µm in the middle', (5000 - 2 * 500 * 1.10 / 0.95) / 1000, 3.84, 0, 0.005);
  check('exercise 4: 30 nm Cr at 170 nm/min (s)', 30 / 170 * 60, 11, 0.05);
  check('exercise 4: 30 nm Cr on Au at 110 nm/min (s)', 30 / 110 * 60, 16, 0.05);
}

// ------------------------------------------------------------------ substrate preparation & adhesion
section('Substrate preparation & adhesion (sessile drop, Young, work of adhesion, under-etching)');
{
  const AD = W('adhesion'), rad = Math.PI / 180;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  // sourced values
  check('surface tension of water at 20 °C, Vargaftik Table 1 (mN/m)', AD.GAMMA, 72.75, 1e-12);
  truth('Vargaftik Table 1: 72.75, 71.99, 71.20 mN/m at 20, 25, 30 °C, ± 0.36', JSON.stringify(AD.SIGMA_TABLE) === '[{"T":20,"s":72.75},{"T":25,"s":71.99},{"T":30,"s":71.2}]' && AD.SIGMA_UNC === 0.36);
  truth('Vargaftik eq. (1): B = 235.8 mN/m, b = −0.625, µ = 1.256, T_c = 647.15 K', AD.SIGMA_EQ.B === 235.8 && AD.SIGMA_EQ.b === -0.625 && AD.SIGMA_EQ.mu === 1.256 && AD.SIGMA_EQ.Tc === 647.15);
  AD.SIGMA_TABLE.forEach(q => check(`eq. (1) reproduces the table at ${q.T} °C (the paper lists a difference of at most 0.01)`, AD.sigmaWater(q.T), q.s, 0, 0.02));
  check('eq. (1) vanishes at the critical temperature', AD.sigmaWater(647.15 - 273.15), 0, 0, 1e-12);
  check('density of water at 20 °C, NIST WebBook (kg/m³)', AD.RHO, 998.21, 1e-12);
  check('standard acceleration of gravity (m/s²)', AD.G, 9.80665, 1e-12);
  check('capillary length of water √(γ/ρg) (mm)', AD.LC, 1000 * Math.sqrt(0.07275 / (998.21 * 9.80665)), 1e-12);
  check('capillary length, as printed on the page (mm)', AD.LC, 2.73, 0.002);
  truth('measured angles: 38.9° bare Si; 77.2°, 77.8°, 81.7° after HMDS vapour', JSON.stringify(AD.MEASURED.map(q => [q.theta, q.primed, q.src])) === '[[38.9,false,"U"],[77.2,true,"U"],[77.8,true,"D"],[81.7,true,"D"]]');
  check('Dallas report: mean of the five places on the primed wafer (°)', AD.UTD_PRIMED.reduce((a, b) => a + b, 0) / 5, 77.2, 0, 0.05);
  check('Dallas report: range over the five places (°)', Math.max(...AD.UTD_PRIMED) - Math.min(...AD.UTD_PRIMED), 5.0, 0, 1e-9);
  truth('windows: 45–60° (MicroChemicals), 65–80° (Dallas), 65–75° (EPFL); glass 97.6° (DTU); hydrophobic above 90°', AD.WINDOW_M.join() === '45,60' && AD.WINDOW_U.join() === '65,80' && AD.WINDOW_E.join() === '65,75' && AD.GLASS_PRIMED === 97.6 && AD.HYDROPHOBIC === 90);
  truth('classes: 89° hydrophilic, 91° hydrophobic', AD.wetClass(89) === 'hydrophilic' && AD.wetClass(91) === 'hydrophobic');
  // drop geometry
  { let worst = 0;
    for (const V of [1, 2.5, 5, 10]) for (let th = 10; th <= 110; th += 5) { const c = AD.cap(V, th); worst = Math.max(worst, Math.abs(AD.capVolume(c.a, c.h) / V - 1)); }
    check('volume conservation: π·h·(3a² + h²)/6 = V over the slider ranges (worst relative error)', worst, 0, 0, 1e-12); }
  { const c = AD.cap(5, 90);
    check('θ = 90°: a hemisphere, a = h', c.a / c.h, 1, 1e-12);
    check('θ = 90°: a = R_s', c.a / c.Rs, 1, 1e-12);
    check('θ = 90°: V = 2π·a³/3', 2 * Math.PI * c.a ** 3 / 3, 5, 1e-12); }
  { const c = AD.cap(5, 1);
    check('θ → 0: thin-drop relation θ = 4V/(π·a³) of Bonn et al., at 1° (°)', AD.thinAngle(5, c.a), 1, 2e-4);
    check('θ → 0: h/a → θ/2', c.h / c.a, 0.5 * rad, 1e-4);
    check('θ → 0: flat lens, V = π·a²·h/2', Math.PI * c.a ** 2 * c.h / 2, 5, 1e-4); }
  { const c = AD.cap(5, 180 - 1e-4); check('θ → 180°: a full sphere, V = 4π·R_s³/3', 4 * Math.PI * c.Rs ** 3 / 3, 5, 1e-9); }
  { const c = AD.cap(3, 64);
    check('height: h = a·tan(θ/2)', c.h, c.a * Math.tan(32 * rad), 1e-12);
    check('angle back from the shape of the drop (°)', AD.angleFromShape(c.a, c.h), 64, 1e-12);
    check('angle back from volume and base radius (°)', AD.angleFromBase(3, c.a), 64, 1e-9); }
  truth('the base shrinks and the height grows as the angle rises (10° … 110°, 5 µL)', (() => { for (let th = 10; th < 110; th++) { const p = AD.cap(5, th), q = AD.cap(5, th + 1); if (!(q.a < p.a && q.h > p.h)) return false; } return true; })());
  check('size scales with V^(1/3)', AD.cap(8, 50).a / AD.cap(1, 50).a, 2, 1e-12);
  // Young's equation and work of adhesion
  check('Young: γ_SV − γ_SL = γ·cos θ gives the angle back (°)', AD.youngAngle(50 + AD.wettingTension(63), 50), 63, 1e-12);
  truth('Young: complete wetting for γ_SV − γ_SL ≥ γ, complete drying for ≤ −γ', AD.youngAngle(200, 100) === 0 && AD.youngAngle(100, 200) === 180);
  check('work of adhesion at θ = 0: 2γ', AD.workAdhesion(0), 2 * 72.75, 1e-12);
  check('work of adhesion at θ = 90°: γ', AD.workAdhesion(90), 72.75, 1e-12);
  check('work of adhesion at θ = 180°: 0', AD.workAdhesion(180), 0, 0, 1e-12);
  check('Dupré with Young: W = γ_SV + γ − γ_SL', 80 + 72.75 - (80 - AD.wettingTension(40)), AD.workAdhesion(40), 1e-12);
  check('spreading coefficient S = W − 2γ', AD.spreading(40), AD.workAdhesion(40) - 2 * 72.75, 1e-12);
  // under-etching along the interface
  check('k = 1: the quarter circle of the isotropic etch (nm)', AD.undercut(300, 500, 1), 400, 1e-12);
  check('undercut at the interface: k·d (nm)', AD.undercut(0, 500, 4), 2000, 1e-12);
  check('undercut at the etched depth: 0', AD.undercut(500, 500, 4), 0, 0, 1e-9);
  { let worst = 0;
    for (const k of [1, 1.5, 3, 10]) for (const y of [0, 50, 200, 350, 480, 499]) worst = Math.max(worst, Math.abs(AD.undercut(y, 500, k) - AD.undercutEnvelope(y, 500, k)));
    check('closed form = envelope of the circles around the interface points (worst difference, nm)', worst, 0, 0, 0.01); }
  { const k = 3, d = 500, yT = d * Math.sqrt(1 - 1 / 9);
    check('slope meets the circle without a step at the tangent point (nm)', AD.undercut(yT - 1e-6, d, k), AD.undercut(yT + 1e-6, d, k), 1e-6);
    check('tangent point lies on the circle at d/k from the edge (nm)', AD.undercut(yT, d, k), d / k, 1e-9);
    check('the slope makes the angle asin(1/k) with the interface (°)', Math.atan2(100, AD.undercut(0, d, k) - AD.undercut(100, d, k)) / rad, Math.asin(1 / 3) / rad, 1e-9); }
  { const e = AD.etch({ k: 2.5, d: 400, W: 3000 });
    check('contact width W − 2·k·d (nm)', e.contact, 1000, 1e-12);
    check('etched depth at lift-off W/(2k) (nm)', e.dLift, 600, 1e-12);
    truth('lift-off exactly when 2·k·d ≥ W', !e.lifted && AD.etch({ k: 2.5, d: 600, W: 3000 }).lifted && !AD.etch({ k: 2.5, d: 590, W: 3000 }).lifted);
    truth('film clear from d = 500 nm on', !AD.etch({ k: 1, d: 490, W: 3000 }).clear && AD.etch({ k: 1, d: 500, W: 3000 }).clear); }
  // schematic and figure ranges
  truth('schematic: no site drawn silylated at 10°, all at 110°, rising in between', AD.drawnShare(10) === 0 && Math.abs(AD.drawnShare(110) - 1) < 1e-12 && AD.drawnShare(39) < AD.drawnShare(77));
  truth('figure: the widest drop (10 µL, 10°) fits the panel of 6.35 units at 0.72 units/mm', 2 * AD.cap(10, 10).a * 0.72 < 6.35);
  truth('figure: the highest drop (10 µL, 110°) stays below the status line', AD.cap(10, 110).h * 0.72 < 1.85);
  truth('figure: W stays inside the axis 0–160 mJ/m²', AD.workAdhesion(0) < 160 && AD.workAdhesion(120) > 0);
  // exercises on the page
  { const c = AD.cap(5, 38.9), c2 = AD.cap(5, 77.2), cc = Math.cos(38.9 * rad);
    check('task 1: 2 − 3cos θ + cos³θ at 38.9°', 2 - 3 * cc + cc ** 3, 0.137, 0.005);
    check('task 1: R_s at 38.9° (mm)', c.Rs, 3.27, 0.002);
    check('task 1: base at 38.9° (mm)', 2 * c.a, 4.11, 0.002);
    check('task 1: height at 38.9° (mm)', c.h, 0.73, 0.01);
    check('task 1: R_s at 77.2° (mm)', c2.Rs, 1.53, 0.005);
    check('task 1: base at 77.2° (mm)', 2 * c2.a, 2.97, 0.002);
    check('task 1: height at 77.2° (mm)', c2.h, 1.19, 0.005);
    check('task 2: base radius at 38.9° (mm)', c.a, 2.05, 0.003);
    check('task 2: (a/ℓ_c)² for the 5 µL drop', (c.a / AD.LC) ** 2, 0.57, 0.01);
    check('task 2: base radius of a 1 µL drop (mm)', AD.cap(1, 38.9).a, 1.20, 0.004);
    check('task 2: … which is 2.05/5^(1/3)', AD.cap(1, 38.9).a, c.a / Math.cbrt(5), 1e-12);
    check('task 2: (a/ℓ_c)² for the 1 µL drop', (AD.cap(1, 38.9).a / AD.LC) ** 2, 0.19, 0.03); }
  check('task 3: W at 38.9° (mJ/m²)', AD.workAdhesion(38.9), 129, 0.004);
  check('task 3: W at 77.2° (mJ/m²)', AD.workAdhesion(77.2), 89, 0.004);
  check('task 3: γ·cos θ at 38.9° (mN/m)', AD.wettingTension(38.9), 56.6, 0.001);
  check('task 3: γ·cos θ at 77.2° (mN/m)', AD.wettingTension(77.2), 16.1, 0.003);
  check('task 4: flat-drop estimate for 2 µL on a 5 mm base (rad)', AD.thinAngle(2, 2.5) * rad, 0.163, 0.002);
  check('task 4: … in degrees', AD.thinAngle(2, 2.5), 9.3, 0.006);
  check('task 4: the exact cap gives the same 9.3°', AD.angleFromBase(2, 2.5), 9.3, 0.006);
  check('task 5: contact with ideal adhesion (µm)', AD.etch({ k: 1, d: 600, W: 4000 }).contact / 1000, 2.8, 1e-12);
  check('task 5: contact with k = 3 (µm)', AD.etch({ k: 3, d: 600, W: 4000 }).contact / 1000, 0.4, 1e-9);
  check('task 5: lift-off depth with k = 3 (nm)', AD.etch({ k: 3, d: 600, W: 4000 }).dLift, 667, 0.001);
  check('task 5: … which is 33 % over-etch', AD.etch({ k: 3, d: 667, W: 4000 }).over, 0.33, 0.02);
  // tour
  { const st = o => AD.state({ theta: 39, V: 5, k: 1, d: 0, W: 5000, ...o });
    check('tour “A drop of water”: 5 µL at 39° is 4.10 mm wide', 2 * st({}).a, 4.10, 0.001);
    check('tour “After priming”: 0.73 mm high at 39°', st({}).h, 0.73, 0.006);
    check('tour “After priming”: at 77° the base is about three quarters', st({ theta: 77 }).a / st({}).a, 0.75, 0.04);
    truth('… and neither unchanged nor about half', st({ theta: 77 }).a / st({}).a < 0.9 && st({ theta: 77 }).a / st({}).a > 0.6);
    const goal3 = v => v.V === 2 && Math.abs(2 * v.a - 2.7) <= 0.03;
    truth('tour “Reading the angle”: not solved at the start (5 µL, 77°), solved by 2 µL and 51°', !goal3({ V: 5, ...st({ theta: 77 }) }) && goal3({ V: 2, ...st({ V: 2, theta: 51 }) }));
    truth('… 51° and 52° solve it, 50° and 53° do not', goal3({ V: 2, ...st({ V: 2, theta: 52 }) }) && !goal3({ V: 2, ...st({ V: 2, theta: 50 }) }) && !goal3({ V: 2, ...st({ V: 2, theta: 53 }) }));
    truth('… and 51° lies in the 45–60° window named in the text', st({ theta: 51 }).inM && !st({ theta: 77 }).inM && st({ theta: 77 }).inU);
    check('tour “How strongly water is held”: 129 mJ/m² at 39°', st({}).Wad, 129, 0.004);
    check('… falls by about 30 % at 77°', 1 - st({ theta: 77 }).Wad / st({}).Wad, 0.30, 0.05);
    check('… 2γ = 146 mJ/m² for complete wetting', 2 * AD.GAMMA, 146, 0.004);
    const e1 = st({ d: 500 }).e, e4 = st({ d: 500, k: 4 }).e;
    check('tour “Poor adhesion”: 0.5 µm under each edge and 4 µm of contact with k = 1', e1.contact / 1000, 4, 1e-12);
    check('… 1 µm of contact with k = 4', e4.contact / 1000, 1, 1e-12);
    check('… the undercut is four times the etched depth', e4.u / 500, 4, 1e-12);
    const goal6 = (v, Wum) => Wum === 3 && v.d >= 500 && !v.e.lifted && v.e.contact >= 1000 - 1e-6;
    truth('tour “Keeping a narrow line”: lifted at the start (3 µm, k = 4), solved by k = 2', st({ W: 3000, d: 500, k: 4 }).e.lifted && !goal6({ d: 500, ...st({ W: 3000, d: 500, k: 4 }) }, 3) && goal6({ d: 500, ...st({ W: 3000, d: 500, k: 2 }) }, 3));
    truth('… k = 2.5 is not enough', !goal6({ d: 500, ...st({ W: 3000, d: 500, k: 2.5 }) }, 3));
    check('tour “Your turn”: a 2 µm line with k = 3 lifts off at 333 nm', st({ W: 2000, k: 3 }).e.dLift, 333, 0.002); }
}

// ------------------------------------------------------------------ standing waves and the swing curve
section('Standing waves and the swing curve (thin-film optics of the resist stack; Mack 1986–2006, MicroChemicals)');
{
  const SW = W('swing'), DEV0 = W('development');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const base = { sub: 'si', du: 0, D: 1000, alpha: 1.23, tarc: false, spec: 'i' };
  const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const r2 = (N1, N2) => { const r = cdiv([N1[0] - N2[0], N1[1] - N2[1]], [N1[0] + N2[0], N1[1] + N2[1]]); return r[0] * r[0] + r[1] * r[1]; };
  // ---- sourced values
  check('resist AZ 1500 unbleached at 365 nm: n (MicroChemicals table)', SW.RESIST.i.n, 1.7123, 0, 1e-12);
  check('resist κ at 365 nm (MicroChemicals table)', SW.RESIST.i.k, 0.0358, 0, 1e-12);
  check('resist n, κ at 405 nm', SW.RESIST.h.n + SW.RESIST.h.k, 1.6906 + 0.0336, 0, 1e-12);
  check('resist n, κ at 435 nm', SW.RESIST.g.n + SW.RESIST.g.k, 1.6948 + 0.0227, 0, 1e-12);
  check('bleached resist at 365 nm: n, κ', SW.RESIST.i.nB + SW.RESIST.i.kB, 1.6994 + 0.0058, 0, 1e-12);
  check('unbleached absorption A + B at 365 nm (1/µm, Dill parameters of the development lesson)', SW.ALPHA0, DEV0.DILL.A + DEV0.DILL.B, 0, 1e-12);
  check('  = 1.231 /µm', SW.ALPHA0, 1.231, 0, 5e-4);
  check('4πκ/λ of the tabulated κ agrees with A + B', SW.alphaOf(SW.RESIST.i.k, 365), SW.ALPHA0, 0.002);
  check('4πκ/λ of the bleached κ agrees with B within the rounding of κ (1/µm)', SW.alphaOf(SW.RESIST.i.kB, 365), SW.ALPHA_BLEACHED, 0, 0.02);
  check('index changes by less than 1 % on bleaching (page)', (SW.RESIST.i.n - SW.RESIST.i.nB) / SW.RESIST.i.n < 0.01 ? 1 : 0, 1, 0);
  check('silicon at 364.7 nm: n (Aspnes & Studna 1983)', SW.SI_365[0], 6.522, 0, 1e-12);
  check('silicon at 364.7 nm: k', SW.SI_365[1], 2.705, 0, 1e-12);
  // Green 2008 lists 6.026 + 2.966i at 360 nm and 6.891 + 2.171i at 370 nm; the mean of the two gives the same reflectivity under resist
  check('R of resist/silicon: Aspnes point against Green 2008 interpolated to 365 nm', r2([1.7123, 0.0358], [(6.026 + 6.891) / 2, (2.966 + 2.171) / 2]), r2([1.7123, 0.0358], SW.SI_365), 0.03);
  truth('silicon 400–450 nm: the 10 nm rows of Green 2008 (refractiveindex.info)', JSON.stringify(SW.SI_GREEN) === '[[400,5.613,0.296],[410,5.33,0.227],[420,5.119,0.176],[430,4.949,0.138],[440,4.812,0.107],[450,4.691,0.0863]]');
  check('  the rows at 400 and 450 nm are those of the oxidation model', SW.nkSi(400)[0] + SW.nkSi(450)[0], OX.nkSi(400)[0] + OX.nkSi(450)[0], 0, 1e-12);
  check('page table: silicon at 405 nm, n', SW.nkSi(405)[0], 5.47, 0, 0.005);
  check('page table: silicon at 405 nm, k', SW.nkSi(405)[1], 0.262, 0, 0.001);
  check('page table: silicon at 435 nm, k', SW.nkSi(435)[1], 0.123, 0, 0.001);
  check('silicon above 450 nm continues with the oxidation model', SW.nkSi(500)[0], OX.nkSi(500)[0], 0, 1e-12);
  check('aluminium at 364.66 nm: n (Rakić 1995)', SW.nkAl(364.66)[0], 0.39877, 1e-9);
  check('aluminium at 364.66 nm: k', SW.nkAl(364.66)[1], 4.3957, 1e-9);
  check('page table: aluminium at 365 nm, n and k', SW.nkAl(365)[0] + SW.nkAl(365)[1], 0.400 + 4.400, 0, 0.001);
  check('aluminium at 413.28 nm: n, k', SW.nkAl(413.28)[0] + SW.nkAl(413.28)[1], 0.52135 + 5.0008, 1e-9);
  check('aluminium at 442.80 nm: n, k', SW.nkAl(442.8)[0] + SW.nkAl(442.8)[1], 0.6079 + 5.3676, 1e-9);
  check('page table: aluminium at 405 nm, n', SW.nkAl(405)[0], 0.500, 0, 0.001);
  check('page table: aluminium at 435 nm, k', SW.nkAl(435)[1], 5.271, 0, 0.001);
  check('page table: SiO₂ at 365 nm', OX.nSiO2(365), 1.4745, 0, 1e-4);
  check('page table: silicon at 435 nm, n', SW.nkSi(435)[0], 4.88, 0, 0.005);
  check('bottom coating index of the example (Mack 1997)', SW.BARC_N[0] + SW.BARC_N[1], 2.0, 0, 1e-12);
  check('line weights add up to 1, i-line 40 % (MicroChemicals)', SW.LINES.i.w + SW.LINES.h.w + SW.LINES.g.w + SW.LINES.i.w, 1.4, 0, 1e-12);
  // ---- comparison with the numbers in Mack's columns
  const si = SW.solveLine(base), al = SW.solveLine({ ...base, sub: 'al' });
  check('|ρ| of resist on silicon at the i-line (Mack 1997: about 0.63)', Math.sqrt(si.R2), 0.63, 0, 0.01);
  check('  0.63² = 0.40 (page, limitations)', 0.63 ** 2, si.R2, 0, 0.006);
  check('  silicon in air at 365 nm reflects 59 % (page, limitations)', ((6.522 - 1) ** 2 + 2.705 ** 2) / ((6.522 + 1) ** 2 + 2.705 ** 2), 0.59, 0, 0.005);
  check('phase of ρ, resist on silicon (Mack 1997: 169°)', Math.abs(si.phase2), 169, 0, 1);
  check('|ρ| of resist on aluminium (Mack 1997: 0.93)', Math.sqrt(al.R2), 0.93, 0, 0.005);
  check('phase of ρ, resist on aluminium (Mack 1997: 138°)', Math.abs(al.phase2), 138, 0, 1);
  { let best = [1, 0];
    for (let du = 130; du <= 220; du++) { const q = SW.solveLine({ ...base, sub: 'barc', du }); if (q.R2 < best[0]) best = [q.R2, du]; }
    check('bottom coating 1.8 + 0.2i on silicon: second minimum of R₂ (nm; Mack 1997: "about 170 nm")', best[1], 170, 0, 5);
    check('  R₂ there', best[0], 0.019, 0, 0.002);
    let first = [1, 0];
    for (let du = 40; du <= 120; du++) { const q = SW.solveLine({ ...base, sub: 'barc', du }); if (q.R2 < first[0]) first = [q.R2, du]; }
    check('  distance of the two minima ≈ λ/2n = 101 nm (Mack: "about 102 nm")', best[1] - first[1], 101, 0, 12); }
  // ---- limiting cases
  check('period λ/2n at the i-line (nm)', SW.PERIOD, 365 / (2 * 1.7123), 1e-12);
  check('  = 106.6 nm (exercise 1); MicroChemicals: 114 nm for n = 1.6', SW.PERIOD, 106.6, 0, 0.05);
  check('  n = 1.6 gives 114 nm', 365 / (2 * 1.6), 114, 0, 0.1);
  check('  periods in a 1 µm film (exercise 1)', 1000 / SW.PERIOD, 9.4, 0, 0.05);
  check('  periods of the h- and g-line (tour, readout): 120 nm', SW.solveLine(base, 'h').period, 120, 0, 0.5);
  check('  and 128 nm', SW.solveLine(base, 'g').period, 128, 0, 0.5);
  { // period of the computed standing wave: distance of neighbouring maxima of I(z)
    const nz = 4000, pr = SW.profile(base, nz), pk = [];
    for (let m = 1; m < nz; m++) if (pr[m] > pr[m - 1] && pr[m] >= pr[m + 1]) pk.push(m * base.D / nz);
    check('computed standing wave: spacing of the maxima (nm)', (pk[pk.length - 1] - pk[0]) / (pk.length - 1), SW.PERIOD, 0.003);
    check('  nine maxima in 1 µm', pk.length, 9, 0, 0);
    truth('  the intensity has a minimum next to the silicon', pr[nz] < pr[nz - Math.round(nz * SW.PERIOD / 2 / base.D)]); }
  { // period of the swing curve: distance of neighbouring minima of R(D)
    const Ds = []; for (let D = 900; D <= 1300; D += 0.5) Ds.push(D);
    const sw = SW.sweep(base, Ds), mins = [];
    for (let j = 1; j < Ds.length - 1; j++) if (sw.R[j] < sw.R[j - 1] && sw.R[j] <= sw.R[j + 1]) mins.push(Ds[j]);
    check('swing curve: spacing of the reflectivity minima (nm)', (mins[mins.length - 1] - mins[0]) / (mins.length - 1), SW.PERIOD, 0.005);
    check('  a minimum at 1010 nm (tour)', mins[1], 1010, 0, 1.5);
    check('  the next at 1117 nm (tour solution)', mins[2], 1117, 0, 1.5); }
  for (const o of [base, { ...base, sub: 'al', alpha: 0.3 }, { ...base, sub: 'ox', du: 80, tarc: true }, { ...base, sub: 'barc', du: 170, D: 640 }]) for (const line of ['i', 'h', 'g']) {
    const q = SW.solveLine(o, line), st = q.st, F = q.F;
    // energy conservation: reflected + absorbed in every layer + transmitted into the substrate = 1
    let Aall = 0; st.layers.forEach((L, j) => { Aall += SW.flux(F, st.layers, j, 0) - SW.flux(F, st.layers, j, L.d); });
    check(`energy conservation R + A + T = 1 (${o.sub}, ${line}-line)`, q.R + Aall + q.T, 1, 0, 1e-9);
    check('  flux is continuous across the top of the resist', SW.flux(F, st.layers, st.ir, 0), st.ir ? SW.flux(F, st.layers, st.ir - 1, st.layers[st.ir - 1].d) : 1 - q.R, 0, 1e-9);
  }
  { // absorbed fraction = α·∫ I dz
    const nz = 4000, pr = SW.profile(base, nz); let s = 0;
    for (let m = 0; m < nz; m++) s += (pr[m] + pr[m + 1]) / 2 * base.D / nz;
    check('absorbed fraction equals α·∫I(z)dz', s * base.alpha / 1000, SW.solve(base).A, 1e-5); }
  { // no absorption, no reflection anywhere: an index-matched substrate
    const F = SW.fields([1, 0], [{ N: [1.7, 0], d: 800 }], [1.7, 0], 365);
    check('index-matched substrate: R is the single-surface value for every thickness', F.R, ((1.7 - 1) / 2.7) ** 2, 1e-12);
    check('  and the intensity in the film is uniform', SW.intensity(F, [{ N: [1.7, 0], d: 800 }], 0, 123) / SW.intensity(F, [{ N: [1.7, 0], d: 800 }], 0, 456), 1, 1e-12); }
  { // one film against the Airy formula of the interference lesson (SiO₂ on Si at 550 nm, normal incidence)
    const TF = W('interference'), F = SW.fields([1, 0], [{ N: [OX.nSiO2(550), 0], d: 300 }], OX.nkSi(550), 550);
    check('single film: same reflectance as the Airy formula of the interference lesson', F.R, TF.reflectance('sio2', 300, 550, 0), 1e-10); }
  { // no reflection → no swing: perfect top coating or a non-reflecting substrate
    const noSub = { ...base, sub: 'barc', du: 170 }, top = { ...base, tarc: true };
    check('top coating: R₁ seen from inside the resist', SW.solveLine(top).R1, 0, 0, 2e-4);
    check('top coating: swing of the absorbed energy', SW.onePeriod(top).swingA, 0, 0, 0.015);
    truth('top coating leaves the standing wave: modulation above the substrate unchanged', Math.abs(SW.nearSubstrate(top).mod - SW.nearSubstrate(base).mod) < 0.005);
    check('bottom coating 170 nm: swing ratio (tour: 3.6 % at 1117 nm)', SW.solveLine({ ...noSub, D: 1117 }).S, 0.036, 0, 0.001);
    check('  modulation above the substrate (tour: 28 %)', SW.nearSubstrate({ ...noSub, D: 1117 }).mod, 0.28, 0, 0.01);
    check('  bottom coating 100 nm: R₂ (tour: 11 %)', SW.solveLine({ ...base, sub: 'barc', du: 100 }).R2, 0.11, 0, 0.005);
    const F = SW.fields([1.7123, 0], [], [1.7123, 0], 365);
    check('no interface, no reflection', F.R, 0, 0, 1e-15); }
  // ---- swing ratio
  check('R₁ of the resist surface (exercise 2; κ of the resist neglected by hand)', si.R1, ((1.7123 - 1) / (1.7123 + 1)) ** 2, 0.003);
  check('  = 0.069', si.R1, 0.069, 0, 5e-4);
  check('R₂ resist on silicon (exercise 2, tour: 40 %)', si.R2, 0.40, 0, 0.005);
  check('  by hand: 30.5/75.1', ((1.7123 - 6.522) ** 2 + 2.705 ** 2) / ((1.7123 + 6.522) ** 2 + 2.705 ** 2), 30.5 / 75.1, 0.005);
  check('R₂ resist on aluminium (exercise 3, tour: 86 %)', al.R2, 0.86, 0, 0.005);
  check('swing ratio, 1 µm on silicon (exercise 2)', si.S, 0.19, 0, 0.005);
  check('  formula 4√(R₁R₂)·e^(−αD)', si.S, 4 * Math.sqrt(si.R1 * si.R2) * Math.exp(-1.23), 1e-12);
  check('swing ratio, 1 µm on aluminium (exercise 3)', al.S, 0.28, 0, 0.006);
  check('swing ratio, bleached resist on silicon (exercise 3: 0.53 by hand with the rounded reflectivities)', SW.solveLine({ ...base, alpha: 0.22 }).S, 0.53, 0, 0.008);
  check('computed swing of the absorbed energy at 1 µm on silicon (exercise 2: 20 %)', SW.onePeriod(base).swingA, 0.20, 0, 0.006);
  check('  on aluminium (exercise 3: 29 %)', SW.onePeriod({ ...base, sub: 'al' }).swingA, 0.29, 0, 0.006);
  check('  bleached on silicon (exercise 3: 54 %)', SW.onePeriod({ ...base, alpha: 0.22 }).swingA, 0.54, 0, 0.006);
  { let worst = 0;
    for (const sub of ['si', 'al']) for (let D = 500; D <= 1500; D += 50) { const o = { ...base, sub, D }; worst = Math.max(worst, Math.abs(SW.onePeriod(o, 32).swingA / SW.solveLine(o).S - 1)); }
    truth(`analytical swing ratio within 5 % of the computed swing, unbleached resist, 0.5–1.5 µm, Si and Al (worst ${(100 * worst).toFixed(1)} %)`, worst < 0.05); }
  truth('the swing grows with the substrate reflectivity and falls with absorption and thickness',
    SW.onePeriod({ ...base, sub: 'al' }).swingA > SW.onePeriod(base).swingA && SW.onePeriod({ ...base, alpha: 2 }).swingA < SW.onePeriod(base).swingA
    && SW.onePeriod({ ...base, D: 1400 }).swingA < SW.onePeriod(base).swingA && SW.onePeriod({ ...base, alpha: 0.22 }).swingA > SW.onePeriod(base).swingA);
  { // dose swing in the range of the measured curve of the manufacturer's note (page, limitations)
    const Ds = []; for (let D = 780; D <= 980; D++) Ds.push(D);
    const sw = SW.sweep(base, Ds); let lo = 9, hi = 0;
    for (let j = 0; j < Ds.length; j++) { const d = sw.Abar[j] / sw.A[j]; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    check('dose for the same absorbed energy, 0.78–0.98 µm on silicon: ±12 % (page)', (hi - lo) / (hi + lo), 0.12, 0, 0.006);
    check('  measured dose to clear in the note, read from the graph: ±18 %', (89 - 62) / (89 + 62), 0.18, 0, 0.005); }
  { // without interference: mean of the exact result over one period
    const q = SW.solve(base); let Am = 0; const N = 96;
    for (let j = 0; j < N; j++) Am += SW.solve({ ...base, D: base.D + SW.PERIOD * ((j + 0.5) / N - 0.5) }).A / N;
    check('absorbed fraction without interference ≈ mean of the exact one over a period', q.Abar, Am, 0.01); }
  // ---- Mack's approximate intensity against the exact one
  { let dev = 0; for (let m = 0; m <= 200; m++) dev = Math.max(dev, Math.abs(SW.mackIntensity(base, 5 * m) - SW.profile(base, 200)[m]));
    check('Mack 1986, eq. (2), against the exact intensity on silicon (largest difference, I/I₀)', dev, 0, 0, 0.005); }
  // ---- coatings, oxide, bake
  check('ideal top coating: index √n (exercise 4)', SW.TARC.n, 1.31, 0, 0.005);
  check('  thickness λ/4n (nm)', SW.TARC.d, 70, 0, 0.5);
  check('quarter wave of SiO₂ at 365 nm (exercise 4, tour: 62 nm)', 365 / (4 * OX.nSiO2(365)), 62, 0, 0.5);
  { const Rat = (du, D) => SW.solve({ ...base, sub: 'ox', du, D }).R;
    truth('62 nm of oxide turn the minimum at 1010 nm into a maximum; 124 nm bring it back',
      Rat(0, 1010) < 0.01 && Rat(62, 1010) > Rat(62, 1010 + SW.PERIOD / 2) + 0.15 && Rat(124, 1010) < 0.01); }
  check('damping by diffusion, σ = 40 nm (tour: 0.062)', SW.damping(40, SW.PERIOD), 0.062, 0, 0.001);
  check('  formula exp(−2(πσ/Λ)²)', SW.damping(40, SW.PERIOD), Math.exp(-2 * (Math.PI * 40 / SW.PERIOD) ** 2), 1e-12);
  check('diffusion length for one tenth (exercise 5, nm)', SW.PERIOD * Math.sqrt(Math.log(10) / (2 * Math.PI ** 2)), 36, 0, 0.5);
  check('  0.34 Λ', Math.sqrt(Math.log(10) / (2 * Math.PI ** 2)), 0.34, 0, 0.005);
  check('  the same bake at a pitch of 700 nm: first harmonic keeps 95 % (exercise 5)', SW.damping(36, 700), 0.95, 0, 0.005);
  { // the convolution damps a pure cosine by the analytical factor and conserves the mean
    const n = 2001, dz = 0.5, ys = Float64Array.from({ length: n }, (_, m) => 1 + 0.5 * Math.cos(2 * Math.PI * m * dz / 100));
    const out = SW.diffuse(ys, dz, 30);
    check('Gaussian convolution of a cosine of period 100 nm, σ = 30 nm: amplitude', (out[1000] - out[1100]) / 2 * 2, 2 * 0.5 * SW.damping(30, 100), 0.01);
    let m0 = 0, m1 = 0; for (let m = 0; m < n; m++) { m0 += ys[m]; m1 += out[m]; }
    check('  the mean is conserved (mirror boundaries)', m1 / m0, 1, 1e-3);
    check('  σ = 0 changes nothing', SW.diffuse(ys, dz, 0)[777], ys[777], 1e-15); }
  { const nz = 280, o = { ...base, D: 1117 }, pr = SW.profile(o, nz), ps = SW.diffuse(pr, o.D / nz, 40), nP = Math.round(SW.PERIOD / (o.D / nz));
    check('modulation above the substrate after a bake with σ = 40 nm (tour: 5 %)', SW.modulation(ps, nz - nP, nz), 0.05, 0, 0.01);
    let a = 0, b = 0; for (let m = 0; m <= nz; m++) { a += pr[m]; b += ps[m]; }
    check('  the bake does not change the absorbed energy', b / a, 1, 0.005); }
  // ---- broadband
  truth('three lines together: smaller swing at 1 µm on silicon than the i-line alone', SW.onePeriod({ ...base, spec: 'ghi' }).swingA < 0.6 * SW.onePeriod(base).swingA);
  check('  absorption of the h-line follows the slider in the ratio of the table (1/µm)', SW.solveLine(base, 'h').alpha, 1.23 * (0.0336 / 405) / (0.0358 / 365), 1e-9);
  check('  weighted sum of the three lines', SW.solve({ ...base, spec: 'ghi' }).A, 0.4 * SW.solveLine(base, 'i').A + 0.3 * SW.solveLine(base, 'h').A + 0.3 * SW.solveLine(base, 'g').A, 1e-12);
  // ---- tour numbers
  const T = o => { const s = SW.solve(o); return { ...s, near: SW.nearSubstrate(o, s), S: s.i.S, R2: s.i.R2 }; };
  check('tour 2: modulation above silicon (89 %)', T(base).near.mod, 0.89, 0, 0.005);
  check('tour 2: node/antinode ratio on silicon (6 %)', T(base).near.ratio, 0.06, 0, 0.005);
  check('tour 2: on aluminium (0.9 %)', T({ ...base, sub: 'al' }).near.ratio, 0.009, 0, 0.0005);
  { const o = { ...base, sub: 'al' }, q = SW.solveLine(o), I = z => SW.intensity(q.F, q.st.layers, q.st.ir, z); let zm = 0, lo = 9;
    for (let h = 0; h <= SW.PERIOD; h += 0.1) if (I(o.D - h) < lo) { lo = I(o.D - h); zm = h; }
    check('tour 2: lowest node 94 nm above the aluminium (nm)', zm, 94, 0, 1);
    check('  = (1 − (180° − 138°)/360°)·λ/2n, from the phase of the reflection', zm, (1 - (180 - Math.abs(q.phase2)) / 360) * SW.PERIOD, 0, 0.2);
    truth('  the intensity on the aluminium itself is more than ten times that of the node', I(o.D) > 10 * lo); }
  check('tour 2: highest intensity on silicon (1.4 I₀)', Math.max(...SW.profile(base, 250)), 1.4, 0, 0.05);
  truth('tour 2: aluminium gives the higher maximum and the deeper node', Math.max(...SW.profile({ ...base, sub: 'al' }, 250)) > 1.6 && T({ ...base, sub: 'al' }).near.mod > 0.97);
  check('tour 3: 1010 nm reflects less than 1 %', T({ ...base, D: 1010 }).R, 0.007, 0, 0.002);
  check('tour 3: and absorbs 82 %', T({ ...base, D: 1010 }).A, 0.817, 0, 0.002);
  check('tour 3: 1063 nm absorbs about 69 %', T({ ...base, D: 1063 }).A, 0.69, 0, 0.005);
  check('tour 3: and reflects 17 %', T({ ...base, D: 1063 }).R, 0.17, 0, 0.005);
  check('tour 3: dose ratio of the two films', 0.817 / T({ ...base, D: 1063 }).A, 1.18, 0, 0.005);
  { const goal = D => D >= 1100 && D <= 1300 && SW.solve({ ...base, D }).R < 0.03; let ok = [];
    for (let D = 1100; D <= 1300; D++) if (goal(D)) ok.push(D);
    truth(`tour 4: the solution 1117 nm reflects less than 3 %; the task has two windows (${ok[0]}–… nm, ${ok.length} values)`, goal(1117) && !goal(1063) && !goal(1170) && ok.length > 20 && ok.length < 60);
    let mx = 0; for (let D = 1064; D <= 1117; D++) mx = Math.max(mx, Math.abs(SW.solve({ ...base, D: D + 5 }).A - SW.solve({ ...base, D: D - 5 }).A) / SW.solve({ ...base, D }).A);
    check('tour 4: steepest change of the absorbed energy over 10 nm (5 %)', mx, 0.05, 0, 0.005); }
  check('tour 5: swing ratio at 1117 nm, α = 1.23 /µm (17 %)', T({ ...base, D: 1117 }).S, 0.17, 0, 0.005);
  check('tour 5: with α = 0.22 /µm (52 %)', T({ ...base, D: 1117, alpha: 0.22 }).S, 0.52, 0, 0.005);
  { const goal = du => du <= 200 && SW.solveLine({ ...base, D: 1117, sub: 'barc', du }).R2 < 0.03;
    truth('tour 6: 170 nm of bottom coating meets the goal, 100 nm and bare silicon do not', goal(170) && !goal(100) && !goal(0) && !goal(140)); }
}

// ------------------------------------------------------------------ electroplating
section('Electroplating (Faraday\'s law, NB Semiplate data sheets, overgrowth over the resist)');
{
  const PL = W('plating');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  // sourced values
  check('Faraday constant, CODATA 2022 (C/mol)', PL.F, 96485.33212, 1e-12);
  truth('IUPAC 2024 atomic weights: Cu 63.546, Ni 58.6934, Au 196.966570', PL.METALS.cu.M === 63.546 && PL.METALS.ni.M === 58.6934 && PL.METALS.au.M === 196.966570);
  truth('NIST densities: Cu 8.960, Ni 8.902, Au 19.32 g/cm³', PL.METALS.cu.rho === 8.96 && PL.METALS.ni.rho === 8.902 && PL.METALS.au.rho === 19.32);
  truth('ions: Cu²⁺, Ni²⁺, Au⁺', PL.METALS.cu.z === 2 && PL.METALS.ni.z === 2 && PL.METALS.au.z === 1);
  truth('Cu data sheet: 20 mA/cm², 10–40, 24 °C', JSON.stringify([PL.METALS.cu.jOpt, PL.METALS.cu.jMin, PL.METALS.cu.jMax, PL.METALS.cu.T]) === '[20,10,40,24]');
  truth('Ni data sheet: 1 A/dm², 0.1–8.0 A/dm², 52 °C', JSON.stringify([PL.METALS.ni.jOpt, PL.METALS.ni.jMin, PL.METALS.ni.jMax, PL.METALS.ni.T]) === '[10,1,80,52]');
  truth('Au data sheet: 1.5 mA/cm², 1–6, 30 °C', JSON.stringify([PL.METALS.au.jOpt, PL.METALS.au.jMin, PL.METALS.au.jMax, PL.METALS.au.T]) === '[1.5,1,6,30]');
  truth('Ni rate table, column 2.5 µm', JSON.stringify(PL.NI_TABLE.rows) === '[[1.1,12],[2.2,6],[3.2,4],[4.3,3],[5.4,2.4],[10.8,1.2]]' && PL.NI_TABLE.um === 2.5);
  truth('patent Table 3: 5.06, 6.17, 6.63 µm', PL.PATTERN.denseCentre === 5.06 && PL.PATTERN.denseEdge === 6.17 && PL.PATTERN.isolated === 6.63);
  check('patent: isolated area +31 %', PL.PATTERN.isolated / PL.PATTERN.denseCentre - 1, 0.31, 0, 0.005);
  check('patent: edge of the dense area +22 %', PL.PATTERN.denseEdge / PL.PATTERN.denseCentre - 1, 0.22, 0, 0.005);
  // Faraday's law
  check('K(Cu) = M/(zFρ) (cm³/C)', PL.K('cu'), 63.546 / (2 * 96485.33212 * 8.96), 1e-12);
  check('K(Cu) as printed in exercise 1', PL.K('cu'), 3.675e-5, 2e-4);
  check('Cu: rate per mA/cm² (µm/min)', PL.rate('cu', 1), 0.0221, 0.003);
  check('Ni: rate per mA/cm²', PL.rate('ni', 1), 0.0205, 0.003);
  check('Au: rate per mA/cm²', PL.rate('au', 1), 0.0634, 0.003);
  check('Cu at 20 mA/cm² (µm/min)', PL.rate('cu', 20), 0.441, 0.001);
  check('Ni at 10 mA/cm²', PL.rate('ni', 10), 0.205, 0.001);
  check('Au at 1.5 mA/cm²', PL.rate('au', 1.5), 0.095, 0.002);
  check('rate in cm/s: 7.35e-7 for Cu at 20 mA/cm²', PL.rate('cu', 20) * 1e-4 / 60, 7.35e-7, 0.001);
  check('thickness ∝ current density', PL.thickness('cu', 40, 10) / PL.thickness('cu', 20, 10), 2, 1e-12);
  check('thickness ∝ time', PL.thickness('ni', 7, 30) / PL.thickness('ni', 7, 10), 3, 1e-12);
  check('thickness ∝ efficiency', PL.thickness('ni', 7, 30, 0.9) / PL.thickness('ni', 7, 30), 0.9, 1e-12);
  check('mass check: ρ·h equals M·q/(zF) (mg/cm²)', PL.massPerArea('cu', PL.thickness('cu', 20, 10)), 1000 * 63.546 * PL.charge(20, 10) / (2 * PL.F), 1e-12);
  check('application note: 7.3 g/Ah for Au⁺', PL.equivalent('au'), 7.3, 0.01);
  check('application note: 0.3 g/Ah for Al³⁺', 3600 * 26.98 / (3 * PL.F), 0.3, 0.12);
  check('Au per charge is almost three times Cu', PL.rate('au', 1) / PL.rate('cu', 1), 2.87, 0.01);
  check('molar volume Cu 7.09 cm³', 63.546 / 8.96, 7.09, 0.001); check('molar volume Ni 6.59 cm³', 58.6934 / 8.902, 6.59, 0.001);
  // what the data sheets imply
  { const e = PL.niTableEta(); truth('Ni rate table = 92–95 % of the Faraday value in every row', e.every(x => x > 0.92 && x < 0.955));
    check('Ni table, first row (page exercise 3: 92 %)', e[0], 0.92, 0, 0.005); }
  check('Au data sheet: deposit weight 4.9 mg/cm² for 100 µin = bulk density', PL.massPerArea('au', 2.54), 4.9, 0.005);
  check('Au data sheet: 7.5 g per 60 A·min = Faraday value for Au⁺ within 2 %', PL.auRefillEta(), 1.02, 0, 0.005);
  // overgrowth
  truth('inside the mould: height = nominal thickness, no cap', (() => { const f = PL.fill(4, 5, 10); return f.height === 4 && f.r === 0 && !f.over && f.capW === 10; })());
  truth('area (charge) is conserved over the resist', [[6, 5, 10], [20, 5, 2], [40, 10, 30], [5.001, 5, 10]].every(([H, hr, w]) => Math.abs(PL.fill(H, hr, w).area - w * H) < 1e-9 * w * H));
  truth('the cap is lower than a column of the same charge', PL.fill(10, 5, 10).height < 10);
  truth('height is continuous at the resist top', Math.abs(PL.fill(5 + 1e-7, 5, 10).height - 5) < 1e-6);
  truth('a narrow opening spreads more for the same excess', PL.fill(8, 5, 2).r < PL.fill(8, 5, 10).r && PL.fill(8, 5, 2).height < PL.fill(8, 5, 10).height);
  truth('trend: the isolated feature fills first', (() => { const s = PL.state({ metal: 'cu', j: 20, t: 15, eta: 1, hr: 10, w: 10, c: 0.3 }); return s.iso.tFill < s.dense.tFill && s.iso.height > s.dense.height; })());
  // tour
  const st = o => PL.state({ metal: 'cu', j: 20, t: 10, eta: 1, hr: 10, w: 10, c: 0, ...o });
  check('tour 1: Cu, 20 mA/cm², 10 min (µm)', st({}).dense.height, 4.41, 0.002);
  check('tour 2: 40 mA/cm² → 8.8 µm', st({ j: 40 }).dense.H, 8.8, 0.005);
  check('tour 2: 17.6 µm would be four times', 4 * st({}).dense.H, 17.6, 0.005);
  { const s = st({ t: 11.5 }); truth('tour 3: solution 20 mA/cm², 11.5 min gives 5 µm ± 0.1 inside the range', s.inRange && s.dense.H >= 4.9 && s.dense.H <= 5.1); check('tour 3/4: 5.07 µm', s.dense.H, 5.07, 0, 0.005);
    truth('tour 3: the start (3 min) does not meet the goal', st({ t: 3 }).dense.H < 4.9); }
  { const s = st({ metal: 'ni', eta: 0.94, t: 11.5 }); check('tour 4: nickel 13 % thinner than copper', 1 - s.dense.H / st({ t: 11.5 }).dense.H, 0.13, 0, 0.005);
    check('tour 4: 7 % from the molar volume', 1 - (58.6934 / 8.902) / (63.546 / 8.96), 0.07, 0, 0.005); }
  { const s = st({ metal: 'au', j: 1.5, t: 21, hr: 5 }); truth('tour 5: solution 1.5 mA/cm², 21 min gives 2 µm ± 0.1', s.dense.H >= 1.9 && s.dense.H <= 2.1 && s.inRange);
    truth('tour 5: the start (5 min) does not meet the goal', st({ metal: 'au', j: 1.5, t: 5, hr: 5 }).dense.H < 1.9); }
  { const a = st({ hr: 5, t: 11 }), b = st({ hr: 5, t: 23 });
    truth('tour 6: the question is asked with the 5 µm mould almost full (11 min: 4.85 µm, nothing over the resist; full at 11.34 min)', !a.dense.over && Math.abs(a.dense.height - 4.85) < 0.005 && Math.abs(a.dense.tFill - 11.34) < 0.01);
    truth('tour 6: at 23 min a cap wider than the opening and lower than 10 µm', b.dense.over && b.dense.capW > 16 && b.dense.height < 10 && b.dense.height > 8); }
  { const a = st({ hr: 5, t: 11, c: 0.3 }), b = st({ hr: 7, t: 11.5, c: 0.3 });
    truth('tour 7: the start fails (dense area below 5 µm, isolated feature over the resist)', a.dense.H < 5 && a.iso.over);
    truth('tour 7: solution h_r = 7 µm, 11.5 min', b.dense.H >= 5 && !b.iso.over && !b.dense.over); check('tour 7: isolated feature 6.59 µm', b.iso.height, 6.59, 0, 0.005); }
  { const s = st({ metal: 'ni', eta: 0.94, t: 0 }); check('tour 8: 12 µm of Ni at 20 mA/cm², 94 % (min)', 12 / s.R, 31.1, 0.005); }
  // page exercises
  check('exercise 1: 10 µm of Cu at 20 mA/cm² (min)', 10 / PL.rate('cu', 20), 22.7, 0.002);
  check('exercise 1: charge (C/cm²)', PL.charge(20, 10 / PL.rate('cu', 20)), 27.2, 0.002);
  check('exercise 2: wafer area (cm²)', Math.PI * 25, 78.5, 0.001);
  check('exercise 2: current for 20 % open area (A)', PL.current(20, 100, 0.2), 0.31, 0.02);
  check('exercise 2: whole wafer area (A)', PL.current(20, 100, 1), 1.57, 0.002);
  check('exercise 3: Faraday rate at 11 mA/cm² (µm/min)', PL.rate('ni', 11), 0.2255, 0.001);
  check('exercise 3: 2.71 µm in 12 min', PL.thickness('ni', 11, 12), 2.71, 0.002);
  { const m = 19.32 * 2e-4 * Math.PI * 25 * 0.2;                                // g of gold
    check('exercise 4: mass (mg)', 1000 * m, 60.7, 0.001); check('exercise 4: charge (C)', m * PL.F / 196.96657, 29.7, 0.002);
    check('exercise 4: about 0.5 A·min', m * PL.F / 196.96657 / 60, 0.5, 0.02); check('exercise 4: current at 1.5 mA/cm² (mA)', 1000 * PL.current(1.5, 100, 0.2), 23.6, 0.002);
    check('exercise 4: 21 min', 2 / PL.rate('au', 1.5), 21, 0.005); check('exercise 4: rule of the data sheet (mg)', 1000 * 7.5 / 3600 * (m * PL.F / 196.96657), 62, 0.005); }
  { const f = PL.fill(8, 5, 10); check('exercise 5: r (µm)', f.r, 2.22, 0, 0.005); check('exercise 5: height', f.height, 7.22, 0, 0.005);
    check('exercise 5: width at the resist surface', f.capW, 14.4, 0, 0.05); check('exercise 5: gap left', 10 - 2 * f.r, 5.6, 0, 0.05);
    check('exercise 5: 18 min at 20 mA/cm² is 7.94 µm nominal', PL.thickness('cu', 20, 18), 7.94, 0, 0.005); }
}

section('Hard bake, reflow and removal (volume-conserving geometry, MicroChemicals notes, AZ 1500 data sheet, Nussbaum et al. 1997)');
{
  const HB = W('hardbake');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const st = o => HB.state({ resist: 'az1500', T: 130, shape: 'line', w: 10, h: 2, phi: 1, ...o });
  // geometry: conservation
  for (const [w, h] of [[10, 2], [50, 2], [5, 1.5], [100, 0.5], [8, 6]]) {
    const r = HB.reflow('line', w, h); check(`line ${w} × ${h} µm: segment area = w·h`, HB.segmentArea(r.a, r.s), w * h, 1e-9);
    const c = HB.reflow('disc', w, h); check(`cylinder ${w} × ${h} µm: cap volume = πa²h`, HB.capVolume(c.a, c.s), Math.PI * w * w / 4 * h, 1e-9);
    check(`cylinder ${w} × ${h} µm: h = s/2 + s³/(6a²) (Nussbaum eq. 11 with equality)`, c.s / 2 + c.s ** 3 / (6 * c.a * c.a), h, 1e-9);
    check(`line ${w} × ${h} µm: sin θ = a/R`, Math.sin(r.theta * Math.PI / 180), r.a / r.R, 1e-9);
    check(`cylinder ${w} × ${h} µm: sin θ = a/R (Nussbaum eq. 12)`, Math.sin(c.theta * Math.PI / 180), c.a / c.R, 1e-9); }
  check('heightFor inverts reflow (line)', HB.heightFor('line', 10, HB.reflow('line', 10, 2).s), 2, 1e-9);
  check('heightFor inverts reflow (cylinder)', HB.heightFor('disc', 50, HB.reflow('disc', 50, 5).s), 5, 1e-9);
  // limiting cases
  check('flat line: s → 1.5 h', HB.reflow('line', 1000, 0.5).ratio, 1.5, 1e-4);
  check('flat cylinder: s → 2 h', HB.reflow('disc', 1000, 0.5).ratio, 2, 1e-4);
  truth('flat film: radius grows without bound, contact angle → 0', HB.reflow('line', 1e4, 0.5).R > 1e7 && HB.reflow('disc', 1e4, 0.5).R > 1e7 && HB.reflow('line', 1e4, 0.5).theta < 0.02);
  check('flat line: R ≈ w²/(12 h)', HB.reflow('line', 1000, 0.5).R, 1e6 / 6, 1e-4);
  { const r = HB.reflow('line', 8, Math.PI); check('semicircle when h = πw/8: s = w/2', r.s, 4, 1e-8); check('… θ = 90°', r.theta, 90, 1e-7); check('… R = w/2', r.R, 4, 1e-8); }
  { const r = HB.reflow('disc', 9, 3); check('hemisphere when h = w/3: s = w/2', r.s, 4.5, 1e-10); check('… θ = 90°', r.theta, 90, 1e-9); check('… R = w/2', r.R, 4.5, 1e-10); check('… 1.5 times the cylinder height', r.ratio, 1.5, 1e-10); }
  truth('more resist than that: contact angle above 90°, flagged', st({ w: 5, h: 5 }).over && st({ shape: 'disc', w: 5, h: 5 }).over && !st({ shape: 'disc', w: 9, h: 3 }).over);
  // interpolated profile: free parameter φ keeps area and volume
  for (const phi of [0, 0.25, 0.5, 0.75, 1]) {
    check(`interpolated line profile keeps the area, φ = ${phi}`, HB.outlineArea(HB.profile('line', 10, 2, phi, 720)), 20, 2e-4);
    check(`interpolated cylinder profile keeps the volume, φ = ${phi}`, HB.outlineVolume(HB.profile('disc', 50, 5, phi, 720)), Math.PI * 625 * 5, 2e-4); }
  check('φ = 1: apex of the outline = s', Math.max(...HB.profile('disc', 50, 5, 1).map(q => q[1])), HB.reflow('disc', 50, 5).s, 1e-9);
  check('φ = 0: apex of the outline = h', Math.max(...HB.profile('line', 10, 2, 0).map(q => q[1])), 2, 1e-9);
  check('apex at φ = 0.5 lies between h and s', st({ phi: 0.5 }).apex, Math.sqrt((4 + HB.reflow('line', 10, 2).s ** 2) / 2), 1e-12);
  // sourced values
  truth('softening ranges: AZ 1500 100–110, ECI 3000 110–120, 701 MiR / 5214 E 130–135 °C, negative none', JSON.stringify([HB.RESISTS.az1500.soften, HB.RESISTS.eci.soften, HB.RESISTS.mir.soften, HB.RESISTS.neg.soften]) === '[[100,110],[110,120],[130,135],null]');
  truth('photoinitiator from about 120 °C, brittle from 120–130 °C, cross-linking from 130–140 °C', HB.T_PAC === 120 && HB.T_BRITTLE.join() === '120,130' && HB.T_XLINK.join() === '130,140');
  truth('strippers at their limit from 150–160 °C (positive) and 130–140 °C (cross-linked negative)', HB.T_STRIP.join() === '150,160' && HB.T_STRIP_NEG.join() === '130,140');
  truth('data sheet: hard bake 100–110 °C; water bake 80–100 °C; lenses melted at 150–200 °C', HB.T_HARDBAKE.join() === '100,110' && HB.T_WATER.join() === '80,100' && HB.T_LENS.join() === '150,200');
  truth('removers: NMP to 80 °C, DMSO and AZ 100 Remover 60–80 °C, TechniStrip P1316 about 75 °C', HB.REMOVER_T.nmp === 80 && HB.REMOVER_T.dmso.join() === '60,80' && HB.REMOVER_T.az100.join() === '60,80' && HB.REMOVER_T.p1316 === 75);
  truth('solvent table: acetone 56 °C / 246 hPa / −18 °C, NMP 203 / 0.32 / 86, DMSO 189 / 0.06 / 88', JSON.stringify(['acetone', 'nmp', 'dmso'].map(k => [HB.SOLVENTS[k].bp, HB.SOLVENTS[k].pv, HB.SOLVENTS[k].flash])) === '[[56,246,-18],[203,0.32,86],[189,0.06,88]]');
  check('Cauchy constants reproduce the data-sheet index at 633 nm', HB.N_633, 1.63447, 0, 1e-5);
  check('page: n = 1.634', HB.N_633, 1.634, 0, 5e-4);
  check('Nussbaum: a contact angle of 10° is a lens of height Ø/23', 1 / (Math.tan(5 * Math.PI / 180) / 2), 23, 0.01);
  truth('minimum contact angle 10°, lens 1.3–1.7 times the cylinder', HB.THETA_MIN === 10 && HB.GAMMA.join() === '1.3,1.7');
  // temperature rules of the figure
  truth('AZ 1500: as developed up to 110 °C, flows from 115 °C', !HB.flows('az1500', 100) && !HB.flows('az1500', 110) && HB.flows('az1500', 115));
  truth('ECI 3000 flows above 120 °C, 701 MiR above 135 °C, negative resist never', !HB.flows('eci', 120) && HB.flows('eci', 125) && !HB.flows('mir', 135) && HB.flows('mir', 140) && !HB.flows('neg', 200));
  truth('softening state: below / in / above', HB.softState('az1500', 95) === 'below' && HB.softState('az1500', 100) === 'in' && HB.softState('az1500', 110) === 'in' && HB.softState('az1500', 115) === 'above' && HB.softState('neg', 150) === 'none');
  truth('removal, positive: level 0 below 130 °C, 1 from 130 °C, 2 from 150 °C (as in the cleanroom run)', HB.removal('az1500', 125) === 0 && HB.removal('az1500', 130) === 1 && HB.removal('az1500', 145) === 1 && HB.removal('az1500', 150) === 2 && W('processgame').T_STRIP === 150);
  truth('removal, negative: level 2 from 130 °C', HB.removal('neg', 125) === 0 && HB.removal('neg', 130) === 2);
  truth('below the softening range φ has no effect', st({ T: 110, phi: 1 }).phiEff === 0 && !st({ T: 110 }).done && st({ T: 115 }).done);
  // tour
  { const v = st({});
    check('tour “Above the softening range”: apex (µm)', v.s, 2.83, 0, 0.005); check('… 1.4 times the developed height', v.ratio, 1.41, 0, 0.005);
    check('… contact angle (°)', v.theta, 59, 0, 0.5); check('… radius (µm)', v.R, 5.84, 0, 0.005);
    truth('… the question is asked at 110 °C with the line as developed', !st({ T: 110, phi: 0 }).flows); }
  { const goal = v => v.done && v.theta < 15;
    truth('tour “Wide structures”: not solved at the start, solved by w = 50 µm', !goal(st({})) && goal(st({ w: 50 })));
    check('… contact angle at 50 µm (°)', st({ w: 50 }).theta, 13.65, 0, 0.01);
    truth('… the angle passes 15° between 45 and 46 µm', !goal(st({ w: 45 })) && goal(st({ w: 46 }))); }
  truth('tour “Hotter still”: level 1 at 130 °C, level 2 at 160 °C', st({}).level === 1 && st({ T: 160 }).level === 2);
  { const goal = v => v.T >= 120 && !v.flows && v.level === 0, v0 = st({ T: 160 });
    truth('tour “A mask for dry etching”: not solved at the start, solved by AZ 701 MiR at 125 °C', !goal({ ...v0, T: 160 }) && goal({ ...st({ resist: 'mir', T: 125 }), T: 125 }));
    truth('… AZ 1500 cannot solve it; ECI 3000 only at 120 °C', ![120, 125, 130].some(T => goal({ ...st({ T }), T })) && goal({ ...st({ resist: 'eci', T: 120 }), T: 120 }) && !goal({ ...st({ resist: 'eci', T: 125 }), T: 125 })); }
  { const v = st({ shape: 'disc', w: 50, h: 5 });
    check('tour “Reflow on purpose”: lens height (µm)', v.s, 9.54, 0, 0.005); check('… 1.9 times the cylinder', v.ratio, 1.91, 0, 0.005);
    check('… the line of step 2 became 1.4 times higher', st({}).ratio, 1.4, 0, 0.02); }
  { const goal = v => v.done && Math.abs(v.f - 100) <= 5, s0 = st({ shape: 'disc', w: 50, h: 5 });
    truth('tour “A microlens”: not solved at the start, solved by h = 2.6 µm', !goal(s0) && goal(st({ shape: 'disc', w: 50, h: 2.6 })));
    check('… focal length at h = 2.6 µm (µm)', st({ shape: 'disc', w: 50, h: 2.6 }).f, 100.1, 0, 0.05);
    truth('… solved for h = 2.5 to 2.7 µm only', [2.5, 2.6, 2.7].every(h => goal(st({ shape: 'disc', w: 50, h }))) && !goal(st({ shape: 'disc', w: 50, h: 2.4 })) && !goal(st({ shape: 'disc', w: 50, h: 2.8 }))); }
  check('tour “Your turn”: hemisphere from a 20 µm cylinder at h = w/3', HB.reflow('disc', 20, 20 / 3).theta, 90, 1e-9);
  truth('tour “Your turn”: highest bake that leaves ECI 3000 in shape is 120 °C', !HB.flows('eci', 120) && HB.flows('eci', 125));
  // exercises
  check('exercise 1: g(60°) = 0.205', (Math.PI / 3 - Math.sin(Math.PI / 3) * 0.5) / (4 * 0.75), 0.205, 0, 0.0005);
  check('exercise 1: θ (°)', HB.reflow('line', 10, 2).theta, 59.0, 0, 0.05);
  check('exercise 2: 5 µm line (°)', HB.reflow('line', 5, 1.5).theta, 77.6, 0, 0.05); check('exercise 2: 50 µm line (°)', HB.reflow('line', 50, 1.5).theta, 10.3, 0, 0.05);
  check('exercise 2: flat estimate 2·atan(1.5h/a) (°)', 2 * Math.atan(2.25 / 25) * 180 / Math.PI, 10.3, 0, 0.05);
  { const r = HB.reflow('disc', 50, 5); check('exercise 3: s (µm)', r.s, 9.54, 0, 0.005); check('exercise 3: R (µm)', r.R, 37.5, 0, 0.05); check('exercise 3: f (µm)', r.f, 59, 0, 0.5); }
  { const R = 300 * (HB.N_633 - 1), s = HB.sagFor(100, R); check('exercise 4: R (µm)', R, 190, 0, 0.5); check('exercise 4: s (µm)', s, 6.68, 0, 0.005);
    check('exercise 4: h (µm)', HB.heightFor('disc', 100, s), 3.36, 0, 0.005); check('exercise 4: contact angle (°)', 2 * Math.atan(s / 50) * 180 / Math.PI, 15, 0, 0.5);
    check('exercise 4: the page gives 300 µm back', HB.reflow('disc', 100, HB.heightFor('disc', 100, s)).f, 300, 1e-9); }
  { const Vc = Math.PI * 625 * 5; check('exercise 5: cylinder volume (µm³)', Vc, 9820, 0.001); check('exercise 5: lens of 7.5 µm (µm³)', HB.capVolume(25, 7.5), 7580, 0.001);
    check('exercise 5: 77 %', HB.capVolume(25, 7.5) / Vc, 0.77, 0, 0.005); check('exercise 5: factor 1.3 → 66 %', HB.capVolume(25, 6.5) / Vc, 0.66, 0, 0.005); check('exercise 5: factor 1.7 → 88 %', HB.capVolume(25, 8.5) / Vc, 0.88, 0, 0.005); }
  truth('exercise 6: at 150 °C AZ 1500 has flowed and strippers are at their limit; at 110 °C neither', st({ T: 150 }).flows && st({ T: 150 }).level === 2 && !st({ T: 110 }).flows && st({ T: 110 }).level === 0);
}

section('Silicon crystal (diamond-cubic geometry; CODATA 2022 lattice parameter; MicroChemicals notes; flats from a supplier drawing and a wafer specification)');
{
  const XT = W('crystal'), a = XT.A_SI, R3 = Math.sqrt(3), R2 = Math.SQRT2;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const st = o => XT.state({ h: 1, k: 1, l: 1, wafer: '100', type: 'p', dia: '100', ...o });
  // sourced values
  check('lattice parameter, CODATA 2022 (Å)', a, 5.431020511, 0, 1e-12);
  check('… the application note rounds it to 5.43 Å', a, XT.A_NOTE, 0, 0.005);
  check('NIST d(220) = a/√8', XT.spacing([2, 2, 0]), XT.D220_NIST, 2e-9);
  check('bond length √3·a/4 (Å)', XT.bondLength(), 2.3517, 0, 5e-5); check('… the note gives 2.35 Å', XT.bondLength(), XT.BOND_NOTE, 0, 0.005);
  check('bond angle arccos(−1/3) (°); the note gives 109.5°', XT.BOND_ANGLE, 109.5, 0, 0.05);
  truth('etch-rate ratios (100)/(111) read from the note: KOH 60–290, TMAH 13–50; orientation tolerance 0.5°', XT.KOH_RATIO.join() === '60,290' && XT.TMAH_RATIO.join() === '13,50' && XT.ORIENT_TOL === 0.5);
  check('oxidation: B/A on (111) over (100) is the factor of the oxidation page', XT.OX_RATIO_111_100, OX.ORIENT['111'] / OX.ORIENT['100'], 1e-12);
  truth('the etching page uses a (100):(111) ratio of 40 for KOH (after Seidel), below the 60–290 plotted in the note', ET.ETCH.koh.ratio111 === 40 && ET.ETCH.koh.ratio111 < XT.KOH_RATIO[0]);
  // the cell
  { const at = XT.cellAtoms();
    check('atoms drawn for one cell', at.length, 18, 0, 0); check('… of which belong to the cell', at.reduce((s, q) => s + q.share, 0), 8, 1e-12);
    check('bonds drawn in the cell', XT.cellBonds().length, 16, 0, 0);
    truth('every atom of the periodic crystal has 4 neighbours at √3/4', XT.BASIS.every(p => { let c = 0; for (const q of XT.BASIS) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const d = [q[0] + i - p[0], q[1] + j - p[1], q[2] + k - p[2]]; if (Math.abs(XT.dot(d, d) - 3 / 16) < 1e-9) c++; } return c === 4; })); }
  check('atomic density 8/a³ (cm⁻³)', XT.atomicDensity(), 4.994e22, 1e-4);
  check('… the 5 × 10²² of the CVD page is 0.1 % above it', W('cvd').N1 / XT.atomicDensity() - 1, 0.0012, 0, 1e-4);
  // angles
  check('(100) ∧ (111) = arctan √2', XT.planeAngle([1, 0, 0], [1, 1, 1]), Math.atan(R2) * 180 / Math.PI, 1e-12);
  check('… = 54.74°, the wall angle of the etching model', XT.planeAngle([1, 0, 0], [1, 1, 1]), ET.ANGLE * 180 / Math.PI, 1e-12);
  check('(100) ∧ (111) (°)', XT.planeAngle([1, 0, 0], [1, 1, 1]), 54.74, 0, 0.005);
  check('(110) ∧ (111) (°)', XT.planeAngle([1, 1, 0], [1, 1, 1]), 35.26, 0, 0.005);
  check('(110) ∧ (1 −1 1) (°)', XT.planeAngle([1, 1, 0], [1, -1, 1]), 90, 1e-12);
  check('(100) ∧ (110) (°)', XT.planeAngle([1, 0, 0], [1, 1, 0]), 45, 1e-12); check('(100) ∧ (011) (°)', XT.planeAngle([1, 0, 0], [0, 1, 1]), 90, 1e-12);
  check('(111) ∧ (1 1 −1) (°)', XT.planeAngle([1, 1, 1], [1, 1, -1]), 70.53, 0, 0.005); check('… its supplement is the bond angle', XT.angle([1, 1, 1], [-1, -1, 1]), XT.BOND_ANGLE, 1e-12);
  check('(110) ∧ (101) (°)', XT.planeAngle([1, 1, 0], [1, 0, 1]), 60, 1e-12);
  check('54.74° + 35.26° = 90°', XT.planeAngle([1, 0, 0], [1, 1, 1]) + XT.planeAngle([1, 1, 0], [1, 1, 1]), 90, 1e-12);
  // spacings and the reflection rule
  check('d(111) (Å)', XT.spacing([1, 1, 1]), 3.136, 0, 5e-4); check('d(220) (Å)', XT.spacing([2, 2, 0]), 1.920, 0, 5e-4);
  check('d(311) (Å)', XT.spacing([3, 1, 1]), 1.638, 0, 5e-4); check('d(400) = a/4 (Å)', XT.spacing([4, 0, 0]), 1.358, 0, 5e-4);
  { let ok = true, nAllowed = 0;
    for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) for (let l = -4; l <= 4; l++) { if (!h && !k && !l) continue; const F = XT.structureFactor([h, k, l]); if ((F > 1e-6) !== XT.allowed([h, k, l])) ok = false; if (F > 1e-6) nAllowed++; }
    truth('selection rule (all odd, or all even with a sum divisible by 4) equals a non-zero structure factor for all |h|, |k|, |l| ≤ 4', ok && nAllowed > 0); }
  truth('111, 220, 311, 400 reflect; 100, 110, 200, 222, 211 do not', [[1, 1, 1], [2, 2, 0], [3, 1, 1], [4, 0, 0]].every(XT.allowed) && ![[1, 0, 0], [1, 1, 0], [2, 0, 0], [2, 2, 2], [2, 1, 1]].some(XT.allowed));
  check('|F(111)| = 4√2', XT.structureFactor([1, 1, 1]), 4 * R2, 1e-12); check('|F(220)| = 8', XT.structureFactor([2, 2, 0]), 8, 1e-12);
  // atomic planes
  truth('atomic planes along [100]: four per a, 1.358 Å apart', XT.layerGaps([1, 0, 0]).length === 4 && XT.layerGaps([1, 0, 0]).every(g => Math.abs(g - a / 4) < 1e-12));
  truth('along [110]: every a/(2√2) = 1.920 Å', XT.layerGaps([1, 1, 0]).length === 2 && XT.layerGaps([1, 1, 0]).every(g => Math.abs(g - a / (2 * R2)) < 1e-12));
  { const g = XT.layerGaps([1, 1, 1]).slice().sort((p, q) => p - q);
    check('along [111]: double layers, 0.784 Å inside …', g[0], a / (4 * R3), 1e-9); check('… and 2.352 Å (the bond length) between them', g[1], XT.bondLength(), 1e-9); check('page: 0.784 Å', g[0], 0.784, 0, 5e-4); }
  // atoms per area
  check('(100): 2/a² (cm⁻²)', XT.arealDensity([1, 0, 0]), 2 / (a * 1e-8) ** 2, 1e-12); check('… 6.78 × 10¹⁴', XT.arealDensity([1, 0, 0]) / 1e14, 6.78, 0, 0.005);
  check('(110): 4/(√2 a²)', XT.arealDensity([1, 1, 0]), 4 / (R2 * (a * 1e-8) ** 2), 1e-12); check('… 9.59 × 10¹⁴', XT.arealDensity([1, 1, 0]) / 1e14, 9.59, 0, 0.005);
  check('(111): 4/(√3 a²)', XT.arealDensity([1, 1, 1]), 4 / (R3 * (a * 1e-8) ** 2), 1e-12); check('… 7.83 × 10¹⁴', XT.arealDensity([1, 1, 1]) / 1e14, 7.83, 0, 0.005);
  check('ratio (111)/(100) = 2/√3', XT.arealDensity([1, 1, 1]) / XT.arealDensity([1, 0, 0]), 2 / R3, 1e-12);
  check('(111) double layer (10¹⁴ cm⁻²)', 2 * XT.arealDensity([1, 1, 1]) / 1e14, 15.66, 0, 0.005);
  truth('(110) carries the most atoms on a single plane, (100) the fewest of the three', XT.arealDensity([1, 1, 0]) > XT.arealDensity([1, 1, 1]) && XT.arealDensity([1, 1, 1]) > XT.arealDensity([1, 0, 0]));
  truth('(200) and (400) are (100) planes with atoms; (222) passes between the atomic planes', XT.planeAtoms([2, 0, 0]) === 2 && XT.planeAtoms([4, 0, 0]) === 2 && XT.planeAtoms([2, 2, 2]) === 0);
  // independent count: atoms of a large block that lie on one plane inside a circle
  { const brute = (nn, Rc) => { const u = XT.unit(nn), c0 = [12, 12, 12]; let cnt = 0;
      for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) for (let k = 0; k < 24; k++) for (const b of XT.BASIS) {
        const d = [b[0] + i - c0[0], b[1] + j - c0[1], b[2] + k - c0[2]], s = XT.dot(d, u);
        if (Math.abs(s) < 1e-9 && XT.dot(d, d) < Rc * Rc) cnt++; }
      return cnt / (Math.PI * Rc * Rc) / (a * 1e-8) ** 2; };
    for (const nn of [[1, 0, 0], [1, 1, 0], [1, 1, 1], [3, 1, 1], [2, 1, 1]]) check(`counted atoms on (${nn.join('')}) in a block of 24 cells`, brute(nn, 11.5), XT.arealDensity(nn), 0.03); }
  // bonds cut
  check('bonds cut along (100): 4/a²', XT.bondsCut([1, 0, 0]).min.perArea, 4 / (a * 1e-8) ** 2, 1e-12); check('… 13.56 × 10¹⁴', XT.bondsCut([1, 0, 0]).min.perArea / 1e14, 13.56, 0, 0.005);
  check('bonds cut along (110) = its atoms per area', XT.bondsCut([1, 1, 0]).min.perArea, XT.arealDensity([1, 1, 0]), 1e-12);
  check('bonds cut between (111) double layers = atoms per area', XT.bondsCut([1, 1, 1]).min.perArea, XT.arealDensity([1, 1, 1]), 1e-12);
  truth('per surface atom: 2 on (100), 1 on (110), 1 on (111); 3 inside a (111) double layer', XT.bondsCut([1, 0, 0]).min.perAtom === 2 && XT.bondsCut([1, 1, 0]).min.perAtom === 1 && XT.bondsCut([1, 1, 1]).min.perAtom === 1 && Math.max(...XT.bondsCut([1, 1, 1]).cuts.map(c => c.perAtom)) === 3);
  truth('bonds per atom of the outermost atomic plane exceed the 4 bonds of an atom on stepped planes such as (443): the page shows the figure for low-index planes only', XT.bondsCut([4, 4, 3]).min.perAtom > 4 && XT.family([4, 4, 3]) === null && XT.family([2, 2, 2]) === '111');
  truth('{111} needs the fewest bonds cut of all planes with |h|, |k|, |l| ≤ 4, (100) the most', (() => { let lo = Infinity, hi = 0, nlo, nhi; for (let h = 0; h <= 4; h++) for (let k = 0; k <= 4; k++) for (let l = 0; l <= 4; l++) { if (!h && !k && !l) continue; const b = XT.bondsCut([h, k, l]).min.perArea; if (b < lo - 1) { lo = b; nlo = [h, k, l]; } if (b > hi + 1) { hi = b; nhi = [h, k, l]; } } return XT.family(nlo) === '111' && XT.family(nhi) === '100'; })());
  // every bond crosses |n′·δ| periods of planes: the cuts of one period must add up to that
  for (const nn of [[1, 0, 0], [1, 1, 0], [1, 1, 1], [3, 1, 1], [2, 1, 1], [3, 2, 1]]) { const L = XT.layers(nn), B = XT.bondsCut(nn).cuts;
    const mean = B.reduce((s, c, i) => s + c.bonds * ((i + 1 < L.length ? L[i + 1].s : 1 + L[0].s) - L[i].s), 0);
    const want = 4 * [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].reduce((s, d) => s + Math.abs(XT.dot(XT.primitive(nn).n, d)) / 4, 0);
    check(`bonds crossing a plane normal to [${nn.join('')}], averaged over its position`, mean, want, 1e-9); }
  // the plane drawn in the cell
  truth('polygons: (111) a triangle, (100) and (110) four corners, (211) a triangle, (000) nothing', XT.planePolygon([1, 1, 1]).length === 3 && XT.planePolygon([1, 0, 0]).length === 4 && XT.planePolygon([1, 1, 0]).length === 4 && XT.planePolygon([2, 1, 1]).length === 3 && XT.planePolygon([0, 0, 0]).length === 0);
  { const on = nn => XT.cellAtoms().filter(q => XT.onPlane(nn, q.p)).length;
    truth('drawn atoms on the plane: 5 on (100), 8 on (110), 6 on (111), 6 on (1 −1 1)', on([1, 0, 0]) === 5 && on([1, 1, 0]) === 8 && on([1, 1, 1]) === 6 && on([1, -1, 1]) === 6);
    truth('every corner of a drawn polygon lies on its plane and in the cube', [[1, 1, 1], [1, -1, 1], [3, -1, 1], [2, 2, 0], [-4, 3, 2]].every(nn => XT.planePolygon(nn).every(q => XT.onPlane(nn, q) && q.every(c => c > -1e-9 && c < 1 + 1e-9)))); }
  // wafers
  truth('wafer drawings: x × y is the surface normal, the flat is the −y plane, a {110} plane on (100) and (111)', Object.values(XT.WAFERS).every(w => XT.parallel(XT.cross(w.x, w.y), w.N) && XT.dot(XT.cross(w.x, w.y), w.N) > 0 && Math.abs(XT.dot(w.x, w.N)) < 1e-12 && (!w.flat || (XT.parallel(w.flat, w.y) && XT.dot(w.flat, w.y) < 0 && XT.family(w.flat) === '110'))) && XT.WAFERS[110].flat === null && XT.WAFERS[111].assumedFlat === true);
  { const t = XT.traces111('100');
    truth('(100) wafer: all four {111} at 54.74°, traces along <110>, along and across the flat', t.every(q => Math.abs(q.tilt - 54.7356) < 1e-3 && XT.family(q.dir) === '110') && XT.traceSet('100').angs.join() === '0,90');
    check('… the traces cross at 90°', XT.traceSet('100').crossing, 90, 1e-12); }
  { const t = XT.traces111('111'), ts = XT.traceSet('111');
    truth('(111) wafer: one {111} is the surface, three at 70.53° with <110> traces', t.filter(q => q.parallel).length === 1 && t.filter(q => !q.parallel).every(q => Math.abs(q.tilt - 70.5288) < 1e-3 && XT.family(q.dir) === '110'));
    check('… the traces cross at 60°', ts.crossing, 60, 1e-9); truth('… one of them at right angles to the flat', ts.angs.map(x => Math.round(x)).join() === '30,90,150'); }
  { const t = XT.traces111('110'), ts = XT.traceSet('110');
    truth('(110) wafer: two {111} at 90°, two at 35.26°', t.filter(q => Math.abs(q.tilt - 90) < 1e-9).length === 2 && t.filter(q => Math.abs(q.tilt - 35.2644) < 1e-3).length === 2);
    check('… the traces of the vertical planes cross at 70.53°', ts.crossing, 70.53, 0, 0.005);
    truth('… along [1 −1 −2] and [1 −1 2]', JSON.stringify(t.filter(q => Math.abs(q.tilt - 90) < 1e-9).map(q => q.dir)) === '[[1,-1,-2],[1,-1,2]]');
    check('… cos of their angle is −1/3', XT.dot([1, -1, -2], [1, -1, 2]) / 6, -1 / 3, 1e-12); }
  truth('a plane parallel to the surface has no trace', XT.trace('111', [2, 2, 2]).parallel && XT.trace('100', [4, 0, 0]).parallel && !XT.trace('100', [1, 1, 0]).parallel);
  // the cut
  { const s = XT.section('100', [1, 1, 1]);
    truth('(100) wafer, (111): V-groove with walls at 54.74° and 125.26°', s.groove.kind === 'V' && Math.abs(s.groove.left - 54.7356) < 1e-3 && Math.abs(s.groove.right - 125.2644) < 1e-3 && Math.abs(s.alpha - 54.7356) < 1e-3);
    check('… depth = W/√2, as in the etching model', s.groove.depthPerWidth, 1 / R2, 1e-12);
    check('… etching model: d_max of a 100 µm window without wall recession', (100 / 2) * Math.tan(ET.ANGLE), 100 * s.groove.depthPerWidth, 1e-12); }
  truth('(110) wafer: (1 −1 1) gives a trench with walls at 90°, (111) a shallow V at 35.26°', XT.section('110', [1, -1, 1]).groove.kind === 'trench' && XT.section('110', [1, 1, 1]).groove.kind === 'V' && Math.abs(XT.section('110', [1, 1, 1]).groove.left - 35.2644) < 1e-3);
  truth('(111) wafer: no groove; the other {111} planes appear at 70.53°', XT.section('111', [1, 1, -1]).groove === null && Math.abs(XT.section('111', [1, 1, -1]).alpha - 70.5288) < 1e-3 && XT.section('111', [1, 1, 1]).parallel);
  truth('the line of the plane in the cut has the tilt of the plane', [['100', [1, 1, 0]], ['100', [3, -1, 1]], ['110', [1, 0, 0]], ['111', [1, 0, 0]], ['111', [-2, 1, 4]]].every(([w, nn]) => { const s = XT.section(w, nn), t = XT.trace(w, nn).tilt; return Math.abs(Math.min(s.alpha, 180 - s.alpha) - t) < 1e-9; }));
  // flats
  truth('secondary flat: 90° p(100), 180° n(100), 45° n(111), none p(111)', XT.SECONDARY.p100 === 90 && XT.SECONDARY.n100 === 180 && XT.SECONDARY.n111 === 45 && XT.SECONDARY.p111 === null);
  truth('reading the code back', XT.flatCode(180).type === 'n' && XT.flatCode(180).wafer === '100' && XT.flatCode(45).wafer === '111' && XT.flatCode(null).type === 'p' && XT.flatCode(null).wafer === '111' && XT.flatCode(30) === null);
  truth('flat lengths (mm): 22.22 / 11.18 at 76.2, 32.5 / 18 at 100, 57.5 / 37.5 at 150; notch at 200 and 300', JSON.stringify([76, 100, 150].map(k => [XT.SIZES[k].D, XT.SIZES[k].primary, XT.SIZES[k].secondary])) === '[[76.2,22.22,11.18],[100,32.5,18],[150,57.5,37.5]]' && XT.SIZES[200].notch && XT.SIZES[300].notch && XT.NOTCH.depth === 1 && XT.NOTCH.opening === 90);
  truth('usual thickness (µm): 381, 525, 675, 725, 775; 525 µm as on the etching page', [76, 100, 150, 200, 300].map(k => XT.SIZES[k].t).join() === '381,525,675,725,775' && XT.SIZES[100].t === ET.WAFER);
  { const g = XT.flatGeometry(100, 32.5); check('100 mm, 32.5 mm flat: chord from the half-angle', 100 * Math.sin(g.half * Math.PI / 180), 32.5, 1e-12); check('… cuts 2.71 mm into the circle', g.sag, 2.71, 0, 0.005); }
  check('150 mm, 57.5 mm flat cuts 5.73 mm into the circle', XT.flatGeometry(150, 57.5).sag, 5.73, 0, 0.005);
  truth('state: flats only where the wafer has them', st({}).hasFlats && st({}).secondary === 90 && st({ type: 'n' }).secondary === 180 && st({ wafer: '111' }).secondary === null && st({ wafer: '111', type: 'n' }).secondary === 45 && !st({ dia: '200' }).hasFlats && !st({ wafer: '110' }).hasFlats);
  truth('state: (000) is not a plane; non-integer slider values are rounded', !st({ h: 0, k: 0, l: 0 }).valid && st({ h: 0, k: 0, l: 0 }).atomic > 0 && st({ h: 0.6, k: 1.4, l: 0.51 }).n.join() === '1,1,1');
  truth('state: every index combination of the sliders on every wafer gives finite numbers', (() => { for (const w of ['100', '110', '111']) for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) for (let l = -4; l <= 4; l++) { if (!h && !k && !l) continue; const s = st({ h, k, l, wafer: w }); if (![s.d, s.areal, s.tilt, s.cut.perArea, s.cosT].every(isFinite) || s.tilt < -1e-9 || s.tilt > 90 + 1e-9) return false; if (!s.tr.parallel && !(s.sec.alpha > 0 && s.sec.alpha < 180)) return false; } return true; })());
  // tour
  { const v = st({ h: 1, k: 0, l: 0 }); check('tour “The cubic cell”: 4.99 × 10²² cm⁻³', v.atomic / 1e22, 4.99, 0, 0.005); check('… bond 2.352 Å', v.bond, 2.352, 0, 5e-4); check('… a = 5.431 Å', XT.A_SI, 5.431, 0, 5e-4); }
  truth('tour “Atoms per area”: asked on (100) with 6.78 × 10¹⁴, the answer (110) has the most', Math.abs(st({ h: 1, k: 0, l: 0 }).areal / 1e14 - 6.78) < 0.005 && st({ h: 1, k: 1, l: 0 }).fam === '110' && st({ h: 1, k: 1, l: 0 }).areal > st({}).areal);
  { const g = XT.layerGaps([1, 1, 1]); check('… pairs 0.78 Å apart', g[1], 0.78, 0, 0.005); check('… 2.35 Å to the next pair', g[0], 2.35, 0, 0.005); }
  { const goal = v => v.valid && v.wafer === '100' && Math.abs(v.tilt - 54.7356) < 0.01;
    truth('tour “The 54.74° wall”: not solved at the start (110: 45°), solved by (111)', !goal({ ...st({ l: 0 }), wafer: '100' }) && Math.abs(st({ l: 0 }).tilt - 45) < 1e-9 && goal({ ...st({}), wafer: '100' }));
    truth('… within the sliders only planes of the family {111} solve it', (() => { for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) for (let l = -4; l <= 4; l++) { if (!h && !k && !l) continue; const s = st({ h, k, l }); if (goal({ ...s, wafer: '100' }) !== s.is111) return false; } return true; })());
    check('… cos θ = 0.577', st({}).cosT, 0.577, 0, 5e-4); truth('… the trace of (111) is a <110> direction', XT.family(st({}).tr.dir) === '110'); }
  { const v = st({ wafer: '111', l: -1 }); check('tour “How a wafer breaks”: {111} on a (111) wafer at 70.53°', v.tilt, 70.53, 0, 0.005); check('… traces 60° apart', v.ts.crossing, 60, 1e-9); check('… 90° on the (100) wafer of the question', st({}).ts.crossing, 90, 1e-12); }
  { const goal = v => v.valid && v.wafer === '110' && v.is111 && Math.abs(v.tilt - 90) < 0.01;
    truth('tour “Vertical walls”: not solved at the start ((111): 35.26°), solved by (1 −1 1)', !goal({ ...st({ wafer: '110' }), wafer: '110' }) && goal({ ...st({ wafer: '110', k: -1 }), wafer: '110' }) && goal({ ...st({ wafer: '110', h: -1 }), wafer: '110' }));
    check('… n·N = 0', XT.dot([1, -1, 1], XT.WAFERS[110].N), 0, 0, 0); check('… traces cross at 70.53°', st({ wafer: '110' }).ts.crossing, 70.53, 0, 0.005); check('… the other two at 35.26°', XT.planeAngle([1, 1, 0], [1, 1, -1]), 35.26, 0, 0.005); }
  truth('tour “Reading the flats”: asked on p-type (100) with flats of 32.5 and 18 mm at 90°; opposite flats are n-type (100)', st({}).secondary === 90 && st({}).size.primary === 32.5 && st({}).size.secondary === 18 && st({ type: 'n' }).secondary === 180);
  { const goal = v => v.valid && Math.abs(v.d - 1.9202) < 0.001; let cnt = 0, all220 = true;
    for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) for (let l = -4; l <= 4; l++) { if (!h && !k && !l) continue; if (goal(st({ h, k, l }))) { cnt++; if (h * h + k * k + l * l !== 8) all220 = false; } }
    truth('tour “Plane spacing”: not solved at the start, solved by (220), and only by the twelve {220} settings', !goal(st({})) && goal(st({ h: 2, k: 2, l: 0 })) && cnt === 12 && all220 && st({ h: 2, k: 2, l: 0 }).allowed);
    check('… a/4 = 1.358 Å', a / 4, 1.358, 0, 5e-4); }
  check('tour “Your turn”: (311) atoms per area (10¹⁴ cm⁻²)', st({ h: 3 }).areal / 1e14, 4.09, 0, 0.005); check('… bonds cut', st({ h: 3 }).cut.perArea / 1e14, 12.27, 0, 0.005);
  // exercises
  check('exercise 2: 8/a³ with a = 5.431 Å', 8 / 5.431e-8 ** 3 / 1e22, 4.99, 0, 0.005);
  check('exercise 3: ratio 1.155', XT.arealDensity([1, 1, 1]) / XT.arealDensity([1, 0, 0]), 1.155, 0, 5e-4); check('exercise 3: double layer over (100): 2.31', 2 * XT.arealDensity([1, 1, 1]) / XT.arealDensity([1, 0, 0]), 2.31, 0, 0.005);
  check('exercise 4: V-groove of a 100 µm window (µm)', 50 * Math.tan(XT.planeAngle([1, 0, 0], [1, 1, 1]) * Math.PI / 180), 70.7, 0, 0.05);
  check('exercise 4: window for a 200 µm membrane in 525 µm (µm)', 200 + 2 * XT.SIZES[100].t / Math.tan(XT.planeAngle([1, 0, 0], [1, 1, 1]) * Math.PI / 180), 942, 0, 0.5);
  check('exercise 6: 50 − √(50² − 16.25²) = 2.71 mm on the 100 mm wafer', 50 - Math.sqrt(50 * 50 - 16.25 * 16.25), XT.flatGeometry(100, 32.5).sag, 1e-12); check('… 5.73 mm on the 150 mm wafer', 75 - Math.sqrt(75 * 75 - 28.75 * 28.75), 5.73, 0, 0.005);
  truth('exercise 6: opposite flats of 32.5 and 18 mm on a 100 mm wafer are n-type (100)', XT.flatCode(180).type === 'n' && XT.flatCode(180).wafer === '100' && XT.SIZES[100].primary === 32.5 && XT.SIZES[100].secondary === 18);
}

// ------------------------------------------------------------------ ellipsometry
section('Ellipsometry (McCrackin et al. 1963, eqs. 40–48; NIST SP 260-109, eqs. 3–10 and Tables III, IV)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const EL = W('ellipsometry'), TF = W('interference');
  const H = EL.LINES.hene, G = EL.LINES.hg, pd = (film, d, l = H, phi = 70) => EL.psiDelta(film, d, l, phi);
  // the primary source's own numbers
  { const r = EL.reflect(1.359, [1.456, 0], [3.316, 4.383], 660, 5460.73, 60);
    check('McCrackin Table 6: BaF₂ film (1.456, 660 Å) on chrome in acetone at 60°: Δ (°)', r.delta, 133.96, 0, 0.02);
    check('… ψ (°)', r.psi, 36.30, 0, 0.02); }
  truth('lines: He–Ne 632.8 nm (NIST: 632.82 nm), mercury green 546.1 nm (McCrackin: 5460.73 Å)', Math.abs(H - EL.NIST.lambda) < 0.05 && Math.abs(G - 546.073) < 0.05);
  check('optical constants at 632.8 nm against the NIST model: oxide 1.461', OX.nSiO2(H), EL.NIST.nOxide, 0, 0.005);
  check('… silicon n = 3.875', OX.nkSi(H)[0], EL.NIST.nSi, 0, 0.005);
  check('… silicon k = 0.018', OX.nkSi(H)[1], EL.NIST.kSi, 0, 0.003);
  // limiting cases
  { const s = 70 * Math.PI / 180, n3 = OX.nkSi(H)[0], r = EL.reflect(1, [1.457, 0], [n3, 0], 0, H, 70);
    const c3 = Math.sqrt(1 - (Math.sin(s) / n3) ** 2), rp = (n3 * Math.cos(s) - c3) / (n3 * Math.cos(s) + c3), rs = (Math.cos(s) - n3 * c3) / (Math.cos(s) + n3 * c3);
    check('no film, real substrate: ρ equals the ratio of the two Fresnel coefficients', r.rho[0], rp / rs, 1e-12);
    truth('… and is real: Δ = 180° below the Brewster angle, 0° above it', Math.abs(r.delta - 180) < 1e-9 && EL.reflect(1, [1.457, 0], [n3, 0], 0, H, 80).delta < 1e-9);
    check('… and vanishes at the Brewster angle arctan n (Ψ, °)', EL.reflect(1, [1.457, 0], [n3, 0], 0, H, EL.brewster(n3)).psi, 0, 0, 1e-9); }
  truth('a film with the index of air changes nothing', Math.abs(EL.reflect(1, [1, 0], OX.nkSi(H), 137, H, 70).psi - pd('sio2', 0).psi) < 1e-9);
  truth('a film with the index of the substrate changes nothing', (() => { const N = OX.nkSi(H), a = EL.reflect(1, N, N, 137, H, 70), b = pd('sio2', 0); return Math.abs(a.psi - b.psi) < 1e-9 && Math.abs(a.delta - b.delta) < 1e-9; })());
  check('normal incidence: p and s cannot be told apart, Ψ = 45°', EL.psiDelta('sio2', 123, H, 0).psi, 45, 0, 1e-9);
  { const a = EL.psiDelta('sio2', 300, 550, 40), b = TF.stack('sio2', 300, 550, 40);
    check('intensity reflectances equal those of the interference lesson (s)', a.RsI, b.Rs, 1e-10); check('… (p)', a.RpI, b.Rp, 1e-10); }
  { const b = pd('sio2', 0), N = EL.substrateIndex(b.psi, b.delta, 70);
    check('eq. 48 returns the silicon index from the bare-surface Ψ, Δ (n)', N[0], OX.nkSi(H)[0], 1e-9); check('… (k)', N[1], OX.nkSi(H)[1], 1e-6); }
  // period
  check('period of SiO₂ at 70°, 632.8 nm (nm)', EL.period('sio2', H, 70), 284, 0, 0.5);
  check('… 546.1 nm', EL.period('sio2', G, 70), 244, 0, 0.5);
  check('… at 45° (exercise 1)', EL.period('sio2', H, 45), 248, 0, 0.5);
  check('period of Si₃N₄ at 70°, 632.8 nm', EL.period('si3n4', H, 70), 178, 0, 0.5);
  check('… 546.1 nm', EL.period('si3n4', G, 70), 152, 0, 0.5);
  { const D = EL.period('sio2', H, 70), a = pd('sio2', 37), b = pd('sio2', 37 + D);
    truth('Ψ and Δ repeat exactly after one period', Math.abs(a.psi - b.psi) < 1e-9 && Math.abs(a.delta - b.delta) < 1e-7); }
  // table on the page
  check('table: SiO₂ index at 632.8 nm', OX.nSiO2(H), 1.457, 0, 0.0005); check('table: at 546.1 nm', OX.nSiO2(G), 1.460, 0, 0.0005);
  check('table: Si₃N₄ index at 632.8 nm', TF.nSi3N4(H), 2.010, 0, 0.0006); check('table: at 546.1 nm', TF.nSi3N4(G), 2.024, 0, 0.0005);
  check('table: Si n at 632.8 nm', OX.nkSi(H)[0], 3.877, 0, 0.0005); check('table: Si k', OX.nkSi(H)[1], 0.016, 0, 0.0005);
  check('table: Si n at 546.1 nm', OX.nkSi(G)[0], 4.094, 0, 0.0005); check('table: Si k', OX.nkSi(G)[1], 0.029, 0, 0.0005);
  check('table and tour: bare Si at 70°, 632.8 nm, Ψ (°)', pd('sio2', 0).psi, 10.5, 0, 0.05); check('… Δ (°)', pd('sio2', 0).delta, 179.3, 0, 0.05);
  check('table: bare Si at 546.1 nm, Ψ (°)', pd('sio2', 0, G).psi, 12.1, 0, 0.05); check('… Δ (°)', pd('sio2', 0, G).delta, 179.0, 0, 0.05);
  // rotating analyser
  { const r = pd('sio2', 100), f = EL.fourier(r.psi, r.delta, 45), b = EL.fromFourier(f.alpha, f.beta, 45);
    check('polariser at 45°: α = −cos 2Ψ', f.alpha, -Math.cos(2 * r.psi * Math.PI / 180), 1e-12);
    check('… β = sin 2Ψ·cos Δ', f.beta, Math.sin(2 * r.psi * Math.PI / 180) * Math.cos(r.delta * Math.PI / 180), 1e-12);
    check('NIST eqs. 9, 10 return Ψ', b.psi, r.psi, 1e-9); check('… and Δ up to its sign', b.delta, r.delta, 1e-9);
    truth('the signal is the same for Δ and 360° − Δ', Math.abs(EL.signal(EL.fourier(30, 100), 37) - EL.signal(EL.fourier(30, 260), 37)) < 1e-12);
    truth('signal between 0 and 2, mean 1', [0, 30, 77, 120, 179].every(A => EL.signal(f, A) >= 0 && EL.signal(f, A) <= 2) && Math.abs(EL.signal(f, 20) + EL.signal(f, 110) - 2) < 1e-12);
    check('exercise 3 and tour step 7: α of the 100 nm oxide', f.alpha, -0.14, 0, 0.005); check('… β', f.beta, 0.18, 0, 0.005);
    check('exercise 3: swing √(α² + β²)', Math.hypot(f.alpha, f.beta), 0.22, 0, 0.005);
    check('exercise 3: axis ratio of the ellipse', EL.ellipse(r.psi, r.delta).axisRatio, 0.80, 0, 0.005); }
  truth('ellipse: linear light stays linear for Δ = 180°, circular for Ψ = 45°, Δ = 90°', EL.ellipse(20, 180).axisRatio < 1e-9 && Math.abs(EL.ellipse(45, 90).axisRatio - 1) < 1e-9);
  // tour
  check('step 1: 100 nm oxide, Ψ (°)', pd('sio2', 100).psi, 41.0, 0, 0.05); check('… Δ (°)', pd('sio2', 100).delta, 79.7, 0, 0.05);
  check('step 2: reflectance of bare Si at normal incidence, 632.8 nm (%)', 100 * TF.reflectance('sio2', 0, H, 0), 34.80, 0, 0.005);
  check('… with 2 nm of oxide (%)', 100 * TF.reflectance('sio2', 2, H, 0), 34.78, 0, 0.005);
  check('step 2: 2 nm of oxide lower Δ by about 6° (°)', pd('sio2', 0).delta - pd('sio2', 2).delta, 5.7, 0, 0.05);
  check('step 2 and exercise 5: dΔ/dd near d = 0 (°/nm)', EL.sensitivity('sio2', 0, H, 70).dDelta, -2.87, 0, 0.005);
  check('exercise 5: ±0.042° in Δ as a thickness (nm)', EL.NIST.dDelta / 2.87, 0.015, 0, 0.0005);
  { const b = pd('sio2', 0), miss = d => { const r = pd('sio2', d); return EL.mismatch(r.psi, r.delta, b.psi, b.delta); };
    truth('step 3: the goal (within 4° of bare Si, d > 50) holds at 283–285 nm and one period later only; the step starts at 2 nm', [283, 284, 285, 568].every(d => miss(d) < 4) && [51, 100, 200, 282, 286, 400, 566, 571].every(d => miss(d) >= 4)); }
  check('step 4: Brewster angle of silicon at 632.8 nm (°)', EL.brewster(OX.nkSi(H)[0]), 75.5, 0, 0.05);
  check('step 4: principal angle (Δ = 90°) of bare silicon (°)', EL.principalAngle(H), 75.5, 0, 0.05);
  check('step 4: at 75° the 2 nm oxide shifts Δ by 41° (°)', pd('sio2', 0, H, 75).delta - pd('sio2', 2, H, 75).delta, 41, 0, 0.5);
  check('step 4 and exercise 7: Ψ of bare silicon at 75° (°)', pd('sio2', 0, H, 75).psi, 1.17, 0, 0.01);
  check('exercise 7: p intensity over s intensity at 75°', Math.tan(1.17 * Math.PI / 180) ** 2, 4.2e-4, 0.01);
  check('exercise 7: Brewster angle of SiO₂ (°)', EL.brewster(OX.nSiO2(H)), 55.5, 0, 0.05);
  check('step 5: the measurement is that of 200 nm of oxide, Ψ (°)', pd('sio2', 200).psi, 33.9, 0, 0.05); check('… Δ (°)', pd('sio2', 200).delta, 279.0, 0, 0.05);
  { const miss = d => { const r = pd('sio2', d); return EL.mismatch(r.psi, r.delta, 33.9, 279.0); };
    truth('step 5: goal (within 1°) at 198–202 nm and again one period later, not at the start (20 nm)', [198, 200, 202, 484].every(d => miss(d) < 1) && [20, 84, 196, 204, 340].every(d => miss(d) >= 1));
    check('step 5: the fit of the model returns 200 nm', EL.thicknessFrom(33.9, 279.0, 'sio2', H, 70).d, 200, 0, 0.3);
    check('step 5 and 6: the second solution (nm)', 200 + EL.period('sio2', H, 70), 484, 0, 0.5); }
  check('step 6: mercury line on 200 nm, Ψ (°)', pd('sio2', 200, G).psi, 24.0, 0, 0.05); check('… Δ (°)', pd('sio2', 200, G).delta, 262.7, 0, 0.05);
  check('step 6: mercury line on 484 nm, Ψ (°)', pd('sio2', 484, G).psi, 12.3, 0, 0.05); check('… Δ (°)', pd('sio2', 484, G).delta, 193.2, 0, 0.05);
  { const ref = EL.fourier(pd('sio2', 100).psi, pd('sio2', 100).delta), ok = d => { const r = pd('sio2', d), f = EL.fourier(r.psi, r.delta); return d < 284 && Math.abs(d - 100) > 20 && Math.abs(f.alpha - ref.alpha) < 0.03 && Math.abs(f.beta - ref.beta) < 0.03; };
    const hits = []; for (let d = 0; d <= 600; d++) if (ok(d)) hits.push(d);
    truth('step 7: the goal holds at 183–185 nm only (start 60 nm, solution 184 nm)', hits.join() === '183,184,185');
    check('step 7: Δ at 184 nm and at 100 nm add up to about 360° (°)', pd('sio2', 184).delta + pd('sio2', 100).delta, 360, 0, 0.5); }
  // exercises
  check('exercise 2: index of silicon from Ψ = 10.54°, Δ = 180° at 70°', EL.substrateIndex(10.54, 180, 70)[0], 3.88, 0, 0.005);
  check('exercise 2: imaginary part with Δ = 179.34°', EL.substrateIndex(10.54, 179.34, 70)[1], 0.016, 0, 0.0005);
  { const b = EL.fromFourier(-0.70, -0.07);
    check('exercise 4: Ψ from α = −0.70 (°)', b.psi, 22.8, 0, 0.05); check('… Δ (°)', b.delta, 95.6, 0, 0.05);
    check('exercise 4: 50 nm of oxide, Ψ (°)', pd('sio2', 50).psi, 22.8, 0, 0.05); check('… Δ (°)', pd('sio2', 50).delta, 95.8, 0, 0.05);
    check('exercise 4: 233 nm of oxide, Ψ (°)', pd('sio2', 233).psi, 23.1, 0, 0.05); check('… Δ (°)', pd('sio2', 233).delta, 264.6, 0, 0.05); }
  { const r = EL.reflect(1, [EL.NIST.nOxide, 0], [EL.NIST.nSi, EL.NIST.kSi], EL.NIST.certified[1], EL.NIST.lambda, 70);
    check('exercise 5 and limitations: a homogeneous 98.9 nm film with the NIST indices read with the constants of this page (nm)', EL.thicknessFrom(r.psi, r.delta, 'sio2', H, 70).d, 99.3, 0, 0.05); }
  check('exercise 6: Ψ = 26.0°, Δ = 89.5° is 60 nm of oxide (nm)', EL.thicknessFrom(26.0, 89.5, 'sio2', H, 70).d, 60, 0, 0.3);
  truth('exercise 6: further solutions 344, 628, 912 nm', [1, 2, 3].map(m => Math.round(60 + m * EL.period('sio2', H, 70))).join() === '344,628,912');
  // figure
  truth('figure: Ψ stays within 0–90° and Δ within 0–360° for every state of the sliders', (() => { for (const film of ['sio2', 'si3n4']) for (const l of [H, G]) for (let phi = 45; phi <= 80; phi += 5) for (let d = 0; d <= 600; d += 7) { const r = EL.psiDelta(film, d, l, phi); if (!(r.psi >= 0 && r.psi <= 90 && r.delta >= 0 && r.delta < 360)) return false; } return true; })());
}

// ------------------------------------------------------------------ MOS capacitor
section('MOS capacitor (exact Poisson–Boltzmann charge, Lindner 1962; depletion approximation and constants, Hu 2010 ch. 5)');
{ const MOS = W('moscap'), SC = W('semiconductor'), Qe = SC.Q;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const dev = (type, N, tox, gate, Nox) => MOS.device({ type, N, tox, gate, Nox: Nox || 0 });
  // sourced constants
  check('ε_ox of SiO₂ (Hu p. 163)', MOS.EPS_OX_R, 3.9, 0, 0);
  check('electron affinity of Si, eV (Hu p. 159)', MOS.CHI_SI, 4.05, 0, 0);
  check('Si–SiO₂ electron barrier, eV (Hu p. 159)', MOS.BARRIER_E, 3.1, 0, 0);
  check('barrier = χ_Si − χ_SiO₂ = 4.05 − 0.95 eV (Hu Fig. 5–4)', MOS.BARRIER_E, 4.05 - 0.95, 1e-12);
  check('band gap of SiO₂, eV (Hu p. 159)', MOS.EG_OX, 9, 0, 0);
  check('work function of n⁺ poly-Si, V (Hu p. 160)', MOS.GATES.npoly.phi, 4.05, 0, 0);
  check('work function of p⁺ poly-Si = χ + E_g/q, V (Hu Ex. 5–3)', MOS.GATES.ppoly.phi, 4.05 + SC.Eg(300), 1e-12);
  check('p⁺ poly-Si work function as printed on the page (V)', MOS.GATES.ppoly.phi, 5.17, 0, 0.005);
  check('work function of aluminium, V (Hu Problem 5.10, Fig. 5–37)', MOS.PHI_AL, 4.1, 0, 0);
  check('E_g(300 K) as printed on the page (eV)', MOS.Eg, 1.123, 0, 0.0005);
  check('C_ox of 10 nm SiO₂ (F/cm²)', MOS.Cox(10), 3.453e-7, 1e-3);
  // the default device of the page and its tour
  const d = dev('p', 1e16, 20, 'npoly');
  // limits of the exact solution
  check('flat band: Q_s = 0 at ψ_s = 0', MOS.Qs(d.b, 0), 0, 0, 0);
  check('flat band: V_G(ψ_s = 0) = V_FB', MOS.VgOf(d, 0), d.Vfb, 1e-12);
  check('flat band: ψ_s(V_FB) = 0 (V)', MOS.psiOf(d, d.Vfb), 0, 0, 1e-9);
  check('flat band: C_s = ε_s/L_D', MOS.CsLF(d.b, 0), SC.EPS_S / d.b.LD, 1e-9);
  check('flat band: low- and high-frequency C_s agree', MOS.CsHF(d.b, 1e-7), MOS.CsLF(d.b, 1e-7), 1e-5);
  check('Debye length at 1e16 cm⁻³ (nm), as on the pn-junction page', d.b.LD * 1e7, 40.9, 0.005);
  for (const ps of [-0.25, -0.05, 0.02, 0.3, 0.7, 0.95]) { const h = 1e-6;
    check(`C_s = −dQ_s/dψ_s at ψ_s = ${ps} V (numerical derivative)`, MOS.CsLF(d.b, ps), -(MOS.Qs(d.b, ps + h) - MOS.Qs(d.b, ps - h)) / (2 * h), 1e-6); }
  check('strong accumulation (−5 V): C → C_ox', MOS.at(d, -5).CLF / d.Cox, 1, 0.02);
  check('strong accumulation: Q_s → −C_ox·(V_G − V_FB) (Hu 5.2.5), within the band bending', MOS.at(d, -5).Qs / (-d.Cox * (-5 - d.Vfb)), 1, 0.06);
  check('strong inversion (+5 V): low-frequency C returns to C_ox', MOS.at(d, 5).CLF / d.Cox, 1, 0.02);
  check('strong inversion: Q_inv → −C_ox·(V_G − V_T) (Hu 5.5.3), less the 0.2 V by which ψ_s exceeds 2φ_F', MOS.at(d, 5).Qmin / (-d.Cox * (5 - d.VT)), 0.95, 0.01);
  check('strong inversion: high-frequency C → C_min (Lindner eq. 7, Y → ∞)', MOS.at(d, 5).CHF / d.Cmin, 1, 0.005);
  check('C_min (Lindner) against C_ox ∥ ε_s/W_max (Hu): about 6 % lower at 1e16, 20 nm', d.Cmin / d.CminHu, 0.94, 0.01);
  check('high-frequency C at V_T against the depletion approximation', MOS.at(d, d.VT).CHF / MOS.at(d, d.VT).CdepHF, 1, 0.02);
  // depletion: exact against the approximation, mid-way between flat band and threshold; low doping, where the tails are widest, too
  { const a = MOS.at(d, -0.4); check('depletion (−0.4 V): exact C against Hu eq. 5.6.4', a.CLF / a.CdepLF, 1, 0.03);
    check('depletion (−0.4 V): exact ψ_s against Hu eq. 5.3.3', a.psi / a.psiDep, 1, 0.07);
    check('depletion: minority carriers negligible, |Q_min/Q_s|', Math.abs(a.Qmin / a.Qs), 0, 0, 1e-6); }
  { const d2 = dev('p', 1e17, 10, 'npoly'), V = (d2.Vfb + d2.VT) / 2, a = MOS.at(d2, V); check('depletion, 1e17 and 10 nm: exact C against eq. 5.6.4', a.CLF / a.CdepLF, 1, 0.03); }
  // depletion approximation is continuous at threshold: eq. 5.6.4 at V_T equals C_ox ∥ ε_s/W_max
  check('eq. 5.6.4 at V_T = C_ox ∥ ε_s/W_dmax', MOS.Cdep(d, d.VT - 1e-9, false), d.CminHu, 1e-6);
  check('eq. 5.3.3 at V_T gives ψ_s = 2φ_F', MOS.psiDep(d, d.VT - 1e-9), 2 * d.phiF, 1e-6);
  check('exact ψ_s at V_T = 2φ_F up to the mobile carriers (V)', MOS.psiOf(d, d.VT), 2 * d.phiF, 0, 0.003);
  check('surface electron density at ψ_s = 2φ_F equals N_A', d.b.n0 * Math.exp(2 * d.phiF / MOS.Vt), 1e16, 1e-6);
  // monotonic and ordered curves over the whole slider range, both types, extreme devices
  for (const [ty, N, tox, g] of [['p', 1e16, 20, 'npoly'], ['n', 1e16, 20, 'ppoly'], ['p', 1e14, 100, 'al'], ['n', 1e18, 2, 'npoly'], ['p', 1e18, 100, 'ppoly'], ['n', 1e14, 2, 'al']]) {
    const dd = dev(ty, N, tox, g), c = MOS.curves(dd, -5, 5, 400); let mono = true, order = true, hfMono = true, fin = true;
    for (let i = 0; i < c.V.length; i++) { if (i && c.psi[i] < c.psi[i - 1]) mono = false; if (c.CHF[i] > c.CLF[i] * (1 + 1e-9)) order = false;
      if (i && dd.b.s * (c.CHF[i] - c.CHF[i - 1]) > 1e-9) hfMono = false; if (!(c.CLF[i] > 0 && c.CLF[i] <= 1 && c.CHF[i] > 0)) fin = false; }
    truth(`${ty}-type ${N.toExponential(0)}, ${tox} nm, ${g}: ψ_s rises with V_G, C_HF ≤ C_LF ≤ C_ox, C_HF falls monotonically towards inversion`, mono && order && hfMono && fin); }
  // n-type is the mirror image of p-type
  { const p = dev('p', 3e16, 15, 'npoly'), q = dev('n', 3e16, 15, 'npoly'), ap = MOS.at(p, p.Vfb + 0.7), an = MOS.at(q, q.Vfb - 0.7);
    check('mirror: ψ_s(n) = −ψ_s(p)', an.psi, -ap.psi, 1e-9); check('mirror: C_LF', an.CLF, ap.CLF, 1e-9); check('mirror: C_HF', an.CHF, ap.CHF, 1e-9);
    check('mirror: V_T − V_FB', q.VT - q.Vfb, -(p.VT - p.Vfb), 1e-12); }
  // charge neutrality of the profile: q·∫(p − n − N_A) dx = Q_s, and the potential profile starts at ψ_s and decays with L_D
  { const a = MOS.at(d, 0.5), pr = MOS.profile(d, a.psi, 3); let q = 0;
    for (let i = 1; i < pr.x.length; i++) { const rho = ps => d.b.p0 * Math.exp(-ps / MOS.Vt) - d.b.n0 * Math.exp(ps / MOS.Vt) - d.b.p0 + d.b.n0;
      q += Qe * (rho(pr.psi[i - 1]) + rho(pr.psi[i])) / 2 * (pr.x[i] - pr.x[i - 1]) * 1e-4; }
    check('profile at +0.5 V: q∫ρ dx = Q_s (trapezoid over the RK4 nodes)', q / a.Qs, 1, 0.01);
    check('Q_s = Q_minority + Q_majority/ions', (a.Qmin + a.Qmaj) / a.Qs, 1, 1e-12); }
  // threshold voltage against the formula and against the chapter
  check('default: φ_F = (kT/q)·ln(N/n_i) (V)', d.phiF, MOS.Vt * Math.log(1e16 / MOS.ni), 1e-9);
  check('default: V_FB (V)', d.Vfb, -0.92, 0, 0.005);
  check('default: V_T = V_FB + 2φ_F + √(2ε_s qN·2φ_F)/C_ox (V)', d.VT, d.Vfb + 2 * d.phiF + Math.sqrt(2 * SC.EPS_S * Qe * 1e16 * 2 * d.phiF) / d.Cox, 1e-12);
  check('default: V_T (V)', d.VT, 0.079, 0, 0.002);
  check('default: W_max (µm)', d.Wmax, 0.304, 0.003);
  { const e = dev('n', 1e17, 2, 'ppoly');
    check('Hu Example 5–3: V_fb of p⁺ gate on 1e17 n-body (book 0.95 V with E_g = 1.1 eV)', e.Vfb, 0.95, 0, 0.035);
    check('Hu Example 5–3: φ_st = −2φ_B (book −0.8 V)', -2 * e.phiF, -0.8, 0, 0.04);
    check('page task 3: V_FB (V)', e.Vfb, 0.98, 0, 0.005); check('page task 3: −2φ_F (V)', -2 * e.phiF, -0.83, 0, 0.005);
    check('page task 3: E_c − E_F of the body (eV; book 0.15)', MOS.Eg / 2 - e.phiF, 0.144, 0, 0.0006); }
  { // Hu Example 5–2: N⁺ gate, V_fb = −0.15 V at zero thickness, −0.30 V at 30 nm → Q_ox = 1.7e-8 C/cm²
    const Qox = MOS.EPS_OX * 0.15 / 30e-7;
    check('Hu Example 5–2: Q_ox from the slope (C/cm²; book 1.7e-8)', Qox, 1.7e-8, 0.02);
    check('Hu Example 5–2: Q_ox/q (cm⁻²) – the book prints 9e10, the division gives 1.1e11', Qox / Qe, 1.1e11, 0.03);
    check('Hu Example 5–2: Φ_g − Φ_s of an n⁺ gate on 1e17 n-type (book −0.15 V)', dev('n', 1e17, 30, 'npoly').Vfb0, -0.15, 0, 0.01);
    const v = [10, 20, 30].map(t => dev('n', 1e17, t, 'npoly', 1.1e11).Vfb);
    check('page task 2: V_FB at 10 nm (V)', v[0], -0.20, 0, 0.005); check('page task 2: V_FB at 20 nm (V)', v[1], -0.25, 0, 0.005); check('page task 2: V_FB at 30 nm (V)', v[2], -0.30, 0, 0.005);
    check('oxide charge shifts V_FB by −Q_ox/C_ox (Hu 5.7.1)', v[2] - dev('n', 1e17, 30, 'npoly').Vfb, -1.1e11 * Qe / MOS.Cox(30), 1e-9);
    check('oxide charge shifts V_T by the same amount', dev('n', 1e17, 30, 'npoly', 1.1e11).VT - dev('n', 1e17, 30, 'npoly').VT, v[2] - dev('n', 1e17, 30, 'npoly').Vfb, 1e-9); }
  { const e = dev('p', 5e16, 10, 'npoly');   // page task 1 (data of Hu's Problem 5.8)
    check('page task 1: C_ox (F/cm²)', e.Cox, 3.45e-7, 0.002); check('page task 1: φ_F (V)', e.phiF, 0.400, 0.002); check('page task 1: Φ_s (V)', e.b.phiS, 5.01, 0.001);
    check('page task 1: V_FB (V)', e.Vfb, -0.96, 0, 0.005); check('page task 1: depletion charge at threshold (C/cm²)', e.b.Qdmax, 1.15e-7, 0.003);
    check('page task 1: oxide voltage of that charge (V)', e.b.Qdmax / e.Cox, 0.33, 0, 0.005); check('page task 1: V_T (V)', e.VT, 0.17, 0, 0.005); }
  { const tox = MOS.toxFromCox(115e-9), r = MOS.dopingFromCmin(115e-9, 30e-9);   // page task 4
    check('page task 4: t_ox (nm)', tox, 30, 0.002); check('page task 4: W_max (nm)', r.W * 1000, 255, 0.002); check('page task 4: N (cm⁻³)', r.N, 1.5e16, 0.03);
    const back = dev('p', r.N, tox, 'al'); check('page task 4: round trip, C_ox ∥ ε_s/W_max (nF/cm²)', back.CminHu * 1e9, 30, 1e-6);
    check('page task 4: the Lindner minimum lies about 5 % lower', back.Cmin / back.CminHu, 0.95, 0.01); }
  { const e0 = dev('p', 1e16, 30, 'al'), Qox = (e0.Vfb + 2) * e0.Cox, e = dev('p', 1e16, 30, 'al', 8.1e11);   // page task 5 (data of Hu's Problem 5.10)
    check('page task 5: V_FB without charge (V)', e0.Vfb, -0.87, 0, 0.005); check('page task 5: shift (V)', -2 - e0.Vfb, -1.13, 0, 0.005);
    check('page task 5: C_ox (F/cm²)', e0.Cox, 1.15e-7, 0.002); check('page task 5: Q_ox (C/cm²)', Qox, 1.3e-7, 0.01); check('page task 5: Q_ox/q (cm⁻²)', Qox / Qe, 8.1e11, 0.005);
    check('page task 5: V_FB with 8.1e11 cm⁻² (V)', e.Vfb, -2, 0, 0.01); check('page task 5: V_T (V)', e.VT, -0.86, 0, 0.01); }
  // tour
  check('tour 2: work function of the p-type body, 1e16 (V)', d.b.phiS, 4.97, 0, 0.005);
  truth('tour 2: −0.92 V is flat band on the page (within 5 mV)', MOS.regime(d, -0.92) === 'flatband');
  { const a = MOS.at(d, -0.3); truth('tour 3: −0.3 V is depletion and C has fallen below 0.25 C_ox', a.regime === 'depletion' && a.CLF / d.Cox < 0.25 && a.CLF / d.Cox > 0.15);
    truth('tour 3: C in accumulation (−3 V) is close to C_ox', MOS.at(d, -3).CLF / d.Cox > 0.95); }
  truth(`tour 4: solution 0.08 V is within V_T ± 0.02 V (V_T = ${d.VT.toFixed(4)})`, Math.abs(0.08 - d.VT) <= 0.02 && MOS.regime(d, 0.08) === 'threshold');
  truth('tour 4: start −0.3 V does not meet the goal', Math.abs(-0.3 - d.VT) > 0.02);
  { const a = MOS.at(d, 2); truth('tour 5: at +2 V the low-frequency C is above 0.95 C_ox, the high-frequency C within 2 % of C_min', a.CLF / d.Cox > 0.95 && Math.abs(a.CHF / d.Cmin - 1) < 0.02);
    truth('tour 5: the two curves agree below threshold (−0.3 V) to 1 %', Math.abs(MOS.at(d, -0.3).CHF / MOS.at(d, -0.3).CLF - 1) < 0.01); }
  { const VT50 = dev('p', 1e16, 50, 'npoly').VT; truth(`tour 6: solution 50 nm gives V_T within 0.50 ± 0.03 V (${VT50.toFixed(3)})`, Math.abs(VT50 - 0.5) <= 0.03);
    truth('tour 6: the start, 20 nm, does not meet the goal', Math.abs(d.VT - 0.5) > 0.03);
    truth('tour 6: V_FB does not depend on t_ox without oxide charge', Math.abs(dev('p', 1e16, 50, 'npoly').Vfb - d.Vfb) < 1e-12);
    truth('tour 6: C_min/C_ox rises with the oxide thickness', dev('p', 1e16, 50, 'npoly').Cmin / MOS.Cox(50) > d.Cmin / d.Cox); }
  { const e = dev('p', 1e16, 20, 'npoly', 3e11); check('tour 7: 3e11 cm⁻² on 20 nm shifts the curve by (V)', e.Vfb - d.Vfb, -0.28, 0, 0.005);
    truth('tour 7: towards negative voltages, V_T by the same amount', e.Vfb < d.Vfb && Math.abs((e.VT - d.VT) - (e.Vfb - d.Vfb)) < 1e-12);
    check('tour 7: C_min unchanged by the oxide charge', e.Cmin, d.Cmin, 1e-12); }
  // "Your turn": n⁺ and p⁺ gate differ by the band gap; C_min/C_ox approaches 1 at high doping
  check('n⁺ against p⁺ poly-Si gate: V_FB differs by E_g/q', dev('p', 1e16, 20, 'ppoly').Vfb - d.Vfb, SC.Eg(300), 1e-9);
  truth('C_min/C_ox: 1e18 cm⁻³ on 100 nm above 0.85, 1e14 on 2 nm below 0.01', dev('p', 1e18, 100, 'npoly').Cmin / MOS.Cox(100) > 0.85 && dev('p', 1e14, 2, 'npoly').Cmin / MOS.Cox(2) < 0.01);
  // Lindner's y₁ solves y₁ − 1 = e^(y₁)·(n_i/N)²
  check('Lindner y₁: y₁ − 1 = e^(y₁)·λ⁻²', (d.b.y1 - 1) / (Math.exp(d.b.y1) * (MOS.ni / d.b.maj) ** 2), 1, 1e-9);
  check('Lindner eq. 7 is continuous at y₁', MOS.CsHF(d.b, (d.b.y1 + 1e-9) * MOS.Vt) / MOS.CsHF(d.b, (d.b.y1 - 1e-9) * MOS.Vt), 1, 1e-6);
  // How good is Lindner's approximation? An independent small-signal solution: the equilibrium potential on a fine grid
  // (dx = dψ/E), then the linearised Poisson equation δψ'' = (q/ε_s kT)·[maj·δψ + min·(δψ − δφ)] by finite differences,
  // δψ = 1 at the surface, 0 in the bulk; C_s = ε_s·∫(q/ε_s kT)·maj·δψ dx plus the minority term where it answers.
  //   'lf'     minority carriers in equilibrium (δφ = 0)                    → must return the model's low-frequency C_s
  //   'frozen' minority carriers do not move at all                         → the picture of Lindner's derivation
  //   'exact'  their number is fixed, but they rearrange within the layer   → the exact high-frequency theory
  //            (δφ uniform, chosen so that ∫min·(δψ − δφ) dx = 0)
  const smallSignal = (b, psi) => { const Vt = MOS.Vt, s = Math.sign(psi), x = [0], w = [Math.abs(psi) / Vt];
    while (w[w.length - 1] > 1e-7) { const w0 = w[w.length - 1], dw = Math.min(0.02, 0.02 * w0);
      x.push(x[x.length - 1] + dw * Vt / MOS.field(b, s * (w0 - dw / 2) * Vt)); w.push(w0 - dw); }
    const nn = x.length, c = Qe / (SC.EPS_S * Vt), pm = b.s * s;                 // pm = +1: depletion / inversion side
    const kMaj = w.map(u => c * b.maj * Math.exp(-pm * u)), kMin = w.map(u => c * (b.s > 0 ? b.n0 : b.p0) * Math.exp(pm * u));
    const solve = (k, src, bc) => { const a = new Array(nn), g = new Array(nn), u = new Array(nn); a[0] = 0; g[0] = bc;   // Thomas algorithm
      for (let i = 1; i < nn - 1; i++) { const hm = x[i] - x[i - 1], hp = x[i + 1] - x[i], hc = (hm + hp) / 2, lo = 1 / hm, up = 1 / hp, di = -(lo + up) - hc * k[i], den = di + lo * a[i - 1];
        a[i] = -up / den; g[i] = (hc * (src ? src[i] : 0) - lo * g[i - 1]) / den; }
      u[nn - 1] = 0; for (let i = nn - 2; i >= 0; i--) u[i] = a[i] * u[i + 1] + g[i]; return u; };
    const int = f => { let t = 0; for (let i = 1; i < nn; i++) t += (f(i) + f(i - 1)) / 2 * (x[i] - x[i - 1]); return t; };
    const kAll = kMaj.map((v, i) => v + kMin[i]), u = solve(kAll, null, 1), v = solve(kAll, kMin.map(t => -t), 0), uf = solve(kMaj, null, 1);
    const dphi = -int(i => kMin[i] * u[i]) / int(i => kMin[i] * (v[i] - 1));
    return { lf: SC.EPS_S * int(i => kAll[i] * u[i]), frozen: SC.EPS_S * int(i => kMaj[i] * uf[i]), exact: SC.EPS_S * int(i => kMaj[i] * (u[i] + dphi * v[i])) }; };
  for (const ps of [-0.2, 0.4, 2 * d.phiF + 8 * MOS.Vt]) check(`small-signal solution returns the low-frequency C_s at ψ_s = ${ps.toFixed(2)} V`, smallSignal(d.b, ps).lf / MOS.CsLF(d.b, ps), 1, 2e-3);
  { const b5 = MOS.body('p', 1e15); let worst = 0;                                 // N/n_i = 1.03e5, Lindner's example
    for (let k = -4; k <= 16; k += 2) { const ps = 2 * b5.phiF + k * MOS.Vt, r = MOS.CsHF(b5, ps) / smallSignal(b5, ps).frozen - 1; if (r < worst) worst = r; }
    check('Lindner eqs. 7–8 against the minority carriers frozen in place, N = 1e5·n_i: at most 1.2 % low, as he states (p. 830)', worst, -0.012, 0, 0.002); }
  { const deep = (N, type) => { const b = MOS.body(type || 'p', N), ps = b.s * (2 * b.phiF + 14 * MOS.Vt); return MOS.CsHF(b, ps) / smallSignal(b, ps).exact; };
    check('Lindner against the exact high-frequency C_s deep in inversion (ψ_s = 2φ_F + 14 kT/q): 6 % low at 1e14 cm⁻³', deep(1e14), 0.936, 0, 0.004);
    check('… 4 % low at 1e16 cm⁻³', deep(1e16), 0.957, 0, 0.004); check('… 3 % low at 1e18 cm⁻³', deep(1e18), 0.967, 0, 0.004);
    check('… and the same for an n-type body', deep(1e16, 'n'), deep(1e16), 1e-3);
    check('up to threshold the three agree: Lindner / exact at ψ_s = 2φ_F', MOS.CsHF(d.b, 2 * d.phiF) / smallSignal(d.b, 2 * d.phiF).exact, 1, 2e-3);
    const a5 = MOS.at(d, 5), ex = MOS.series(d.Cox, smallSignal(d.b, a5.psi).exact);
    check('default device at +5 V: Lindner’s curve ends 6 % below C_ox ∥ ε_s/W_max', a5.CHF / d.CminHu, 0.941, 0, 0.004);
    check('… the exact high-frequency capacitance 2.6 % below it', ex / d.CminHu, 0.974, 0, 0.004); }
  { const r = MOS.dopingFromCmin(115e-9, 30e-9), b4 = MOS.body('p', r.N), ps = 2 * b4.phiF + 14 * MOS.Vt, cox = 115e-9;   // page task 4
    check('page task 4: exact high-frequency minimum about 2 % below the simple one', MOS.series(cox, smallSignal(b4, ps).exact) / 30e-9, 0.978, 0, 0.004); }
}

section('Conformality (Ylilammi et al. 2018; Arts et al. 2019, eqs. 1–3; Abelson & Girolami 2020)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const CF = W('conformality'), s0 = CF.S_TMA, hp = CF.hitsPerSite(1);
  // sourced values
  truth('Ylilammi Table I: c = 0.00572, gpc = 105.6 pm; q = 5e18 m⁻²; Arts Table I: TMA (0.5–2)e-3, H₂O (0.8–2)e-4', s0 === 5.72e-3 && CF.GPC === 0.1056 && CF.Q_SAT === 5e18 && CF.T_DEP === 573.15 && JSON.stringify([CF.S_TMA_220, CF.S_H2O_220]) === '[[0.0005,0.002],[0.00008,0.0002]]' && CF.ARTS_SLOPE === 13.9);
  truth('CODATA: N_A = 6.02214076e23, R = 8.314462618; 1 mTorr = 0.1333224 Pa', CF.NA === 6.02214076e23 && CF.R === 8.314462618 && CF.MTORR === 0.1333224);
  check('molar mass of Al(CH₃)₃ (g/mol)', CF.M_TMA * 1e3, 72.09, 0, 0.005);
  check('molar mass of H₂O (g/mol)', CF.M_H2O * 1e3, 18.015, 0, 0.001);
  // kinetic theory, written out independently
  check('mean speed of TMA at 300 °C (m/s)', CF.vMean(573.15, CF.M_TMA), Math.sqrt(8 * 8.314462618 * 573.15 / (Math.PI * 0.07208511)), 1e-6);
  check('wall collision rate Q = v/(4kT) per pascal', CF.wallRate(573.15, CF.M_TMA), CF.vMean(573.15, CF.M_TMA) / 4 * 6.02214076e23 / (8.314462618 * 573.15), 1e-12);
  check('table: Q for TMA at 300 °C (1e22 m⁻² s⁻¹ Pa⁻¹)', CF.wallRate(573.15, CF.M_TMA) / 1e22, 1.296, 0, 0.0005);
  check('Knudsen diffusion D = ⅔·v·w [Ylilammi eqs. 4–5 with h = 2w]', CF.dKnudsen(1e-7, 573.15, CF.M_TMA), 2 / 3 * CF.vMean(573.15, CF.M_TMA) * 1e-7, 1e-12);
  check('α = ¼·L²·(S/V)·(v/D)·s with S/V = 2/w, D = ⅔·v·w  [Arts sec. II B]', CF.alpha(100, 1e-3), 0.25 * 100 * 100 * 2 * (3 / 2) * 1e-3, 1e-12);
  check('end wall: κ = (¼·v·s)·L/D', CF.kappa(100, 1e-3), 0.25 * 1e-3 * 100 * 1.5, 1e-12);
  // the published numbers the model has to reproduce
  { const d = mt => CF.gordonDepth(CF.wallRate(493.15, CF.M_TMA) * mt * CF.MTORR / CF.Q_SAT) * 0.5;
    check('Arts sec. III: 190 mTorr·s of TMA in a 500 nm gap at 220 °C reach about 220 µm', d(190), 220, 0.03);
    check('… and 1200 mTorr·s about 550 µm', d(1200), 550, 0.03);
    check('exercise 3: 216 µm', d(190), 216, 0, 0.5); check('exercise 3: 545 µm', d(1200), 545, 0, 0.5);
    check('exercise 3: Q at 493 K (1e22)', CF.wallRate(493.15, CF.M_TMA) / 1e22, 1.397, 0, 0.0005);
    check('exercise 3: wall collisions per site', CF.wallRate(493.15, CF.M_TMA) * 190 * CF.MTORR / CF.Q_SAT, 7.08e4, 0.002);
    check('exercise 3: 190 mTorr·s in Pa·s', 190 * CF.MTORR, 25.3, 0, 0.05); check('note: 1 Pa·s in mTorr·s', 1 / CF.MTORR, 7.50, 0, 0.005); }
  check('Gordon: depth and hits are inverse', CF.gordonDepth(CF.gordonHits(437)), 437, 1e-12);
  check('Gordon [Ylilammi eq. 45]: x_p/H = (√(1 + ¾·C·t) − 1)/0.375 with C·t = hits/2', CF.gordonDepth(5000), (Math.sqrt(1 + 0.75 * 2500) - 1) / 0.375, 1e-12);
  for (const s of [1e-2, 1e-3, 1e-4]) { const AR = 2000, p = CF.pulse(AR, s, s * CF.gordonHits(1000), { n: 800 });
    check(`Arts eq. 3: slope of the front at θ = ½ for s = ${s} (per width)`, p.slope / AR, Math.sqrt(s / 13.9), 0.03);
    check(`… and the front sits where Gordon's estimate puts it (widths)`, p.half * AR, 1000, 0.04); }
  check('Abelson & Girolami: AR 40, β = 1e-4 → step coverage about 90 %', CF.stepCoverage(40, 1e-4), 0.9, 0.06);
  check('… β = 1e-5 → about 99 %', CF.stepCoverage(40, 1e-5), 0.99, 0.006);
  check('Abelson & Girolami: inner area 21× the opening at AR 10', CF.areaRatio(10), 21, 0, 0); check('… 41× at AR 20', CF.areaRatio(20), 41, 0, 0);
  // limiting cases
  { const p = CF.pulse(5, 1e-6, 1.3); check('shallow trench, slow reaction: the wall follows the flat surface 1 − e^(−u)', p.thetaBottom, 1 - Math.exp(-1.3), 1e-4); check('… and so does the top', p.thetaTop, 1 - Math.exp(-1.3), 1e-12); }
  { const r = CF.integrate(100, 1e-3, 1e-9, { n: 400 }); let e = 0; for (let i = 0; i <= 400; i++) e = Math.max(e, Math.abs(r.gas[i] - CF.cvdProfile(100, 1e-3, i / 400)));
    check('bare walls: the numerical gas profile is the closed form of the steady case', e, 0, 0, 1e-5); }
  check('steady case, small α: 1 − SC = ⅜·s·AR·(AR + 1)', 1 - CF.stepCoverage(20, 1e-5), 0.375 * 1e-5 * 20 * 21, 2e-3);
  check('steady case, closed form at AR 100, s = 1e-3', CF.stepCoverage(100, 1e-3), 1 / (Math.cosh(Math.sqrt(7.5)) + 0.0375 / Math.sqrt(7.5) * Math.sinh(Math.sqrt(7.5))), 1e-12);
  truth('steady case: no overflow and no step at large α', CF.stepCoverage(2000, 1) >= 0 && CF.stepCoverage(2000, 1) < 1e-100 && Math.abs(CF.cvdProfile(2000, 1, 0) - 1) < 1e-12);
  check('stickingFor inverts the step coverage', CF.stepCoverage(40, CF.stickingFor(40, 0.9)), 0.9, 1e-9);
  { const a = CF.pulse(100, s0, CF.dose(s0, 0.5)), b = CF.pulse(100, s0, CF.dose(s0, 0.5), { n: 400, dth: 0.03 });
    check('grid and step size: half-coverage depth converged', a.half, b.half, 0.01); check('… coverage at the bottom', a.thetaBottom, b.thetaBottom, 0.03); }
  truth('more exposure, more coverage; deeper trench, less', CF.pulse(100, s0, 20).thetaBottom > CF.pulse(100, s0, 10).thetaBottom && CF.pulse(200, s0, 20).thetaBottom < CF.pulse(100, s0, 20).thetaBottom);
  { const h = CF.history(300, s0); truth('history of the bottom rises monotonically to saturation', h.theta.every((x, i) => i === 0 || x >= h.theta[i - 1] - 1e-12) && h.theta[h.theta.length - 1] > 0.999);
    check('history and pulse agree (AR 300, 13 Pa·s)', CF.historyAt(h, CF.dose(s0, 13)), CF.pulse(300, s0, CF.dose(s0, 13)).thetaBottom, 0.03); }
  // exercises
  check('exercise 1: collisions per site and Pa·s', hp, 2592, 0, 0.5);
  check('exercise 1: 99 % on a flat surface (Pa·s)', Math.log(100) / (s0 * hp), 0.31, 0, 0.005);
  check('exercise 2: cycles for 30 nm', 30 / CF.GPC, 284, 0, 0.5); check('exercise 2: minutes', 284 * 8.2 / 60, 39, 0, 0.5); check('exercise 2: nm per minute', 30 / (284 * 8.2 / 60), 0.77, 0, 0.005);
  check('exercise 4: sharp-front exposure for AR 1000 (Pa·s)', CF.gordonExposure(1000), 145, 0, 0.5);
  check('exercise 4: over the flat surface', CF.gordonExposure(1000) / (Math.log(100) / (s0 * hp)), 470, 0.01);
  check('exercise 4: the model reaches 95 % at the bottom after (Pa·s)', CF.doseFor(CF.history(1000, s0), 0.95) / (s0 * hp), 145, 0, 0.5);
  check('… and a four times finer grid with smaller steps agrees', CF.doseFor(CF.history(1000, s0, { n: 800, dth: 0.02, dthBottom: 0.01 }), 0.95) / CF.doseFor(CF.history(1000, s0), 0.95), 1, 0.005);
  truth('default steps: 145 Pa·s covers the bottom of AR 1000 to more than 90 %', CF.pulse(1000, s0, CF.dose(s0, 145)).thetaBottom > 0.9);
  check('exercise 5: 615·s = 0.1', 0.1 / (0.375 * 40 * 41), 1.6e-4, 0.02); check('exercise 5: full formula', CF.stickingFor(40, 0.9), 1.8e-4, 0.02);
  check('exercise 6: front width for TMA (widths)', Math.sqrt(13.9 / s0), 49, 0, 0.5); check('exercise 6: for water', Math.sqrt(13.9 / 1e-4), 373, 0, 0.5);
  check('limitations: 500 cycles add (nm)', 500 * CF.GPC, 53, 0, 0.5);
  check('limitations: line of sight at s = 1, L/w = 10: bottom over top of the wall', 1 - 10 / Math.sqrt(101), 0.005, 0, 0.0005);
  truth('… which is more than the diffusion formula gives there', CF.stepCoverage(10, 1) < 1 - 10 / Math.sqrt(101));
  check('limitations: q and gpc with Ylilammi eq. 9 (b_film/b_A = 2) → density of Al₂O₃ (g/cm³)', CF.Q_SAT * (2 * 26.9815384 + 3 * 15.9994) * 1e-3 / (2 * CF.GPC * 1e-9 * CF.NA) / 1e3, 4.0, 0, 0.05);
  // tour
  { const at = (AR, E) => CF.pulse(AR, s0, CF.dose(s0, E));
    const a = at(100, 0.5);
    check('tour 1: flat top after 0.5 Pa·s', a.thetaTop, 0.999, 0, 0.0005); truth('tour 1: the coverage ends about halfway down (half coverage 52 widths)', Math.abs(a.half * 100 - 52) < 1 && a.thetaBottom < 0.1);
    truth('tour 2: after 5 Pa·s the top is unchanged and the wall is covered to the bottom', at(100, 5).thetaBottom > 0.999 && at(100, 5).thetaTop > 0.999);
    check('tour 3: 190 cycles (nm)', 190 * CF.GPC, 20.06, 0, 0.005); truth('tour 3: 180 and 200 cycles miss 20 ± 0.6 nm; the start (500) does too', Math.abs(180 * CF.GPC - 20) > 0.6 && Math.abs(200 * CF.GPC - 20) > 0.6 && Math.abs(500 * CF.GPC - 20) > 0.6);
    check('tour 3: one cycle of 0.1 + 4 + 0.1 + 4 s; 500 cycles in minutes', 500 * 8.2 / 60, 68, 0, 0.5);
    truth('tour 4: 2 Pa·s just covers AR 100 (1.5 Pa·s does not)', at(100, 2).thetaBottom > 0.995 && at(100, 1.5).thetaBottom < 0.9);
    truth('tour 4: AR 1000 is covered after 180 Pa·s and not after 20', at(1000, 180).thetaBottom > 0.99 && at(1000, 20).thetaBottom < 0.01);
    check('tour 4: sharp-front estimates 1.5 and 145 Pa·s', CF.gordonExposure(100), 1.5, 0, 0.05); check('tour 4: ratio of the two, "about 100 times"', CF.gordonExposure(1000) / CF.gordonExposure(100), 100, 0.06);
    check('tour 4: the model itself (95 % at the bottom) gives a ratio of', CF.doseFor(CF.history(1000, s0), 0.95) / CF.doseFor(CF.history(100, s0), 0.95), 100, 0.12);
    truth('tour 5: AR 300 starts below the goal at 2 Pa·s; 15 Pa·s reaches it; 12 Pa·s does not', at(300, 2).thetaBottom < 0.95 && at(300, 15).thetaBottom >= 0.95 && at(300, 12).thetaBottom < 0.95);
    check('tour 5: sharp-front estimate for AR 300 (Pa·s)', CF.gordonExposure(300), 13.2, 0, 0.1);
    check('tour 6: step coverage without self-limitation, AR 100, TMA', CF.stepCoverage(100, s0), 0.0028, 0, 0.0001); check('tour 6: α', CF.alpha(100, s0), 42.9, 0, 0.05);
    const sc = CF.stepCoverage(40, 1.5e-4);
    truth('tour 7: s = 1.5e-4 gives 90–93 % at AR 40; the start (TMA) does not', sc >= 0.9 && sc <= 0.93 && CF.stepCoverage(40, s0) < 0.5);
    truth('"Your turn": AR 2000 can be coated within the slider (95 % below 1000 Pa·s)', CF.doseFor(CF.history(2000, s0), 0.95) / (s0 * hp) < 1000); }
}

// ------------------------------------------------------------------ MOSFET
section('MOSFET (gradual-channel model, bulk charge, velocity saturation and surface mobility, Hu 2010 ch. 6; threshold from the MOS-capacitor model)');
{ const FET = W('mosfet'), MOS = W('moscap'), SC = W('semiconductor');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const dev = o => FET.device({ N: 1e17, tox: 10, L: 2, W: 10, Vsb: 0, model: 'simple', ...o });
  const d = dev({});
  // sourced constants
  check('surface mobility: prefactor, cm²/Vs (Hu eq. 6.3.7)', FET.MU0, 540, 0, 0);
  check('surface mobility: field scale 5.4/6 MV/cm (Hu eqs. 6.3.6, 6.3.7)', FET.E_MU, 5.4 / 6 * 1e6, 1e-12);
  check('surface mobility: exponent (Hu eq. 6.3.7)', FET.MU_EXP, 1.85, 0, 0);
  check('saturation velocity of electrons, cm/s (Hu p. 222)', FET.VSAT, 8e6, 0, 0);
  // Hu's worked examples
  check('Hu Example 6–1: mean field (1 + 0.3 + 0.2 V)/(6 · 2 nm), MV/cm', 1.5 / (6 * 2e-7) / 1e6, 1.25, 1e-9);
  check('Hu Example 6–1: µ_ns at 1.25 MV/cm (book: ≈ 190 cm²/Vs)', FET.muOfField(1.25e6), 190, 0.01);
  check('Hu Example 6–2: µ_ns at (1.8 + 0.25 + 0.2 V)/(6 · 3 nm) (book: 200 cm²/Vs)', FET.muOfField(2.25 / (6 * 3e-7)), 200, 0.06);
  check('Hu Example 6–2: ℰ_sat = 2v_sat/µ (V/cm)', FET.esat(200), 8e4, 1e-12);
  check('Hu Example 6–2: m = 1 + 3·T_ox/W_dmax with ε_s/ε_ox = 11.7/3.9', FET.mOf(3, 0.045), 1.2, 1e-9);
  [[10, 1.3], [1, 1.1], [0.1, 0.5], [0.05, 0.3]].forEach(([L, want]) => check(`Hu Example 6–2: V_dsat for L = ${L} µm (book ${want} V)`, FET.vdsat(1.55, 1.2, 8e4 * L * 1e-4), want, 0, 0.05));
  check('page task 5: V_dsat, 10 µm (V)', FET.vdsat(1.55, 1.2, 80), 1.27, 0, 0.005); check('page task 5: 1 µm', FET.vdsat(1.55, 1.2, 8), 1.11, 0, 0.005); check('page task 5: 0.1 µm', FET.vdsat(1.55, 1.2, 0.8), 0.49, 0, 0.005);
  check('page task 5: (V_GS − V_T)/m (V)', 1.55 / 1.2, 1.29, 0, 0.005);
  // Hu Fig. 6–16 (L = W = 10 µm, 4 nm, V_t = 0.3 V; read from the figure): the knee at 2 V lies near 1.4 V, and the plateaus scale with the square of the overdrive
  check('Hu Fig. 6–16: V_dsat at V_gs = 2 V with m = 1.2 (figure: about 1.4 V)', FET.vdsat(1.7, 1.2, Infinity), 1.4, 0.05);
  check('Hu Fig. 6–16: plateaus at 2 V and 1.5 V, ratio (figure: 0.177/0.088)', (1.7 / 1.2) ** 2, 0.177 / 0.088, 0.05);
  // threshold: the MOS-capacitor model, then the body effect
  check('V_T at V_SB = 0 is that of the MOS capacitor (V)', d.VT, MOS.device({ type: 'p', N: 1e17, tox: 10, gate: 'npoly', Nox: 0 }).VT, 1e-12);
  check('V_T = V_FB + 2φ_F + γ√(2φ_F) (V)', d.VT, d.Vfb + 2 * d.phiF + d.gamma * Math.sqrt(2 * d.phiF), 1e-12);
  check('γ = √(2ε_s q N_A)/C_ox (√V)', d.gamma, Math.sqrt(2 * SC.EPS_S * SC.Q * 1e17) / (3.9 * SC.EPS0 / 10e-7), 1e-12);
  { const b = dev({ Vsb: 2 });
    check('body effect (Hu eq. 6.4.8): V_T at V_SB = 2 V', b.VT, d.VT + d.gamma * (Math.sqrt(2 * d.phiF + 2) - Math.sqrt(2 * d.phiF)), 1e-12);
    truth('body effect: V_T rises with V_SB, sublinearly', dev({ Vsb: 1 }).VT > d.VT && b.VT - dev({ Vsb: 1 }).VT < dev({ Vsb: 1 }).VT - d.VT);
    const e = 1e-4, slope = (dev({ Vsb: 2 + e }).VT - dev({ Vsb: 2 - e }).VT) / (2 * e);
    check('m − 1 = dV_T/dV_SB = C_dep/C_ox (Hu eqs. 6.4.6, 6.5.2)', b.mBulk - 1, slope, 1e-6);
    check('page task 4: γ (√V)', d.gamma, 0.53, 0, 0.005); check('page task 4: 2φ_F (V)', 2 * d.phiF, 0.835, 0, 0.0005);
    check('page task 4: shift (V)', b.VT - d.VT, 0.41, 0, 0.005); check('page task 4: V_T at V_SB = 2 V', b.VT, 0.74, 0, 0.005); }
  check('W_dmax of the opening transistor (nm)', d.Wd * 1000, 104, 0, 0.5); check('… equals that of the MOS-capacitor model', d.Wd, d.cap.Wmax, 1e-12);
  check('bulk-charge factor of the opening transistor (page: 1.29)', d.mBulk, 1.29, 0, 0.005);
  // drain current
  { const a = FET.at(d, 2, 4), k = a.k;
    check('square law: V_Dsat = V_GS − V_T', a.Vdsat, 2 - d.VT, 1e-12);
    check('square law: I_Dsat = k·(V_GS − V_T)²/2 (Hu eq. 6.6.6, m = 1)', a.Id, k * (2 - d.VT) ** 2 / 2, 1e-12);
    check('linear region: I_D = k·(V_ov − V_DS/2)·V_DS (Hu eq. 6.6.4)', FET.current(d, 2, 0.5), k * (2 - d.VT - 0.25) * 0.5, 1e-12);
    check('continuous at V_Dsat', FET.current(d, 2, a.Vdsat - 1e-9), a.Idsat, 1e-7);
    check('flat beyond V_Dsat', FET.current(d, 2, 5), a.Idsat, 1e-12);
    check('dI_D/dV_DS = 0 at V_Dsat', (FET.current(d, 2, a.Vdsat) - FET.current(d, 2, a.Vdsat - 1e-3)) / 1e-3 / k, 0, 0, 1e-3);
    truth('no current below threshold', FET.current(d, d.VT - 0.01, 3) === 0 && FET.at(d, 0.2, 3).regime === 'off');
    truth('regimes: linear below V_Dsat, saturation above', FET.at(d, 2, 1).regime === 'linear' && FET.at(d, 2, 2).regime === 'saturation');
    check('I_D ∝ W', FET.at(dev({ W: 30 }), 2, 4).Id / a.Id, 3, 1e-12); check('I_D ∝ 1/L (square law)', FET.at(dev({ L: 0.5 }), 2, 4).Id / a.Id, 4, 1e-12);
    // mobility of the opening transistor
    check('Q_dep = qN_A·W_dmax (C/cm²)', d.Qdep, 1.66e-7, 0.005); check('Q_inv at the source (C/cm²)', a.QinvS, 5.74e-7, 0.002);
    check('mean field = (Q_dep + Q_inv/2)/ε_s (MV/cm)', a.Eeff / 1e6, (d.Qdep + a.QinvS / 2) / SC.EPS_S / 1e6, 1e-12); check('page task 2: 0.44 MV/cm', a.Eeff / 1e6, 0.44, 0, 0.005);
    check('… equals Hu\'s general form C_ox·(V_gs + V_t − 2V_fb − 2φ_st)/(2ε_s)', a.Eeff, d.Cox * (2 + d.VT - 2 * d.Vfb - 4 * d.phiF) / (2 * SC.EPS_S), 1e-9);
    check('for this n⁺-gate transistor −2(V_fb + φ_st) is 0.29 V (Hu rounds his own to 0.2 V)', -2 * (d.Vfb + 2 * d.phiF), 0.29, 0, 0.005);
    check('page: µ_n = 427 cm²/Vs at V_GS = 2 V', a.mu, 427, 0, 0.5);
    truth('the mobility falls with the gate voltage and with the doping', FET.mobility(d, 4).mu < a.mu && FET.mobility(dev({ N: 5e17 }), 2).mu < a.mu);
    truth('fit range flag: 0.44 MV/cm inside, a 50 nm oxide on 1e15 at threshold below', a.inFit && !FET.mobility(dev({ N: 1e15, tox: 50 }), 0).inFit);
    truth('doping flag: 1e17 and 6e16 cm⁻³ lie within the bodies measured for the fit (Hu Fig. 6–9: 6e16 to 2e18), 5e16 and 1e15 do not', FET.N_FIT[0] === 6e16 && FET.N_FIT[1] === 2e18 && a.inDoping && FET.mobility(dev({ N: 6e16 }), 2).inDoping && !FET.mobility(dev({ N: 5e16 }), 2).inDoping && !FET.at(dev({ N: 1e15 }), 2, 4).inDoping);
    // page task 1
    check('page task 1: C_ox (F/cm²)', d.Cox, 3.45e-7, 0.002); check('page task 1: (W/L)µC_ox (mA/V²)', k * 1e3, 0.74, 0, 0.005); check('page task 1: V_Dsat (V)', a.Vdsat, 1.66, 0, 0.005);
    check('page task 1: I_Dsat (mA)', a.Id * 1e3, 1.02, 0, 0.005); check('page task 1: I_D at 0.1 V (mA)', FET.current(d, 2, 0.1) * 1e3, 0.12, 0, 0.005); check('page task 1: resistance (kΩ)', 0.1 / FET.current(d, 2, 0.1) / 1e3, 0.84, 0, 0.005);
    check('page task 6: 5 nm of oxide (mA)', FET.at(dev({ tox: 5 }), 2, 4).Id * 1e3, 1.88, 0, 0.005);
    truth('page task 6: thinner oxide lowers V_T and the mobility, raises the current', dev({ tox: 5 }).VT < d.VT && FET.mobility(dev({ tox: 5 }), 2).mu < a.mu);
    truth('page task 6: more doping and a body bias lower the current', FET.at(dev({ N: 3e17 }), 2, 4).Id < a.Id && FET.at(dev({ Vsb: 1 }), 2, 4).Id < a.Id);
    // page task 3: reading V_T from two saturation currents
    check('page task 3: V_T from √I (V)', (2 * 1.2 - 2.0) / (2 - 1), 0.4, 1e-12); check('page task 3: gain factor (mA/V²)', 2 * 1.0 / 1.6 ** 2, 0.78, 0, 0.005);
    { const r1 = Math.sqrt(FET.current(d, 1.2, 5)), r2 = Math.sqrt(FET.current(d, 2, 5)), vt = (r2 * 1.2 - r1 * 2) / (r2 - r1);
      truth(`page task 3: on the opening transistor the falling mobility makes this reading too low (${vt.toFixed(3)} V against ${d.VT.toFixed(3)} V)`, vt < d.VT - 0.01 && vt > d.VT - 0.2); } }
  // bulk charge and velocity saturation
  { const b = dev({ model: 'bulk' }), a = FET.at(b, 2, 4), s = FET.at(d, 2, 4);
    check('bulk charge: V_Dsat = (V_GS − V_T)/m (Hu eq. 6.6.5)', a.Vdsat, (2 - d.VT) / d.mBulk, 1e-12);
    check('bulk charge: I_Dsat = square law / m (Hu eq. 6.6.6)', a.Id, s.Id / d.mBulk, 1e-12);
    const vs = dev({ model: 'vsat', L: 0.5 }), av = FET.at(vs, 2, 4), ab = FET.at(dev({ model: 'bulk', L: 0.5 }), 2, 4);
    check('velocity saturation: ℰ_sat·L (V)', av.EL, 2 * 8e6 / av.mu * 0.5e-4, 1e-12);
    check('velocity saturation: 1/V_Dsat = m/V_ov + 1/(ℰ_sat L) (Hu eq. 6.9.10)', 1 / av.Vdsat, vs.m / av.Vov + 1 / av.EL, 1e-12);
    check('velocity saturation: I_Dsat = long-channel value/(1 + V_ov/(mℰ_sat L)) (Hu eq. 6.9.11)', av.Id, ab.Id / (1 + av.Vov / (vs.m * av.EL)), 1e-12);
    check('velocity saturation: I_D = long-channel value/(1 + V_DS/(ℰ_sat L)) below V_Dsat (Hu eq. 6.9.4)', FET.current(vs, 2, 0.3), FET.current(dev({ model: 'bulk', L: 0.5 }), 2, 0.3) / (1 + 0.3 / av.EL), 1e-12);
    check('velocity saturation: charge at the drain end = I_Dsat/(W·v_sat) (Hu sec. 6.9.1)', av.QinvD, av.Id / (10e-4 * FET.VSAT), 1e-9);
    check('long channel (20 µm): velocity saturation changes I_Dsat by under 2 %', FET.at(dev({ model: 'vsat', L: 20 }), 2, 4).Id / FET.at(dev({ model: 'bulk', L: 20 }), 2, 4).Id, 1, 0.02);
    truth('the refinements only lower the current', a.Id < s.Id && FET.at(dev({ model: 'vsat' }), 2, 4).Id < a.Id); }
  // the current axes follow the selected model, the dashed square law may leave the plot
  { const o = { tox: 5, L: 0.1, W: 100 };
    for (const N of [1e15, 1e18]) { const r = FET.current(dev({ ...o, N }), 5, 5) / FET.current(dev({ ...o, N, model: 'vsat' }), 5, 5);
      truth(`0.1 µm channel, 5 nm oxide, ${N.toExponential(0)} cm⁻³, 5 V: the square law gives ${r.toFixed(1)} times the current with velocity saturation (over 4: it leaves the plot)`, r > 4 && r < 6); }
    check('… and the note between the plots reads 1.15 A against 231 mA in the heading (1e15 cm⁻³)', FET.current(dev({ ...o, N: 1e15 }), 5, 5), 1.15, 0, 0.005); check('… 231 mA', FET.current(dev({ ...o, N: 1e15, model: 'vsat' }), 5, 5) * 1e3, 231, 0, 0.5);
    let ok = true; for (const model of ['simple', 'bulk', 'vsat']) for (const N of [1e15, 1e17, 1e18]) for (const tox of [5, 50]) for (const L of [0.1, 20]) { const e = FET.device({ N, tox, L, W: 10, Vsb: 0, model }), s0 = FET.device({ N, tox, L, W: 10, Vsb: 0, model: 'simple' });
      for (let vg = 0; vg <= 5; vg += 0.5) for (let vd = 0; vd <= 5; vd += 0.5) if (FET.current(e, vg, vd) > FET.current(s0, vg, vd) * (1 + 1e-12)) ok = false; }
    truth('in every model the current stays at or below the square law (the dashed curve never runs under the solid one)', ok); }
  // channel profile
  { const b = dev({ model: 'bulk' }), a = FET.at(b, 2, 4), ch = FET.channel(b, 2, a.Vdsat, 100);
    let worst = 0; for (let i = 0; i <= 100; i++) worst = Math.max(worst, Math.abs(ch.V[i] - a.Vov / b.m * (1 - Math.sqrt(1 - i / 100))));
    check('channel potential at V_Dsat: (V_ov/m)·(1 − √(1 − x/L)) (Hu eq. 6.6.7), largest deviation (V)', worst, 0, 0, 1e-6);
    check('pinch-off: no charge at the drain end', ch.Q[100], 0, 0, 1e-12);
    const c2 = FET.channel(b, 2, 0.6, 400), i = 137, E = (c2.V[i + 1] - c2.V[i - 1]) / (2 / 400 * 2e-4);
    check('the current W·|Q_inv|·µ·dV/dx is the same inside the channel (linear region)', 10e-4 * c2.Q[i] * c2.a.mu * E, c2.a.Id, 1e-4);
    check('channel potential ends at V_DS in the linear region', c2.V[400], 0.6, 1e-9);
    const vs = dev({ model: 'vsat', L: 0.5 }), c3 = FET.channel(vs, 2, 4, 400), E3 = (c3.V[i + 1] - c3.V[i - 1]) / (2 / 400 * 0.5e-4);
    check('with velocity saturation: W·|Q_inv|·µℰ/(1 + ℰ/ℰ_sat) = I_D (Hu eq. 6.9.1)', 10e-4 * c3.Q[i] * c3.a.mu * E3 / (1 + E3 / c3.a.Esat), c3.a.Id, 1e-3);
    check('… and the channel potential ends at V_Dsat', c3.V[400], c3.a.Vdsat, 1e-9);
    const c4 = FET.channel(d, 2, 4, 60); check('saturation: the profile is that of V_DS = V_Dsat (drain end at V_Dsat)', c4.V[60], c4.a.Vdsat, 1e-9); }
  // surface under the gate, punch-through estimate
  check('surface potential under the gate reaches 2φ_F at V_T', FET.surfacePot(d, d.VT), 2 * d.phiF, 1e-9);
  truth('… is zero at flat band and grows in between', FET.surfacePot(d, d.Vfb) === 0 && FET.surfacePot(d, 0) > 0 && FET.surfacePot(d, 0) < 2 * d.phiF);
  truth('punch-through estimate: 2 µm on 1e17 is safe at 5 V, 2 µm on 1e15 is not', !FET.punch(d, 5).through && FET.punch(dev({ N: 1e15 }), 5).through);
  // page statements
  truth('"Your turn": 1e15 cm⁻³ gives a negative threshold', dev({ N: 1e15 }).VT < 0);
  check('"Model & limitations": subthreshold factor η = m = 1.29 gives about 77 mV per decade', d.mBulk * MOS.Vt * Math.log(10) * 1000, 77, 0, 1);
  check('oxide field for ten years of operation, V/cm (Hu ch. 7, p. 271)', FET.EOX_LIFE, 7e6, 0, 0);
  { const a = FET.at(d, 2, 4); check('oxide field at the source end = (Q_dep + Q_inv)/ε_ox (MV/cm)', a.Eox / 1e6, (d.Qdep + a.QinvS) / MOS.EPS_OX / 1e6, 1e-12);
    check('… equals (V_GS − V_FB − 2φ_F)/t_ox', a.Eox, (2 - d.Vfb - 2 * d.phiF) / 10e-7, 1e-9);
    check('oxide field below threshold is continuous at V_T', FET.at(d, d.VT - 1e-9, 1).Eox, FET.at(d, d.VT + 1e-9, 1).Eox, 1e-6); }
  { // where the mobility fit lets the current fall with the gate voltage: scan of the slider space
    let minEox = Infinity, minEeff = Infinity;
    for (const model of ['simple', 'bulk', 'vsat']) for (let lt = Math.log(5); lt <= Math.log(50) + 1e-9; lt += Math.log(10) / 10) for (let ln = 15; ln <= 18.001; ln += 0.5)
      for (const Vsb of [0, 2.5, 5]) for (const Vds of [0.05, 1, 5]) for (const L of [0.1, 20]) {
        const e = FET.device({ N: 10 ** ln, tox: Math.exp(lt), L, W: 10, Vsb, model });
        for (let vg = Math.max(0, e.VT) + 0.05; vg <= 5; vg += 0.05) if (FET.current(e, vg + 0.01, Vds) < FET.current(e, vg - 0.01, Vds)) { const a = FET.at(e, vg, Vds); minEox = Math.min(minEox, a.Eox); minEeff = Math.min(minEeff, a.Eeff); break; }
      }
    truth(`"Model & limitations": the current falls with the gate voltage only from about 6 MV/cm in the oxide and a mean field of 1 MV/cm (scan: ${(minEox / 1e6).toFixed(2)} and ${(minEeff / 1e6).toFixed(2)} MV/cm)`, minEox >= 5.9e6 && minEeff >= 0.98e6); }
  // tour
  check('tour 1 and 3: current at V_GS = 2 V, V_DS = 0.1 V (the texts compute it; heading and readout: 119 µA)', FET.current(d, 2, 0.1) * 1e6, 119, 0, 0.5);
  truth('tour 2: start (V_GS = 0) does not meet the goal, the solution 0.98 V gives 50 ± 3 µA', FET.current(d, 0, 0.1) === 0 && Math.abs(FET.current(d, 0.98, 0.1) - 50e-6) <= 3e-6);
  check('tour 2: gate voltage for 50 µA (V)', FET.vgsFor(d, 50e-6, 0.1), 0.98, 0, 0.005);
  truth('tour 3: at 3 V the current has levelled off far below thirty times 0.12 mA', FET.at(d, 2, 3).regime === 'saturation' && FET.current(d, 2, 3) / FET.current(d, 2, 0.1) < 9);
  truth('tour 4: start 0.5 V is outside, the solution 1.66 V inside V_Dsat ± 0.03 V', Math.abs(0.5 - FET.at(d, 2, 0.5).Vdsat) > 0.03 && Math.abs(1.66 - FET.at(d, 2, 1.66).Vdsat) <= 0.03);
  truth('tour 4: the solution 1.66 V lies under V_Dsat (model: linear) but within one slider step (0.01 V) of it, so the figure calls it pinch-off; 1.65 V and 1.68 V do not', FET.at(d, 2, 1.66).regime === 'linear' && Math.abs(1.66 - FET.at(d, 2, 1.66).Vdsat) < 0.01 && Math.abs(1.65 - FET.at(d, 2, 1.65).Vdsat) > 0.01 && Math.abs(1.68 - FET.at(d, 2, 1.68).Vdsat) > 0.01);
  check('tour 5: V_Dsat at V_GS = 2 V', FET.at(d, 2, 4).Vdsat, 1.66, 0, 0.005); check('tour 5: V_Dsat at V_GS = 3 V', FET.at(d, 3, 4).Vdsat, 2.66, 0, 0.005);
  truth('tour 5: the current at 3 V is a little less than the square of the overdrive gives', FET.at(d, 3, 4).Id / FET.at(d, 2, 4).Id < (2.66 / 1.66) ** 2 && FET.at(d, 3, 4).Id / FET.at(d, 2, 4).Id > 2);
  check('tour 6: square law, 5 µm → 1 µm', FET.at(dev({ L: 1 }), 2, 4).Id / FET.at(dev({ L: 5 }), 2, 4).Id, 5, 1e-12);
  check('tour 6: the current axes are held at the range of L = 1 µm: the top curve (V_GS = 5 V) of the 5 µm family reaches a fifth of it', FET.current(dev({ L: 5 }), 5, 5) / FET.current(dev({ L: 1 }), 5, 5), 0.2, 1e-12);
  check('tour 6: with bulk charge and velocity saturation (text: 4.0 times)', FET.at(dev({ L: 1, model: 'vsat' }), 2, 4).Id / FET.at(dev({ L: 5, model: 'vsat' }), 2, 4).Id, 4.0, 0, 0.05);
  check('tour 5: at 3 V the current is 15 % below the square of the overdrive (text computes it)', 100 * (1 - FET.at(d, 3, 4).Id / (FET.at(d, 2, 4).Id * (2.66 / 1.66) ** 2)), 15, 0, 1);
  check('"Key equations": overdrive 1 V → 2 V gives 3.5 times the saturation current, not 4', FET.at(d, d.VT + 2, 5).Id / FET.at(d, d.VT + 1, 5).Id, 3.5, 0, 0.05);
  truth('"Your turn": 1e15 at L = 2 µm trips the punch-through warning at the tour\'s 4 V; 1e17 at 0.5 µm does not up to 5 V, 0.25 µm would', FET.punch(dev({ N: 1e15 }), 4).through && !FET.punch(dev({ L: 0.5 }), 5).through && FET.punch(dev({ L: 0.25 }), 4).through);
  { const vs = dev({ model: 'vsat', L: 0.5 }), a = FET.at(vs, 2, 4), slope = (FET.current(vs, 2, a.Vdsat) - FET.current(vs, 2, a.Vdsat - 1e-4)) / 1e-4;
    const vm = 2 * a.Vov / vs.m / (1 + Math.sqrt(1 + 2 * a.Vov / (vs.m * a.EL))), peak = a.k * (a.Vov - vs.m * vm / 2) * vm / (1 + vm / a.EL);
    truth('"Model & limitations": with velocity saturation the curve meets its plateau with a corner (slope > 0 at V_Dsat; the maximum of Hu eq. 6.9.3, at eq. 6.9.5, lies under 10 % higher)', slope > 0 && vm > a.Vdsat && peak > a.Idsat && peak < 1.1 * a.Idsat); }
  truth('tour 7: start 1e17 (0.34 V) is outside, the solution 2.7e17 inside 0.70 ± 0.03 V', Math.abs(d.VT - 0.34) < 0.005 && Math.abs(d.VT - 0.7) > 0.03 && Math.abs(dev({ N: 2.7e17 }).VT - 0.7) <= 0.03);
  check('tour 7: current at 1e17 (mA)', FET.at(d, 2, 4).Id * 1e3, 1.02, 0, 0.005);
}

// ------------------------------------------------------------------ Epitaxy
section('Epitaxy: misfit, strain and critical thickness of SiGe on Si (Ohring 1992, sec. 7.3.1; Zhmakin 2011; Bean, Fiory et al. 1984)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const EP = W('epitaxy'), ST = W('stress');
  // sourced values
  truth('NSM archive: a(x) = 5.431 + 0.20x + 0.027x² Å; C₁₁ = 165.8 − 37.3x, C₁₂ = 63.9 − 15.6x GPa; Ohring: w = 1.96 nm', EP.A0 === 5.431 && EP.A1 === 0.20 && EP.A2 === 0.027 && JSON.stringify([EP.C11, EP.C12]) === '[[165.8,-37.3],[63.9,-15.6]]' && EP.W_PB === 1.96);
  check('lattice parameter of Ge from the formula (Å)', EP.lattice(1), 5.658, 0, 5e-4);
  check('misfit of pure Ge: Fiory et al. "up to 4.2 %"', 100 * EP.misfit(1), 4.2, 0, 0.05);
  check('Bean et al.: f ≈ 0.042x (at x = 0.5, within 7 %)', EP.misfit(0.5), 0.021, 0.07);
  check('xOfMisfit inverts misfit', EP.xOfMisfit(EP.misfit(0.37)), 0.37, 1e-12);
  check('Poisson ratio of Si (NSM: 0.278; Fiory: 0.280)', EP.nu(0), 0.278, 0, 0.0025);
  check('Poisson ratio of Ge (NSM and Fiory: 0.273)', EP.nu(1), 0.273, 0, 0.0005);
  check('NSM linear form 0.278 − 0.005x at x = 0.5', EP.nu(0.5), 0.278 - 0.0025, 0, 0.001);
  { const c11 = 165.8, c12 = 63.9, Y0 = (c11 + 2 * c12) * (c11 - c12) / (c11 + c12);
    check('biaxial modulus = Y₀/(1 − ν₀) with the NSM formulas (GPa)', EP.biaxial(0), Y0 / (1 - c12 / (c11 + c12)), 1e-12); }
  check('biaxial modulus of Si agrees with the film-stress lesson (GPa)', EP.biaxial(0), ST.M_SI, 0.003);
  check('Burgers vector of Si, a/√2 (nm)', EP.burgers(0), 0.5431 / Math.SQRT2, 1e-12);
  truth('60° dislocation: sin α·sin β = ½ (half of b relieves misfit)', Math.abs(Math.sin(EP.ALPHA60) * Math.sin(EP.BETA60) - 0.5) < 1e-12);
  // strain of a coherent film
  { const f = EP.misfit(0.5);
    check('tetragonal distortion = ε⊥ + f', EP.tetragonal(0.5, f), EP.strainPerp(0.5, f) + f, 1e-12);
    check('Fiory eq. 2: (1+ν)/(1−ν)·f', EP.tetragonal(0.5, f), (1 + EP.nu(0.5)) / (1 - EP.nu(0.5)) * f, 1e-12);
    check('x = 0.5, coherent: distortion against the measured 3.05 % (X-ray) and 3.3 % (channelling), within 15 %', 100 * EP.tetragonal(0.5, f), 3.175, 0.15);
    check('σ·ε⊥ consistency: ε⊥ = 2C₁₂/C₁₁·f', EP.strainPerp(0.5, f), 2 * (63.9 - 7.8) / (165.8 - 18.65) * f, 1e-12); }
  // equilibrium critical thickness
  { const x = 0.3, h = EP.hcEq(x), b = EP.burgers(x), nuv = EP.nu(x), f = EP.misfit(x);
    check('h_c solves h = b(1 − ν/4)/(4π(1+ν)f)·[ln(h/b) + 1] (x = 0.3)', h, b * (1 - nuv / 4) / (4 * Math.PI * (1 + nuv) * f) * (Math.log(h / b) + 1), 1e-9);
    const he = EP.hcEq(0.1, Math.PI / 2, Math.PI / 2), b1 = EP.burgers(0.1);
    check('90° dislocations: Ohring eq. 7-7 with the 1 outside the logarithm, d = b/(8π(1+ν)f)·[ln(d/b) + 1] (x = 0.1)', he, b1 / (8 * Math.PI * (1 + EP.nu(0.1)) * EP.misfit(0.1)) * (Math.log(he / b1) + 1), 1e-9);
    // independent: minimise E = B·h·ε² + (2(f − ε)/b₁)·E_d over ε (Zhmakin, sec. 2), in units of μ
    for (const [xx, hh] of [[0.2, 100], [0.5, 50], [0.3, 20]]) {
      const bb = EP.burgers(xx), nn = EP.nu(xx), ff = EP.misfit(xx), B = 2 * (1 + nn) / (1 - nn), Ed = bb * bb / (4 * Math.PI * (1 - nn)) * (1 - nn / 4) * (Math.log(hh / bb) + 1);
      const E = e => B * hh * e * e + 2 * (ff - e) / (bb / 2) * Ed;
      let best = 0, bestE = Infinity; for (let i = 0; i <= 200000; i++) { const e = ff * i / 200000, v = E(e); if (v < bestE) { bestE = v; best = e; } }
      check(`equilibrium strain minimises the total energy (x = ${xx}, ${hh} nm)`, EP.epsEq(xx, hh), best, 1e-4); }
    truth('below h_c the film keeps the whole misfit; at h_c the two branches meet', EP.epsEq(0.3, 5) === f && Math.abs(EP.epsEq(0.3, h * 1.0001) - f) < 2e-4 * f);
    truth('h_c falls with the germanium fraction; relaxation grows with the thickness', [0.05, 0.1, 0.2, 0.4, 0.6, 0.9].every((v, i, a) => i === 0 || EP.hcEq(v) < EP.hcEq(a[i - 1])) && [20, 50, 100, 400, 1000].every((v, i, a) => i === 0 || EP.relaxEq(0.3, v) > EP.relaxEq(0.3, a[i - 1])));
    check('Ulyanenkova et al.: Matthews–Blakeslee limit "≈ 2.5 nm" for x = 0.6 (within 15 %)', EP.hcEq(0.6), 2.5, 0.15);
    // Politi et al. (Phys. Rep. 324, 2000), eqs. 121 and 123: the energy of one dislocation per length, in units of E·b,
    // changes sign at h_c; β = 60°, glide plane at φ = 54.7° to the surface, ln α = 1 (Matthews)
    for (const xx of [0.1, 0.2, 0.6]) { const bb = EP.burgers(xx), nn = EP.nu(xx), ff = EP.misfit(xx), beta = Math.PI / 3, phi = Math.acos(1 / Math.sqrt(3));
      const U = hh => bb * (1 - nn * Math.cos(beta) ** 2) / (8 * Math.PI * (1 - nn * nn)) * (Math.log(hh / bb) + 1) - ff * hh * Math.sin(beta) * Math.cos(phi) / (1 - nn);
      let lo = 0.5 * EP.hcEq(xx), hi = 2 * EP.hcEq(xx); truth(`Politi et al.: a dislocation costs energy at h_c/2 and gains at 2h_c (x = ${xx})`, U(lo) > 0 && U(hi) < 0);
      for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (U(m) > 0) lo = m; else hi = m; }
      check(`Politi et al. eq. 124 with β = 60°, φ = 54.7°, ln α = 1 (x = ${xx})`, EP.hcEq(xx), lo, 1e-9); }
    // Houghton et al. 1990 (abstract): annealed films, 0 < x < 0.15, x = (0.55/h)·ln(4h/b), h in nm, b = 0.4 nm
    for (const [xx, hh] of [[0.05, 72.4], [0.1, 31.7], [0.15, 19.3]]) {
      check(`Houghton et al.: their curve gives ${hh} nm at x = ${xx}`, 0.55 / hh * Math.log(4 * hh / 0.4), xx, 0.005);
      check(`… this model is within 5 % of it`, EP.hcEq(xx), hh, 0.05); }
    check('page table: this model at x = 0.05, 0.10, 0.15 (nm)', EP.hcEq(0.05), 75.5, 0, 0.05); check('…', EP.hcEq(0.1), 32.5, 0, 0.05); check('…', EP.hcEq(0.15), 19.6, 0, 0.05);
    { const bb = EP.burgers(0.2); check('model header: bracket ln(h/b) + 1 = 4.55 and ln(h/b + 1) = 3.58 at 13.5 nm', Math.log(13.5 / bb) + 1, 4.55, 0, 0.005); check('…', Math.log(13.5 / bb + 1), 3.58, 0, 0.005); }
    for (const hh of [300, 500, 1000]) { const xx = EP.xOfMisfit(EP.lineLength(0.1) * (Math.log(hh / EP.burgers(0.1)) + 1) / hh);
      check(`Ohring p. 318: d_c ≈ b/2f where d_c is a few thousand Å (h_c ≈ ${hh} nm, within 15 %)`, EP.hcEq(xx) * EP.misfit(xx) / (EP.burgers(xx) / 2), 1, 0.15); } }
  // metastable limit
  { const x = 0.3, h = EP.hcMeta(x), b = EP.burgers(x), nuv = EP.nu(x), f = EP.misfit(x);
    check('h_m solves Ohring eq. 7-9 (x = 0.3)', h, (1 - nuv) / (1 + nuv) * b * b / (8 * Math.PI * 1.96 * f * f) * Math.log(h / b), 1e-9);
    check('five [110] spacings of Si₀.₅Ge₀.₅ are Ohring\'s "~19.6 Å" (nm)', 5 * EP.burgers(0.5), 1.96, 0.002);
    truth('the fit lies above the equilibrium limit over the whole slider range', Array.from({ length: 86 }, (_, i) => 0.05 + i * 0.01).every(v => EP.hcMeta(v) > EP.hcEq(v)));
    truth('it has a solution up to the end of the slider (x = 0.9) and none at x = 0.99', isFinite(EP.hcMeta(EP.X_MAX)) && EP.X_MAX === 0.9 && isFinite(EP.hcMeta(0.97)) && Number.isNaN(EP.hcMeta(0.99)));
    check('Bean et al.: coherent to 250 nm at x = 0.2 – the fit is within a factor of 2', EP.hcMeta(0.2) / 250, 1, 0.5);
    check('page: the fit gives 185 nm at x = 0.2', EP.hcMeta(0.2), 185, 0, 1);
    truth('Fiory et al., x = 0.5: 10 nm coherent, 50 nm relaxed – the fit (17 nm) lies between', EP.hcMeta(0.5) > 10 && EP.hcMeta(0.5) < 50 && Math.round(EP.hcMeta(0.5)) === 17);
    truth('Ulyanenkova et al., x = 0.6: 6 nm coherent, 29 nm relaxing – the fit lies between', EP.hcMeta(0.6) > 6 && EP.hcMeta(0.6) < 29);
    truth('no film measured as relaxed lies below the equilibrium limit', [[0.5, 50], [0.6, 29]].every(([xx, hh]) => hh > EP.hcEq(xx))); }
  // the film as the figure shows it
  { const a = EP.film(0.2, 10, false), bF = EP.film(0.2, 100, false), c = EP.film(0.2, 100, true), d = EP.film(0.2, 300, false);
    truth('zones: 10 nm stable, 100 nm metastable, 300 nm relaxed (x = 0.2)', a.zone === 'stable' && a.coherent && bF.zone === 'meta' && bF.coherent && d.zone === 'relaxed' && !d.coherent);
    truth('an anneal changes a metastable film only', !c.coherent && EP.film(0.2, 10, true).coherent && EP.film(0.2, 300, true).R === d.R);
    check('coherent film: in-plane lattice parameter is that of silicon (Å)', bF.aPar, 5.431, 1e-12);
    check('fully relaxed limit: in-plane lattice parameter tends to that of the alloy (Å)', EP.film(0.2, 1e6, true).aPar, EP.lattice(0.2), 1e-4);
    check('spacing = (b/2)/(f − ε) (nm)', c.spacing, c.b / 2 / (c.f - c.eps), 1e-12);
    check('stored energy = M·ε²·h (J/m²)', bF.energy, 172.458e9 * bF.f ** 2 * 100e-9, 1e-5);
    // tour
    check('tour 1: a(0.2) (Å)', a.a, 5.472, 0, 5e-4); check('tour 1: misfit (%)', 100 * a.f, 0.76, 0, 0.005); check('tour 1: a⊥ (Å)', a.aPerp, 5.504, 0, 5e-4);
    check('tour 2 (ask): biaxial modulus 172 GPa', a.M, 172, 0, 0.5); check('tour 2 (ask): stress about 1.3 GPa', -a.sigma, 1.3, 0, 0.01);
    check('tour 2: about four times the −0.31 GPa of a thermal oxide (film-stress lesson)', -a.sigma / 0.31, 4, 0.06);
    { const e1 = EP.film(0.2, 1, false);
      check('tour 3 (ask): the first nanometre stores 0.0099 J/m²', e1.energy, 0.0099, 0, 0.00005); check('tour 3 (ask): 10 nm stores ten times as much, 0.099 J/m²', a.energy, 0.099, 0, 0.0005); check('…', a.energy / e1.energy, 10, 1e-12);
      truth('tour 1 to 4: start and end states lie below the equilibrium limit (nothing about thicker films is shown)', [1, 3, 10].every(hh => EP.film(0.2, hh, false).zone === 'stable')); }
    check('tour 4 (goal): h_c(0.2) = 13.5 nm', a.he, 13.5, 0, 0.05);
    truth('tour 4 (goal): the start (3 nm) is outside, the solution (13.5 nm) inside', Math.abs(3 - a.he) > 0.1 * a.he && Math.abs(13.5 - a.he) <= 0.1 * a.he);
    check('tour 4: b = 0.387 nm', a.b, 0.387, 0, 0.0005); check('tour 4: about 25 unit cells', a.he * 10 / a.a, 25, 0, 0.5);
    check('tour 5 (ask): 100 nm is seven times the limit', 100 / a.he, 7, 0, 0.5);
    truth('tour 5 (ask): the film is coherent as grown (Bean et al.: x = 0.2 coherent at 100 and 250 nm)', bF.coherent && bF.R === 0);
    check('tour 6 (ask): after the anneal 81 % relaxed', 100 * c.R, 81, 0, 0.5); check('tour 6: dislocations every 31.7 nm', c.spacing, 31.7, 0, 0.05); check('tour 6: stress falls to −0.25 GPa', c.sigma, -0.25, 0, 0.005);
    const goal7 = x => { const F = EP.film(x, 30, true); return F.zone === 'stable' && EP.hcEq(x + 0.021) < 30; };
    truth('tour 7 (goal): start x = 0.4 outside; x = 0.10 (solution) and 0.09 inside; 0.08 and 0.11 outside', !goal7(0.4) && goal7(0.1) && goal7(0.09) && !goal7(0.08) && !goal7(0.11));
    check('tour 7: h_c(0.10) (nm)', EP.hcEq(0.1), 32.5, 0, 0.05); }
  // exercises on the page
  { const F = EP.film(0.2, 50, false);
    check('page task 1: ν(0.2)', F.nu, 0.277, 0, 5e-4); check('page task 1: ε⊥ (%)', 100 * EP.strainPerp(0.2, F.f), 0.58, 0, 0.005); check('page task 1: cell 1.3 % taller than wide', 100 * F.tetra, 1.3, 0, 0.05);
    check('page task 2: M (GPa)', F.M, 172.5, 0, 0.05); check('page task 2: σ (GPa)', F.sigma, -1.30, 0, 0.005); check('page task 2: energy (J/m²)', F.energy, 0.49, 0, 0.005);
    const K = EP.lineLength(0.3) / EP.misfit(0.3), b = EP.burgers(0.3); let h = 5; const it = []; for (let i = 0; i < 4; i++) { h = K * (Math.log(h / b) + 1); it.push(h); }
    check('page task 3: f (%)', 100 * EP.misfit(0.3), 1.15, 0, 0.005); check('page task 3: length in front of the bracket, b(1 − ν/4)/(4π(1+ν)f) (nm)', K, 1.96, 0, 0.005);
    truth('page task 3: iteration 6.97, 7.62, 7.79, 7.84', it.map(v => v.toFixed(2)).join() === '6.97,7.62,7.79,7.84'); check('page task 3: h_c (nm)', EP.hcEq(0.3), 7.85, 0, 0.005);
    check('page task 4: x = 0.05, rule b/2f (nm)', EP.burgers(0.05) / 2 / EP.misfit(0.05), 104, 0, 0.5); check('page task 4: x = 0.05, equation (nm)', EP.hcEq(0.05), 75.5, 0, 0.05);
    check('page task 4: x = 0.6, rule (nm)', EP.burgers(0.6) / 2 / EP.misfit(0.6), 8.2, 0, 0.05); check('page task 4: x = 0.6, equation (nm)', EP.hcEq(0.6), 2.85, 0, 0.005);
    check('page task 5: f(0.5) (%)', 100 * EP.misfit(0.5), 1.97, 0, 0.005); check('page task 5: measured relaxation (%)', 125 / (100 * EP.misfit(0.5)), 64, 0, 0.5);
    check('page task 5: spacing (nm)', EP.burgers(0.5) / 2 / 0.0125, 15.7, 0, 0.05); check('page task 5: equilibrium relaxation (%)', 100 * EP.relaxEq(0.5, 50), 86, 0, 0.5); check('page task 5: equilibrium spacing (nm)', EP.film(0.5, 50, true).spacing, 11.5, 0, 0.05);
    check('page, limitations: Fiory 100 nm film 99 % relaxed, model 92 %', 195 / (100 * EP.misfit(0.5)), 99, 0, 0.5); check('… model (%)', 100 * EP.relaxEq(0.5, 100), 92, 0, 0.5);
    truth('figure footer: h/h_c is 0.013 at x = 0.05, 1 nm and 707 at x = 0.9, 1000 nm (the range of the bar: 0.01 to 1000)', (1 / EP.hcEq(0.05)).toFixed(3) === '0.013' && Math.round(1000 / EP.hcEq(0.9)) === 707);
    check('page, limitations: Ulyanenkova 29 nm film (3 % relaxed), model 83 %', 100 * EP.film(0.6, 29, false).R, 83, 0, 0.5); check('… beyond the metastable limit of 10 nm', EP.hcMeta(0.6), 10, 0, 0.5);
    check('page task 6: h_m(0.3) (nm)', EP.hcMeta(0.3), 68, 0, 0.5);
    check('page table: b of Si (nm)', EP.burgers(0), 0.384, 0, 5e-4); check('page table: M of Si (GPa)', EP.biaxial(0), 180, 0, 0.5); check('page table: misfit of Ge (%)', 100 * EP.misfit(1), 4.18, 0, 0.005); }

}

// ------------------------------------------------------------------ X-ray diffraction
section('X-ray diffraction (Bragg equation and structure factor: Birkholz 2006 ch. 1; Scherrer formula, powder intensities and scattering factors: Cullity 1956; line positions: NIST SRM 640f certificate)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const XR = W('xrd'), XT = W('crystal'), EP = W('epitaxy'), RAD = Math.PI / 180, CU = XR.ANODES.cu.lam;
  const r2 = x => Math.round(x * 100) / 100;
  // constants as the sources give them
  check('Cu Kα₁ wavelength of the NIST table (Å)', CU, 1.5405929, 0, 1e-12);
  check('Co Kα₁ (Birkholz, Table i2.1; Å)', XR.ANODES.co.lam, 1.789, 0, 1e-12); check('Cr Kα₁ (Å)', XR.ANODES.cr.lam, 2.28975, 0, 1e-12);
  check('silicon: the lattice parameter of the crystal lesson (Å)', XR.A_SI, XT.A_SI, 0, 0);
  check('lattice parameter of the NIST powder (Å)', XR.A_SRM, 5.431144, 0, 1e-12); check('aluminium (Birkholz p. 13; Å)', XR.A_AL, 4.049, 0, 1e-12);
  check('scattering factor at sin θ/λ = 0 is the atomic number: Si', XR.formFactor('si', 0), 14, 0, 0); check('… Al', XR.formFactor('al', 0), 13, 0, 0);
  check('scattering factor of Si at 0.5 Å⁻¹ (Cullity, Appendix 8)', XR.formFactor('si', 0.5), 6.1, 0, 1e-12);
  check('… linear between two columns (0.15 Å⁻¹)', XR.formFactor('si', 0.15), (11.35 + 9.4) / 2, 1e-12);
  truth('scattering factors fall with sin θ/λ', ['si', 'al'].every(e => XR.F_TAB[e].every((f, i, a) => i === 0 || f < a[i - 1])));

  // Bragg's law
  check('Si 111 with Cu Kα₁: 2θ (°)', XR.twoTheta(XT.A_SI / Math.sqrt(3), CU), 28.442, 0, 0.001);
  check('spacingAt inverts twoTheta (Å)', XR.spacingAt(XR.twoTheta(1.9202, CU), CU), 1.9202, 1e-12);
  truth('no reflection for λ > 2d', Number.isNaN(XR.twoTheta(1, 2.1)));
  check('detour 2d·sin θ at the Bragg angle is one wavelength', XR.pathDiff(1.9202, CU, XR.twoTheta(1.9202, CU)), 1, 1e-12);
  { // the table of the certificate
    const pow = XR.reflections('diamond', XR.A_SRM, CU, 'si').filter(r => !r.cancelled), cod = XR.reflections('diamond', XR.A_SI, CU, 'si').filter(r => !r.cancelled);
    truth('silicon powder, Cu Kα₁, 20–140°: the eleven lines of the NIST table and no other', pow.length === 11 && pow.every((r, i) => r.label.split('/')[0] === XR.SRM_TABLE[i][0]));
    check('largest deviation from the NIST table with the powder\'s lattice parameter (°)', Math.max(...pow.map((r, i) => Math.abs(r.tt - XR.SRM_TABLE[i][1]))), 0, 0, 0.001);
    check('… with the CODATA lattice parameter of the page (°)', Math.max(...cod.map((r, i) => Math.abs(r.tt - XR.SRM_TABLE[i][1]))), 0, 0, 0.007);
    truth('the larger lattice of the powder puts every line at a smaller angle', pow.every((r, i) => r.tt < cod[i].tt));
  }
  // which reflections exist
  check('|F|/f of silicon: 220 (all 8 atoms in step)', XR.structure([2, 2, 0], 'diamond'), 8, 1e-12);
  check('… 111 (4√2)', XR.structure([1, 1, 1], 'diamond'), 4 * Math.SQRT2, 1e-12);
  truth('… 200, 222, 420 are missing (Cullity p. 121)', [[2, 0, 0], [2, 2, 2], [4, 2, 0]].every(q => XR.structure(q, 'diamond') === 0));
  truth('face-centred cubic: 4 for unmixed, 0 for mixed indices (Birkholz eq. 1.24)', XR.structure([1, 1, 1], 'fcc') === 4 && XR.structure([2, 0, 0], 'fcc') === 4 && XR.structure([1, 0, 0], 'fcc') === 0 && XR.structure([2, 1, 0], 'fcc') === 0);
  truth('the closed form |1 + e^{iπ(h+k+l)/2}|·4 equals the sum over the eight atoms', [[1, 1, 1], [2, 2, 0], [3, 1, 1], [4, 0, 0], [3, 3, 1], [2, 0, 0], [4, 2, 2], [5, 3, 1], [6, 2, 0]].every(q => { const a = Math.PI * (q[0] + q[1] + q[2]) / 2; return Math.abs(4 * Math.hypot(1 + Math.cos(a), Math.sin(a)) - XR.structure(q, 'diamond')) < 1e-9; }));
  truth('planes of the second atom: half-way for 200, on the same planes for 220, at ¾ for 111', XR.basisShift([2, 0, 0]) === 0.5 && XR.basisShift([2, 2, 0]) === 0 && XR.basisShift([1, 1, 1]) === 0.75);
  truth('multiplicity: 8 for 111, 6 for 200 (Birkholz p. 24), 12 for 220, 24 for 311, 48 for 531', XR.multiplicity([1, 1, 1]) === 8 && XR.multiplicity([2, 0, 0]) === 6 && XR.multiplicity([2, 2, 0]) === 12 && XR.multiplicity([3, 1, 1]) === 24 && XR.multiplicity([5, 3, 1]) === 48);
  truth('h² + k² + l² = 27 has two families, 511 and 333', XR.families(27).map(q => q.join('')).join() === '511,333');
  { const si = XR.reflections('diamond', XT.A_SI, CU, 'si');
    truth('cancelled in silicon below 140°: 200, 222, 420, 600/442', si.filter(r => r.cancelled).map(r => r.label).join() === '200,222,420,600/442');
    truth('every line has unmixed indices', si.every(r => r.fams.every(XR.unmixed)));
    const al = XR.reflections('fcc', XR.A_AL, CU, 'al');
    truth('aluminium film: eight reflections between 25° and 125°, 111 … 420 (Birkholz p. 13, Fig. 1.10)', al.filter(r => r.tt > 25 && r.tt < 125).map(r => r.label).join() === '111,200,220,311,222,400,331,420');
    truth('aluminium has no cancelled line', al.every(r => !r.cancelled));
    // intensities: Cullity eq. 4-12, worked by hand for Si 220 against 111
    check('Lorentz-polarization factor at θ = 45°', XR.lorentzPol(45), 1 / (0.5 * Math.SQRT1_2), 1e-12);
    const I = (m, F2, th, a) => { const f = XR.formFactor('si', Math.sin(th * RAD) / CU); return m * F2 * f * f * (1 + Math.cos(2 * th * RAD) ** 2) / (Math.sin(th * RAD) ** 2 * Math.cos(th * RAD)); };
    const r111 = si.find(r => r.label === '111'), r220 = si.find(r => r.label === '220');
    check('relative intensity of Si 220 against 111 (eq. 4-12 by hand)', r220.rel, I(12, 64, r220.th) / I(8, 32, r111.th), 1e-12);
    check('… about 0.71', r220.rel, 0.71, 0, 0.005);
    truth('111 is the strongest line of silicon and of aluminium', r111.rel === 1 && al[0].rel === 1);
    check('multiplicity of 511 + 333', si.find(r => r.N === 27).m, 32, 0, 0);
  }
  // line width
  check('Scherrer: Cullity\'s example, 500 Å at θ = 49°, λ = 1.5 Å gives about 4 × 10⁻³ rad', XR.scherrer(50, 1.5, 49) * RAD, 4e-3, 0.05);
  check('… "0.2°"', XR.scherrer(50, 1.5, 49), 0.2, 0, 0.05);
  check('… a crystal of 1 mm: about 2 × 10⁻⁷ rad', XR.scherrer(1e6, 1.5, 49) * RAD, 2e-7, 0.05);
  check('size width grows as 1/cos θ', XR.scherrer(100, CU, 60) / XR.scherrer(100, CU, 0), 2, 1e-9);
  check('sizeFromWidth inverts scherrer (nm)', XR.sizeFromWidth(XR.scherrer(37, CU, 20), CU, 20), 37, 1e-12);
  check('the NIST powder (0.4 µm domains): size width of 111 (°)', XR.scherrer(XR.SRM_DOMAIN, CU, 14.221), 0.0205, 0, 0.0005);
  check('Lorentzian: half the height at half the width from the centre', XR.lorentz(10.25, 10, 0.5), 0.5, 1e-12);

  // samples
  const S0 = { sample: 'powder', anode: 'cu', tt: 28.44, L: 400, wi: 0.05, marks: false, x: 0.2, R: 0, hf: 100 };
  const st = o => XR.state({ ...S0, ...o }), lines = s => s.all.filter(r => r.present).map(r => r.name).join();
  truth('(100) wafer shows 400 only', lines(st({ sample: 'w100' })) === '400');
  truth('(110) wafer shows 220 and 440', lines(st({ sample: 'w110' })) === '220,440');
  truth('(111) wafer shows 111 and 333', lines(st({ sample: 'w111' })) === '111,333');
  truth('… and for 333 the planes of the second atom are drawn a quarter spacing below (511 of the powder: three quarters)', st({ sample: 'w111', tt: 94.95 }).sel.shift === 0.25 && st({ tt: 94.95 }).sel.shift === 0.75);
  truth('with a chromium tube the (111) wafer keeps 111 only, the powder five lines', lines(st({ sample: 'w111', anode: 'cr' })) === '111' && st({ anode: 'cr' }).all.filter(r => r.present).length === 5);
  truth('every wafer has a line with every tube', ['w100', 'w110', 'w111', 'sige'].every(s => ['cu', 'co', 'cr'].every(a => st({ sample: s, anode: a }).all.some(r => r.present))));
  check('exercise 4: Si 400 with Cr Kα₁ (°)', st({ sample: 'w100', anode: 'cr' }).all.find(r => r.present).tt, 114.96, 0, 0.005);
  check('{220} planes are tilted 45° to a (100) surface', XR.minTilt([2, 2, 0], [1, 0, 0]), 45, 1e-9);
  check('{111} planes: 54.74° to (100)', XR.minTilt([1, 1, 1], [1, 0, 0]), Math.atan(Math.SQRT2) / RAD, 1e-9);
  { const s = st({ sample: 'w100', tt: 47.3 });
    truth('(100) wafer at the 220 angle: no line, and the remark names the tilted planes', s.kind === 'off' && s.remark && s.remark.label === '220' && Math.abs(s.remark.tilt - 45) < 1e-6); }
  truth('line heights of a wafer are all 1 (not modelled), those of the powder are the relative intensities', st({ sample: 'w111' }).all.filter(r => r.present).every(r => r.height === 1) && st({}).all.filter(r => r.present).every(r => r.height === r.rel));
  truth('marks add the cancelled lines to the detector\'s choice, in silicon only', st({ marks: true }).cands.length === 15 && st({}).cands.length === 11 && st({ sample: 'al', marks: true }).cands.every(r => !r.cancelled));
  // nearest reflection: kept until another one is clearly nearer
  { const s = st({}), L = s.cands;
    truth('nearest line: plain choice without a previous one', XR.nearest(L, 37, null).label === '111' && XR.nearest(L, 39, null).label === '220');
    truth('… the previous choice holds 0.6° beyond the midpoint, not further', XR.nearest(L, 38.4, 3).label === '111' && XR.nearest(L, 38.6, 3).label === '220' && XR.nearest(L, 37.4, 8).label === '220' && XR.nearest(L, 37.2, 8).label === '111');
    truth('… a detector on a line always has that line', L.every(r => L.every(q => XR.nearest(L, r.tt, q.N) === r))); }
  // enlarged plot: room for broad lines, never past the end of the scan
  truth('enlarged window: 26–30° around Si 111, 4° wide for every line of the default samples', st({}).win.join() === '26,30' && ['powder', 'al', 'w100', 'w110', 'w111'].every(sm => ['cu', 'co', 'cr'].every(an => { const s = st({ sample: sm, anode: an }); return s.all.filter(r => r.present).every(r => { const w = st({ sample: sm, anode: an, tt: r.tt }).win; return w[1] - w[0] === 4 || w[1] === XR.TT_MAX; }); })));
  truth('… no window passes the ends of the scan, and each holds 1.5 widths of its line below the centre (above it too, unless the scan ends first)', ['powder', 'al'].every(sm => ['cu', 'co', 'cr'].every(an => [10, 30, 400].every(L => [0.02, 0.3].every(wi => { const o = { sample: sm, anode: an, L, wi }; return st(o).all.filter(r => r.present).every(r => { const z = st({ ...o, tt: r.tt }), q = z.sel;
    return q === z.all.find(a => a.N === r.N) && z.win[0] >= XR.TT_MIN && z.win[1] <= XR.TT_MAX && z.win[0] <= q.tt - 1.5 * q.fwhm + 1e-9 && (z.win[1] >= q.tt + 1.5 * q.fwhm - 1e-9 || z.win[1] === XR.TT_MAX); }); })))));
  { const z = st({ sample: 'al', anode: 'cr', L: 10, wi: 0.3, tt: 140 });
    truth('Al 311 with Cr Kα₁ and 10 nm grains: line at 139.37°, 3.7° wide, window 133–140°', z.sel.name === '311' && z.sel.tt.toFixed(2) === '139.37' && z.sel.fwhm.toFixed(1) === '3.7' && z.win.join() === '133,140' && z.kind === 'peak'); }
  { const z = st({ sample: 'al', anode: 'cr', L: 10, wi: 0.02, tt: 137.5 });
    truth('… 1.9° beside that line the detector is off the line but on its flank (0.46 of the height); far from every line it is not', z.kind === 'off' && z.flank && Math.abs(z.signal - 0.46) < 0.005 && !st({ tt: 38 }).flank && !st({ tt: 28.44 }).flank && st({ tt: 28.44 + 0.06 }).flank && !st({ tt: 28.44 + 0.2 }).flank); }
  // line shape
  { const s = st({ tt: 28.442 }), sel = s.sel;
    check('enlarged line: 1 at its centre', XR.profile(s, sel.tt).sum, 1, 0.001); check('… one half at half the width', XR.profile(s, sel.tt + sel.fwhm / 2).sum, 0.5, 0.002);
    check('width = instrument + size (°)', sel.fwhm, 0.05 + XR.scherrer(400, CU, sel.th), 1e-12);
    truth('a wafer line has the instrument width', st({ sample: 'w100', tt: 69.13 }).sel.fwhm === 0.05);
    truth('smaller grains: broader line', st({ L: 20 }).sel.fwhm > st({ L: 200 }).sel.fwhm);
    truth('at 32.96° with the marks: cancelled, detour one wavelength, no intensity', (q => q.kind === 'cancelled' && Math.abs(q.pd - 1) < 1e-3 && q.sel.shift === 0.5 && XR.profile(q, q.tt).sum < 1e-3)(st({ tt: 32.96, marks: true }))); }

  // strained layer
  { const a = XR.layer(0.2, 0, CU), b = XR.layer(0.2, 1, CU), f = EP.film(0.2, 10, false);
    check('x = 0: the layer line is the silicon line', XR.layer(0, 0, CU).dtt, 0, 0, 1e-12);
    check('coherent layer: a⊥ of the epitaxy model, scaled to the CODATA lattice parameter (Å)', a.aPerp, f.aPerp * XT.A_SI / EP.A0, 1e-12);
    check('… in-plane lattice parameter is that of silicon (Å)', a.aPar, XT.A_SI, 1e-12);
    check('… tetragonal distortion (a⊥ − a∥)/a = (1 + ν)/(1 − ν)·f (Fiory eq. 2)', (a.aPerp - a.aPar) / a.aRel, EP.tetragonal(0.2, a.f), 0.01);
    check('exercise 5: coherent Si₀.₈Ge₀.₂, a⊥ (Å)', a.aPerp, 5.504, 0, 0.0005); check('… 400 line (°)', a.tt, 68.09, 0, 0.005); check('… distance from the Si line (°)', a.dtt, -1.04, 0, 0.005);
    check('… relaxed: a⊥ = a(x) (Å)', b.aPerp, a.aRel, 1e-12); check('… distance (°)', b.dtt, -0.59, 0, 0.005);
    check('… small-shift formula −2·tan θ·Δd/d (°)', -2 * Math.tan(a.ttSi / 2 * RAD) * a.strain / RAD, -1.06, 0, 0.005);
    truth('more germanium: line further below silicon; relaxation: back towards it', XR.layer(0.3, 0, CU).tt < a.tt && a.tt < b.tt && b.tt < a.ttSi && XR.layer(0.2, 0.5, CU).tt > a.tt && XR.layer(0.2, 0.5, CU).tt < b.tt);
    check('xFromSplit inverts the distance', XR.layer(XR.xFromSplit(-1, CU), 0, CU).dtt, -1, 1e-9);
    truth('the enlarged window holds both lines up to x = 0.5 with every tube, layer thickness and instrument width, 1.5 line widths inside its edge', ['cu', 'co', 'cr'].every(an => [10, 100, 1000].every(hf => [0.02, 0.05, 0.3].every(wi => { const o = { sample: 'sige', anode: an, x: 0.5, hf, wi }, s = st({ ...o, tt: 60 }), q = XR.nearest(s.cands, s.lay.tt, null), z = st({ ...o, tt: s.lay.tt });
      return q.N === 16 && z.kind === 'layer' && z.win[0] <= z.lay.tt - 1.5 * z.lay.fwhm + 1e-9 && z.win[1] >= z.sel.tt + 1.5 * z.sel.fwhm; }))));
    truth('… and it does not depend on x or R (the axis rests while the line moves)', [[0, 0], [0.05, 0], [0.2, 0.5], [0.5, 1]].every(([x, R]) => st({ sample: 'sige', x, R, tt: 69.13 }).win.join() === st({ sample: 'sige', tt: 69.13 }).win.join()));
    truth('a 10 nm layer with x = 0.5: line at 66.48°, 1.0° wide, window 64–71°', (z => z.lay.tt.toFixed(2) === '66.48' && z.lay.fwhm.toFixed(1) === '1.0' && z.win.join() === '64,71')(st({ sample: 'sige', x: 0.5, hf: 10, tt: 66.5 })));
    truth('tour 6: while the layer line is hidden the window is that of the bare wafer (67–71°), the detector sees no layer and the profile has none', (h => h.win.join() === '67,71' && h.win.join() === st({ sample: 'w100', tt: 69.13 }).win.join() && st({ sample: 'sige', tt: 68.09, hideLayer: true }).kind === 'off' && st({ sample: 'sige', tt: 68.09, hideLayer: true }).signal < 0.01 && XR.profile(h, 68.09).lay === 0)(st({ sample: 'sige', tt: 69.13, hideLayer: true })));
    truth('… after the answer 66–71°, and on the layer line the planes drawn are the layer\'s: d = a⊥/4 = 1.3760 Å, detour 1.000 λ (with the d of silicon it would be 0.987 λ)', (z => z.win.join() === '66,71' && z.kind === 'layer' && z.dNow === z.lay.d && z.dNow.toFixed(4) === '1.3760' && Math.abs(z.pd - 1) < 5e-4 && XR.pathDiff(z.sel.d, CU, z.tt).toFixed(3) === '0.987')(st({ sample: 'sige', tt: 68.09 })));
    truth('x = 0: no misfit, the epitaxy lesson gives no thickness limit, the two lines coincide and the detector counts as on the substrate line', (z => z.kind === 'peak' && z.lay.zone === 'stable' && !isFinite(z.lay.he) && !isFinite(z.lay.hm) && Math.abs(z.lay.dtt) < 1e-12)(st({ sample: 'sige', x: 0, tt: 69.13 })));
    truth('layer line: instrument width plus the size width of the layer thickness', Math.abs(st({ sample: 'sige' }).lay.fwhm - 0.05 - XR.scherrer(100, CU, a.th)) < 1e-12);
    truth('readout: 100 nm of Si₀.₈Ge₀.₂ lies between the two limits of the epitaxy lesson', st({ sample: 'sige' }).lay.zone === 'meta'); }

  // assumption (3): absorption factor of a 500 nm Al film, Birkholz eq. 1.32 with μ = 1.31 × 10⁶ m⁻¹
  { const A = tt => 1 - Math.exp(-2 * 1.31e6 * 500e-9 / Math.sin(tt / 2 * RAD));
    check('absorption factor at the Al 111 line', A(38.48), 0.98, 0, 0.005); check('… at the 420 line', A(116.6), 0.79, 0, 0.005); }

  // "Model & limitations": how far the drawn heights are from a measured pattern (NBS Monograph 25, sec. 13, 1976, p. 35: peak heights)
  { const NBS = [100, 55, 30, 6, 11, 12, 6, 3, 7, 8, 3], si = XR.reflections('diamond', XT.A_SI, CU, 'si').filter(r => !r.cancelled), mod = si.map(r => Math.round(100 * r.rel));
    truth('silicon, Cu Kα₁: drawn heights 100, 71, 42, 11, 17, 24, 14, 9, 19, 20, 12', mod.join() === '100,71,42,11,17,24,14,9,19,20,12');
    truth('… the three strongest lines in the order of the measured pattern (111, 220, 311)', [si.map(r => r.rel), NBS].every(L => L[0] > L[1] && L[1] > L[2] && L.slice(3).every(v => v < L[2])));
    check('… 220 drawn 1.3 times the measured peak height', si[1].rel * 100 / NBS[1], 1.3, 0, 0.05);
    truth('… the lines above 85°: two to four times', si.every((r, i) => r.tt < 85 || (100 * r.rel / NBS[i] >= 1.95 && 100 * r.rel / NBS[i] <= 4.05)) && si.filter(r => r.tt > 85).length === 6);
    // polarisation factor behind a Ge (111) incident-beam monochromator, 2θ_m = 27.3° (Cline et al. 2015, eq. 5)
    const K = Math.cos(27.3 * RAD) ** 2, gain = tt => (1 + K * Math.cos(tt * RAD) ** 2) / (1 + K) / ((1 + Math.cos(tt * RAD) ** 2) / 2), g = si.map(r => gain(r.tt) / gain(si[0].tt) - 1);
    check('… polarisation with that monochromator: largest gain against 111 (%)', 100 * Math.max(...g), 10, 0, 0.5); truth('… at the 422 line', si[g.indexOf(Math.max(...g))].label === '422'); }
  // Kα₁ wavelengths of Co and Cr against the NIST X-ray transition energies database (1.788 9960 Å, 2.289 7260 Å)
  { const shift = (an, lamN) => Math.max(...['diamond', 'fcc'].map(lat => { const a = lat === 'fcc' ? XR.A_AL : XT.A_SI; return Math.max(...XR.reflections(lat, a, XR.ANODES[an].lam, 'si').map(r => Math.abs(r.tt - XR.twoTheta(r.d, lamN)))); }));
    check('Co Kα₁ of the page against the NIST database: largest line shift (°)', shift('co', 1.788996), 0, 0, 0.001); check('… Cr Kα₁ (°)', shift('cr', 2.289726), 0, 0, 0.004);
    check('the NIST powder is 2.3 parts in 100 000 larger than the CODATA crystal', (XR.A_SRM - XT.A_SI) / XT.A_SI * 1e5, 2.3, 0, 0.05); }
  // assumption (6): in-plane strain referred to silicon instead of to the alloy
  { const exact = x => { const a = EP.lattice(x) * XT.A_SI / EP.A0, eps = (a - XT.A_SI) / a; return XR.twoTheta(a * (1 + EP.strainPerp(x, eps)) / 4, CU); };
    check('coherent layer, strain referred to the alloy: line 0.003° higher at x = 0.2', exact(0.2) - XR.layer(0.2, 0, CU).tt, 0.003, 0, 0.001); check('… 0.02° at x = 0.5', exact(0.5) - XR.layer(0.5, 0, CU).tt, 0.02, 0, 0.003); }

  // numbers of the tour (widgets/xrd/widget.js computes them the same way)
  { const si = XR.reflections('diamond', XT.A_SI, CU, 'si'), by = l => si.find(r => r.label === l), al = XR.reflections('fcc', XR.A_AL, CU, 'al');
    const T111 = r2(by('111').tt), T200 = r2(by('200').tt), T220 = r2(by('220').tt), T400 = r2(by('400').tt), TAL = r2(al[0].tt), TLAY = r2(XR.layer(0.2, 0, CU).tt);
    truth('tour: detector angles 28.44°, 32.96°, 47.30°, 69.13° (Si), 38.48° (Al 111), 68.09° (layer)', T111 === 28.44 && T200 === 32.96 && T220 === 47.3 && T400 === 69.13 && TAL === 38.48 && TLAY === 68.09);
    check('tour 1, 2: d of (111) and (220) (Å)', by('111').d, 3.136, 0, 0.0005); check('…', by('220').d, 1.920, 0, 0.0005); check('tour 3: d of (200) (Å)', by('200').d, 2.716, 0, 0.0005);
    truth('tour 1: on the 111 line', (s => s.kind === 'peak' && s.sel.label === '111')(st({ tt: T111 })));
    truth('tour 2: closer planes, larger angle: on 220', (s => s.kind === 'peak' && s.sel.label === '220' && s.sel.d < by('111').d && s.sel.tt > T111)(st({ tt: T220 })));
    truth('tour 3: at 32.96° nothing without the marks, "cancelled" with them', st({ tt: T200 }).kind === 'off' && st({ tt: T200, marks: true }).kind === 'cancelled');
    truth('tour 4: the powder has 11 lines, the (100) wafer one, and the detector stands on it', st({ tt: T220 }).all.filter(r => r.present).length === 11 && (s => s.kind === 'peak' && s.sel.name === '400' && lines(s) === '400')(st({ sample: 'w100', tt: T400 })));
    const g5 = s => !!s.S.wafer && !s.S.layer && s.kind === 'peak';
    truth('tour 5: at 47.30° the (100) and the (111) wafer give nothing, the (110) wafer its 220 line', !g5(st({ sample: 'w100', tt: T220 })) && !g5(st({ sample: 'w111', tt: T220 })) && g5(st({ sample: 'w110', tt: T220 })));
    truth('tour 6: detector on the silicon line, then on the layer line, which lies below', st({ sample: 'sige', tt: T400 }).kind === 'peak' && st({ sample: 'sige', tt: TLAY }).kind === 'layer' && TLAY < T400);
    check('tour 6: misfit of Si₀.₈Ge₀.₂ (%)', 100 * XR.layer(0.2, 0, CU).f, 0.76, 0, 0.005);
    const XS = Math.round(XR.xFromSplit(-1, CU) / 0.005) * 0.005;
    check('tour 7: "Show me" sets x', XS, 0.19, 0, 1e-9);
    truth('tour 7: 1.00° ± 0.03° is reached at x = 0.19 and 0.195, not at the start (0.05) nor at 0.185 or 0.2', [0.19, 0.195].every(x => Math.abs(XR.layer(x, 0, CU).dtt + 1) <= 0.03) && [0.05, 0.185, 0.2].every(x => Math.abs(XR.layer(x, 0, CU).dtt + 1) > 0.03));
    const LS = XR.sizeFromWidth(0.5 - XR.WI_DEFAULT, CU, al[0].th);
    check('tour 8, exercise 6: 0.50° wide with 0.05° of the instrument: 18.7 nm', LS, 18.7, 0, 0.05);
    truth('tour 8: the line is 0.50° ± 0.03° wide at that size, not at the start (400 nm)', Math.abs(st({ sample: 'al', tt: TAL, L: LS }).sel.fwhm - 0.5) <= 0.03 && Math.abs(st({ sample: 'al', tt: TAL }).sel.fwhm - 0.5) > 0.03 && st({ sample: 'al', tt: TAL }).sel.N === 3);
    check('tour 8: a 400 nm grain adds 0.021° at Al 111', st({ sample: 'al', tt: TAL }).sel.size, 0.021, 0, 0.0005);
    check('tour 8, task: with 400 nm grains the line is 0.071° wide', st({ sample: 'al', tt: TAL }).sel.fwhm, 0.071, 0, 0.0005);
  }
  // exercises
  check('exercise 1: a from the line at 47.30° indexed as 220 (Å)', XR.spacingAt(47.30, CU) * Math.sqrt(8), 5.431, 0, 0.0005);
  { const al = XR.reflections('fcc', XR.A_AL, CU, 'al'), s2 = al.slice(0, 3).map(r => Math.sin(r.th * RAD) ** 2);
    truth('exercise 2: lines at 38.48°, 44.73°, 65.11° with sin²θ = 0.1086, 0.1448, 0.2895 (3 : 4 : 8)', al.slice(0, 3).map(r => r.tt.toFixed(2)).join() === '38.48,44.73,65.11' && s2.map(x => x.toFixed(4)).join() === '0.1086,0.1448,0.2895' && Math.abs(s2[1] / s2[0] - 4 / 3) < 1e-9 && Math.abs(s2[2] / s2[0] - 8 / 3) < 1e-9); }
  truth('exercise 4: 220 at 47.30°, 440 at 106.71°, 333 at 94.95°', (L => L.find(r => r.N === 8).tt.toFixed(2) === '47.30' && L.find(r => r.N === 32).tt.toFixed(2) === '106.71' && L.find(r => r.N === 27).tt.toFixed(2) === '94.95')(XR.reflections('diamond', XT.A_SI, CU, 'si')));
  check('exercise 7: smallest spacing below 140° with Cu (Å)', XR.spacingAt(140, CU), 0.820, 0, 0.0005); check('… with Cr (Å)', XR.spacingAt(140, XR.ANODES.cr.lam), 1.218, 0, 0.0005);
  truth('… h² + k² + l² up to 43 and 19', Math.floor((XT.A_SI / XR.spacingAt(140, CU)) ** 2) === 43 && Math.floor((XT.A_SI / XR.spacingAt(140, XR.ANODES.cr.lam)) ** 2) === 19);
}

// ------------------------------------------------------------------ stylus profilometry
section('Stylus profilometry (rigid tip on a rigid sample: Villarrubia 1997, eqs. 1–5; styli: ISO 3274:1996, Vorburger & Raja 1990, Bruker AN526 and DektakXT brochure)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const PF = W('profilometer'), RAD = Math.PI / 180;
  // constants as the sources give them
  truth('standard styli: radii 2, 5, 10 µm and included angles 60°, 90° (Vorburger & Raja, p. 53)', PF.R_STANDARD.join() === '2,5,10' && PF.CONE_ANGLES.join() === '60,90');
  truth('step-profiler tips: 45° cone, radii 25, 12.5, 5, 2.5, 0.7, 0.2 µm; needle 50 nm, 30°, 1 µm high (AN526, pp. 1–3)', PF.CONE_PROFILER === 45 && PF.R_PROFILER.join() === '25,12.5,5,2.5,0.7,0.2' && PF.NEEDLE.r === 0.05 && PF.NEEDLE.cone === 30 && PF.NEEDLE.height === 1);
  truth('the styli offered are exactly those: 6 with 45°, the needle, 3 × 2 of the standard; no other radius or angle', PF.STYLI.length === 13 && new Set(PF.STYLI.map(t => t.id)).size === 13
    && PF.STYLI.every(t => (t.family === 'profiler' && t.cone === 45 && PF.R_PROFILER.includes(t.r) && t.height === Infinity) || (t.family === 'needle' && t.r === 0.05 && t.cone === 30 && t.height === 1) || (t.family === 'roughness' && PF.CONE_ANGLES.includes(t.cone) && PF.R_STANDARD.includes(t.r) && t.height === Infinity))
    && PF.STYLI.filter(t => t.family === 'profiler').length === 6 && PF.STYLI.filter(t => t.family === 'roughness').length === 6);
  truth('… all within the radius options of the brochure, and its reference stylus is one of them', PF.STYLI.every(t => t.r >= PF.R_RANGE[0] && t.r <= PF.R_RANGE[1]) && PF.STYLI.some(t => t.r === PF.R_REFERENCE && t.cone === 45));
  check('a bare 45° cone reaches h/w = 1/(2·tan 22.5°): the "1.2:1" of AN526, p. 2', PF.aspectLimit(45), 1.2, 0, 0.01);
  truth('… and no 45° tip with a radius reaches a trench of that ratio (6 µm × 5 µm), but each of 2.5 µm and below reaches 1:1 at 20 µm × 20 µm', PF.R_PROFILER.every(r => !PF.measure(PF.sample('trench', 5, 6, 90), PF.tip(r, 45)).reached) && [2.5, 0.7, 0.2].every(r => PF.measure(PF.sample('trench', 20, 20, 90), PF.tip(r, 45)).reached));
  truth('profiler brochure: radius options 50 nm to 25 µm, reference stylus 12.5 µm, load 1 to 15 mg', PF.R_RANGE.join() === '0.05,25' && PF.R_REFERENCE === 12.5 && PF.FORCE_MG.join() === '1,15');
  truth('… repeatability 4 Å, vertical resolution 1 Å, range 1 mm, scan 55 mm', PF.STEP_REPEAT_NM === 0.4 && PF.VERT_RESOLUTION_NM === 0.1 && PF.VERT_RANGE_UM === 1000 && PF.SCAN_LENGTH_MM === 55);
  check('{111} wall on (100): the angle of the etching lesson (°)', PF.WALL_111, W('etching').ANGLE / RAD, 1e-12);
  check('… cos θ = 1/√3', Math.cos(PF.WALL_111 * RAD), 1 / Math.sqrt(3), 1e-12);
  // the tip: a sphere that passes into a cone without a step and without a kink
  for (const [r, cone] of [[12.5, 45], [0.2, 45], [0.05, 30], [2, 60], [10, 90]]) {
    const T = PF.tip(r, cone), a = cone / 2 * RAD, e = 1e-6 * r;
    check(`tip r = ${r}, ${cone}°: no step where sphere and cone meet`, PF.tipZ(T, T.ut + 1e-12), PF.tipZ(T, T.ut - 1e-12), 1e-9);
    check('… slope of the sphere there = slope of the cone = cot a', (PF.tipZ(T, T.ut) - PF.tipZ(T, T.ut - e)) / e, 1 / Math.tan(a), 1e-4);
    check('… slope of the cone', (PF.tipZ(T, 3 * T.ut + e) - PF.tipZ(T, 3 * T.ut)) / e, 1 / Math.tan(a), 1e-6);
    check('… the sphere ends at the height r·(1 − sin a)', PF.tipZ(T, T.ut), r * (1 - Math.sin(a)), 1e-12);
    for (const z of [0.01 * r, 0.3 * r, 2 * r, 20 * r]) check(`… half-width is the inverse of the tip profile (z = ${z})`, PF.tipZ(T, PF.tipHalf(T, z)), z, 1e-9);
    check('… steepest slope it follows = 90° − a', PF.maxSlope(T), 90 - cone / 2, 1e-12);
  }
  { const T = PF.tip(12.5, 45);
    check('sphere 12.5 µm: 3-4-5 triangle, t(10) = 5 µm', PF.tipZ(T, 10), 5, 1e-12);
    check('sag over a 5 µm chord: 12.5 − √(12.5² − 2.5²) (µm)', PF.tipZ(T, 2.5), 12.5 - Math.sqrt(150), 1e-12);
    check('thin step, h ≪ r: edge √(h(2r − h)) ≈ √(2rh)', PF.tipHalf(T, 0.01), Math.sqrt(2 * 12.5 * 0.01), 3e-4); }
  // the imaging equation, evaluated exactly, against a brute-force maximum over a fine grid (independent of the model's shortcut)
  { let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let worst = 0, over = 0, below = 0, cases = 0;
    for (let c = 0; c < 60; c++) {
      const kind = R() < 0.5 ? 'trench' : 'line', w = 1 + 40 * R(), h = 0.05 + 10 * R(), wall = R() < 0.5 ? 90 : PF.WALL_111;
      const S = PF.sample(kind, w, h, wall), st = PF.STYLI[Math.floor(13 * R()) % 13], T = c % 4 ? PF.tip(st.r, st.cone) : PF.tip(0.05 * 500 ** R(), [30, 45, 60, 90][Math.floor(4 * R()) % 4]), L = 1.5 * w + h + 2;
      for (let j = 0; j < 12; j++) {
        const x = (2 * R() - 1) * L, N = 40000;
        let best = -Infinity;
        for (let i = 0; i <= N; i++) { const q = x - 60 + 120 * i / N; best = Math.max(best, PF.surfaceZ(S, q) - PF.tipZ(T, q - x)); }
        const z = PF.trace(S, T, x);
        worst = Math.max(worst, z - best); if (best > z + 1e-9) over++; if (z < PF.surfaceZ(S, x) - 1e-9) below++; cases++;
      }
    }
    check(`exact trace against a brute-force maximum on a 3 nm grid, ${cases} random cases with the styli of the page and with free tips of 30°, 45°, 60°, 90°: largest difference (µm; the grid allows 0.003·cot 15°)`, worst, 0, 0, 0.0113);
    check('… and no grid point lies above the exact trace', over, 0, 0, 0);
    check('the trace never lies below the surface (Villarrubia: the image is an upper bound)', below, 0, 0, 0); }
  // closed forms
  { const m = (kind, w, h, wall, r, cone) => PF.measure(PF.sample(kind, w, h, wall), PF.tip(r, cone));
    for (const [w, h, r, cone] of [[20, 2, 12.5, 45], [5, 2, 12.5, 45], [6, 2, 2.5, 45], [5, 2, 0.7, 45], [5, 2, 2, 60], [5, 2, 2, 90], [3, 5, 0.2, 45], [1, 1, 0.05, 30], [100, 0.5, 25, 45], [1, 10, 5, 60]]) {
      const T = PF.tip(r, cone), M = m('trench', w, h, 90, r, cone);
      check(`vertical trench ${w} × ${h} µm, r = ${r}, ${cone}°: recorded depth = min(h, t(w/2))`, M.dMeas, Math.min(h, PF.tipZ(T, w / 2)), 1e-9);
      check('… bottom in the trace = w − 2·(half-width of the tip at h), or nothing', M.lowMeas, Math.max(0, w - PF.minWidth(T, h)), 1e-6, 1e-9);
      truth('… reaches the bottom exactly when w ≥ width of the tip at h', M.reached === (w >= PF.minWidth(T, h)));
    }
    for (const [w, h, r, cone, wall] of [[50, 0.1, 12.5, 45, 90], [10, 2, 5, 90, 90], [1, 10, 25, 45, 90], [10, 2, 5, 60, PF.WALL_111], [200, 0.05, 0.05, 30, PF.WALL_111], [30, 5, 2.5, 45, PF.WALL_111]]) {
      const T = PF.tip(r, cone), M = m('line', w, h, wall, r, cone);
      check(`line ${w} × ${h} µm, r = ${r}, ${cone}°, wall ${wall.toFixed(0)}°: the height is recorded exactly`, M.dMeas, h, 1e-12);
      if (wall === 90) check('… each edge is as wide as the tip\'s half-width at h', M.edge, PF.tipHalf(T, h), 1e-6);
      truth('… the foot in the trace is never narrower than the true foot', M.lowMeas >= M.lowTrue - 1e-9);
    }
    // sloped walls
    const S = PF.sample('trench', 20, 10, PF.WALL_111);
    check('KOH trench 20 µm × 10 µm: flat bottom 20 − 2·10/√2 (µm)', S.lowFlat, 20 - 20 / Math.SQRT2, 1e-12);
    check('… with a 60° cone and r = 2 µm the bottom loses r·tan(θ/2) on each side', m('trench', 20, 10, PF.WALL_111, 2, 60).lowMeas, S.lowFlat - 2 * 2 * Math.tan(PF.WALL_111 / 2 * RAD), 1e-6);
    check('… largest radius that touches the bottom: (b/2)/tan(θ/2) (µm)', PF.maxRadiusSloped(S.lowFlat, PF.WALL_111), 5.658, 2e-4);
    truth('… r = 5.6 µm reaches the bottom, r = 5.7 µm does not, with the 60° cone and with the 45° cone', [60, 45].every(c => m('trench', 20, 10, PF.WALL_111, 5.6, c).reached && !m('trench', 20, 10, PF.WALL_111, 5.7, c).reached));
    check('… with a 45° cone and r = 2.5 µm the bottom loses the same r·tan(θ/2) on each side', m('trench', 20, 10, PF.WALL_111, 2.5, 45).lowMeas, S.lowFlat - 2 * 2.5 * Math.tan(PF.WALL_111 / 2 * RAD), 1e-6);
    truth('… a 90° cone (flank 45° < 54.7°) never reaches it, however sharp', !m('trench', 20, 10, PF.WALL_111, 0.05, 90).reached);
    { const T = PF.tip(0.05, 90), x0 = 6, x1 = 8;                    // on the wall of the trace: the slope of the flank, not of the wall
      check('… and its trace rises at 45° where the wall rises at 54.7°', Math.atan((PF.trace(S, T, x1) - PF.trace(S, T, x0)) / (x1 - x0)) / RAD, 45, 1e-6);
      const T6 = PF.tip(0.05, 60);
      check('… the 60° cone follows the wall: 54.7°', Math.atan((PF.trace(S, T6, x1) - PF.trace(S, T6, x0)) / (x1 - x0)) / RAD, PF.WALL_111, 1e-6);
      const T4 = PF.tip(0.2, 45); check('… and so does the 45° cone', Math.atan((PF.trace(S, T4, x1) - PF.trace(S, T4, x0)) / (x1 - x0)) / RAD, PF.WALL_111, 1e-6);
      const Sv = PF.sample('trench', 20, 10, 90), sl = (T, x) => Math.atan((PF.trace(Sv, T, x + 1e-4) - PF.trace(Sv, T, x)) / 1e-4) / RAD;
      check('a vertical wall is drawn with the slope of the flank: 67.5° by the 45° cone', sl(T4, 8), 67.5, 1e-6); check('… 75° by the 30° cone', sl(PF.tip(0.05, 30), 8.5), 75, 1e-6); check('… 60° by the 60° cone', sl(PF.tip(2, 60), 6), 60, 1e-6); }
    truth('… but the 90° cone reaches the bottom of a wider trench with the same walls (100 µm × 10 µm)', m('trench', 100, 10, PF.WALL_111, 2, 90).reached);
    { // a tip that does not bottom out leaves a pointed dip (two arcs of its outline), a tip that does leaves a flat
      const Sn = PF.sample('trench', 5, 2, 90), slope = (T, x) => (PF.trace(Sn, T, x + 1e-6) - PF.trace(Sn, T, x)) / 1e-6;
      check('5 µm trench, r = 12.5 µm: the trace has a kink in the middle, slope +(w/2)/√(r² − (w/2)²) on the right', slope(PF.tip(12.5, 60), 1e-5), 2.5 / Math.sqrt(150), 1e-4);
      check('… and the opposite slope on the left', slope(PF.tip(12.5, 60), -1e-4), -2.5 / Math.sqrt(150), 1e-4);
      check('… r = 2 µm reaches the bottom: the trace is flat there', slope(PF.tip(2, 60), 0.1), 0, 0, 1e-9); }
    const V = PF.sample('trench', 10, 10, PF.WALL_111);
    check('V-groove, 60° cone: the sphere lies on both walls and the apex stops r·(1/cos θ − 1) above the bottom (µm)', V.d - m('trench', 10, 10, PF.WALL_111, 2, 60).dMeas, 2 * (Math.sqrt(3) - 1), 1e-9);
    check('sloped walls that meet: V-groove of the depth w/√2 (µm)', V.d, 10 / Math.SQRT2, 1e-12); truth('… flagged, no flat bottom', V.vgroove && V.lowFlat === 0);
    truth('… no tip with a radius reaches its sharp bottom', !m('trench', 10, 10, PF.WALL_111, 0.05, 60).reached);
    // trends
    let mono = true, prev = Infinity;
    for (let i = 0; i <= 40; i++) { const d = m('trench', 5, 2, 90, 0.05 * 500 ** (i / 40), 60).dMeas; if (d > prev + 1e-12) mono = false; prev = d; }
    truth('a blunter tip never records a deeper trench (r from 50 nm to 25 µm)', mono);
    truth('a wider cone never records a deeper trench than a narrower one of the same radius (90°, 60°, 45°, 30°)', [0.05, 0.5, 2, 5, 12.5, 25].every(r => [[90, 60], [60, 45], [45, 30]].every(([a, b]) => m('trench', 5, 2, 90, r, a).dMeas <= m('trench', 5, 2, 90, r, b).dMeas + 1e-12)));
    { const Sx = PF.sample('trench', 20, 2, 90), T = PF.tip(12.5, 45);
      truth('the trace is symmetric for a symmetric feature', [1, 3.3, 7, 9.9].every(x => Math.abs(PF.trace(Sx, T, x) - PF.trace(Sx, T, -x)) < 1e-12));
      check('upper corners stay in place: the trace leaves the top level at x = w/2', PF.trace(Sx, T, 10 - 1e-3), -PF.tipZ(T, 1e-3), 1e-9, 1e-12);
      truth('… and lies on it outside', PF.trace(Sx, T, 10) === 0 && PF.trace(Sx, T, 15) === 0);
      const c = PF.contact(Sx, T, 10 - Math.sqrt(46));
      truth('where the apex first stands on the bottom the tip touches the corner and the bottom at once', c.pts.length === 2 && Math.abs(c.z + 2) < 1e-9); }

    // numbers of the tour and of the exercises (widgets/profilometer); the stylus of a step by its id
    const ST = Object.fromEntries(PF.STYLI.map(t => [t.id, t])), ms = (kind, w, h, wall, id) => m(kind, w, Math.min(h, ST[id].height), wall, ST[id].r, ST[id].cone), ids = PF.STYLI.map(t => t.id);
    truth('tour: the styli of the steps exist: 12.5 µm/45°, 0.7 µm/45°, 2.5 µm/45°, 2 µm/60°, 2 µm/90°', ST.d12.r === 12.5 && ST.d12.cone === 45 && ST.d07.r === 0.7 && ST.d07.cone === 45 && ST.d2.r === 2.5 && ST.d2.cone === 45 && ST.i60_2.r === 2 && ST.i60_2.cone === 60 && ST.i90_2.r === 2 && ST.i90_2.cone === 90);
    check('tour 1: trench 100 µm × 0.5 µm, r = 12.5 µm: depth right', ms('trench', 100, 0.5, 90, 'd12').dMeas, 0.5, 1e-12);
    { const M = ms('trench', 20, 2, 90, 'd12');
      truth('tour 2: 20 µm × 2 µm, r = 12.5 µm: the depth is right', M.reached && Math.abs(M.err) < 1e-12);
      check('tour 2: the apex is √46 µm from the wall when the tip touches the corner', M.edge, Math.sqrt(46), 1e-6); check('tour 2: bottom in the trace 6.44 µm of 20', M.lowMeas, 6.44, 0, 0.005);
      truth('tour 2, 3, 6: only the sphere of the 12.5 µm tip is in play (it is 7.72 µm high, the steps at most 2 µm)', Math.abs(PF.tip(12.5, 45).zt - 7.716) < 0.001); }
    check('tour 3, exercise 1: 5 µm trench, r = 12.5 µm records 0.253 µm ("about 0.25 µm")', ms('trench', 5, 2, 90, 'd12').dMeas, 0.253, 0, 0.0005);
    { const goal = id => ST[id].height >= 2 && Math.abs(ms('trench', 5, 2, 90, id).err) <= 0.01 && ms('trench', 5, 2, 90, id).lowMeas >= 1;
      truth('tour 4: the task starts unsolved (12.5 µm) and the 0.7 µm tip solves it', !goal('d12') && goal('d07'));
      truth('tour 4: solved by the 0.7 µm and the 0.2 µm tip and by no other stylus', ids.filter(goal).join() === 'd07,d02');
      check('tour 4: width of the 12.5 µm tip at a height of 2 µm (µm)', PF.minWidth(PF.tip(12.5, 45), 2), 13.6, 0, 0.05);
      check('tour 4: width of the 0.7 µm, 45° tip at a height of 2 µm (µm)', PF.minWidth(PF.tip(0.7, 45), 2), 2.59, 0, 0.005); check('tour 4: bottom in its trace (µm)', ms('trench', 5, 2, 90, 'd07').lowMeas, 2.41, 0, 0.005);
      const M2 = ms('trench', 5, 2, 90, 'd2'); truth('tour 4: the 2.5 µm tip only just fits (4.998 µm wide): depth right, 2 nm of bottom, task not solved', M2.reached && Math.abs(M2.lowMeas - 0.0023) < 0.0002 && PF.minWidth(PF.tip(2.5, 45), 2) > 0.95 * 5); }
    truth('tour 5: the 2 µm, 60° stylus reaches the bottom of the 5 µm × 2 µm trench', ms('trench', 5, 2, 90, 'i60_2').reached);
    check('exercise 2: width of the 2 µm, 60° stylus at a height of 2 µm (µm)', PF.minWidth(PF.tip(2, 60), 2), 4.62, 0, 0.005);
    check('tour 5, exercise 2: the 90° stylus of the same radius records 1.67 µm ("about 1.7 µm")', ms('trench', 5, 2, 90, 'i90_2').dMeas, 1.672, 0, 0.001);
    check('tour 5: its width at 2 µm (µm)', PF.minWidth(PF.tip(2, 90), 2), 5.66, 0, 0.005); check('tour 5: its rounded end is r·(1 − sin 45°) high (µm)', PF.tip(2, 90).zt, 0.586, 0, 0.0005);
    truth('tour 5: flanks of 45°, 60° and 67.5° for the 90°, 60° and 45° cone', PF.maxSlope(PF.tip(2, 90)) === 45 && PF.maxSlope(PF.tip(2, 60)) === 60 && PF.maxSlope(PF.tip(2, 45)) === 67.5);
    { const M = ms('line', 50, 0.1, 90, 'd12');
      check('tour 6, exercise 3: 100 nm line, the height is right (µm)', M.dMeas, 0.1, 1e-12); check('tour 6: each edge 1.58 µm', M.edge, 1.578, 0, 0.001); check('tour 6: foot 53.2 µm for 50 µm', M.lowMeas, 53.16, 0, 0.01);
      const M5 = ms('line', 50, 0.5, 90, 'd12'); check('exercise 3: 500 nm film, edge 3.50 µm', M5.edge, 3.5, 0, 0.001); check('… foot 57.0 µm', M5.lowMeas, 57.0, 0, 0.01); }
    { const goal = id => { const M = ms('trench', 20, 10, PF.WALL_111, id); return ST[id].height >= 10 && Math.abs(M.err) <= 0.01 && M.lowMeas >= 0.5 * M.lowTrue; }, st = ms('trench', 20, 10, PF.WALL_111, 'i90_2');
      truth('tour 7: starts unsolved (2 µm, 90°); the 2.5 µm, 45° tip solves it', !goal('i90_2') && goal('d2'));
      truth('tour 7: solved by the 45° tips of 2.5, 0.7 and 0.2 µm and the 2 µm, 60° stylus, by no 90° stylus and no other', ids.filter(goal).join() === 'd2,d07,d02,i60_2');
      check('tour 7: the 2 µm, 90° stylus records 9.17 µm', st.dMeas, 9.17, 0, 0.005); check('… the apex stops 828 nm above the bottom', st.d - st.dMeas, 0.828, 0, 0.0005);
      check('tour 7, exercise 4: flat bottom 5.86 µm', st.lowTrue, 5.858, 0, 0.001); check('tour 7, exercise 4: 3.27 µm of it in the trace of the 2.5 µm tip', ms('trench', 20, 10, PF.WALL_111, 'd2').lowMeas, 3.27, 0, 0.005);
      check('exercise 4: 3.79 µm in the trace of the 2 µm, 60° stylus', ms('trench', 20, 10, PF.WALL_111, 'i60_2').lowMeas, 3.79, 0, 0.005); check('exercise 4: 0.68 µm in the trace of a 5 µm tip', ms('trench', 20, 10, PF.WALL_111, 'd5').lowMeas, 0.68, 0, 0.005);
      check('… the same with the 60° cone', ms('trench', 20, 10, PF.WALL_111, 'i60_5').lowMeas, 0.68, 0, 0.005); truth('exercise 4: no 90° stylus reaches the bottom', ['i90_2', 'i90_5', 'i90_10'].every(id => !ms('trench', 20, 10, PF.WALL_111, id).reached)); }
    truth('"Your turn", exercise 5: no stylus measures a trench 3 µm × 5 µm (the needle is 1 µm high)', ids.every(id => ST[id].height < 5 || !ms('trench', 3, 5, 90, id).reached) && ST.n50.height === 1);
    check('exercise 5: a 45° cone alone is 2h·tan 22.5° wide at h = 5 µm (µm)', 2 * 5 * Math.tan(22.5 * RAD), 4.14, 0, 0.005); check('… a 60° cone 2h·tan 30° (µm)', 2 * 5 * Math.tan(30 * RAD), 5.77, 0, 0.005);
    check('exercise 5, key equations: largest h/w for the 45° cone', PF.aspectLimit(45), 1.21, 0, 0.005); check('… for the 60° cone', PF.aspectLimit(60), 0.87, 0, 0.005); check('… for the 90° cone', PF.aspectLimit(90), 0.5, 1e-12); check('… for the 30° cone', PF.aspectLimit(30), 1.87, 0, 0.005);
    check('exercise 6: a 67.5° flank on a plot stretched 50× (°)', Math.atan(50 * Math.tan(67.5 * RAD)) / RAD, 89.5, 0, 0.05); check('… 50·tan 67.5°', 50 * Math.tan(67.5 * RAD), 120.7, 0, 0.05); check('… a 54.7° wall (°)', Math.atan(50 * Math.SQRT2) / RAD, 89.2, 0, 0.05);
    // the needle: the feature is kept below its height, so the sample never stands higher than 1 µm above the apex
    { let okN = true;
      for (const kind of ['trench', 'line']) for (const w of [1, 7, 200]) for (const h of [0.05, 1, 10]) for (const wall of [90, PF.WALL_111]) {
        const S = PF.sample(kind, w, Math.min(h, PF.NEEDLE.height), wall), T = PF.tip(PF.NEEDLE.r, PF.NEEDLE.cone, PF.NEEDLE.height);
        for (let i = 0; i <= 200; i++) { const x = -2 * w + 4 * w * i / 200; if (S.top - PF.trace(S, T, x) > T.height + 1e-12) okN = false; }
      }
      truth('needle: with the feature limited to 1 µm the apex is never more than 1 µm below the highest point of the sample', okN); }
    // figure: the scan always holds the feature and the smeared edges (the same rule as in widget.js)
    { let okFit = true;
      for (const kind of ['trench', 'line']) for (const w of [1, 7, 200]) for (const h of [0.05, 1, 10]) for (const st of PF.STYLI) for (const wall of [90, PF.WALL_111]) {
        const S = PF.sample(kind, w, Math.min(h, st.height), wall), M = PF.measure(S, PF.tip(st.r, st.cone));
        const need = Math.max(0.9 * S.outer, 1.15 * (kind === 'line' ? M.lowMeas / 2 : 0), (kind === 'line' ? 1.3 : 1) * S.d);
        if (!(need >= S.outer / 2 && need >= M.lowMeas / 2 * (kind === 'line' ? 1 : 0) && need >= S.d && isFinite(need))) okFit = false;
      }
      truth('figure: the scan range holds the feature, its depth and the foot of the trace for every stylus in every corner of the sliders', okFit); }
  }
}

// ------------------------------------------------------------------ cleanroom classes, particles and yield
section('Cleanroom air (ISO 14644-1 class limits, settling with slip correction, Poisson yield; empirical fallout of NASA CR-4740)');
{ const CR = W('cleanroom');
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  // class limits: eq. (1) of the 1999 edition against the tables of both editions
  { let cells = 0, okT = true;
    for (const N of Object.keys(CR.TABLE_2015)) CR.TABLE_2015[N].forEach((c, i) => { if (c !== null) { cells++; if (CR.limitRounded(+N, CR.SIZES[i]) !== c || CR.tabulated(+N, CR.SIZES[i]) !== c) okT = false; } });
    check('Table 1 of ISO 14644-1:2015 has 33 limits', cells, 33, 0, 0);
    truth('eq. (1), rounded as the standard says, gives every one of them', okT);
    truth('and the four limits only the 1999 table had (2, 4, 8 and 29)', CR.DROPPED_1999.every(([N, D, c]) => CR.limitRounded(N, D) === c && CR.tabulated(N, D) === null)); }
  check('ISO 5 at ≥ 0.5 µm, unrounded (1/m³)', CR.limit(5, 0.5), 1e5 * 0.2 ** 2.08, 1e-12);
  check('page task 1: ISO 5 at ≥ 0.3 µm (1/m³)', CR.limit(5, 0.3), 10176, 1e-4);
  check('one class is a factor of ten', CR.limit(7, 0.7) / CR.limit(6, 0.7), 10, 1e-12);
  check('ISO 9 at 0.1 µm is the top of the plot (1/m³)', CR.limit(9, 0.1), 1e9, 1e-12);
  truth('ISO 1 at 5 µm stays above the bottom of the plot (10⁻³ per m³)', CR.limit(1, 5) > 1e-3 && CR.limit(1, 5) < 1e-2);
  truth('spans of the 2015 table: ISO 1 at 0.1 µm only, ISO 5 from 0.1 to 1 µm, ISO 8 from 0.5 to 5 µm', JSON.stringify([CR.span(1), CR.span(5), CR.span(8)]) === '[[0.1,0.1],[0.1,1],[0.5,5]]');
  truth('outside the span the page says why: too many (ISO 7 at 0.1 µm), too few (ISO 5 at 5 µm)', CR.gap(7, 0.1) === 'high' && CR.gap(5, 5) === 'low' && CR.gap(6, 2) === '' && !CR.inSpan(2, 0.5) && CR.inSpan(6, 5));
  truth('FED-STD-209E names: ISO 5 is class 100, ISO 8 class 100 000, none for ISO 2 and ISO 9', CR.fed209(5) === 100 && CR.fed209(8) === 1e5 && CR.fed209(2) === null && CR.fed209(9) === null);
  for (const N of [3, 5, 8]) check(`ISO ${N} at 0.5 µm per ft³ against class ${10 ** (N - 3)} of FED-STD-209E`, CR.limit(N, 0.5) * CR.M3_PER_FT3, 10 ** (N - 3), 0.005);
  check('NASA CR-4740, Table 3-5: 35.3 ft³ in a m³ (against 0.3048 m per foot)', 1 / CR.M3_PER_FT3, 1 / 0.3048 ** 3, 1e-3);
  check('page task 2: class 1000 in particles per m³', 1000 / CR.M3_PER_FT3, 35300, 1e-12);
  // settling
  check('Knudsen number of a 1 µm particle, 2λ/D', 2 * CR.MFP / 1e-6, 0.1346, 1e-12);
  check('slip factor at 1 µm (hand calculation)', CR.slip(1), 1 + 0.1346 * (1.165 + 0.483 * Math.exp(-0.997 / 0.1346)), 1e-12);
  check('slip factor at 1 µm: the exponential term is negligible', CR.slip(1), 1 + 0.1346 * 1.165, 1e-3);
  check('slip factor at 0.1 µm (table of the page)', CR.slip(0.1), 2.88, 0.002);
  check('slip factor at 0.5 µm', CR.slip(0.5), 1.32, 0.003);
  check('slip factor at 5 µm', CR.slip(5), 1.03, 0.002);
  check('settling speed at 1 µm (m/s, hand calculation)', CR.settle(1), 1000 * 9.80665 * 1e-12 * CR.slip(1) / (18 * 1.83245e-5), 1e-12);
  check('page task 3: 34 µm/s', CR.settle(1) * 1e6, 34.4, 0.002);
  check('page task 3: 1 m takes 29 100 s', 1 / CR.settle(1), 29100, 0.002);
  check('table of the page: 0.86, 9.8, 767 µm/s at 0.1, 0.5, 5 µm', CR.settle(0.1) * 1e6 + CR.settle(0.5) * 1e6 + CR.settle(5) * 1e6, 0.856 + 9.79 + 766.6, 1e-3);
  check('table of the page: 14 days at 0.1 µm', 1 / CR.settle(0.1) / 86400, 13.5, 0.01);
  check('table of the page: 28 h at 0.5 µm', 1 / CR.settle(0.5) / 3600, 28.4, 0.005);
  check('table of the page: 22 min at 5 µm', 1 / CR.settle(5) / 60, 21.7, 0.005);
  check('without slip the speed goes as D²: 5 µm against 2.5 µm', CR.settle(5) / CR.slip(5) / (CR.settle(2.5) / CR.slip(2.5)), 4, 1e-12);
  check('the speed is proportional to the assumed density', CR.settle(1, 2330) / CR.settle(1), 2.33, 1e-12);
  // deposition and yield
  { const s = CR.state(6, 0.5, 60, 10, 1);
    check('wafer area (cm²)', CR.WAFER_AREA / 100, 176.7, 1e-3);
    check('ISO 6, ≥ 0.5 µm, 1 h: particles expected on the wafer', s.nbar, 21.9, 0.003);
    check('the same from C·v_s·A·t by hand', s.nbar, 35167.6 * 9.7877e-6 * 0.0176715 * 3600, 1e-4);
    check('defect density (1/cm²)', s.D0, 0.1239, 1e-3);
    check('10 mm dies: λ', s.lam, 0.1239, 1e-3);
    check('expected yield e^(−λ)', s.yP, 0.8835, 1e-3);
    check('figure: 148 complete 10 mm dies on a 150 mm wafer', s.map.n, 148, 0, 0);
    truth('figure, wafer no. 1: 20 particles, 133 dies without one', s.map.K === 20 && s.map.good === 133);
    truth('every particle of the map lies on the wafer', (() => { const p = CR.particleSet(1); for (let i = 0; i < CR.M_SIM; i++) if (p.x[i] ** 2 + p.y[i] ** 2 > 1 + 1e-6) return false; return true; })());
    { const p = CR.particleSet(1); let inner = 0; for (let i = 0; i < CR.M_SIM; i++) if (p.x[i] ** 2 + p.y[i] ** 2 < 0.25) inner++;
      check('particles are uniform over the wafer: a quarter within half the radius', inner / CR.M_SIM, 0.25, 0, 0.012);
      check('arrival marks are a unit-rate process: the 20 000th at about 20 000', p.tau[CR.M_SIM - 1], CR.M_SIM, 0.03); }
    { let y = 0, k = 0; for (let sd = 1; sd <= 20; sd++) { const m = CR.state(6, 0.5, 60, 10, sd).map; y += m.yield / 20; k += m.K / 20; }
      check('twenty wafers: mean counted yield against e^(−λ)', y, s.yP, 0.02);
      check('twenty wafers: mean number of particles against the expected number', k, s.nbar, 0.12); }
    { let okM = true, prevK = -1, dead = new Set();
      for (let i = 0; i <= 60; i++) { const m = CR.waferMap(10 ** (-1 + i * 0.1), 10, 3); if (m.K < prevK) okM = false; prevK = m.K;
        const now = new Set(m.dies.filter(d => d.dead).map(d => d.i + ',' + d.j)); for (const d of dead) if (!now.has(d)) okM = false; dead = now; }
      truth('more exposure only adds particles and dead dies (no flicker of the map)', okM); }
    { const m = CR.waferMap(1e6, 10, 1); truth('far beyond the stored sequence every die is hit', m.over && m.good === 0 && m.K === CR.M_SIM); }
    { const g = CR.dieGrid(10); truth('die grid: every corner on the wafer, four-fold symmetric', g.length % 4 === 0 && g.every(([i, j]) => [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].every(([a, b]) => Math.hypot(a * 10, b * 10) <= 75 + 1e-9))); }
    check('die grid: 648 dies of 5 mm, 16 of 25 mm', CR.dieGrid(5).length + CR.dieGrid(25).length, 648 + 16, 0, 0); }
  check('Murphy at λ = 1 (page task 6)', CR.yMurphy(1), 0.3996, 1e-3);
  check('negative binomial, λ = 1, a = 2 (page task 6)', CR.yNegBin(1, 2), 4 / 9, 1e-12);
  check('negative binomial with a = 1 is Seeds\' formula', CR.yNegBin(0.7, 1), CR.ySeeds(0.7), 1e-12);
  check('negative binomial for large a approaches Poisson', CR.yNegBin(1, 1e6), Math.exp(-1), 1e-5);
  truth('clustering spares dies: Poisson < Murphy < negative binomial (a = 2) < Seeds at λ = 1', CR.yPoisson(1) < CR.yMurphy(1) && CR.yMurphy(1) < CR.yNegBin(1, 2) && CR.yNegBin(1, 2) < CR.ySeeds(1));
  check('Murphy for small λ approaches 1 − λ', CR.yMurphy(1e-4), 1 - 1e-4, 1e-6);
  // empirical fallout of particles > 5 µm (NASA CR-4740, eq. 3-29)
  { const c7 = CR.limit(7, 5), day = 86400, A = CR.WAFER_AREA * 1e-6;
    check('page task 5: 83 particles > 5 µm per ft³ in ISO 7 air', c7 * CR.M3_PER_FT3, 83, 0.005);
    check('page task 5: 8.7 × 10⁴ per ft² and day in a normal cleanroom', 2851 * (c7 * CR.M3_PER_FT3) ** 0.773, 8.7e4, 0.005);
    check('page task 5: 9.3 × 10⁵ per m² and day', CR.fallout5(c7, 'normal'), 9.3e5, 0.005);
    check('the factor 10.76 of the report against 0.3048 m per foot', 10.76, 1 / 0.3048 ** 2, 1e-3);
    check('page task 5: 690 per hour on the wafer', CR.fallout5(c7, 'normal') * A / 24, 690, 0.006);
    check('page task 5: 143 per hour by gravity alone', c7 * CR.settle(5) * A * 3600, 143, 0.004);
    const ratio = (N, room) => CR.fallout5(CR.limit(N, 5), room) / (CR.limit(N, 5) * CR.settle(5) * day);
    check('limitations: laminar flow bench, ISO 8 – 0.6 times the model', ratio(8, 'laminar'), 0.58, 0.02);
    check('limitations: laminar flow bench, ISO 5 – 2.8 times', ratio(5, 'laminar'), 2.78, 0.02);
    check('limitations: normal cleanroom, ISO 8 – 3 times', ratio(8, 'normal'), 2.85, 0.02);
    check('limitations: normal cleanroom, ISO 5 – 14 times', ratio(5, 'normal'), 13.7, 0.02);
    check('limitations: still air, ISO 8 – 28 times', ratio(8, 'still'), 28.5, 0.02);
    check('limitations: still air, ISO 5 – 137 times', ratio(5, 'still'), 137, 0.02); }
  // tour
  { const b = CR.state(6, 0.5, 60, 10, 1);
    truth('tour 2: ISO 6 → ISO 5 at 0.5 µm is 35 200 → 3 520; the wrong options are 17 600 and 352', CR.limitRounded(6, 0.5) === 35200 && CR.limitRounded(5, 0.5) === 3520 && Number((b.c / 2).toPrecision(3)) === 17600 && CR.limitRounded(4, 0.5) === 352);
    check('tour 3: from 0.5 to 0.1 µm the limit is 28 times higher', CR.limit(5, 0.1) / CR.limit(5, 0.5), 28.4, 0.002);
    check('tour 3: ISO 5 at 0.1 µm (1/m³)', CR.limit(5, 0.1), 1e5, 1e-12);
    truth('tour 4: 10 000 particles ≥ 0.5 µm per m³ meet ISO 6 and not ISO 5; the task starts at ISO 8', CR.classOf(1e4, 0.5) === 6 && CR.limit(5, 0.5) < 1e4 && CR.limit(6, 0.5) >= 1e4);
    truth('classOf at the ends: 5 particles ≥ 0.1 µm is ISO 1, 10¹⁰ is beyond ISO 9', CR.classOf(5, 0.1) === 1 && CR.classOf(1e10, 0.1) === null);
    const big = CR.state(6, 5, 60, 10, 1);
    check('tour 5: the air may hold 120 times fewer particles ≥ 5 µm than ≥ 0.5 µm', CR.limit(6, 0.5) / CR.limit(6, 5), 120, 0.003);
    check('tour 5: a 5 µm particle sinks 78 times faster', big.vs / b.vs, 78.3, 0.002);
    check('tour 5: 14 particles ≥ 5 µm against 22 ≥ 0.5 µm', big.nbar, 14.3, 0.004);
    truth('tour 5: “somewhat fewer, the same order of magnitude”', big.nbar / b.nbar > 0.5 && big.nbar / b.nbar < 1);
    check('tour 6: four times the area, the yield to the fourth power', CR.state(6, 0.5, 60, 20, 1).yP, b.yP ** 4, 1e-12);
    check('tour 6: 60.9 %', b.yP ** 4, 0.609, 1e-3);
    check('tour 6: wrong option “four times the loss” is 53.4 %', 1 - 4 * (1 - b.yP), 0.534, 2e-3);
    { const m = CR.state(6, 0.5, 60, 20, 1).map; truth('tour 6, wafer no. 1: 20 of 32 dies of 20 mm are free', m.n === 32 && m.good === 20); }
    const shown = y => Math.round(y * 1000) / 10;
    check('tour 7: ISO 7, open for 2 h – 8.4 % expected', CR.state(7, 0.5, 120, 10, 1).yP, 0.0839, 2e-3);
    // the task asks for the longest stop of the time slider that leaves at least 90 % expected (widget.js: longest)
    { const yAt = t => shown(CR.yPoisson(CR.perDie(7, 0.5, t, 10))), longest = [...CR.TIME_STEPS].reverse().find(t => yAt(t) >= 90);
      truth('tour 7: the longest stop with at least 90 % expected is 5 min (90.2 %); the task starts at 2 h, unsolved', longest === 5 && yAt(5) === 90.2 && yAt(120) < 90);
      truth('tour 7: the next stop, 6 min, gives 88.3 %, and 4 min gives 92.1 %', yAt(6) === 88.3 && yAt(4) === 92.1);
      check('tour 7: after 5 min λ = 0.103 per die', CR.state(7, 0.5, 5, 10, 1).lam, 0.103, 3e-3); }
    check('tour 7: 1.2 particles per cm² and hour in ISO 7 air', CR.flux(7, 0.5) * 3600 * 1e-4, 1.24, 0.003);
    truth('“Your turn”: 10 mm dies are the first below 90 % in ISO 6 after 1 h (9 mm: 90.5 %)', CR.state(6, 0.5, 60, 10, 1).yP < 0.9 && shown(CR.state(6, 0.5, 60, 9, 1).yP) === 90.5); }
  // what the sliders offer: every number of the standard's table, of the tour and of the exercises can be set exactly
  { const S = CR.SIZE_STEPS, T = CR.TIME_STEPS, rising = l => l.every((x, i) => i === 0 || x > l[i - 1]);
    truth('size slider: rising, from 0.1 to 5 µm, with the six sizes of Table 1 among its 13 stops', rising(S) && S.length === 13 && S[0] === CR.D_MIN && S[S.length - 1] === CR.D_MAX && CR.SIZES.every(x => CR.stepIndex(S, x) >= 0));
    truth('time slider: rising, from 1 min to 24 h, with 5 min, 30 min, 1 h and 2 h among its 21 stops', rising(T) && T.length === 21 && T[0] === 1 && T[T.length - 1] === 1440 && [5, 30, 60, 120].every(x => CR.stepIndex(T, x) >= 0));
    truth('a whole slider position gives the listed value exactly (0.5 µm is 0.5, not 0.4995)', S.every((x, i) => CR.stepValue(S, i) === x) && T.every((x, i) => CR.stepValue(T, i) === x));
    check('between two positions the value glides geometrically: halfway from 0.5 to 0.7 µm', CR.stepValue(S, CR.stepIndex(S, 0.5) + 0.5), Math.sqrt(0.5 * 0.7), 1e-12);
    truth('beyond the ends the value stays at the end; a size that is not offered has no position', CR.stepValue(S, -1) === 0.1 && CR.stepValue(S, 99) === 5 && CR.stepIndex(S, 0.25) === -1 && CR.stepIndex(T, 4.8) === -1);
    truth('at every stop of the size slider the limit is the table entry where the 2015 table has one', [3, 6, 8].every(N => CR.SIZES.every(x => CR.tabulated(N, x) === null || CR.limitRounded(N, CR.stepValue(S, CR.stepIndex(S, x))) === CR.tabulated(N, x))));
    check('perDie is the λ of state()', CR.perDie(7, 0.5, 30, 20), CR.state(7, 0.5, 30, 20, 1).lam, 1e-12); }
  // wafer no. 1, the wafer of the tour, is a typical draw: within one standard deviation in every state of the tour,
  // of the exercises and of "Your turn" ([class, size, minutes, die edge])
  { const states = [[6, 0.5, 60, 10], [6, 5, 60, 10], [6, 0.5, 60, 20], [7, 0.5, 120, 10], [7, 0.5, 5, 10], [7, 0.5, 30, 5], [7, 0.5, 30, 20], [8, 0.5, 60, 10], [5, 0.5, 60, 10], [6, 0.5, 60, 9], [7, 0.1, 60, 10]];
    let zK = 0, zG = 0;
    for (const [N, D, t, a] of states) { const s = CR.state(N, D, t, a, 1), m = s.map;
      zK = Math.max(zK, Math.abs(m.K - s.nbar) / Math.sqrt(s.nbar));
      zG = Math.max(zG, Math.abs(m.good - m.n * s.yP) / Math.max(1, Math.sqrt(m.n * s.yP * (1 - s.yP)))); }
    truth('wafer no. 1: the number of particles is within one standard deviation of the expected number in all of them', zK < 1);
    truth('wafer no. 1: so is the number of dies without a particle', zG < 1);
    { const m = CR.state(7, 0.5, 120, 10, 1); truth('tour 7 starts with 434 particles landed for 438 expected, 15 of 148 dies free (10.1 % against 8.4 %)', m.map.K === 434 && Math.round(m.nbar) === 438 && m.map.good === 15); }
    { const m = CR.state(7, 0.5, 5, 10, 1); truth('tour 7 solved, and “Your turn”: 18 particles for 18.2 expected, 134 of 148 dies free', m.map.K === 18 && m.map.good === 134); }
    { const m = CR.state(6, 5, 60, 10, 1); truth('tour 5: 14 particles ≥ 5 µm landed for 14.3 expected', m.map.K === 14); }
    truth('the first particle of wafer no. 1 arrives after 0.8 expected particles: none where 0.34 are expected', CR.particleSet(1).tau[0] > 0.8 && CR.waferMap(0.34, 10, 1).K === 0); }
  // page task 4
  { const s5 = CR.state(7, 0.5, 30, 5, 1), s20 = CR.state(7, 0.5, 30, 20, 1);
    check('page task 4: 110 particles', s5.nbar, 110, 0.006);
    check('page task 4: D0 = 0.62 per cm²', s5.D0, 0.62, 0.002);
    check('page task 4: 5 mm dies, 86 %', s5.yP, 0.857, 2e-3);
    check('page task 4: 20 mm dies, 8 %', s20.yP, 0.084, 3e-3); }
  // independent check: the 1999 table, FED-STD-209E, the slip fit outside its range
  check('the 1999 table had 37 limits: the 33 of 2015 and the four dropped ones', 33 + CR.DROPPED_1999.length, 37, 0, 0);
  check('page task 2: ISO 6 and class 1000 meet at 0.5 µm within 0.4 %', 35300 / CR.limit(6, 0.5) - 1, 0.0038, 0, 2e-4);
  check('FED-STD-209E, class 1000 at 5 µm: the exponent 2.2 gives 6.3 per ft³, the table 7.00 (“approximated by”)', 1000 * 0.1 ** 2.2, 6.31, 1e-3);
  { const ar = D => { const Kn = 2 * CR.MFP / (D * 1e-6); return 1 + Kn * (1.142 + 0.558 * Math.exp(-0.999 / Kn)); };
    truth('slip factor with the constants of Allen and Raabe (Kim et al., Table 1): within 0.6 % from 0.1 to 5 µm, within 0.5 % from 0.2 µm', [0.1, 0.2, 0.3, 0.5, 1, 2, 5].every(D => Math.abs(ar(D) / CR.slip(D) - 1) < (D < 0.2 ? 0.006 : 0.005))); }
  check('Reynolds number of a settling 5 µm sphere (air 1.19 kg/m³)', 1.19 * CR.settle(5) * 5e-6 / CR.MU, 2.5e-4, 0.01);
  // measured deposition velocities of cumulative counts (Whyte, Agricola & Derks 2016, Table 5) against the model
  check('limitations: settling speed at 0.3 µm is 0.00041 cm/s', CR.settle(0.3) * 100, 0.00041, 0.012);
  check('limitations: at 0.5 µm 0.00098 cm/s', CR.settle(0.5) * 100, 0.00098, 0.003);
  check('limitations: at 5 µm 0.077 cm/s', CR.settle(5) * 100, 0.077, 0.005);
  check('limitations: Whyte et al., ≥ 0.3 µm, 0.0028 cm/s – about 7 times the model', 0.0028 / (CR.settle(0.3) * 100), 6.8, 0.01);
  check('limitations: ≥ 0.5 µm, 0.0064 cm/s – 6.5 times', 0.0064 / (CR.settle(0.5) * 100), 6.5, 0.01);
  check('limitations: ≥ 5 µm, 0.29 cm/s in an ISO 8 room – about 4 times', 0.29 / (CR.settle(5) * 100), 3.8, 0.01);
  check('limitations: ≥ 5 µm in an ISO 5 room, 5 × 0.29 cm/s – up to 19 times', 5 * 0.29 / (CR.settle(5) * 100), 19, 0.01);
  check('limitations: Stokes with the measured sizes (their Table 4), 0.31 cm/s – four times a 5 µm sphere', 0.31 / (CR.settle(5) * 100), 4.0, 0.02);
  check('Hamberg\'s rule as Whyte et al. quote it in SI units: 230 380 per m² and hour at 29 300 per m³', CR.fallout5(29300, 'normal') / 24, 230380, 0.002);
  check('… and 6 535 per m² and hour at 293 per m³', CR.fallout5(293, 'normal') / 24, 6535, 0.005);
  check('… and a deposition velocity of 0.24 cm/s at their 19 514 particles ≥ 5 µm per m³', CR.fallout5(19514, 'normal') / 86400 / 19514 * 100, 0.24, 0.005);
  { const r = N => CR.fallout5(CR.limit(N, 5), 'laminar') * 1000 / CR.HAMBERG_P.laminar / (CR.limit(N, 5) * CR.settle(5) * 86400);
    check('limitations: the lower 68 % line of the report\'s figure (p about 1000) gives 1 times the model in ISO 8', r(8), 1.0, 0.01);
    check('… and 5 times in ISO 5', r(5), 4.8, 0.01); }
  check('limitations: from 0.3 to 0.1 µm the settling speed falls by another factor of five', CR.settle(0.3) / CR.settle(0.1), 4.8, 0.01);
  { const A = CR.WAFER_AREA * 1e-6, t = 3600, small = CR.limit(6, 0.5) * CR.settle(0.5) * A * t, big = CR.limit(6, 5) * CR.settle(5) * A * t;
    const twoSizes = (CR.limit(6, 0.5) - CR.limit(6, 5)) * CR.settle(0.5) * A * t + big;
    check('tour 5: with the 293 large particles counted at their own speed, the 22 become 36 (so 22 is a lower bound)', twoSizes, 36, 0.001);
    truth('tour 5: the large ones come on top of the small ones', twoSizes > small && twoSizes < small + big); }
}

section('Thermal budget (sum of D·t, implanted Gaussian after diffusion: Plummer, Deal & Griffin ch. 7–8; ramps; Kwok et al. 2009; Hebb et al. 2003)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const TB = W('thermalbudget'), IM = W('implant'), kB = 8.617333e-5, K = T => T + 273.15;
  const arr = (D0, E, T) => D0 * Math.exp(-E / (kB * K(T)));
  // sourced values: the single-exponential table of the textbook (eq. 13 of the chapter-7 handout) against the sum of
  // charge states the site uses
  for (const T of [800, 1000, 1200]) check(`D_B(${T} °C) = 1.0·exp(−3.5 eV/kT)`, TB.D('B', T), arr(1.0, 3.5, T), 1e-12);
  for (const T of [900, 1000, 1100]) { check(`D_P(${T} °C) vs 4.70·exp(−3.68 eV/kT)`, TB.D('P', T), arr(4.70, 3.68, T), 0.07); check(`D_As(${T} °C) vs 9.17·exp(−3.99 eV/kT)`, TB.D('As', T), arr(9.17, 3.99, T), 0.07); }
  check('textbook example: D_B(1100 °C) "1.5e-13"', TB.D('B', 1100), 1.5e-13, 0.06);
  check('textbook example: Dt = 3.7e-9 cm² at 1100 °C takes "6.8 hours" (rounded D)', 3.7e-9 / TB.D('B', 1100) / 3600, 6.8, 0.07);
  check('local activation energy of boron (eV)', TB.Ea('B', 1000), 3.5, 1e-12);
  check('… of phosphorus at 1000 °C (eV; textbook single value 3.68)', TB.Ea('P', 1000), 3.68, 0, 0.02);
  check('… of arsenic at 1000 °C (eV; textbook single value 3.99)', TB.Ea('As', 1000), 3.99, 0, 0.05);
  truth('example values: dose 1e12 cm⁻², background 1e15 cm⁻³, reference 1000 °C', TB.DOSE === 1e12 && TB.NB === 1e15 && TB.T_REF === 1000);
  // sum of the D·t products
  { const b = TB.budget('B', [{ T: 900, t: 1800, r: 1, ramps: false }, { T: 1100, t: 12, r: 1, ramps: false }]);
    check('(Dt)_eff = D₁t₁ + D₂t₂', b.total, arr(1, 3.5, 900) * 1800 + arr(1, 3.5, 1100) * 12, 1e-12);
    check('equivalent time at the reference temperature', TB.equivTime('B', b.total, 1000), b.total / arr(1, 3.5, 1000), 1e-12); }
  // ramps: the model's Simpson rule against a fine trapezoid sum over a wider span, and against the expansion in kT/E_a
  for (const [dop, T] of [['B', 1050], ['B', 850], ['P', 1000], ['As', 1200]]) {
    let s = 0; const N = 200000, T0 = 300, T1 = K(T);
    for (let i = 0; i < N; i++) { const a = T0 + (T1 - T0) * i / N, b = T0 + (T1 - T0) * (i + 1) / N; s += (TB.D(dop, a - 273.15) + TB.D(dop, b - 273.15)) / 2 * (b - a); }
    check(`ramp integral ∫D dT, ${dop} up to ${T} °C`, TB.rampDt(dop, T, 1), s, 1e-6);
  }
  { const T = K(1050), e = kB * T / 3.5;
    check('one ramp at 100 °C/s to 1050 °C, in seconds at the peak', TB.rampSeconds('B', 1050, 100), kB * T * T / (3.5 * 100) * (1 - 2 * e + 6 * e * e - 24 * e ** 3), 2e-4);
    check('first-order formula kT²/(E_a·r)', TB.rampSecondsApprox('B', 1050, 100), kB * T * T / 350, 1e-12);
    for (const Tc of [850, 1000, 1200]) check(`first-order formula is about 6 % high (${Tc} °C)`, TB.rampSecondsApprox('B', Tc, 10) / TB.rampSeconds('B', Tc, 10), 1.06, 0, 0.012);
    { let lo = 9, hi = 0, part = 1, part100 = [9, 0], w = [999, 0];                // the page: 4 to 7 % over all dopants and temperatures of the sliders
      for (const dop of ['B', 'P', 'As']) for (let Tc = 800; Tc <= 1200; Tc += 50) {
        const q = TB.rampSecondsApprox(dop, Tc, 1) / TB.rampSeconds(dop, Tc, 1); lo = Math.min(lo, q); hi = Math.max(hi, q);
        const kT2 = kB * K(Tc) ** 2 / TB.Ea(dop, Tc); w = [Math.min(w[0], kT2), Math.max(w[1], kT2)];
        const from = dT => { const N = 4000; let s = 0; for (let i = 0; i < N; i++) s += TB.D(dop, Tc - dT + dT * (i + 0.5) / N); return s * dT / N / TB.rampDt(dop, Tc, 1); };   // a ramp that starts dT below the peak
        part = Math.min(part, from(200)); part100 = [Math.min(part100[0], from(100)), Math.max(part100[1], from(100))];
      }
      truth(`first-order formula: 4 to 7 % above the integral for every dopant and temperature (${lo.toFixed(3)} … ${hi.toFixed(3)})`, lo > 1.035 && lo < 1.045 && hi > 1.065 && hi < 1.075);
      truth(`D falls to 1/e within kT²/E_a = 26 to 53 °C (${w[0].toFixed(1)} … ${w[1].toFixed(1)})`, Math.round(w[0]) === 26 && Math.round(w[1]) === 53);
      truth(`a ramp that starts 200 °C below the peak collects 99 % of the cold-wafer value (${part.toFixed(3)}), one from 100 °C below 88 to 99 % (${part100[0].toFixed(3)} … ${part100[1].toFixed(3)})`, part > 0.985 && part100[0] > 0.875 && part100[0] < 0.885 && part100[1] > 0.985); }
    check('a ramp ten times slower collects ten times as much', TB.rampDt('P', 1000, 1) / TB.rampDt('P', 1000, 10), 10, 1e-12);
    const s = TB.step('B', { T: 1050, t: 1, r: 100, ramps: true });
    check('step = hold + two ramps', s.total, TB.D('B', 1050) * 1 + 2 * TB.rampDt('B', 1050, 100), 1e-12);
    check('time above T − 50 °C: hold + 2·50/r (s)', TB.timeAbove(1, 100), 2, 1e-12); }
  // the profile: limits, dose, differential equation
  { const Q = TB.DOSE;
    for (const [ion, E] of [['B', 10], ['B', 50], ['B', 200], ['P', 100], ['As', 10]]) {
      const r = IM.range(ion, 'Si', E), lab = `${ion} ${E} keV`;
      check(`${lab}: without heat the profile is the implanted Gaussian (at R_p + ΔR_p)`, TB.profile(r.Rp + r.dRp, Q, r.Rp, r.dRp, 0), IM.gauss(r.Rp + r.dRp, Q, r.Rp, r.dRp), 1e-12);
      for (const Dt of [1e-14, 1e-12, 1e-10]) {
        const sg = TB.sigma(r.dRp, Dt), L = r.Rp + 9 * sg, N = 20000; let s = 0;
        for (let i = 0; i < N; i++) s += TB.profile((i + 0.5) / N * L, Q, r.Rp, r.dRp, Dt) * L / N * 1e-7;
        check(`${lab}, Dt = ${Dt} cm²: dose kept`, s, TB.dose(Q, r.Rp, r.dRp), 2e-5);
        // ∂C/∂(Dt) = ∂²C/∂x², Dt in nm²
        const x = r.Rp + 0.7 * sg, h = sg / 200, dD = Dt * 1e-3, f = (xx, d) => TB.profile(xx, Q, r.Rp, r.dRp, d);
        check(`${lab}, Dt = ${Dt} cm²: solves the diffusion equation`, (f(x, Dt + dD) - f(x, Dt - dD)) / (2 * dD * 1e14), (f(x + h, Dt) - 2 * f(x, Dt) + f(x - h, Dt)) / (h * h), 2e-3);
        { const e = Math.sqrt(2 * Dt * 1e14) / 50;                            // zero slope at the surface: the profile starts as a parabola
          check(`${lab}, Dt = ${Dt} cm²: no flux through the surface`, (f(2 * e, Dt) - f(0, Dt)) / (f(e, Dt) - f(0, Dt)), 4, 0.02); }
      }
    }
    check('σ² = ΔR_p² + 2Dt (nm)', TB.sigma(64.2, 2.515e-11), Math.sqrt(64.2 ** 2 + 2 * 2515), 1e-12);
    { const r = IM.range('B', 'Si', 200), Dt = 2e-11, sg = TB.sigma(r.dRp, Dt), eq7 = x => Q / (Math.sqrt(2 * Math.PI) * sg * 1e-7) * Math.exp(-((x - r.Rp) ** 2) / (2 * sg * sg));
      for (const x of [r.Rp - sg, r.Rp, r.Rp + 2 * sg]) check(`far from the surface: textbook eq. 7 (B 200 keV, x = ${x.toFixed(0)} nm)`, TB.profile(x, Q, r.Rp, r.dRp, Dt), eq7(x), 1e-3); }
    { const r = IM.range('As', 'Si', 10), Dt = 1e-10, half = x => TB.dose(Q, r.Rp, r.dRp) / Math.sqrt(Math.PI * Dt) * Math.exp(-x * x * 1e-14 / (4 * Dt));
      for (const x of [0, 100, 300]) check(`√(2Dt) ≫ R_p: one-sided Gaussian Q/√(πDt)·exp(−x²/4Dt) (As 10 keV, x = ${x} nm)`, TB.profile(x, Q, r.Rp, r.dRp, Dt), half(x), 0.02); }
    { const r = IM.range('B', 'Si', 50), j = TB.junctions(x => TB.profile(x, Q, r.Rp, r.dRp, 0), TB.NB, r.Rp + 8 * r.dRp);
      check('junction of the as-implanted profile = formula of the implant page (nm)', j.deep, IM.junctions(Q, r.Rp, r.dRp, TB.NB)[1], 1e-6);
      truth('… and no second junction: the surface is above the background', j.shallow === null);
      const r2 = IM.range('B', 'Si', 200), j2 = TB.junctions(x => TB.profile(x, Q, r2.Rp, r2.dRp, 0), TB.NB, r2.Rp + 8 * r2.dRp), ref = IM.junctions(Q, r2.Rp, r2.dRp, TB.NB);
      check('200 keV: buried layer, shallow junction too (nm)', j2.shallow, ref[0], 1e-6); check('… and the deep one (nm)', j2.deep, ref[1], 1e-6); }
    check('dose inside the silicon, B 10 keV (limitations: 4 % left out)', TB.dose(1, 40.0, 23.1), 0.958, 0, 0.001); }
  // the page's assumptions over the whole range of its controls
  { let peakMax = 0, deepest = 0, ok = true, peakAfter = 0, needMin = Infinity;
    for (const ion of ['B', 'P', 'As']) for (const E of [10, 14, 20, 30, 50, 80, 120, 200]) {
      const r = IM.range(ion, 'Si', E); peakMax = Math.max(peakMax, IM.peak(TB.DOSE, r.dRp));
      const hot = { T: 1200, t: 28800, r: 0.1, ramps: true }, cold = { T: 800, t: 1, r: 400, ramps: false };
      for (const steps of [[cold], [hot], [hot, hot], [cold, hot]]) {
        const S = TB.solve(ion, E, steps), nS = steps.length, j = S.junc[nS];
        if (j.deep === null || S.junc[0].deep === null) ok = false; else deepest = Math.max(deepest, j.deep);
        peakAfter = Math.max(peakAfter, ...S.peak);
        needMin = Math.min(needMin, Math.max(1.45 * Math.max(S.junc[0].deep, j.deep), S.Rp + 3 * S.sig[nS]));
      }
    }
    truth(`the example implant stays intrinsic: highest peak ${peakMax.toExponential(2)} cm⁻³ < n_i(800 °C) = ${DF.ni(800).toExponential(2)} cm⁻³`, peakMax < DF.ni(800));
    { let worst = 0, who = '';                                                 // every energy of the slider, not only the list above
      for (const ion of ['B', 'P', 'As']) for (let i = 0; i <= 300; i++) { const E = 10 * 20 ** (i / 300), pk = IM.peak(TB.DOSE, IM.range(ion, 'Si', E).dRp); if (pk > worst) { worst = pk; who = `${ion} ${E.toFixed(0)} keV`; } }
      check(`limitations: the closest approach to n_i is arsenic at 10 keV and 800 °C, 0.4 n_i (${who})`, worst / DF.ni(800), 0.43, 0, 0.01); truth('… and it is that implant', who === 'As 10 keV');
      const c = worst / DF.ni(800), nn = c / 2 + Math.sqrt(c * c / 4 + 1), a = arr(0.011, 3.44, 800), b = arr(31.0, 4.15, 800);      // n/n_i from neutrality; D = D⁰ + D⁻·(n/n_i)
      check('header: there D of arsenic is 14 % above the intrinsic value', (a + b * nn) / (a + b) - 1, 0.14, 0, 0.005);
      check('header: from 1000 °C up no peak is above 0.12 n_i', worst / DF.ni(1000), 0.12, 0, 0.005); }
    check('n_i(800 °C) as quoted on the page (cm⁻³)', DF.ni(800), 2e18, 0.03); check('n_i(1000 °C) as quoted on the page (cm⁻³)', DF.ni(1000), 7e18, 0.03);
    truth('every recipe within the sliders leaves a junction', ok);
    truth(`figure: the deepest junction (${deepest.toFixed(0)} nm) fits the widest depth axis (15 µm) with its margin`, 1.45 * deepest < 15000);
    truth(`figure: the narrowest profile needs ${needMin.toFixed(0)} nm, within the smallest depth axis (60 nm)`, needMin < 60);
    truth(`figure: no peak (${peakAfter.toExponential(2)} cm⁻³) above the concentration axis (1e18)`, peakAfter < 1e18); }
  // tour: every number of a question, a task or an explanation
  { const one = { T: 1000, t: 1800, r: 100, ramps: false }, S1 = TB.solve('B', 50, [one]), S2 = TB.solve('B', 50, [one, one]);
    check('step 1: D_B(1000 °C) (cm²/s)', S1.parts[0].D, 1.4e-14, 0.005); check('step 1: straggle (nm)', S1.dRp, 64.2, 1e-9);
    check('step 1: σ after 30 min at 1000 °C (nm)', S1.sig[1], 95.7, 0, 0.05); check('step 1: junction before (nm)', S1.junc[0].deep, 359, 0, 0.5); check('step 1: junction after (nm)', S1.junc[1].deep, 436, 0, 0.5);
    const L1 = TB.length(S1.total);
    check('step 2: √(Dt) of one step (nm)', L1, 50.15, 0, 0.01); check('step 2: option "twice as far" (nm)', 2 * L1, 100, 0, 0.5); check('step 2: √2 times as far (nm)', TB.length(S2.total), 70.9, 0, 0.05);
    check('step 2: √(D₁t₁ + D₂t₂) = √2·√(Dt)', TB.length(S2.total), Math.SQRT2 * L1, 1e-12);
    check('step 2: σ after both (nm)', S2.sig[2], 119, 0, 0.5); check('step 2: junction after both (nm)', S2.junc[2].deep, 490, 0, 0.5);
    const tEq = TB.D('B', 900) * 1800 / TB.D('B', 1100);
    check('step 3: time at 1100 °C for the D·t of 30 min at 900 °C (s)', tEq, 11.6, 0, 0.05);
    check('step 3: D(1100 °C)/D(900 °C)', TB.D('B', 1100) / TB.D('B', 900), 155, 0, 0.5);
    check('step 3: distractor "like the absolute temperature" (min)', 1800 * 1173.15 / 1373.15 / 60, 25.6, 0, 0.05);
    { const b = TB.budget('B', [{ T: 900, t: 1800, r: 1, ramps: false }, { T: 1100, t: tEq, r: 1, ramps: false }]); check('step 3: the two steps are equal', b.parts[1].total / b.parts[0].total, 1, 1e-12); }
    const tEq2 = TB.D('B', 900) * 1800 / TB.D('B', 1050);
    check('step 4: solution, hold at 1050 °C (s)', tEq2, 35.5, 0, 0.05);
    check('step 4: "50 °C less cost 3.1 times the time"', TB.D('B', 1100) / TB.D('B', 1050), 3.1, 0, 0.05);
    truth('step 4: the task starts outside its goal (step 2 is still at 1100 °C) and the goal band of ±10 % is wider than two steps of the time slider', 28800 ** (2 / 300) < 1.1 / 0.9 && tEq < 0.9 * tEq2);
    const sp = TB.step('B', { T: 1050, t: 1, r: 100, ramps: true });
    check('step 5: the ramps raise D·t of the 1 s spike about 1.8-fold', sp.total / sp.hold, 1.8, 0, 0.05);
    check('step 5: one ramp at 100 °C/s counts like 0.41 s at 1050 °C', TB.rampSeconds('B', 1050, 100), 0.41, 0, 0.005);
    check('step 5: 50 °C below the peak D is 30 % of its peak value', TB.D('B', 1000) / TB.D('B', 1050), 0.30, 0, 0.005);
    check('step 5: √(2Dt) of the spike (nm)', Math.SQRT2 * TB.length(sp.total), 4.1, 0, 0.05);
    const hot = TB.step('B', { T: 1060, t: 1, r: 100, ramps: true });
    check('step 6: +10 °C raises D by 26 %', TB.D('B', 1060) / TB.D('B', 1050) - 1, 0.26, 0, 0.005);
    check('step 6: … and the D·t of the spike by 27 %, more than D, because each ramp counts for longer at the hotter peak', hot.total / sp.total - 1, 0.267, 0, 0.002);
    truth('step 6: … the ramp seconds grow with the peak (0.405 s → 0.411 s) and D·t grows more than D', TB.rampSeconds('B', 1060, 100) > TB.rampSeconds('B', 1050, 100) && hot.total / sp.total > TB.D('B', 1060) / TB.D('B', 1050));
    check('step 6: … and the length of the spike by 13 % (the square root of 1.27)', Math.sqrt(hot.total / sp.total) - 1, 0.126, 0, 0.002);
    check('step 6: a single degree makes 1.2 %', Math.sqrt(TB.step('B', { T: 1051, t: 1, r: 100, ramps: true }).total / sp.total) - 1, 0.012, 0, 0.0004);
    check('step 6: Arrhenius slope of the length at 1050 °C, E_a/(2kT²) (per °C; reported for the junction depth: 0.01)', 3.5 / (2 * kB * K(1050) ** 2), 0.0116, 0, 0.0002);
    const heat = E => { const S = TB.solve('B', E, [{ T: 1000, t: 600, r: 1, ramps: false }]); return 1 - S.dRp ** 2 / S.sig[1] ** 2; };
    check('step 7: 10 min at 1000 °C make up 29 % of σ² at 50 keV', heat(50), 0.29, 0, 0.005);
    truth('step 7: the goal (more than half) is not met at the start, is met by the solution (15 keV) and from 22 keV down', heat(50) < 0.5 && heat(15) > 0.5 && heat(22) > 0.5 && heat(23.5) < 0.5); }
  // page: table and exercises
  { const D = TB.D;
    [['B', 9.2e-16, 1.40e-14, 1.43e-13], ['P', 7.6e-16, 1.34e-14, 1.55e-13], ['As', 6.4e-17, 1.42e-15, 2.08e-14]].forEach(([d, a, b, c]) => { check(`table: D_${d}(900 °C)`, D(d, 900), a, 0.007); check(`table: D_${d}(1000 °C)`, D(d, 1000), b, 0.004); check(`table: D_${d}(1100 °C)`, D(d, 1100), c, 0.004); });
    check('note: ×15 from 900 to 1000 °C', D('B', 1000) / D('B', 900), 15, 0, 0.5); check('note: ×10 from 1000 to 1100 °C', D('B', 1100) / D('B', 1000), 10, 0, 0.5); check('note: ×7 from 1100 to 1200 °C', D('B', 1200) / D('B', 1100), 7, 0, 0.5);
    check('exercise 1: drive-in at 1100 °C (h)', 3.7e-9 / D('B', 1100) / 3600, 7.2, 0, 0.05); check('exercise 1: at 1150 °C with the D printed in the task, 4.0e-13 (h)', 3.7e-9 / 4.0e-13 / 3600, 2.6, 0, 0.05); check('exercise 1: … in seconds', 3.7e-9 / 4.0e-13, 9.3e3, 0, 50); check('exercise 1: D_B(1150 °C)', D('B', 1150), 4.0e-13, 0.01);
    const a = D('B', 900) * 1800, b = D('B', 1050) * 10;
    check('exercise 2: oxidation D·t (cm²)', a, 1.66e-12, 0.003); check('exercise 2: anneal D·t (cm²)', b, 4.66e-13, 0.003); check('exercise 2: ratio', a / b, 3.6, 0, 0.05);
    check('exercise 2: both (nm)', TB.length(a + b), 14.6, 0, 0.05); check('exercise 2: oxidation alone (nm)', TB.length(a), 12.9, 0, 0.05);
    check('exercise 3: first-order ramp, 10 °C/min at 1000 °C (s)', TB.rampSecondsApprox('B', 1000, 1 / 6), 240, 0, 1); check('exercise 3: exact (s)', TB.rampSeconds('B', 1000, 1 / 6), 226, 0, 0.5);
    check('exercise 3: two ramps (min)', 2 * TB.rampSeconds('B', 1000, 1 / 6) / 60, 7.5, 0, 0.05); check('exercise 3: 25 % more D·t', 2 * TB.rampSeconds('B', 1000, 1 / 6) / 1800, 0.25, 0, 0.005); check('exercise 3: 12 % more length', Math.sqrt(1 + 2 * TB.rampSeconds('B', 1000, 1 / 6) / 1800) - 1, 0.12, 0, 0.005);
    const r10 = IM.range('B', 'Si', 10), r200 = IM.range('B', 'Si', 200), need = r => 0.21 * r.dRp ** 2;
    check('exercise 4: ΔR_p at 10 keV (nm)', r10.dRp, 23.1, 1e-9); check('exercise 4: 2Dt (nm²)', need(r10), 112, 0, 0.5); check('exercise 4: Dt (cm²)', need(r10) / 2 * 1e-14, 5.6e-13, 0.005);
    check('exercise 4: time at 1000 °C (s)', need(r10) / 2 * 1e-14 / D('B', 1000), 40, 0, 0.5); check('exercise 4: ΔR_p at 200 keV (nm)', r200.dRp, 117, 0, 0.5);
    check('exercise 4: 2Dt at 200 keV (nm²)', need(r200), 2870, 0, 5); check('exercise 4: time (s)', need(r200) / 2 * 1e-14 / D('B', 1000), 1030, 0, 5); check('exercise 4: 26 times as long', need(r200) / need(r10), 26, 0, 0.5); }
}

section('Sputter yield (Yamamura & Tawara 1995, eqs. 15–22; angular formula of Yamamura, Itikawa & Itoh as in Gorrilla et al. 2008; measured: Maissel & Glang 1970, Cheney et al. 1963; NPL tables)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const SP = W('sputtering'), I = SP.IONS, T = SP.TARGETS, RAD = Math.PI / 180;
  const Y = (i, t, E, th = 0) => SP.yieldAt(E, th, I[i], T[t]);
  // ---- the worked example of the report, sec. 7: 1 keV He on Au, with the masses it prints (4.002 and 195.1)
  { const He = { Z: 2, M: 4.002 }, Au = { ...T.Au, M: 195.1 };
    check('worked example: reduced energy ε', SP.epsilon(1000, He, Au), 0.0451, 0, 5e-5);
    check('… s_n(ε) (eq. 4)', SP.snTF(0.0451), 0.318, 0, 5e-4);
    check('… k_e (eq. 20)', SP.ke(He, Au), 2.96, 0, 5e-3);
    check('… S_n(E) (eq. 21)', SP.Sn(1000, He, Au), 19.15, 0, 0.03);
    check('… Γ (eq. 16) with W = 1.64', SP.Gamma(He, Au), 1.38, 0, 5e-3);
    check('… α* at M₂/M₁ = 48.75: the FIRST line of eq. 17, as the example uses it', SP.alphaStar(48.75), 3.37, 0, 0.02);
    check('… γ = 0.07878 (eq. 19; the value belongs to 4.002 and 195.1, although the report writes the expression with 4.003 and 197, which gives 0.0781)', SP.gamma(He, Au), 0.07878, 0, 1e-5);
    check('… threshold (eq. 18, eV)', SP.threshold(He, Au), 54.0, 0, 0.05);
    check('… Y = 0.140', SP.yield0(1000, He, Au), 0.140, 0, 1e-3); }
  check('α* is continuous at M₁ = M₂ (0.2525 and 0.253)', SP.alphaStar(1 + 1e-9), SP.alphaStar(1 - 1e-9), 0, 1e-3);
  check('E_th/U_s is continuous at M₁ = M₂ (6.7 both ways)', SP.threshold({ M: 50 }, { M: 50.0001, Us: 1 }), SP.threshold({ M: 50.0001 }, { M: 50, Us: 1 }), 1e-4);
  // ---- constants as the sources give them
  truth('Table 1 of the report: U_s, Q, W, s of the twelve targets', Object.entries(T).map(([k, t]) => [k, t.Us, t.Q, t.W, t.s].join(' ')).join('; ')
    === 'Al 3.39 1 2.17 2.5; Si 4.63 0.66 2.32 2.5; Ti 4.85 0.54 2.57 2.5; Cr 4.1 0.93 1.44 2.5; Ni 4.44 0.94 1.33 2.5; Cu 3.49 1 0.73 2.5; Mo 6.82 0.85 2.39 2.8; Ag 2.95 1.08 1.03 2.8; Ta 8.1 0.56 2.84 2.8; W 8.9 0.72 2.14 2.8; Pt 5.84 1.03 3.21 2.5; Au 3.81 1.08 1.64 2.8');
  truth('atomic numbers; atomic weights within 0.01 u of IUPAC 2024 (Ar and Si inside their intervals)', Object.values(T).map(t => t.Z).join() === '13,14,22,24,28,29,42,47,73,74,78,79' && Object.values(I).map(i => i.Z).join() === '10,18,36,54'
    && I.Ar.M >= 39.792 && I.Ar.M <= 39.963 && T.Si.M >= 28.084 && T.Si.M <= 28.086 && Math.abs(T.Cu.M - 63.546) < 1e-9 && Math.abs(I.Xe.M - 131.293) < 1e-9 && Math.abs(T.W.M - 183.84) < 1e-9);
  truth('densities of the NPL sheet (g/cm³)', Object.values(T).map(t => t.rho).join() === '2.698,2.329,4.508,7.194,8.907,8.933,10.222,10.5,16.67,19.254,21.45,19.281');
  truth('the handbook table of measured argon yields: 45 values, 200 eV to 10 keV, every target has the 200 and 600 eV columns', Object.values(SP.MEASURED).reduce((a, r) => a + r.length, 0) === 45
    && Object.keys(SP.MEASURED).join() === Object.keys(T).join() && Object.values(SP.MEASURED).every(r => r[0][0] === 200 && r[1][0] === 600 && r.every(([E]) => [200, 600, 1000, 2000, 5000, 10000].includes(E))));
  truth('… copper row 1.1, 2.3, 3.2, 4.3, 5.5, 6.6; tungsten 0.3, 0.6, 1.1 (5 keV); silver 1.6, 3.4, 8.8 (10 keV)', SP.MEASURED.Cu.map(r => r[1]).join() === '1.1,2.3,3.2,4.3,5.5,6.6' && JSON.stringify(SP.MEASURED.W) === '[[200,0.3],[600,0.6],[5000,1.1]]' && JSON.stringify(SP.MEASURED.Ag) === '[[200,1.6],[600,3.4],[10000,8.8]]');
  truth('measured thresholds (Stuart & Wehner): Cu 17/17/16/15, Al 13/13/15/18, W 35/33/30/30 eV for Ne/Ar/Kr/Xe; no entry for Si', ['Cu', 'Al', 'W'].map(k => Object.values(SP.MEAS_TH[k]).join('/')).join(' ') === '17/17/16/15 13/13/15/18 35/33/30/30' && !SP.MEAS_TH.Si && Object.keys(SP.MEAS_TH).length === 11);
  // ---- the curve against the measured table and against the NPL tables (500 eV, 1, 2, 5, 10 keV)
  { let lo = 9, hi = 0, close = 0, m = 0;
    for (const k of Object.keys(SP.MEASURED)) for (const [E, y] of SP.MEASURED[k]) { const r = Y('Ar', k, E) / y; lo = Math.min(lo, r); hi = Math.max(hi, r); m++; if (r > 0.75 && r < 1.25) close++; }
    check('curve over measured argon yield, smallest ratio (page: 0.50)', lo, 0.50, 0, 0.005); check('… largest (page: 1.60)', hi, 1.60, 0, 0.005);
    check('… values within 25 % (page: 35 of 45)', close, 35, 0, 0); }
  const NPL_E = [500, 1000, 2000, 5000, 10000], NPL = {
    Ne0: { Al: [0.765, 1.069, 1.355, 1.619, 1.652], Si: [0.427, 0.618, 0.799, 0.968, 0.994], Ti: [0.465, 0.666, 0.862, 1.059, 1.111], Cr: [0.895, 1.262, 1.623, 1.997, 2.116], Ni: [0.972, 1.385, 1.794, 2.232, 2.391], Cu: [1.26, 1.761, 2.259, 2.802, 3.012], Mo: [0.467, 0.7, 0.935, 1.185, 1.28], Ag: [1.368, 1.922, 2.496, 3.176, 3.522], Ta: [0.293, 0.469, 0.651, 0.853, 0.937], W: [0.289, 0.469, 0.655, 0.858, 0.941], Pt: [0.572, 0.885, 1.216, 1.599, 1.784], Au: [0.943, 1.401, 1.891, 2.491, 2.819] },
    Ne45: { Al: [1.381, 1.879, 2.351, 2.796, 2.857], Si: [0.837, 1.146, 1.439, 1.714, 1.751], Ti: [0.801, 1.127, 1.446, 1.775, 1.871], Cr: [1.43, 2.019, 2.606, 3.241, 3.466], Ni: [1.531, 2.184, 2.845, 3.578, 3.87], Cu: [1.942, 2.732, 3.536, 4.446, 4.834], Mo: [0.774, 1.131, 1.491, 1.88, 2.032], Ag: [2.05, 2.886, 3.768, 4.841, 5.414], Ta: [0.48, 0.732, 0.99, 1.274, 1.393], W: [0.474, 0.73, 0.993, 1.278, 1.393], Pt: [0.867, 1.308, 1.773, 2.317, 2.584], Au: [1.372, 2.016, 2.71, 3.571, 4.053] },
    Ar0: { Al: [0.992, 1.538, 2.137, 2.904, 3.358], Si: [0.538, 0.874, 1.248, 1.732, 2.02], Ti: [0.577, 0.901, 1.261, 1.733, 2.025], Cr: [1.131, 1.723, 2.379, 3.245, 3.793], Ni: [1.283, 1.963, 2.724, 3.74, 4.398], Cu: [1.751, 2.605, 3.556, 4.829, 5.662], Mo: [0.861, 1.369, 1.948, 2.725, 3.229], Ag: [2.604, 3.808, 5.176, 7.078, 8.41], Ta: [0.664, 1.083, 1.572, 2.245, 2.691], W: [0.664, 1.097, 1.603, 2.296, 2.75], Pt: [1.265, 1.989, 2.834, 4.023, 4.849], Au: [2.008, 3.032, 4.229, 5.945, 7.189] },
    Ar45: { Al: [1.801, 2.71, 3.708, 5.007, 5.797], Si: [1.063, 1.627, 2.251, 3.063, 3.554], Ti: [1.023, 1.551, 2.139, 2.92, 3.416], Cr: [1.823, 2.765, 3.825, 5.258, 6.198], Ni: [2.013, 3.082, 4.298, 5.962, 7.081], Cu: [2.669, 4.003, 5.518, 7.604, 9.024], Mo: [1.377, 2.153, 3.042, 4.257, 5.064], Ag: [3.774, 5.572, 7.653, 10.619, 12.761], Ta: [1.005, 1.603, 2.301, 3.27, 3.923], W: [1.001, 1.617, 2.336, 3.329, 3.99], Pt: [1.792, 2.802, 3.992, 5.689, 6.891], Au: [2.767, 4.191, 5.878, 8.34, 10.164] },
    Xe0: { Al: [0.804, 1.674, 2.88, 4.927, 6.718], Si: [0.387, 0.896, 1.631, 2.907, 4.035], Ti: [0.544, 1.086, 1.829, 3.087, 4.188], Cr: [1.103, 2.071, 3.368, 5.545, 7.448], Ni: [1.162, 2.168, 3.52, 5.796, 7.797], Cu: [1.598, 2.811, 4.41, 7.07, 9.4], Mo: [0.801, 1.52, 2.495, 4.148, 5.606], Ag: [2.99, 4.875, 7.319, 11.393, 15.002], Ta: [0.957, 1.742, 2.8, 4.604, 6.214], W: [0.961, 1.776, 2.879, 4.765, 6.447], Pt: [1.923, 3.293, 5.109, 8.196, 10.968], Au: [3.104, 5.034, 7.56, 11.835, 15.694] },
    Xe45: { Al: [1.767, 3.314, 5.393, 8.89, 11.964], Si: [0.993, 1.937, 3.231, 5.427, 7.365], Ti: [1.871, 2.64, 3.825, 5.862, 7.661], Cr: [2.567, 4.126, 6.227, 9.762, 12.883], Ni: [2.39, 4.016, 6.189, 9.858, 13.12], Cu: [2.902, 4.839, 7.385, 11.658, 15.455], Mo: [1.453, 2.579, 4.09, 6.655, 8.941], Ag: [4.445, 7.246, 10.919, 17.145, 22.766], Ta: [1.422, 2.538, 4.041, 6.625, 8.96], W: [1.417, 2.57, 4.131, 6.818, 9.246], Pt: [2.634, 4.52, 7.044, 11.395, 15.366], Au: [4.137, 6.779, 10.284, 16.32, 21.864] },
  };
  { const span = (ion, from = 0) => { let a0 = 9, b0 = 0, a45 = 9, b45 = 0;
      for (const k of Object.keys(T)) NPL_E.forEach((E, j) => { const r = Y(ion, k, E) / NPL[ion + '0'][k][j]; a0 = Math.min(a0, r); b0 = Math.max(b0, r);
        if (E >= from) { const q = SP.angular(45, E, I[ion], T[k]) / (NPL[ion + '45'][k][j] / NPL[ion + '0'][k][j]); a45 = Math.min(a45, q); b45 = Math.max(b45, q); } });
      return { a0, b0, a45, b45 }; };
    const ne = span('Ne'), ar = span('Ar'), xe = span('Xe'), xe2 = span('Xe', 2000);
    truth('curve over the NPL table at normal incidence: 0.53 to 1.67 for Ne, Ar and Xe on the twelve targets (page)', Math.abs(Math.min(ne.a0, ar.a0, xe.a0) - 0.53) < 0.005 && Math.abs(Math.max(ne.b0, ar.b0, xe.b0) - 1.67) < 0.005);
    truth('… argon alone: 0.60 to 1.18', Math.abs(ar.a0 - 0.60) < 0.005 && Math.abs(ar.b0 - 1.18) < 0.005);
    truth('angular factor at 45° over the NPL ratio, with the f_s of each target: argon within 0.3 % (page)', ar.a45 > 0.997 && ar.b45 < 1.003);
    const at45 = (ion, k, from = 0) => NPL_E.map((E, j) => (E >= from ? SP.angular(45, E, I[ion], T[k]) / (NPL[ion + '45'][k][j] / NPL[ion + '0'][k][j]) : 1)), low = (ion, k, from) => 1 - Math.min(...at45(ion, k, from)), off = (ion, k) => Math.max(...at45(ion, k).map(q => Math.abs(q - 1)));
    truth('… neon within 0.3 % on Ti to Au, up to 3.2 % low on Al and 4.9 % low on Si, both at 500 eV (page: 3 % and 5 %)', ['Ti', 'Cr', 'Ni', 'Cu', 'Mo', 'Ag', 'Ta', 'W', 'Pt', 'Au'].every(k => off('Ne', k) < 0.003)
      && Math.abs(low('Ne', 'Al') - 0.032) < 0.0006 && Math.abs(low('Ne', 'Si') - 0.049) < 0.0006 && at45('Ne', 'Al')[0] === Math.min(...at45('Ne', 'Al')) && at45('Ne', 'Si')[0] === Math.min(...at45('Ne', 'Si')) && ne.b45 < 1.003);
    truth('… xenon within 0.5 % on Al, Si, Ta, W, Pt and Au (page)', ['Al', 'Si', 'Ta', 'W', 'Pt', 'Au'].every(k => off('Xe', k) < 0.0055) && xe.b45 < 1.003);
    truth('… xenon low by up to 1.7 % on Ag, 6.6 % on Mo, 13 % on Cu, 19 % on Ni, 26 % on Cr and 43 % on Ti, each at 500 eV (page: 2, 7, 13, 19, 26, 43 %)', [['Ag', 0.017], ['Mo', 0.066], ['Cu', 0.129], ['Ni', 0.193], ['Cr', 0.261], ['Ti', 0.426]].every(([k, d]) => Math.abs(low('Xe', k) - d) < 0.0006 && at45('Xe', k)[0] === Math.min(...at45('Xe', k))));
    truth('… from 2 keV xenon is at most 16 % low (Ti at 2 keV: 15.5 %)', Math.abs(1 - xe2.a45 - 0.155) < 0.0006 && Math.abs(low('Xe', 'Ti', 2000) - 0.155) < 0.0006);
    truth('… Ta, W, Pt and Au: within 0.3 % for all three gases (page)', ['Ta', 'W', 'Pt', 'Au'].every(k => ['Ne', 'Ar', 'Xe'].every(ion => off(ion, k) < 0.003)));
    truth('… the three pairs more than 15 % low at 500 eV are Xe on Ti, Cr and Ni', Object.keys(T).filter(k => SP.angular(45, 500, I.Xe, T[k]) / (NPL.Xe45[k][0] / NPL.Xe0[k][0]) < 0.85).join() === 'Ti,Cr,Ni'); }
  // ---- thresholds
  check('threshold of the fit, Ar → Cu (eV; exercise 2: 16.9, measured 17)', SP.threshold(I.Ar, T.Cu), 16.9, 0, 0.05);
  check('… its factors: 1 + 5.7·M₁/M₂ = 4.58 and γ = 0.948', (1 + 5.7 * I.Ar.M / T.Cu.M) / SP.gamma(I.Ar, T.Cu), 4.58 / 0.948, 2e-3);
  check('… Ar → Al 24 eV (measured 13)', SP.threshold(I.Ar, T.Al), 24, 0, 0.5); check('… Xe → Al 40 eV (measured 18)', SP.threshold(I.Xe, T.Al), 40, 0, 0.5);
  truth('measured thresholds are "roughly 4 H": 3.2 to 5.4 times U_s for argon', Object.keys(SP.MEAS_TH).every(k => { const r = SP.MEAS_TH[k].Ar / T[k].Us; return r > 3.15 && r < 5.45; }));
  truth('measured thresholds change by at most 5 eV from Ne to Xe; those of the fit rise with the ion mass on every target lighter than krypton', Object.values(SP.MEAS_TH).every(r => Math.max(...Object.values(r)) - Math.min(...Object.values(r)) <= 5)
    && ['Al', 'Si', 'Ti', 'Cr', 'Ni', 'Cu'].every(k => SP.threshold(I.Ar, T[k]) < SP.threshold(I.Kr, T[k]) && SP.threshold(I.Kr, T[k]) < SP.threshold(I.Xe, T[k])));
  truth('table of the page: fit thresholds for argon 24, 32, 28, 22, 22, 17, 28, 12, 31, 34, 22, 15 eV', Object.keys(T).map(k => SP.threshold(I.Ar, T[k]).toFixed(0)).join() === '24,32,28,22,22,17,28,12,31,34,22,15');
  truth('… yields at 500 eV 0.91, 0.41, 0.47, 1.10, 1.11, 1.68, 0.67, 2.70, 0.40, 0.44, 1.25, 2.16', Object.keys(T).map(k => Y('Ar', k, 500).toFixed(2)).join() === '0.91,0.41,0.47,1.10,1.11,1.68,0.67,2.70,0.40,0.44,1.25,2.16');
  truth('… erosion at 1 mA/cm² 57, 31, 31, 49, 45, 74, 39, 173, 27, 26, 71, 137 nm/min', Object.keys(T).map(k => (60 * SP.erosionRate(1, Y('Ar', k, 500), T[k])).toFixed(0)).join() === '57,31,31,49,45,74,39,173,27,26,71,137');
  // ---- shape of the curve (handbook, p. 3-15): zero below the threshold, rising, a flat maximum, then falling
  truth('no yield at or below the threshold, a positive one just above', Object.keys(I).every(i => Object.keys(T).every(k => { const Eth = SP.threshold(I[i], T[k]); return SP.yield0(Eth, I[i], T[k]) === 0 && SP.yield0(0.5 * Eth, I[i], T[k]) === 0 && SP.yield0(1.05 * Eth, I[i], T[k]) > 0; })));
  truth('finite and never negative for every pair from 10 eV to 50 keV; rising up to the maximum', Object.keys(I).every(i => Object.keys(T).every(k => { let prev = 0, top = 0, ok = true, fell = false;
    for (let j = 0; j <= 300; j++) { const y = SP.yield0(10 * 5000 ** (j / 300), I[i], T[k]); if (!isFinite(y) || y < 0) ok = false; if (y < prev - 1e-12) fell = true; else if (fell && y > prev + 1e-9) ok = false; prev = y; top = Math.max(top, y); }
    return ok && top < 30; })));
  { let b = 0, be = 0; for (let j = 0; j <= 4000; j++) { const E = 10 * 5000 ** (j / 4000), y = Y('Ar', 'Cu', E); if (y > b) { b = y; be = E; } }
    check('Ar → Cu: largest yield (tour: 6.50)', b, 6.50, 0, 0.005); check('… near 40 keV (tour)', be, 40400, 0.02); }
  // ---- angle of incidence: the example of Gorrilla et al. (Xe → Al, 220 eV, f_s = 1.8, a = 0.1052 Å, R₀ = 2.56 Å)
  check('screening length a for Xe–Al (Å)', SP.screening(I.Xe, T.Al), 0.1052, 0, 5e-5);
  check('R₀ = N^(−1/3) for Al (Å; the example rounds to 2.56)', SP.R0(T.Al), 2.56, 0, 0.01);
  check('example: f = 7.84 with the f_s = 1.8 of the example', SP.fExp(220, I.Xe, T.Al, SP.FS_EXAMPLE), 7.84, 0, 5e-3);
  check('example: Σ = f·cos θ_opt = 4.01 with R₀ = 2.56 Å', SP.fExp(220, I.Xe, T.Al, SP.FS_EXAMPLE) * Math.cos(SP.thetaOpt(220, I.Xe, T.Al, 2.56) * RAD), 4.01, 0, 5e-3);
  check('… ζ of the example (0.43; the page uses the formula for ζ ≥ 0.4)', SP.zeta(220, I.Xe, T.Al), 0.427, 0, 1e-3);
  truth('f_s of the twelve targets (back-calculated, see below; table of the page): 1.85, 1.85, 1.78, 1.76, 1.73, 1.71, 1.57, 1.52, 1.29, 1.28, 1.25, 1.25; the example value 1.8 is kept for the test only', Object.values(T).map(t => t.fs.toFixed(2)).join() === '1.85,1.85,1.78,1.76,1.73,1.71,1.57,1.52,1.29,1.28,1.25,1.25' && SP.FS_EXAMPLE === 1.8);
  truth('the exponent f uses the f_s of the target for every ion', Object.keys(I).every(i => Object.keys(T).every(k => Math.abs(SP.fExp(1000, I[i], T[k]) / SP.fExp(1000, I[i], T[k], 1) - T[k].fs) < 1e-12)));
  truth('ζ ≥ 0.4, i.e. E ≥ 2.78 × E_th-ang', SP.ZETA_MIN === 0.4 && Math.abs(SP.eAngMin(I.Ar, T.Cu) / SP.thresholdAng(I.Ar, T.Cu) - 1 / 0.36) < 1e-9);
  truth('angular factor: 1 at 0°, 0 at 90°, NaN below the limit, largest at θ_opt for every pair at 500 eV and 5 keV', Object.keys(I).every(i => Object.keys(T).every(k => [500, 5000].every(E => {
    if (!SP.angValid(E, I[i], T[k])) return isNaN(SP.angular(30, E, I[i], T[k]));
    const pk = SP.peak(E, I[i], T[k]); return SP.angular(0, E, I[i], T[k]) === 1 && SP.angular(90, E, I[i], T[k]) === 0 && Math.abs(pk.theta - SP.thetaOpt(E, I[i], T[k])) < 0.11 && pk.factor >= 1; }))));
  truth('the factor never exceeds 8.8 between 10 eV and 50 keV (the angle plot ranges up to 10, and 8.8 × 1.06 < 10)', Object.keys(I).every(i => Object.keys(T).every(k => { for (let j = 0; j <= 60; j++) { const E = 10 * 5000 ** (j / 60); if (SP.angValid(E, I[i], T[k]) && SP.peak(E, I[i], T[k]).factor > 8.8) return false; } return true; })) && SP.peak(5e4, I.Ne, T.Si).factor > 8.6);
  truth('with a tilted beam and an energy below the limit the yield is not a number (the page then shows the normal-incidence value)', isNaN(SP.yieldAt(40, 30, I.Ar, T.Cu)) && SP.yieldAt(40, 0, I.Ar, T.Cu) > 0 && SP.yieldAt(10, 30, I.Ar, T.Cu) === 0);
  // ---- copper under argon near 37 keV against the angle (Cheney et al., Appendix A)
  { const MA = SP.MEAS_ANGLE, at = th => { const r = MA.runs.filter(q => q[2] === th); return r.reduce((a, q) => a + q[3], 0) / r.length; };
    truth('ten runs: five at normal incidence (7.5, 5.5, 6.5, 6.1, 6.5), then 45°: 10.5, 60°: 16.9, 70°: 24.4, 80°: 15.2 and 14.5', MA.runs.map(r => `${r[2]}:${r[3]}`).join() === '0:7.5,0:5.5,0:6.5,0:6.1,0:6.5,45:10.5,60:16.9,70:24.4,80:15.2,80:14.5' && MA.ion === 'Ar' && MA.target === 'Cu');
    check('mean measured yield at normal incidence', MA.Y0, 6.42, 0, 1e-9);
    check('model at normal incidence, 37.9 keV: within 2 % of it', Y('Ar', 'Cu', 37900), MA.Y0, 0.02);
    for (const th of [45, 60, 70]) check(`Y(${th}°)/Y(0): model within 5 % of the measurement (tour step 8)`, SP.angular(th, 37000, I.Ar, T.Cu), at(th) / MA.Y0, 0.05);
    [[45, 1.63, 1.64, 0.003], [60, 2.51, 2.63, 0.048], [70, 3.65, 3.80, 0.039]].forEach(([th, mod, meas, lowBy]) => { check(`… at ${th}°: model ${mod} (page)`, SP.angular(th, 37000, I.Ar, T.Cu), mod, 0, 0.005); check(`… measured ${meas}`, at(th) / MA.Y0, meas, 0, 0.005);
      check(`… the model is ${(100 * lowBy).toFixed(1)} % low`, 1 - SP.angular(th, 37000, I.Ar, T.Cu) / (at(th) / MA.Y0), lowBy, 0, 0.0006); });
    { const g18 = th => { const z = SP.zeta(37000, I.Ar, T.Cu), f = 1.8 * (1 + 2.5 * (1 - z) / z), c = Math.cos(th * RAD); return c ** -f * Math.exp(-f * Math.cos(SP.thetaOpt(37000, I.Ar, T.Cu) * RAD) * (1 / c - 1)); };
      truth('… with f_s = 1.8 the formula would give 1.67, 2.63 and 3.91 (header of model.js)', [g18(45), g18(60), g18(70)].map(x => x.toFixed(2)).join() === '1.67,2.63,3.91'); }
    check('at 80° the measurement is 2.3 times the normal yield (page, tour)', at(80) / MA.Y0, 2.3, 0, 0.05); check('… where the formula gives 4.8', SP.angular(80, 37000, I.Ar, T.Cu), 4.8, 0, 0.05);
    truth('the highest measured yield is at 70°, 3.8 times the normal yield (tour)', MA.runs.reduce((a, q) => (q[3] > a[3] ? q : a))[2] === 70 && Math.abs(at(70) / MA.Y0 - 3.80) < 0.005);
    truth('the measured points are shown for Ar → Cu between 30 and 45 keV, which holds all ten runs', MA.runs.every(r => r[1] * 1000 >= 30000 && r[1] * 1000 <= 45000) && MA.Emin === 36000 && MA.Emax === 38500);
    // same report, block "Xenon, Copper": 13, 16.4, 15.3, 18.2, 16.5 at normal incidence and 30 keV, 26.5 at 45°
    check('Xe → Cu at 30 keV: the curve is 0.72 times the mean of five measured runs (15.9)', Y('Xe', 'Cu', 30000) / ((13 + 16.4 + 15.3 + 18.2 + 16.5) / 5), 0.72, 0, 0.02);
    check('… measured 45° over normal 1.67, model within 5 %', SP.angular(45, 30000, I.Xe, T.Cu), 26.5 / 15.88, 0.05); check('… model 1.62', SP.angular(45, 30000, I.Xe, T.Cu), 1.62, 0, 0.005); }
  // ---- erosion rate
  check('copper atoms per cm³', SP.density(T.Cu), 8.47e22, 1e-3);
  check('1 mA/cm² is 6.24e15 ions per cm² and second', 1e-3 / SP.E_CHARGE, 6.24e15, 1e-3);
  check('exercise 3: Cu under 500 eV Ar at 1 mA/cm² (nm/s)', SP.erosionRate(1, Y('Ar', 'Cu', 500), T.Cu), 1.24, 0, 0.005);
  check('exercise 4: 6 mm of copper at 20 mA/cm² (h)', 6e6 / SP.erosionRate(20, Y('Ar', 'Cu', 500), T.Cu) / 3600, 67, 0, 0.5);
  check('… the binding energy of the removed atoms takes 1.2 % of the ion energy', Y('Ar', 'Cu', 500) * T.Cu.Us / 500, 0.012, 0, 5e-4);
  { const cr = SP.erosionRate(5, 2.2, T.Cr) * 600, ni = SP.erosionRate(5, 2.2, T.Ni) * 600;       // Å/min
    check('exercise 5: 5 mA/cm², Y = 2.2, atomic density of Cr (Å/min)', cr, 4900, 0.01); check('… of Ni', ni, 4500, 0.01);
    truth('… which brackets the 5000 Å/min of the handbook within 10 %', ni > 4500 && cr < 5000 && cr > ni);
    check('… deposit of 1.6 mm in 160 h (Å/min)', 1.6e7 / (160 * 60), 1700, 0.02); }
  check('exercise 1: γ for Ar on Cu', SP.gamma(I.Ar, T.Cu), 0.95, 0, 0.005); check('… Ar on W', SP.gamma(I.Ar, T.W), 0.59, 0, 0.005); check('… Xe on W', SP.gamma(I.Xe, T.W), 0.97, 0, 0.005);
  check('… yields at 500 eV on tungsten: Ar', Y('Ar', 'W', 500), 0.44, 0, 0.005); check('… Xe', Y('Xe', 'W', 500), 0.59, 0, 0.005);
  check('exercise 6: Ar → Cu, 500 eV, 60°: factor', SP.angular(60, 500, I.Ar, T.Cu), 1.85, 0, 0.005); check('… 1.849 before rounding', SP.angular(60, 500, I.Ar, T.Cu), 1.849, 0, 0.0005); check('… depth per time changes by 0.92', SP.angular(60, 500, I.Ar, T.Cu) * 0.5, 0.92, 0, 0.005);
  { const v0 = 60 * SP.erosionRate(1, Y('Ar', 'Cu', 500), T.Cu), v60 = 60 * SP.erosionRate(1, Y('Ar', 'Cu', 500, 60), T.Cu);       // nm/min; J is the current density on the target surface
    check('… (a) same current density on the surface: 74 nm/min at 0°', v0, 74, 0, 0.5); check('… 137 nm/min at 60° (also tour step 7)', v60, 137, 0, 0.5);
    check('… (b) same beam, J·cos 60° on the surface: 69 nm/min (tour step 7: 68.6)', v60 * Math.cos(60 * RAD), 68.6, 0, 0.05); }
  { const pk = SP.peak(500, I.Ar, T.Si); check('… silicon at 500 eV: largest yield at 66°', pk.theta, 66, 0, 0.3); check('… factor 3.2', pk.factor, 3.2, 0, 0.05); }
  // ---- tour: every number of a question or a task
  check('step 1: ten Ar ions of 500 eV remove 17 Cu atoms', Math.round(10 * Y('Ar', 'Cu', 500)), 17, 0, 0);
  truth('step 2: 12 eV is more than three times U_s of copper, below the threshold of the fit and below the measured one', 12 > 3 * T.Cu.Us && 12 < 4 * T.Cu.Us && 12 < SP.threshold(I.Ar, T.Cu) && 12 < SP.MEAS_TH.Cu.Ar && Y('Ar', 'Cu', 12) === 0);
  check('… option "about 42 times fewer"', 500 / 12, 42, 0, 0.5); check('… measured threshold over binding energy (text: 4.9)', SP.MEAS_TH.Cu.Ar / T.Cu.Us, 4.9, 0, 0.05);
  { const r = Y('Ar', 'Cu', 5000) / Y('Ar', 'Cu', 500); check('step 3: ten times the energy gives 2.8 times the yield ("about three times")', r, 2.8, 0, 0.05); truth('… neither about ten times nor smaller', r > 2.5 && r < 3.5); }
  { const best = SP.cheapest(I.Ar, T.Cu, 5e4), cost = E => E / Y('Ar', 'Cu', E);
    check('step 4: cheapest energy for Ar → Cu (eV)', best.E, 161, 0, 1); check('… costs 236 eV per atom', best.cost, 236, 0, 0.5);
    let brute = Infinity; for (let j = 0; j <= 20000; j++) brute = Math.min(brute, cost(17 * (5e4 / 17) ** (j / 20000)));
    check('… the search finds the minimum of a fine scan', best.cost, brute, 1e-5);
    const step = j => 10 * 5000 ** (j / 300), near = step(Math.round(300 * Math.log(best.E / 10) / Math.log(5000)));       // the log slider has 300 steps
    truth('… the slider step nearest to it solves the task (within 2 %), and so do at least five steps; the start at 5 keV does not', cost(near) <= 1.02 * best.cost && Array.from({ length: 301 }, (_, j) => step(j)).filter(E => cost(E) <= 1.02 * best.cost).length >= 5 && cost(5000) > 4 * best.cost);
    check('… 68 times the binding energy', best.cost / T.Cu.Us, 68, 0, 0.5); check('… 1.08 keV per atom at 5 keV', cost(5000), 1080, 0, 5); }
  { const r = Y('Ar', 'W', 500) / Y('Ar', 'Cu', 500); check('step 5: tungsten against copper at 500 eV ("about a quarter")', r, 0.27, 0, 0.01);
    check('… bound 2.6 times as strongly', T.W.Us / T.Cu.Us, 2.6, 0, 0.05); check('… 2.9 times as heavy', T.W.M / T.Cu.M, 2.9, 0, 0.05);
    truth('… the measured table agrees: 0.6 against 2.3 at 600 eV', SP.MEASURED.W[1].join() === '600,0.6' && SP.MEASURED.Cu[1].join() === '600,2.3'); }
  { const r = Y('Xe', 'Al', 500) / Y('Ar', 'Al', 500); check('step 6: xenon against argon on aluminium ("falls by about a fifth")', r, 0.82, 0, 0.01);
    truth('… the NPL tables agree in direction (0.804 against 0.992); on tungsten xenon gives more in both', NPL.Xe0.Al[0] < NPL.Ar0.Al[0] && Y('Xe', 'W', 500) > Y('Ar', 'W', 500) && NPL.Xe0.W[0] > NPL.Ar0.W[0]);
    check('… γ: 96 % for Ar on Al', SP.gamma(I.Ar, T.Al), 0.96, 0, 0.005); check('… 57 % for Xe on Al', SP.gamma(I.Xe, T.Al), 0.57, 0, 0.005); }
  { const g = SP.angular(60, 500, I.Ar, T.Cu); truth('step 7: at 60° the yield "nearly doubles" (1.85), and the question is asked where the formula is used', g > 1.8 && g < 2 && SP.angValid(500, I.Ar, T.Cu));
    check('… largest at 61.7°', SP.peak(500, I.Ar, T.Cu).theta, 61.7, 0, 0.11); check('… × 1.86 there', SP.peak(500, I.Ar, T.Cu).factor, 1.86, 0, 0.005); check('… ten ions remove 31 atoms at 60°', Math.round(10 * Y('Ar', 'Cu', 500, 60)), 31, 0, 0); }
  truth('step 8: 70° is a whole step of the angle slider, inside ± 2° of itself and inside the 0–85° range; the model there is within 5 % of the measurement (text: “within 5 % of the measured values” up to 70°)', Number.isInteger(SP.MEAS_ANGLE.runs[7][2]) && SP.MEAS_ANGLE.runs[7][2] === 70 && Math.abs(SP.angular(70, 37000, I.Ar, T.Cu) / 3.80 - 1) < 0.05);
  truth('step 9 keeps the angle of step 8 (70°) and its energy', SP.MEAS_ANGLE.runs.reduce((a, q) => (q[3] > a[3] ? q : a))[2] === 70);
  truth('step 9: silver erodes fastest and tungsten slowest under 500 eV argon', SP.fastestTarget(500, I.Ar) === 'Ag' && Object.keys(T).every(k => SP.erosionRate(1, Y('Ar', k, 500), T[k]) >= SP.erosionRate(1, Y('Ar', 'W', 500), T.W)));
  truth('… and the angle plot goes blank on silicon below 121 eV', Math.abs(SP.eAngMin(I.Ar, T.Si) - 121) < 1);
  // ---- independent re-check (second reader): statements added to the page and to the header of model.js
  { // step 6: "at this energy"; at 5 keV xenon gives more than argon on every target, in the model and in the NPL tables
    let lo = 500, hi = 5000; for (let k = 0; k < 60; k++) { const m = Math.sqrt(lo * hi); if (Y('Xe', 'Al', m) < Y('Ar', 'Al', m)) lo = m; else hi = m; }
    check('step 6: xenon overtakes argon on aluminium near 1.3 keV (model)', lo, 1270, 0, 15);
    truth('… at 5 keV xenon gives the higher yield on all twelve targets, in the model and in the NPL tables; on aluminium 3.23 against 2.54', Object.keys(T).every(k => Y('Xe', k, 5000) > Y('Ar', k, 5000) && NPL.Xe0[k][3] > NPL.Ar0[k][3])
      && Y('Xe', 'Al', 5000).toFixed(2) === '3.23' && Y('Ar', 'Al', 5000).toFixed(2) === '2.54'); }
  check('step 4: at the cheapest energy the binding energy is 1.5 % of the ion energy (handbook: less than 1 % of the applied power for ejected material and secondary electrons – the same order)', T.Cu.Us / SP.cheapest(I.Ar, T.Cu, 5e4).cost, 0.015, 0, 5e-4);
  { // Mo, Ta, W under argon: the curve against the handbook and against NPL (Model & limitations)
    const hb = (k, E) => SP.MEASURED[k].find(m => m[0] === E)[1], three = ['Mo', 'Ta', 'W'], r200 = three.map(k => Y('Ar', k, 200) / hb(k, 200)), r5 = three.map(k => Y('Ar', k, 5000) / hb(k, 5000)),
      n5 = three.map(k => Y('Ar', k, 5000) / NPL.Ar0[k][3]), nh = three.map(k => NPL.Ar0[k][3] / hb(k, 5000));
    truth('Mo, Ta, W at 200 eV: curve 0.50 to 0.67 times the handbook; at 5 keV 1.44 to 1.60 times', Math.abs(Math.min(...r200) - 0.50) < 0.005 && Math.abs(Math.max(...r200) - 0.67) < 0.005 && Math.abs(Math.min(...r5) - 1.44) < 0.005 && Math.abs(Math.max(...r5) - 1.60) < 0.005);
    truth('… at 5 keV the curve is 0.67 to 0.84 times NPL, and NPL 1.8 to 2.1 times the handbook', Math.abs(Math.min(...n5) - 0.67) < 0.005 && Math.abs(Math.max(...n5) - 0.84) < 0.005 && Math.min(...nh) > 1.8 && Math.max(...nh) < 2.15);
    truth('… these three hold the smallest and the largest ratio of the whole measured table', three.includes(Object.keys(SP.MEASURED).reduce((a, k) => (Math.min(...SP.MEASURED[k].map(([E, y]) => Y('Ar', k, E) / y)) < a[1] ? [k, Math.min(...SP.MEASURED[k].map(([E, y]) => Y('Ar', k, E) / y))] : a), ['', 9])[0])
      && three.includes(Object.keys(SP.MEASURED).reduce((a, k) => (Math.max(...SP.MEASURED[k].map(([E, y]) => Y('Ar', k, E) / y)) > a[1] ? [k, Math.max(...SP.MEASURED[k].map(([E, y]) => Y('Ar', k, E) / y))] : a), ['', 0])[0])); }
  { // f_s of each target: back-calculated from the NPL tables for argon. In eq. (1) ln[Y(45°)/Y(0°)] is proportional to
    // f_s, so every table entry gives one value: ln(ratio) / ln(factor with f_s = 1). The factor is written out here.
    const g = (th, E, i, t, fs) => { const z = SP.zeta(E, i, t), f = fs * (1 + 2.5 * (1 - z) / z), c = Math.cos(th * RAD); return c ** -f * Math.exp(-f * Math.cos(SP.thetaOpt(E, i, t) * RAD) * (1 / c - 1)); };
    truth('the angular factor written out with the f_s of the target is the model, for every pair at 1 keV and 45°', Object.keys(I).every(i => Object.keys(T).every(k => Math.abs(g(45, 1000, I[i], T[k], T[k].fs) / SP.angular(45, 1000, I[i], T[k]) - 1) < 1e-12)));
    const implied = (ion, k) => NPL_E.map((E, j) => Math.log(NPL[ion + '45'][k][j] / NPL[ion + '0'][k][j]) / Math.log(g(45, E, I[ion], T[k], 1)));
    truth('argon: the five energies of a target imply the same f_s to 0.006, and their mean rounded to two decimals is the value of the model', Object.keys(T).every(k => { const v = implied('Ar', k); return Math.max(...v) - Math.min(...v) < 0.0065 && (v.reduce((a, b) => a + b) / 5).toFixed(2) === T[k].fs.toFixed(2); }));
    truth('… Al 1.851–1.855, Si 1.851–1.857, W 1.274–1.279 (header of model.js)', ['Al', 'Si', 'W'].map(k => { const v = implied('Ar', k); return `${Math.min(...v).toFixed(3)}–${Math.max(...v).toFixed(3)}`; }).join() === '1.851–1.855,1.851–1.857,1.274–1.279');
    const dev = ion => { let w = 0, at = ''; for (const k of Object.keys(T)) NPL_E.forEach((E, j) => { const d = Math.abs(SP.angular(45, E, I[ion], T[k]) / (NPL[ion + '45'][k][j] / NPL[ion + '0'][k][j]) - 1); if (d > w) { w = d; at = `${k} ${E}`; } }); return { w, at }; };
    truth('NPL ratios Y(45°)/Y(0°) for argon follow from the model to 0.3 % for all twelve targets at all five energies; largest deviation 0.26 %, Si at 500 eV', dev('Ar').w < 0.003 && Math.abs(dev('Ar').w - 0.0026) < 0.0001 && dev('Ar').at === 'Si 500');
    truth('xenon on titanium: the NPL tables imply f_s = 3.2 at 500 eV and 2.0 at 10 keV (header of model.js); the model has 1.78', implied('Xe', 'Ti')[0].toFixed(1) === '3.2' && implied('Xe', 'Ti')[4].toFixed(1) === '2.0' && T.Ti.fs === 1.78);
    truth('neon and xenon imply the argon value to 0.01 on Ta, W, Pt and Au', ['Ta', 'W', 'Pt', 'Au'].every(k => ['Ne', 'Xe'].every(ion => implied(ion, k).every(x => Math.abs(x - T[k].fs) < 0.01))));
    truth('largest factor of the curve under 500 eV argon: 3.2 for Si, 1.9 for Cu, 1.6 for Au; the four heaviest targets have the smallest f_s (1.25 to 1.29) (page)', SP.peak(500, I.Ar, T.Si).factor.toFixed(1) === '3.2' && SP.peak(500, I.Ar, T.Cu).factor.toFixed(1) === '1.9' && SP.peak(500, I.Ar, T.Au).factor.toFixed(1) === '1.6'
      && ['Ta', 'W', 'Pt', 'Au'].every(k => T[k].fs >= 1.25 && T[k].fs <= 1.29) && Object.keys(T).filter(k => !['Ta', 'W', 'Pt', 'Au'].includes(k)).every(k => T[k].fs > 1.29)); }
  { // two readings of the report that the model does not follow, and what they would change
    const span = (f) => { let w = 0; for (const i of Object.keys(I)) for (const k of Object.keys(T)) for (let j = 0; j <= 60; j++) { const E = 10 * 5000 ** (j / 60), a = SP.yield0(E, I[i], T[k]); if (a > 0) w = Math.max(w, Math.abs(f(E, I[i], T[k]) / a - 1)); } return w; };
    const alt = (E, i, t) => { const r = t.M / i.M, a = r >= 1 ? SP.alphaStar(r) : 0.0875 * r ** -0.15 + 0.165 * r; return SP.yield0(E, i, t) * a / SP.alphaStar(r); };
    truth('0.0875 for 0.088 in the second line of eq. 17 (as the book chapter prints it) changes no yield by 0.5 %; the two lines then meet at M₁ = M₂', span(alt) < 0.005 && Math.abs(0.0875 + 0.165 - SP.alphaStar(1)) < 1e-12);
    const mo = i => { let w = 0; for (let j = 0; j <= 60; j++) { const E = 10 * 5000 ** (j / 60), a = SP.yield0(E, i, T.Mo), b = SP.yield0(E, i, { ...T.Mo, W: 0.45 * T.Mo.Us }); if (a > 0) w = Math.max(w, Math.abs(b / a - 1)); } return w; };
    truth('W = 0.45·U_s for molybdenum (graph captions of the report) instead of 2.39 (Table 1): under 1 % for neon, under 0.1 % for argon, krypton and xenon', mo(I.Ne) < 0.01 && mo(I.Ar) < 0.001 && mo(I.Kr) < 0.001 && mo(I.Xe) < 0.001 && Math.abs(0.35 * T.Mo.Us - T.Mo.W) < 0.005); }
}

section('Electron-beam lithography (point-spread functions and parameters: Hougs et al., arXiv:2506.21236v2; cross-checks: Anderson et al. 2001, Owen 1990 as quoted by van de Kraats & Murali; currents: Platzgummer et al. 2013; CODATA 2022)');
{
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const EB = W('ebeam'), S = EB.SETS, KEYS = Object.keys(S);
  const simpson = (f, a, b, m) => { const h = (b - a) / m; let s = 0; for (let i = 0; i <= m; i++) s += f(a + i * h) * (i === 0 || i === m ? 1 : i % 2 ? 4 : 2); return s * h / 3; };
  // 2π∫f(r)·r·dr from r0 to r1, in ln r
  const ring = (f, r0, r1) => simpson(u => { const r = Math.exp(u); return 2 * Math.PI * r * r * f(r); }, Math.log(r0), Math.log(r1), 6000);
  // sourced values, as the tables print them
  truth('Hougs Table 2 of version 2 (simulated, 180 nm CSAR on Si): 25, 50, 100, 150 kV; version 1 had 48 eV, 60 µm, 0.71 at 150 kV', JSON.stringify(['si25', 'si50', 'si100', 'si150'].map(k => [S[k].V, S[k].Etot, S[k].beta, S[k].eta, S[k].gamma, S[k].sigma, S[k].nuTab]))
    === '[[25,242,2.57,0.72,1.85,2.58,3.1],[50,122,8.27,0.72,1.5,2.5,2.9],[100,66,27.7,0.73,1.41,2.45,2.9],[150,51,57.2,0.72,1.4,2.43,2.9]]');
  truth('Hougs Table 1 (measured at 150 kV): Si 225 µC/cm², 59 µm, 0.67, 15 nm, 2.69, 24.9 nm; InP 165, 23, 1.16, 12, 2.52, 22.2', JSON.stringify(['si150m', 'inp150m'].map(k => [S[k].V, S[k].sub, S[k].D0, S[k].beta, S[k].eta, S[k].gamma, S[k].sigma, S[k].nuTab]))
    === '[[150,"Si",225,59,0.67,15,2.69,24.9],[150,"InP",165,23,1.16,12,2.52,22.2]]');
  truth('exactly these six stacks are offered; the simulated ones are on silicon', KEYS.join() === 'si25,si50,si100,si150,si150m,inp150m' && KEYS.filter(k => !S[k].measured).every(k => S[k].sub === 'Si'));
  truth('CODATA 2022: h, m_e, e, c', EB.H_PLANCK === 6.62607015e-34 && EB.M_E === 9.1093837139e-31 && EB.Q_E === 1.602176634e-19 && EB.C_LIGHT === 299792458);
  truth('currents: 0.1 and 10 nA (Hougs), about 0.1 µA shaped beam and 1 µA in 512 × 512 beams (Platzgummer)', EB.I_GAUSS.join() === '0.1,10' && EB.I_VSB === 100 && EB.I_MULTI === 1000 && EB.N_BEAMS === 262144);
  // clearing doses: measured, or scaled by eq. (11)
  check('clearing dose, measured Si stack (µC/cm²)', EB.clearingDose('si150m'), 225, 0, 0); check('… InP', EB.clearingDose('inp150m'), 165, 0, 0);
  check('eq. 11: D₀(25 kV) = 225·51/242 (table on the page: 47.4)', EB.clearingDose('si25'), 47.4, 0, 0.05);
  check('… 50 kV: 225·51/122 (94.1)', EB.clearingDose('si50'), 94.1, 0, 0.05);
  check('… 100 kV: 225·51/66 (174)', EB.clearingDose('si100'), 173.9, 0, 0.05);
  check('… 150 kV simulated = the measured value it is scaled from', EB.clearingDose('si150'), 225, 1e-12);
  check('… at 30 kV, between the 25 and 50 kV rows on logarithmic axes: 57 µC/cm² (data sheet of the resist: 55, another developer)', EB.clearingDose('si25') * 1.2 ** (Math.log(EB.clearingDose('si50') / EB.clearingDose('si25')) / Math.log(2)), 57, 0, 0.5);
  check('… dose ratio 100 kV to 50 kV: 1.85 (Anderson et al. measured a factor of 2 in HSQ)', EB.clearingDose('si100') / EB.clearingDose('si50'), 1.85, 0, 0.005);
  truth('the scaled clearing dose rises with the voltage, a little more slowly than in proportion ("nearly linear")', [1.90, 1.88, 1.74, 1.5].every((q, i) => Math.abs(EB.clearingDose(['si25', 'si50', 'si100', 'si150'][i]) / [25, 50, 100, 150][i] - q) < 0.006));
  // mathematics
  check('erfc(0.5)', EB.erfc(0.5), 0.4795001222, 3e-7); check('erfc(1)', EB.erfc(1), 0.1572992071, 3e-7); check('erfc(2)', EB.erfc(2), 0.004677734981, 3e-7); check('erfc(−1) = 2 − erfc(1)', EB.erfc(-1), 2 - 0.1572992071, 3e-7);
  check('½[erf(a) − erf(b)] far out in the tail keeps its digits', EB.halfErfDiff(4, 4.5), 0.5 * (EB.erfc(4.5) - EB.erfc(4)), 1e-12);
  // electron wavelength: λ = hc/√(eV·(eV + 2m_ec²)), written the other way round
  { const lam = V => { const eV = 1.602176634e-19 * V; return 1e12 * 6.62607015e-34 * 299792458 / Math.sqrt(eV * (eV + 2 * 9.1093837139e-31 * 299792458 ** 2)); };
    check('wavelength at 100 kV (pm)', EB.wavelength(100), lam(1e5), 1e-12); check('… 3.70 pm (readout, exercise 4)', EB.wavelength(100), 3.70, 0, 0.005);
    check('… at 25 kV (pm)', EB.wavelength(25), lam(25e3), 1e-12);
    check('exercise 4: non-relativistic 3.88 pm', 1e12 * EB.H_PLANCK / Math.sqrt(2 * EB.M_E * EB.Q_E * 1e5), 3.88, 0, 0.005);
    check('exercise 4: factor √(1 + 100/(2·511)) = 1.048', Math.sqrt(1 + 100 / (2 * 511)), 1.048, 0, 0.0005);
    check('exercise 4: rest energy of the electron (keV)', EB.M_E * EB.C_LIGHT ** 2 / EB.Q_E / 1e3, 511, 0, 0.05);
    check('exercise 4: a 100 nm line is 27 000 wavelengths wide', 100e3 / EB.wavelength(100), 27000, 0.002); }
  // double Gaussian, eq. (9)
  { const a = 0.015, b = 27.7, eta = 0.73, r = 0.02;
    check('eq. 9 as printed, r = 20 nm', EB.psf2G(r, a, b, eta).total, 1 / (Math.PI * (1 + eta)) * (Math.exp(-r * r / (a * a)) / (a * a) + eta / (b * b) * Math.exp(-r * r / (b * b))), 1e-12);
    check('eq. 9 integrates to one', ring(x => EB.psf2G(x, a, b, eta).total, 1e-6, 400), 1, 1e-6);
    check('… the back-scatter term holds η/(1+η) (readout: 42 % at 100 kV)', ring(x => EB.psf2G(x, a, b, eta).back, 1e-6, 400), 0.73 / 1.73, 1e-6);
    check('… = 0.42', 0.73 / 1.73, 0.42, 0, 0.005);
    check('dose inside r = 50 nm (closed form against the integral)', EB.cdf2G(0.05, a, b, eta), ring(x => EB.psf2G(x, a, b, eta).total, 1e-6, 0.05), 1e-6);
    check('standard deviation of the forward part is α/√2', Math.sqrt(ring(x => x * x * EB.psf2G(x, a, b, 0).fwd, 1e-6, 1) / 2), a / Math.SQRT2, 1e-5);
    check('the plateau is 6.7 orders of magnitude under the peak (α = 15 nm, 100 kV)', Math.log10(EB.psf2G(0, a, b, eta).fwd / EB.psf2G(0, a, b, eta).back), 6.7, 0, 0.05);
    check('tour step 1 (25 kV, α = 15 nm): the plateau is 4.6 orders under the peak, at the first radius of the plot (1 nm) as at r = 0', Math.log10(EB.psf2G(1e-3, a, S.si25.beta, S.si25.eta).fwd / EB.psf2G(1e-3, a, S.si25.beta, S.si25.eta).back), 4.6, 0, 0.05);
    check('… it holds η = 0.72 times the energy of the peak, 42 % of the total', S.si25.eta / (1 + S.si25.eta), 0.42, 0, 0.005);
    check('… wavelength at 25 kV: 7.7 pm (readout: 7.66)', EB.wavelength(25), 7.66, 0, 0.005); }
  // power law plus Gaussian, eq. (10)
  for (const k of KEYS) {
    const s = S[k], g = s.gamma * 1e-3;
    check(`${k}: eq. 10 integrates to one with the ν computed here`, ring(r => EB.psfPLG(r, k).total, 1e-9, 5 * s.beta), 1, 2e-5);
    check('… half maximum of the short-range term at γ', EB.plShape(s, g), 0.5, 1e-5);
    check('… slope −σ in the power-law range (between 30γ and 60γ)', Math.log(EB.plShape(s, 60 * g) / EB.plShape(s, 30 * g)) / Math.log(2), -s.sigma, 0.01);
    check('… printed form at r = 100 nm', EB.psfPLG(0.1, k).total, 1 / (Math.PI * (1 + s.eta)) * (1 / EB.nu2(k) / ((0.1 / g) ** s.sigma + Math.exp(0.01 / (s.beta / 4) ** 2)) + s.eta / s.beta ** 2 * Math.exp(-0.01 / s.beta ** 2)), 1e-12);
    const ratio = EB.nu2(k) * 1e6 / s.nuTab ** 2, integral = (ratio + s.eta) / (1 + s.eta);
    truth(`… ν = ${(Math.sqrt(EB.nu2(k)) * 1e3).toFixed(2)} nm against ${s.nuTab} nm in the table (5–15 % above); with the tabulated ν the function would integrate to ${integral.toFixed(3)} (1.06–1.19)`, Math.sqrt(ratio) > 1.045 && Math.sqrt(ratio) < 1.155 && integral > 1.055 && integral < 1.19);
    { const nuOf = q => Math.sqrt(2 * simpson(u => { const r = Math.exp(u); return r * r * EB.plShape(q, r); }, Math.log(1e-8 * q.gamma), Math.log(3 * q.beta), 8000)) * 1e3;
      const half = s.gamma >= 10 ? 0.5 : 0.005, lo = nuOf({ ...s, gamma: s.gamma - half, sigma: s.sigma + 0.005 }), hi = nuOf({ ...s, gamma: s.gamma + half, sigma: s.sigma - 0.005 });
      check('… the same ν by a second integration', nuOf(s), Math.sqrt(EB.nu2(k)) * 1e3, 1e-6);
      truth(`… rounding of γ and σ moves ν by ${(50 * (hi - lo) / nuOf(s)).toFixed(1)} % at most (5 % measured, 1 % simulated) and does not reach the tabulated ${s.nuTab} nm (${lo.toFixed(2)}–${hi.toFixed(2)} nm)`, lo > s.nuTab * 1.02 && (hi - lo) / 2 / nuOf(s) < (s.gamma >= 10 ? 0.05 : 0.01)); }
    // the sum of Gaussians used for the calculation
    const m = EB.mixPLG(k);
    let worst = 0;
    for (let j = 0; j <= 900; j++) { const r = 0.01 * g * (3 * s.beta / (0.01 * g)) ** (j / 900); worst = Math.max(worst, Math.abs(EB.mixValue(m, r) / EB.psfPLG(r, k).total - 1)); }
    truth(`… the sum of ${m.length} Gaussians follows eq. 10 within 4 % at every radius (${(100 * worst).toFixed(1)} %)`, worst < 0.04);
    check('… and holds the whole dose', m.reduce((t, c) => t + c.c, 0), 1, 1e-6);
    check('… its back-scatter component is the Gaussian of eq. 10', m[m.length - 1].c, s.eta / (1 + s.eta), 1e-12);
    truth('… dose inside 5, 50, 500 nm and 5 µm within 0.001 of the integral of eq. 10', [0.005, 0.05, 0.5, 5].every(R => Math.abs(EB.mixCdf(m, R) - ring(r => EB.psfPLG(r, k).total, 1e-9, R)) < 0.001));
    { let lo = s.beta / 4, hi = 3 * s.beta; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if ((mid / g) ** s.sigma > Math.exp((4 * mid / s.beta) ** 2)) lo = mid; else hi = mid; }
      const widest = Math.max(...m.slice(0, -1).map(c => c.s));
      truth(`… the exponential of eq. 10 overtakes the power law only at ${(lo / s.beta).toFixed(2)} β (1.1–1.3 β), and the widest Gaussian of the sum is ${(widest / s.beta).toFixed(2)} β wide`, lo / s.beta > 1.05 && lo / s.beta < 1.3 && widest > 0.4 * s.beta && widest <= s.beta * (1 + 1e-12));
      check('… beyond β/4 the term still holds 0.3–1 % of the dose', ring(r => EB.psfPLG(r, k).short, s.beta / 4, 4 * s.beta), 0.0065, 0, 0.004); }
    // eq. 10 itself folded with one line (no sum of Gaussians): polar integration about the point x, at half the length
    { const exact = (x, w, L) => { const a = w / 2 - x, b = w / 2 + x, half = L / 2;
        const theta = r => { const lo = Math.acos(Math.max(-1, Math.min(1, a / r))), hi = Math.acos(Math.max(-1, -b / r)); if (hi <= lo) return 0; if (r <= half) return 2 * (hi - lo); const y = Math.asin(half / r); return 2 * (Math.max(0, Math.min(hi, y) - lo) + Math.max(0, hi - Math.max(lo, Math.PI - y))); };
        const cuts = [1e-8 * g, Math.min(Math.abs(a), b), Math.max(Math.abs(a), b), half, Math.hypot(Math.max(Math.abs(a), b), half), 3 * s.beta].filter(v => v > 0).sort((p, q) => p - q);
        let sum = a > 0 ? Math.PI * (1e-8 * g) ** 2 : 0;
        for (let i = 1; i < cuts.length; i++) if (cuts[i] > cuts[i - 1] * (1 + 1e-12)) sum += simpson(u => { const r = Math.exp(u); return EB.plShape(s, r) * r * r * theta(r); }, Math.log(cuts[i - 1]), Math.log(cuts[i]), 2000);
        return sum / (Math.PI * (1 + s.eta) * EB.nu2(k)) + s.eta / (1 + s.eta) * EB.halfErfDiff((x + w / 2) / s.beta, (x - w / 2) / s.beta) * (1 - EB.erfc(L / (2 * s.beta))); };
      const iso = w => ({ comps: m, w, p: 2 * w, L: 100, place: 'iso' }), err = (w, x) => Math.abs(EB.energy(iso(w), x) / exact(x, w, 100) - 1);
      truth(`… folded with an isolated line of 100 nm, 300 nm or 1 µm it gives the dose of eq. 10 at the centre and at the edge within 0.1 % (${(100 * Math.max(err(0.1, 0), err(0.1, 0.05), err(0.3, 0.15), err(1, 0), err(1, 0.5))).toFixed(3)} %)`, Math.max(err(0.1, 0), err(0.1, 0.05), err(0.3, 0.15), err(1, 0), err(1, 0.5)) < 1e-3);
      truth(`… with a 20 nm line within 0.9 % (${(100 * Math.max(err(0.02, 0), err(0.02, 0.01))).toFixed(3)} %)`, Math.max(err(0.02, 0), err(0.02, 0.01)) < 9e-3);
      if (k === 'si100') { check('… si100, 100 nm line: exact dose at the centre 0.49835', exact(0, 0.1, 100), 0.49835, 0, 2e-5); check('… exact dose to size 3.829 D₀', 1 / exact(0.05, 0.1, 100), 3.829, 0, 5e-4); } }
  }
  // "deviates by up to four orders of magnitude": a double Gaussian with the same peak, β and η under the measured function
  { const gap = k => { const s = S[k], a = Math.sqrt(EB.nu2(k)); let mx = 0; for (let i = 0; i <= 600; i++) { const r = a * (s.beta / a) ** (i / 600); mx = Math.max(mx, Math.log10(EB.psfPLG(r, k).total / EB.psf2G(r, a, s.beta, s.eta).total)); } return mx; };
    check('measured Si stack: the double Gaussian of equal peak lies up to 4.4 orders below eq. 10', gap('si150m'), 4.4, 0, 0.1);
    check('… InP stack: 3.6 orders', gap('inp150m'), 3.6, 0, 0.1); }
  // folding with a pattern
  const base = { set: 'si100', model: '2g', alpha: 15, w: 100, dens: 0.5, L: 100 };
  for (const model of ['2g', 'plg']) {
    const comps = EB.mixOf({ ...base, model });
    const pad = { comps, w: 2000, p: 4000, L: 2000, place: 'iso' };
    check(`${model}: the centre of a large area receives the incident dose (definition of D₀)`, EB.energy(pad, 0), 1, 1e-6);
    check('… and its edge half of it', EB.energy(pad, 1000), 0.5, 1e-6);
    // lines and spaces far inside a large block: pattern and complement are the same pattern shifted by half a pitch
    const deep = EB.geometry({ ...base, model, set: 'si25', L: 300 }, 'centre');
    check('… 1:1 lines deep inside a large block: the written edge receives exactly ½, whatever the function', EB.energy(deep, deep.w / 2), 0.5, 1e-5);
    check('… so they are at size with 2 D₀', EB.doseToSize(deep).dose, 2, 1e-5);
    check('… and line centre plus space centre add up to 1', EB.energy(deep, 0) + EB.energy(deep, deep.p / 2), 1, 1e-5);
  }
  // the continuum shortcut for wide components against the sum over every line
  { const brute = (g, e, x) => g.comps.reduce((t, k) => { let u = 0; for (let i = 0; i < e.N; i++) { const xc = e.lo + i * g.p; u += EB.halfErfDiff((x - xc + g.w / 2) / k.s, (x - xc - g.w / 2) / k.s); } return t + k.c * u * (1 - EB.erfc(g.L / (2 * k.s))); }, 0);
    let worst = 0;
    for (const set of KEYS) for (const model of ['2g', 'plg']) for (const [w, dens, L] of [[100, 0.5, 100], [20, 0.9, 3], [1000, 0.1, 300], [50, 0.3, 30], [300, 0.7, 8], [100, 0.5, 1]]) for (const pl of ['centre', 'edge']) {
      const g = EB.geometry({ set, model, alpha: 15, w, dens, L }, pl), e = EB.extent(pl, L, g.p);
      for (const x of [0, g.w / 2, -g.p / 2, g.p / 2, 0.3 * g.p]) worst = Math.max(worst, Math.abs(EB.energy(g, x) / brute(g, e, x) - 1));
    }
    truth(`energy(): the shortcut for components wider than three pitches agrees with the sum over all lines within 0.1 % (worst ${(100 * worst).toFixed(3)} %)`, worst < 1e-3); }
  truth('number of lines: odd, nearest to L/p, at least one', EB.lineCount(100, 0.2) === 501 && EB.lineCount(1, 10) === 1 && EB.lineCount(3, 1) === 3 && EB.lineCount(4.1, 1) === 5 && EB.lineCount(100, 0.2) % 2 === 1);
  // limits of the double Gaussian for α ≪ w ≪ β ≪ L (Key equations)
  { const o = { set: 'si100', model: '2g', alpha: 5, w: 100, dens: 0.5, L: 300 }, eta = 0.73;
    check('centre of an isolated line: 1/(1+η)', EB.energy(EB.geometry(o, 'iso'), 0), EB.centreLimit(eta, 0), 0.005);
    check('centre of a line deep in a block: (1+ηF)/(1+η)', EB.energy(EB.geometry(o, 'centre'), 0), EB.centreLimit(eta, 0.5), 0.005);
    check('dose to size, isolated: (1+η)/½ = 3.46 D₀ (exercise 2)', EB.doseToSize(EB.geometry(o, 'iso')).dose, 3.46, 0.005);
    check('… block centre: 2.00 D₀', EB.doseToSize(EB.geometry(o, 'centre')).dose, 2, 0.005);
    check('… straight block edge, F = 0.25: 2.53 D₀ (exercise 3)', EB.doseToSize(EB.geometry(o, 'edge')).dose, 2.53, 0.01);
    check('sizeLimit(0.73, 0.25)', EB.sizeLimit(eta, 0.25), 2.53, 0, 0.005); check('exercise 3: corner, F = 0.125: 2.93', EB.sizeLimit(eta, 0.125), 2.93, 0, 0.005);
    check('exercise 2: 348 µC/cm²', 2 * EB.clearingDose('si100'), 348, 0, 0.5); check('exercise 2: 602 µC/cm²', 3.46 * EB.clearingDose('si100'), 602, 0, 0.5); check('… D₀ = 174 µC/cm²', EB.clearingDose('si100'), 174, 0, 0.5);
    check('ratio isolated to block centre = 1 + 2ηF', EB.sizeLimit(eta, 0) / EB.sizeLimit(eta, 0.5), 1 + 2 * eta * 0.5, 1e-12); }
  // development: printed width, onset, merging
  { const g = EB.geometry(base, 'centre'), iso = EB.geometry(base, 'iso'), edge = EB.geometry(base, 'edge');
    const sz = EB.doseToSize(g);
    check('printed width at the dose to size is the written width (µm)', EB.printed(g, sz.dose).width, 0.1, 1e-6);
    check('… also for the asymmetric line at the block edge', EB.printed(edge, EB.doseToSize(edge).dose).width, 0.1, 1e-6);
    truth('below the onset nothing opens; at the merge dose no resist is left between the lines', EB.printed(g, sz.onset * 0.999).state === 'none' && EB.printed(g, sz.onset * 1.001).state === 'line' && EB.printed(g, sz.merge * 1.001).state === 'merged' && EB.printed(g, sz.merge * 0.999).state === 'line');
    check('onset = 1/(dose at the line centre)', sz.onset, 1 / EB.energy(g, 0), 1e-12); check('merge = 1/(dose in the middle of the space)', sz.merge, 1 / EB.energy(g, g.p / 2), 1e-9);
    truth('the isolated line never merges', EB.doseToSize(iso).merge === Infinity);
    truth('width grows with the dose', [1.4, 1.8, 2.2, 3, 4].every((d, i, a) => i === 0 || EB.printed(g, d).width > EB.printed(g, a[i - 1]).width));
    // the strips of the figure use the sampled profile: same edges as the root finder
    const pr = EB.profile(iso, -0.3, 0.3, 3000), iv = EB.clearedIntervals(pr.xs, pr.es, 3);
    check('cleared interval of the sampled profile = printed width (µm)', iv[0][1] - iv[0][0], EB.printed(iso, 3).width, 0, 2e-5);
    truth('… one interval for one line, none below the onset', iv.length === 1 && EB.clearedIntervals(pr.xs, pr.es, 1.5).length === 0);
    { const blur = EB.doseToSize(EB.geometry({ ...base, alpha: 100, dens: 0.8 }, 'centre'));
      truth('lines finer than α: hardly any dose window between opening and merging (2 % here, 6-fold for the default pattern)', blur.merge / blur.onset < 1.02 && sz.merge / sz.onset > 3.5 && blur.dose > blur.onset && blur.dose < blur.merge); } }
  // directions of the effects
  { const c = (o, pl) => EB.energy(EB.geometry({ ...base, ...o }, pl), 0), need = (o, pl) => EB.doseToSize(EB.geometry({ ...base, ...o }, pl)).dose;
    truth('at one dose: block centre receives more than the block edge, the edge more than the isolated line', c({}, 'centre') > c({}, 'edge') && c({}, 'edge') > c({}, 'iso'));
    truth('a denser block receives more', c({ dens: 0.8 }, 'centre') > c({ dens: 0.5 }, 'centre') && c({ dens: 0.5 }, 'centre') > c({ dens: 0.2 }, 'centre'));
    truth('a larger block receives more, up to a few β', c({ L: 300 }, 'centre') > c({ L: 30 }, 'centre') && c({ L: 30 }, 'centre') > c({ L: 3 }, 'centre') && c({ L: 300 }, 'centre') / c({ L: 150 }, 'centre') < 1.001);
    truth('a block much smaller than β is like the isolated line', Math.abs(need({ L: 1 }, 'centre') / need({ L: 1 }, 'iso') - 1) < 0.01);
    truth('more back scatter (InP, η = 1.16) widens the gap between isolated line and block', need({ set: 'inp150m', L: 300 }, 'iso') / need({ set: 'inp150m', L: 300 }, 'centre') > need({ L: 300 }, 'iso') / need({ L: 300 }, 'centre'));
    truth('at 25 kV (β = 2.57 µm) a 30 µm block is already "large"; at 150 kV (β = 57.2 µm) it is not', Math.abs(need({ set: 'si25', L: 30 }, 'centre') - 2) < 0.01 && need({ set: 'si150', L: 30 }, 'centre') > 3);
    truth('with the power-law tail the isolated line needs more dose and the 1:1 block centre the same', need({ model: 'plg' }, 'iso') > 1.08 * need({}, 'iso') && Math.abs(need({ model: 'plg' }, 'centre') / need({}, 'centre') - 1) < 1e-3);
    truth('a wider α makes the isolated line need more', need({ alpha: 40 }, 'iso') > need({ alpha: 15 }, 'iso')); }
  // writing time
  check('t = D·A/I: 225 µC/cm² on 1 mm² with 1 nA (s)', EB.writeTime(225, 1, 1), 2250, 1e-12);
  check('exercise 1: 100 µC/cm² on 1 cm² with 1 nA (h)', EB.writeTime(100, 100, 1) / 3600, 27.8, 0, 0.05); check('… with 1 µA (s)', EB.writeTime(100, 100, 1000), 100, 1e-9);
  check('exercise 6: electrons per nm² at 225 µC/cm²', EB.electronsPerNm2(225), 14.0, 0, 0.05); check('… on 10 nm × 10 nm', 100 * EB.electronsPerNm2(225), 1404, 0, 0.5); check('… 1/√N (%)', 100 / Math.sqrt(100 * EB.electronsPerNm2(225)), 2.7, 0, 0.05);
  check('… per cm²', 225e-6 / EB.Q_E, 1.40e15, 0.005);
  // exercise 5: growth of β with the voltage
  check('exercise 5: β(50)/β(25) = 3.22', S.si50.beta / S.si25.beta, 3.22, 0, 0.005); check('… β(100)/β(50) = 3.35', S.si100.beta / S.si50.beta, 3.35, 0, 0.005); check('… β(150)/β(100) = 2.065', S.si150.beta / S.si100.beta, 2.065, 0, 0.0005);
  check('… exponents 1.69', Math.log(S.si50.beta / S.si25.beta) / Math.log(2), 1.69, 0, 0.005); check('… 1.74', Math.log(S.si100.beta / S.si50.beta) / Math.log(2), 1.74, 0, 0.005); check('… 1.79', Math.log(S.si150.beta / S.si100.beta) / Math.log(1.5), 1.79, 0, 0.005);
  // cross-checks with older work (Model & limitations): Anderson et al. 2001, β = 8 and 26 µm at 50 and 100 kV; Owen 1990 (as quoted), 9.5 and 31.2 µm, η = 0.74
  check('exercise 5: Anderson et al., 8 → 26 µm from 50 to 100 kV: n = 1.70', Math.log(26 / 8) / Math.log(2), 1.70, 0, 0.005);
  truth('β of the preprint lies 3–7 % above Anderson et al. and 11–13 % below the table of Owen, at 50 and 100 kV', [S.si50.beta / 8 - 1, S.si100.beta / 26 - 1].every(d => d > 0.03 && d < 0.07) && [1 - S.si50.beta / 9.5, 1 - S.si100.beta / 31.2].every(d => d > 0.11 && d < 0.135));
  truth('η of the simulated stacks is 0.72–0.73 (Owen: 0.74)', ['si25', 'si50', 'si100', 'si150'].every(k => S[k].eta >= 0.72 && S[k].eta <= 0.73));
  check('26 µm at 100 kV continued to 150 kV with V^1.7: 52 µm', 26 * 1.5 ** 1.7, 52, 0, 0.5); check('… 31.2 µm: 62 µm (preprint: 57.2 simulated, 59 measured)', 31.2 * 1.5 ** 1.7, 62, 0, 0.5);
  truth('slopes of the power law here: 2.4–2.7 (Anderson et al.: about 2.1)', KEYS.every(k => S[k].sigma >= 2.4 && S[k].sigma <= 2.7));
  // numbers of the tour (widgets/ebeam/widget.js computes them from the same calls)
  { const o = { ...base, dose: 2 }, sizeAt = pl => EB.doseToSize(EB.geometry(o, pl)).dose, wAt = (oo, pl, d) => 1e3 * EB.printed(EB.geometry(oo, pl), d).width;
    const up2 = d => Math.ceil(d * 100 - 1e-9) / 100, DC = up2(sizeAt('centre')), DI = up2(sizeAt('iso'));
    check('doses to size of the default pattern: block centre 2.02 D₀ (readout, steps 4–6)', sizeAt('centre'), 2.02, 0, 0.005); check('… block edge 2.54', sizeAt('edge'), 2.54, 0, 0.005); check('… isolated 3.45', sizeAt('iso'), 3.45, 0, 0.005);
    check('DOSE_C, the solution of step 4', DC, 2.02, 0, 1e-9); check('DOSE_I, the reveal of step 5', DI, 3.45, 0, 1e-9);
    check('step 2: β grows "about 11 times" from 25 to 100 kV', S.si100.beta / S.si25.beta, 11, 0, 0.5); check('… the area 120 times', (S.si100.beta / S.si25.beta) ** 2, 120, 0, 5);
    check('step 3: the block centre receives 78 %', EB.energy(EB.geometry(o, 'centre'), 0), 0.78, 0, 0.006); check('… the edge 68 %', EB.energy(EB.geometry(o, 'edge'), 0), 0.68, 0, 0.006); check('… the isolated line 58 % = 1/(1+η)', EB.energy(EB.geometry(o, 'iso'), 0), 0.58, 0, 0.006);
    check('… the spaces in the block 21 %', EB.energy(EB.geometry(o, 'centre'), 0.1), 0.21, 0, 0.006); check('… 501 lines', EB.lineCount(100, 0.2), 501, 0, 0);
    check('steps 1 to 4 run at 1.5 D₀ (step 3 reveals, step 4 starts): centre line 82 nm, not yet the 100 nm that step 4 asks for', wAt(o, 'centre', 1.5), 82, 0, 0.6); check('… edge line 59 nm', wAt(o, 'edge', 1.5), 59, 0, 0.6);
    truth('… nothing before step 4 is at size: at 1.5 D₀ no line is within 3 % of its written width', ['centre', 'edge', 'iso'].every(pl => Math.abs(wAt(o, pl, 1.5) - 100) > 3));
    truth('… where the edge line is open and the isolated line is not', EB.printed(EB.geometry(o, 'edge'), 1.5).state === 'line' && EB.printed(EB.geometry(o, 'iso'), 1.5).state === 'none');
    truth('step 4: the goal (100 ± 3 nm) holds at the solution and not at the start or at 2.3 D₀', Math.abs(wAt(o, 'centre', DC) - 100) <= 3 && Math.abs(wAt(o, 'centre', 1.5) - 100) > 3 && Math.abs(wAt(o, 'centre', 2.3) - 100) > 3);
    check('… the edge line is then 90 nm', wAt(o, 'edge', DC), 90, 0, 0.6); check('… the isolated line 78 nm (question of step 5)', wAt(o, 'iso', DC), 78, 0, 0.6);
    check('step 5: the isolated line needs 71 % more, offered as "about 70 %"', sizeAt('iso') / sizeAt('centre') - 1, 0.71, 0, 0.006); check('… MORE', 5 * Math.round((sizeAt('iso') / sizeAt('centre') - 1) * 20), 70, 0, 0);
    check('… the ratio is 1.71 against 1 + η = 1.73 for a large block', sizeAt('iso') / sizeAt('centre'), 1.71, 0, 0.005); check('… the block is 3.6 β wide', 100 / S.si100.beta, 3.6, 0, 0.05);
    { const big = pl => EB.doseToSize(EB.geometry({ ...o, L: 300 }, pl)).dose, gap = 1 + S.si100.eta - sizeAt('iso') / sizeAt('centre');
      truth(`… which accounts for most of the difference: a 300 µm block closes ${(100 * (big('iso') / big('centre') - sizeAt('iso') / sizeAt('centre')) / gap).toFixed(0)} % of it`, (big('iso') / big('centre') - sizeAt('iso') / sizeAt('centre')) / gap > 0.6 && big('iso') / big('centre') < 1 + S.si100.eta); }
    truth('… and the other two answers are wrong by a wide margin', sizeAt('iso') / sizeAt('centre') > 1.3 && sizeAt('iso') / sizeAt('centre') < 3);
    check('… at 3.45 D₀ the centre lines of the block are 123 nm wide', wAt(o, 'centre', DI), 123, 0, 0.6);
    { const small = { ...o, L: 15 }, r = EB.doseToSize(EB.geometry(small, 'centre')).dose / EB.doseToSize(EB.geometry(small, 'iso')).dose;
      check('step 6: a 15 µm block needs 94 % of the isolated line’s dose (goal: at least 90 %)', r, 0.94, 0, 0.006);
      truth('… the goal does not hold at 100 µm or at 30 µm', sizeAt('centre') / sizeAt('iso') < 0.9 && EB.doseToSize(EB.geometry({ ...o, L: 30 }, 'centre')).dose / EB.doseToSize(EB.geometry({ ...o, L: 30 }, 'iso')).dose < 0.9);
      check('… centre 3.25 D₀', EB.doseToSize(EB.geometry(small, 'centre')).dose, 3.25, 0, 0.006);
      check('… the task names the target: 90 % of the isolated line’s 3.45 D₀ is about 3.1 D₀', 0.9 * sizeAt('iso'), 3.1, 0, 0.05);
      check('… the isolated line, as long as the block, needs 3.46 D₀ at 15 µm (3.45 at 100 µm)', EB.doseToSize(EB.geometry(small, 'iso')).dose, 3.46, 0, 0.005);
      truth('… because a shorter line gets less of its own back-scatter: its centre receives less at 15 µm than at 100 µm, by under 0.1 % of the dose', EB.energy(EB.geometry(small, 'iso'), 0) < EB.energy(EB.geometry(o, 'iso'), 0) && EB.energy(EB.geometry(o, 'iso'), 0) - EB.energy(EB.geometry(small, 'iso'), 0) < 1e-3); }
    { const pl = { ...o, model: 'plg' };
      check('step 7: with the power law the isolated line shrinks from 78 to 33 nm at 2.02 D₀ (exact eq. 10: 32.9 nm)', wAt(pl, 'iso', DC), 33, 0, 0.6);
      truth('… readout: within 2 points of the threshold a line is flagged, with one more digit', Math.abs(EB.energy(EB.geometry(pl, 'iso'), 0) - 1 / DC) < 0.02 && Math.abs(EB.energy(EB.geometry(o, 'centre'), 0) - 1 / DC) > 0.02);
      check('… its centre receives 49.8 % (threshold 49.5 %)', EB.energy(EB.geometry(pl, 'iso'), 0), 0.498, 0, 0.0005); check('… threshold', 1 / DC, 0.495, 0, 0.0005); check('… it needs 3.83 D₀', EB.doseToSize(EB.geometry(pl, 'iso')).dose, 3.83, 0, 0.005);
      check('… Model & limitations: 1 % more dose (2.04 D₀) widens it to 49 nm', wAt(pl, 'iso', 2.04), 49, 0, 0.6);
      check('… the block centre keeps 100 nm', wAt(pl, 'centre', DC), 100, 0, 0.6);
      const a = 0.015; let gap = 0; for (let i = 0; i <= 220; i++) { const r = 1e-3 * 3e5 ** (i / 220); if (r > a && r < 27.7) gap = Math.max(gap, Math.log10(EB.psfPLG(r, 'si100').total / EB.psf2G(r, a, 27.7, 0.73).total)); }
      check('… the double Gaussian with α = 15 nm lies up to 4.0 orders under it', gap, 4.0, 0, 0.05); }
    { const D = DC * EB.clearingDose('si100');
      check('step 8: 351 µC/cm²', D, 351, 0, 0.5); check('… 1 cm² with 1 nA: 4.1 days', EB.writeTime(D, 100, 1) / 86400, 4.1, 0, 0.05); check('… with 100 nA: 59 min', EB.writeTime(D, 100, 100) / 60, 59, 0, 0.5);
      truth('… 100 nA is the smallest current named by a source that brings it under one hour (10 nA does not)', EB.writeTime(D, 100, 100) <= 3600 && EB.writeTime(D, 100, 10) > 3600 && [0.1, 10, 100, 1000].find(I => EB.writeTime(D, 100, I) <= 3600) === 100); }
    check('explore, default state: 348 µC/cm² on 1 mm² with 1 nA takes 58 min', EB.writeTime(2 * EB.clearingDose('si100'), 1, 1) / 60, 58, 0, 0.5);
    check('step 8: area of a 300 mm wafer (cm²)', Math.PI * 15 * 15, 707, 0, 0.5);
  }
  // sliders: the grids of the logarithmic sliders (GRID in widget.js; the engine computes 10^(lg min + k·step))
  { const on = (min, max, n, x) => { const lo = Math.log10(min), span = Math.log10(max) - lo, k = Math.round(n * (Math.log10(x) - lo) / span); return (k <= 0 ? min : k >= n ? max : 10 ** (lo + span * k / n)) / x - 1; };
    const worst = (min, max, n, xs) => Math.max(...xs.map(x => Math.abs(on(min, max, n, x))));
    truth(`slider grids hold the round values of the tour and the exercises: line width 50, 100, 200, 500 nm within ${(100 * worst(20, 1000, 316, [50, 100, 200, 500])).toFixed(3)} %, block 3, 10, 30, 100 µm within ${(100 * worst(1, 300, 270, [3, 10, 30, 100])).toFixed(3)} %, α = 10, 15, 20, 50 nm within ${(100 * worst(5, 100, 229, [10, 15, 20, 50])).toFixed(3)} %`,
      worst(20, 1000, 316, [50, 100, 200, 500]) < 2e-4 && worst(1, 300, 270, [3, 10, 30, 100]) < 2e-4 && worst(5, 100, 229, [10, 15, 20, 50]) < 4e-4);
    truth('… area: 350 steps of 0.02 decades, every decade from 0.001 to 10 000 mm² exactly; current: 300 steps, 1, 10 and 100 nA exactly', worst(0.001, 10000, 350, [0.01, 0.1, 1, 10, 100, 1000]) < 1e-12 && worst(0.1, 1000, 300, [1, 10, 100]) < 1e-12);
    const near = { ...base, w: 100 * (1 + on(20, 1000, 316, 100)), L: 100 * (1 + on(1, 300, 270, 100)), alpha: 15 * (1 + on(5, 100, 229, 15)) }, d = pl => EB.doseToSize(EB.geometry(near, pl)).dose, d0 = pl => EB.doseToSize(EB.geometry(base, pl)).dose;
    truth('… back on the grid values next to 100 nm, 100 µm and α = 15 nm the three doses to size differ by less than 0.0005 D₀ from those of the round values', ['centre', 'edge', 'iso'].every(pl => Math.abs(d(pl) - d0(pl)) < 5e-4)); }
  // figure: lines that exist around the probed one, and the note of an almost empty plot
  { const g = EB.geometry({ set: 'si25', model: '2g', alpha: 5, w: 1000, dens: 0.9, L: 1 }, 'centre');
    truth('a 1 µm block of 1000 nm lines at 90 % holds one line: no neighbours in the plot or on the strips', EB.lineCount(1, g.p) === 1 && EB.extent('centre', 1, g.p).lo === 0 && EB.extent('edge', 1, g.p).lo === 0);
    truth('… and three lines give the centre two neighbours, the edge one', EB.extent('centre', 3, 1).lo === -1 && EB.extent('centre', 3, 1).hi === 1 && EB.extent('edge', 3, 1).lo === -2 && EB.extent('edge', 3, 1).hi === 0);
    const low = { set: 'si25', model: '2g', alpha: 100, w: 20, dens: 0.1, L: 1 }; let top = 0;
    for (const pl of EB.PLACES) { const q = EB.geometry(low, pl); for (let i = 0; i <= 600; i++) top = Math.max(top, EB.energy(q, -1.5 * q.p + 3 * q.p * i / 600)); }
    check('20 nm lines at 10 % with α = 100 nm at 25 kV: no curve reaches 7 % (note in the plot)', top, 0.07, 0, 0.001);
    truth('… which is under 1/8, the lowest threshold the Dose slider reaches: no line opens there', top < 1 / 8 && EB.PLACES.every(pl => EB.printed(EB.geometry(low, pl), 8).state === 'none')); }
  // figure: every curve stays inside the fixed axes of the point-spread plot (1 nm to 300 µm, 1e-8 to 1e7 µm⁻²)
  { let top = 0;
    for (const k of KEYS) { top = Math.max(top, EB.psfPLG(1e-3, k).total, EB.psf2G(1e-3, 0.005, S[k].beta, S[k].eta).total); }
    truth(`figure: the highest peak (${top.toExponential(1)} µm⁻²) stays two decades under the top of the plot, clear of the letters α, γ and β`, top < 1e5 && top > 1e3);
    truth('figure: the map zoom list covers every block and every β', Math.max(1.25 * 300, 2.6 * 59) <= 500 && Math.max(...KEYS.map(k => S[k].beta)) === 59); }
}

section('Metal–semiconductor contact (Hu 2010 ch. 4; Padovani & Stratton 1966; Li, Jena & Xing 2022; Van Zeghbroeck, Table 3.2.1)');
{ const CT = W('contact'), SC = W('semiconductor'), kT = CT.kT;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const con = (metal, type, N) => CT.contact({ metal, type, N });
  // sourced constants and tables
  check('Richardson constant, A/(cm²K²) (Hu p. 139)', CT.A_STAR, 100, 0, 0);
  check('4πq·m₀·k²/h³ with the free electron mass (A/(cm²K²))', CT.A_FREE, 120.2, 0, 0.05);
  check('tunnelling mass in m₀ (Li et al., Fig. 9)', CT.M_T, 0.26, 0, 0);
  check('electron affinity of Si, eV (Hu Fig. 4–35)', CT.CHI_SI, 4.05, 0, 0);
  check('electron mass, kg (CODATA 2022)', CT.M0, 9.1093837139e-31, 0, 0);
  truth('Hu Table 4–4: eight metals, φ_Bn 0.4 … 0.9 V in ascending order, ψ_M 3.7 … 5.7 V', CT.HU_44.length === 8 && CT.HU_44.map(m => m.n).join() === '0.4,0.5,0.61,0.67,0.68,0.77,0.8,0.9' && CT.HU_44.map(m => m.psi).join() === '3.7,4.3,4.5,4.6,4.6,5.1,5.1,5.7');
  truth('Hu Table 4–4: φ_Bp for Ti, Cr, Mo, Au = 0.61, 0.50, 0.42, 0.3 V', CT.HU_44.filter(m => m.p !== undefined).map(m => m.m + m.p).join() === 'Ti0.61,Cr0.5,Mo0.42,Au0.3');
  truth('contacts of the page: Al 0.72/0.58 (Van Zeghbroeck), Ti 0.5/0.61, Au 0.8/0.3 (Hu 4–4), TiSi₂ 0.61/0.49, NiSi₂ 0.67/0.43, PtSi 0.87/0.23 (Hu 4–5)',
    JSON.stringify(Object.entries(CT.CONTACTS).map(([k, m]) => [k, m.n, m.p])) === '[["al",0.72,0.58],["ti",0.5,0.61],["au",0.8,0.3],["tisi2",0.61,0.49],["nisi2",0.67,0.43],["ptsi",0.87,0.23]]');
  truth('every contact of the page has both barrier heights, and they add up to E_g within 0.2 V (Hu eq. 4.16.1)', Object.values(CT.CONTACTS).every(m => Math.abs(m.n + m.p - CT.Eg) < 0.2));
  check('Hu eq. 4.16.3 at ψ_M = 4.75 V', CT.pinnedPhi(4.75, 'n'), 0.7, 1e-12); check('  slope 0.2 per volt', CT.pinnedPhi(5.75, 'n') - CT.pinnedPhi(4.75, 'n'), 0.2, 1e-9);
  truth('  eq. 4.16.3 follows Table 4–4 within 0.11 V', CT.HU_44.every(m => Math.abs(CT.pinnedPhi(m.psi, 'n') - m.n) <= 0.11));
  check('ideal contact, eq. 4.16.2: platinum minus magnesium (V)', CT.idealPhi(5.7, 'n') - CT.idealPhi(3.7, 'n'), 2.0, 1e-9);
  check('ideal aluminium contact on n-type (V), tour step 3', CT.idealPhi(4.25, 'n'), 0.20, 0, 0.005);
  truth('ideal rule for magnesium gives no barrier (tour step 3)', CT.idealPhi(3.7, 'n') < 0);
  // Fermi level of the bulk
  check('effective density of states of the site\'s silicon (cm⁻³), page table', CT.N_EFF, 2.63e19, 0.002);
  check('F½(−10) → e^(−10)', CT.fermiHalf(-10), Math.exp(-10), 1e-4);
  check('F½(0) = 0.7651', CT.fermiHalf(0), 0.76515, 2e-4);
  check('F½(20) → (4/(3√π))·20^1.5·(1 + π²/(8·400))', CT.fermiHalf(20), 4 / (3 * Math.sqrt(Math.PI)) * 20 ** 1.5 * (1 + Math.PI ** 2 / 3200), 2e-4);
  for (const N of [1e15, 1e16, 1e17]) check(`non-degenerate limit: ξ at ${N.toExponential(0)} cm⁻³ equals E_F − E_c of the pn-junction lesson (eV)`, con('al', 'n', N).xi, SC.carriers(N, 0, 300).EFi - CT.Eg / 2, 0, 3e-4);
  check('at 1e20 cm⁻³ the Fermi level lies 68 meV inside the band (page)', con('al', 'n', 1e20).xi, 0.068, 0, 0.0005);
  check('  Boltzmann statistics would give 35 meV (page)', kT * Math.log(1e20 / CT.N_EFF), 0.035, 0, 0.0005);
  // barrier and depletion layer: exercise 1 and the default state
  { const c = con('al', 'n', 1e16), a = CT.at(c, 0);
    check('exercise 1: E_c − E_F (eV)', -c.xi, 0.204, 0, 0.0005); check('exercise 1: V_bi (V)', c.Vbi, 0.516, 0, 0.0005);
    check('exercise 1: W (nm)', a.W, 258, 0, 0.5); check('exercise 1: E_max (V/cm)', a.Emax, 4.0e4, 0.002);
    check('W = √(2ε_sV_bi/(qN)) (Hu eq. 4.16.5)', a.W, Math.sqrt(2 * SC.EPS_S * c.Vbi / (SC.Q * 1e16)) * 1e7, 1e-12);
    check('E_max = qNW/ε_s', a.Emax, SC.Q * 1e16 * a.W * 1e-7 / SC.EPS_S, 1e-9);
    check('forward bias 0.2 V shrinks the layer: W ∝ √(V_bi − V)', CT.at(c, 0.2).W / a.W, Math.sqrt((c.Vbi - 0.2) / c.Vbi), 1e-9); }
  check('W ∝ 1/√N at fixed band bending', CT.width(0.5, 1e18) / CT.width(0.5, 1e16), 0.1, 1e-12);
  check('aluminium, 1e20 cm⁻³: W = 3.2 nm (tour step 5, page)', CT.at(con('al', 'n', 1e20), 0).W, 3.19, 0, 0.01);
  check('  a cube of this size holds about three dopant atoms (page)', 1e20 * (3.19e-7) ** 3, 3.2, 0.02);
  // thermionic emission
  { const c = con('al', 'n', 1e16);
    check('exercise 2: J_0 of aluminium on n-type (A/cm²)', c.J0, 7.2e-6, 0.005); check('exercise 2: forward voltage for 1 A/cm² (V)', kT * Math.log(1 / c.J0 + 1), 0.306, 0, 0.001);
    check('exercise 2: J_0 of PtSi on n-type (A/cm²)', con('ptsi', 'n', 1e16).J0, 2.2e-8, 0.01); check('exercise 2: PtSi, voltage for 1 A/cm² (V)', kT * Math.log(1 / con('ptsi', 'n', 1e16).J0 + 1), 0.456, 0, 0.001);
    check('ρ_c of thermionic emission = kT/(qJ_0)', c.rhocTE, kT / c.J0, 1e-12);
    // the integral above the barrier top is Hu's thermionic emission exactly
    for (const V of [-0.2, -0.05, 0.1, 0.2]) check(`over-barrier part of the integral = J_0(e^(qV/kT) − 1) at V = ${V} V`, CT.current(c, V).over, CT.currentTE(c, V), 1e-4);
    check('tour step 2: e^(qV/kT) at 0.2 V', Math.exp(0.2 / kT), 2300, 0.005);
    check('readout: thermionic forward : reverse at ±0.1 V', Math.exp(0.1 / kT), 48, 0.005);
    check('tour step 2: forward : reverse of the model at ±0.1 V, 1e16 cm⁻³', CT.current(c, 0.1).J / -CT.current(c, -0.1).J, 45, 0.01); }
  // tunnelling through the tip at light doping (page, limitations)
  check('model over thermionic emission at +0.1 V, 1e15 cm⁻³: about 19 % more (ρ_c)', con('al', 'n', 1e15).rhocTE / con('al', 'n', 1e15).rhoc, 1.19, 0.01);
  check('  1e16 cm⁻³: half as much again', con('al', 'n', 1e16).rhocTE / con('al', 'n', 1e16).rhoc, 1.52, 0.01);
  check('  1e17 cm⁻³: almost threefold', con('al', 'n', 1e17).rhocTE / con('al', 'n', 1e17).rhoc, 2.86, 0.01);
  { const c = con('al', 'n', 1e15), E = 2 * c.Vbi / (CT.at(c, 0).W * 1e-7) * 100, E0 = 2 * Math.sqrt(2 * CT.M_T * CT.M0) * (kT * SC.Q) ** 1.5 / (SC.Q * CT.HBAR);
    check('  1e15: the excess is close to that of a triangular tip in the field at the interface, Γ(5/3)·(3E/2E₀)^⅔ with E₀ = 2√(2m)(kT)^1.5/(qħ) of Li et al. (within 15 %)', con('al', 'n', 1e15).tunnelShare / (1 - con('al', 'n', 1e15).tunnelShare), 0.9027 * (1.5 * E / E0) ** (2 / 3), 0.15); }
  { // how far below the top the tip is transparent (transparency 1/e), and the share that passes below the top
    const depth = N => { const c = con('al', 'n', N); let lo = 0, hi = c.Vbi; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (CT.transparency(c.Vbi - mid, c.Vbi, c.E00) > Math.exp(-1)) lo = mid; else hi = mid; } return lo * 1e3; };
    check('  the tip is transparent (1/e) down to about 5 meV below the top at 1e15 cm⁻³ (page)', depth(1e15), 5, 0, 0.5);
    check('  about 10 meV at 1e16 cm⁻³ (tour, "Your turn")', depth(1e16), 10, 0, 1.5); check('  about 25 meV at 1e17 cm⁻³ (page)', depth(1e17), 25, 0, 1.5);
    check('  1e17 cm⁻³: two thirds of the conductance pass below the top while the heading still says thermionic emission (page)', con('al', 'n', 1e17).tunnelShare, 2 / 3, 0.04);
    truth('  the heading of aluminium on n-type reads thermionic emission up to 3e17 cm⁻³ (page)', con('al', 'n', 3e17).regime === 'TE' && con('al', 'n', 4e17).regime === 'TFE'); }
  // aluminium: the unsourced table value against the measured range quoted by Nangoi et al. (0.67–0.79 eV on n-type); Hu's Problem 4.24 takes 0.65 eV
  truth('aluminium on n-type: 0.72 V lies inside the measured range 0.67–0.79 V (page)', CT.CONTACTS.al.n > 0.67 && CT.CONTACTS.al.n < 0.79);
  check('  between the ends of that range J_0 changes a hundredfold (page)', Math.exp((0.79 - 0.67) / kT), 100, 0.05);
  // E00 (Padovani & Stratton)
  check('E_00 at 8e18 cm⁻³ (eV); Padovani & Stratton state 29 meV for their silicon diode', CT.E00(8e18), 0.029, 0.04);
  check('  as printed on the page: 30.1 meV', CT.E00(8e18) * 1e3, 30.1, 0, 0.05);
  check('E_00 ∝ √N', CT.E00(4e19) / CT.E00(1e19), 2, 1e-12);
  check('E_00 = 2q[N/2ε]^½/α with α = 2(2m*)^½/ħ (their eqs. 7, 13), at 1e19 cm⁻³', CT.E00(1e19), 2 * SC.Q * Math.sqrt(1e25 / (2 * SC.EPS_S * 100)) / (2 * Math.sqrt(2 * CT.M_T * CT.M0) / CT.HBAR) / SC.Q, 1e-9);
  check('exercise 4: E_00 at 1e18 cm⁻³ (meV)', CT.E00(1e18) * 1e3, 10.65, 0, 0.01); check('exercise 4: E_00 = kT at (cm⁻³)', CT.NofE00(kT), 5.9e18, 0.005);
  check('E_00(NofE00(e)) = e', CT.E00(CT.NofE00(0.05)), 0.05, 1e-12);
  // WKB exponent
  check('g(0) = 1: at the band edge the exponent is E_b/E_00', CT.gWKB(0), 1, 0, 0); check('g(1) = 0', CT.gWKB(1), 0, 0, 0);
  check('g near the top → (2/3)(1 − y)^1.5 (triangular tip)', CT.gWKB(0.99) / ((2 / 3) * 0.01 ** 1.5), 1, 0.01);
  { const h = 1e-6, y = 0.3; check('dg/dy = −ln((1 + √(1 − y))/√y) (Padovani & Stratton eq. 23)', (CT.gWKB(y + h) - CT.gWKB(y - h)) / (2 * h), -Math.log((1 + Math.sqrt(1 - y)) / Math.sqrt(y)), 1e-6); }
  { // WKB exponent by direct quadrature of (2√(2m)/ħ)∫√(Φ − ε) dx over the parabola Φ = E_b(1 − x/W)²
    const N = 1e19, Eb = 0.7, e = 0.2, Wm = CT.width(Eb, N) * 1e-9, x1 = Wm * (1 - Math.sqrt(e / Eb)); let s = 0; const M = 20000;
    for (let i = 0; i < M; i++) { const x = (i + 0.5) / M * x1; s += Math.sqrt(Math.max(0, Eb * (1 - x / Wm) ** 2 - e) * SC.Q); }
    check('exponent (E_b/E_00)·g(ε/E_b) = (2√(2m*)/ħ)·∫√(Φ − ε) dx', (Eb / CT.E00(N)) * CT.gWKB(e / Eb), 2 * Math.sqrt(2 * CT.M_T * CT.M0) / CT.HBAR * s * x1 / M, 1e-4); }
  // the published asymptotes
  { const c = con('au', 'n', 8e18);
    truth('Padovani & Stratton\'s gold–silicon diode is in the thermionic-field regime', c.regime === 'TFE');
    for (const V of [0.1, 0.2]) { const j = CT.current(c, V).J, j2 = CT.current(c, V + 0.01).J;
      check(`  slope of ln J at ${V} V against E_0 = E_00·coth(E_00/kT) (their eq. 27), eV`, 0.01 / Math.log(j2 / j), CT.psE0(c.E00), 0.05);
      check(`  energy of the peak at ${V} V against E_m = E_b/cosh²(E_00/kT) (eq. 25), eV`, CT.at(c, V).peak, CT.psEm(c.phiB - V + c.xi, c.E00), 0.03);
      check(`  magnitude at ${V} V against eq. 29 times 2√tanh(E_00/kT) (Gaussian evaluation of the integral)`, j / (CT.psTFE(c, V) * 2 * Math.sqrt(Math.tanh(c.E00 / kT))), 1, 0.08); } }
  { let lo = 9, hi = 0; for (const N of [1e18, 3e18, 8e18, 1e19, 3e19]) { const c = con('al', 'n', N), r = CT.current(c, 0.15).J / CT.psTFE(c, 0.15); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    truth(`thermionic-field range: the integral is 1.2 to 1.8 times eq. 29 (page; got ${lo.toFixed(2)}–${hi.toFixed(2)})`, lo > 1.15 && hi < 1.85); }
  { let lo = 9, hi = 0; for (const N of [1e20, 2e20, 5e20]) for (const V of [0.05, 0.1]) { const c = con('al', 'n', N), r = CT.current(c, V).J / CT.psFE(c, V); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    truth(`field emission: the integral is 1.1 to 1.6 times eq. 3 (page; got ${lo.toFixed(2)}–${hi.toFixed(2)})`, lo > 1.05 && hi < 1.6); }
  // regimes (their conditions) for aluminium on n-type: the numbers of "Your turn"
  truth('aluminium on n-type: thermionic up to 3e17, thermionic-field from 4e17 to 3e19, field emission from 5e19 cm⁻³', ['TE', 'TE', 'TFE', 'TFE', 'TFE', 'FE', 'FE'].join() === [1e15, 3e17, 4e17, 1e18, 3e19, 5e19, 5e20].map(N => con('al', 'n', N).regime).join());
  truth('"Your turn": the peak of the energy distribution is within kT/2 of the top up to 1e17 cm⁻³, more than kT/2 below it from 1.5e17, within kT of the Fermi level at 5e19 cm⁻³', (() => { const b = N => CT.at(con('al', 'n', N), 0); return b(1e16).below < kT / 2 && b(1e17).below < kT / 2 && b(1.5e17).below > kT / 2 && b(4e17).below > kT && Math.abs(b(5e19).peak - con('al', 'n', 5e19).xi) < kT; })());
  truth('PtSi on p-type at 1e15 cm⁻³: barrier below E_F − E_v of the bulk, no depletion layer', con('ptsi', 'p', 1e15).regime === 'flat' && CT.at(con('ptsi', 'p', 1e15), 0).W === 0);
  truth('  this happens below 3.6e15 cm⁻³, and for no other contact of the page within the slider (page)', con('ptsi', 'p', 3.5e15).regime === 'flat' && con('ptsi', 'p', 3.7e15).regime !== 'flat' && Object.keys(CT.CONTACTS).every(m => ['n', 'p'].every(t => (m === 'ptsi' && t === 'p') || con(m, t, 1e15).regime !== 'flat')));
  truth('every contact, both types: the regime goes TE → TFE → FE with the doping and never back', Object.keys(CT.CONTACTS).every(m => ['n', 'p'].every(t => { let last = 0; for (let e = 16; e <= 20.7; e += 0.05) { const k = ['flat', 'TE', 'TFE', 'FE'].indexOf(con(m, t, 10 ** e).regime); if (k < last) return false; last = k; } return true; })));
  // specific contact resistance
  { const c = con('al', 'n', 3e18), d = 1e-4; check('ρ_c = (dJ/dV)⁻¹ at V = 0 (numerical derivative of the current)', c.rhoc, 2 * d / (CT.current(c, d).J - CT.current(c, -d).J), 1e-4); }
  truth('ρ_c falls monotonically with the doping from 1e16 cm⁻³ for every contact and type', Object.keys(CT.CONTACTS).every(m => ['n', 'p'].every(t => { let last = Infinity; for (let e = 16; e <= 20.7; e += 0.05) { const r = con(m, t, 10 ** e).rhoc; if (!(r < last)) return false; last = r; } return true; })));
  truth('at fixed doping a higher barrier always gives a higher ρ_c', [1e16, 1e19, 2e20].every(N => { const r = ['ptsi', 'au', 'nisi2', 'tisi2', 'al', 'ti'].map(m => con(m, 'p', N).rhoc); return r.every((x, i) => !i || x > r[i - 1]); }));
  check('tour step 5: ρ_c of aluminium on n-type at 1e16 cm⁻³ (Ω·cm²)', con('al', 'n', 1e16).rhoc, 2.36e3, 0.005);
  check('tour step 5: at 1e20 cm⁻³', con('al', 'n', 1e20).rhoc, 4.4e-7, 0.01);
  check('tour step 5: E_00 at 1e20 cm⁻³ (meV)', con('al', 'n', 1e20).E00 * 1e3, 106, 0.005);
  check('tour step 5: forward : reverse at ±0.1 V', CT.current(con('al', 'n', 1e20), 0.1).J / -CT.current(con('al', 'n', 1e20), -0.1).J, 0.74, 0.01);
  check('Hu eq. 4.21.7 = 2E_00·e^(φ_B/E_00)/(qN·v_thx), v_thx = √(2kT/πm)', CT.rhocHu(0.6, 1e20), 2 * CT.E00(1e20) * Math.exp(0.6 / CT.E00(1e20)) / (SC.Q * 1e20 * Math.sqrt(2 * kT * SC.Q / (Math.PI * CT.M_T * CT.M0)) * 100), 1e-12);
  check('  the exponent from Hu eqs. 4.20.1 and 4.21.1, (4π/h)·φ_B·√(ε_s m/N), equals φ_B/E_00', 4 * Math.PI / CT.H_PLANCK * 0.6 * Math.sqrt(SC.EPS_S * 100 * CT.M_T * CT.M0 / 1e26), 0.6 / CT.E00(1e20), 1e-9);
  { let lo = 9, hi = 0; for (const N of [1e20, 2e20, 5e20]) for (const m of Object.keys(CT.CONTACTS)) for (const t of ['n', 'p']) { const c = con(m, t, N), r = c.rhocHu / c.rhoc; lo = Math.min(lo, r); hi = Math.max(hi, r); }
    truth(`Hu's estimate lies 1.6 to 2.7 times above the model between 1e20 and 5e20 cm⁻³ for every contact and type (page; got ${lo.toFixed(2)}–${hi.toFixed(2)})`, lo > 1.6 && lo < 1.7 && hi > 2.6 && hi < 2.7);
    truth('  least for the lowest barriers (page)', con('ptsi', 'p', 2e20).rhocHu / con('ptsi', 'p', 2e20).rhoc < con('ptsi', 'n', 2e20).rhocHu / con('ptsi', 'n', 2e20).rhoc); }
  { // Hu Fig. 4–46, read from the figure (log axis, ±15 %): φ_B = 0.6 V: 9e-7, 1.35e-7, 1.5e-8 and 0.3 V: 2.4e-8, 8.8e-9, 2.6e-9 Ω·cm² at 1, 2 and 5 × 10²⁰ cm⁻³
    const at = (phi, N) => { const c = con('al', 'n', N); return 1 / CT.conductance({ ...c, phiB: phi, Vbi: phi + c.xi }).G; };
    const r6 = [[1e20, 9e-7], [2e20, 1.35e-7], [5e20, 1.5e-8]].map(([N, r]) => r / at(0.6, N)), r3 = [[1e20, 2.4e-8], [2e20, 8.8e-9], [5e20, 2.6e-9]].map(([N, r]) => r / at(0.3, N));
    truth(`Hu Fig. 4–46 lies 4 to 6 times above the model for 0.6 V (got ${r6.map(x => x.toFixed(1)).join(', ')})`, r6.every(x => x > 4 && x < 6.2));
    truth(`  and about twice above it for 0.3 V (got ${r3.map(x => x.toFixed(1)).join(', ')})`, r3.every(x => x > 1.9 && x < 2.5));
    const heavier = (() => { const c = con('al', 'n', 1e20), e = c.E00 / Math.sqrt(1.2); return CT.conductance({ ...c, phiB: 0.6, Vbi: 0.6 + c.xi }).G / CT.conductance({ ...c, phiB: 0.6, Vbi: 0.6 + c.xi, E00: e }).G; })();
    check('a 20 % heavier tunnelling mass raises ρ_c of a 0.6 V barrier at 1e20 cm⁻³ about 1.6 times (page)', heavier, 1.56, 0.03); }
  // the measured contact (Hu Fig. 4–45) and the tasks of the tour
  check('exercise 5: area of a contact 0.3 µm in diameter (cm²)', CT.AREA_03, 7.07e-10, 0.001); check('exercise 5: 140 Ω → ρ_c (Ω·cm²)', 140 * CT.AREA_03, 9.9e-8, 0.005);
  check('exercise 5: a 50 nm contact needs (Ω·cm²)', 140 * Math.PI * (25e-7) ** 2, 2.7e-9, 0.02);
  check('exercise 5: TiSi₂ on n⁺ at 5e20 cm⁻³ (Ω·cm²)', con('tisi2', 'n', 5e20).rhoc, 3.6e-9, 0.01);
  check('exercise 5: titanium on n⁺ reaches it at (cm⁻³)', CT.dopingFor('ti', 'n', 140 * Math.PI * (25e-7) ** 2), 4.6e20, 0.01);
  check('exercise 5: PtSi on p⁺ reaches it at (cm⁻³)', CT.dopingFor('ptsi', 'p', 140 * Math.PI * (25e-7) ** 2), 1.9e20, 0.02);
  check('tour step 6: TiSi₂ on n-type meets the measured 140 Ω at (cm⁻³)', CT.dopingFor('tisi2', 'n', 140 * CT.AREA_03), 1.19e20, 0.005);
  truth('tour step 6: the task starts unsolved (1e19 cm⁻³: megaohms) and its solution 1.25e20 cm⁻³ solves it', con('tisi2', 'n', 1e19).R03 > 1e6 && con('tisi2', 'n', 1.25e20).R03 <= 140 && con('tisi2', 'n', 1.25e20).R03 > 100);
  truth('tour step 6: the goal is reached several slider steps before the end of the slider', CT.dopingFor('tisi2', 'n', 140 * CT.AREA_03) < 5e20 / 10 ** (10 * Math.log10(5e20 / 1e15) / 300));
  truth('tour step 7: on p⁺ silicon with 2e20 cm⁻³ PtSi gives the lowest ρ_c of the six, aluminium (the start) does not', Object.keys(CT.CONTACTS).every(m => m === 'ptsi' || con(m, 'p', 2e20).rhoc > con('ptsi', 'p', 2e20).rhoc));
  check('tour step 7: PtSi on n⁺ against titanium on n⁺ at 2e20 cm⁻³', con('ptsi', 'n', 2e20).rhoc / con('ti', 'n', 2e20).rhoc, 10, 0.02);
  check('tour step 4: gold, E_g − φ_Bn (eV) against the measured φ_Bp = 0.3 V', CT.Eg - 0.8, 0.3, 0, 0.03);
  check('tour step 4: J_0 of gold on p-type over gold on n-type', con('au', 'p', 1e16).J0 / con('au', 'n', 1e16).J0, 3e8, 0.2);
  check('Your turn: J_0 of titanium over PtSi on n-type, 1.6e6', con('ti', 'n', 1e16).J0 / con('ptsi', 'n', 1e16).J0, 1.6e6, 0.03);
  truth('Your turn: the states it names are ones the model describes – aluminium on n-type at 1e17 cm⁻³ (the start) is thermionic, and at 1e16 cm⁻³ every contact on n-type silicon has a depletion layer over the whole bias slider (V_bi > 0.2 V)', con('al', 'n', 1e17).regime === 'TE' && Object.keys(CT.CONTACTS).every(m => con(m, 'n', 1e16).regime === 'TE' && con(m, 'n', 1e16).Vbi > 0.2));
  check('tour step 2: the Richardson constant named in the text, A/(cm²K²)', CT.A_STAR, 100, 0, 0);
  truth('figure: a bulk band edge leaves the ±1.4 eV window only at heavy doping under reverse bias (its label is then hidden): aluminium on n-type, 5e20 cm⁻³, −0.2 V yes; 1e20 cm⁻³ no', (() => { const ev = (N, V) => V - con('al', 'n', N).xi - CT.Eg; return ev(5e20, -0.2) < -1.4 && ev(1e20, -0.2) > -1.4 && ev(5e20, 0) > -1.4; })());
  // exercises 3 and 6
  { const N = 2 * SC.EPS_S * 0.65 / (SC.Q * (10e-7) ** 2);
    check('exercise 3: doping for W = 10 nm at 0.65 V (cm⁻³)', N, 8.4e18, 0.005); check('exercise 3: E_00 there (meV)', CT.E00(N) * 1e3, 30.9, 0, 0.05);
    check('exercise 3: φ_B/E_00', 0.65 / CT.E00(N), 21.1, 0, 0.05); check('exercise 3: Hu\'s estimate falls by', CT.rhocHu(0.65, N) / CT.rhocHu(0.65, 4 * N), 7.5e4, 0.01); }
  { const c = con('al', 'p', 1e16); check('exercise 6: J_0 of aluminium on p-type (A/cm²)', c.J0, 1.6e-3, 0.02); check('exercise 6: ρ_c by thermionic emission (Ω·cm²)', c.rhocTE, 16, 0.01);
    check('exercise 6: the figure gives 11 Ω·cm²', c.rhoc, 11, 0.01); check('exercise 6: at 1e20 cm⁻³ (Ω·cm²)', con('al', 'p', 1e20).rhoc, 1.3e-7, 0.02); }
  // the figure: finite, in range, n and p alike for equal barriers
  truth('figure: W below 2 µm (the ruler; near flat band the marker stops at its left end) and ρ_c between 1e-10 and 1e8 Ω·cm² (the plot) for every contact, type, doping and bias', Object.keys(CT.CONTACTS).every(m => ['n', 'p'].every(t => { for (let e = 15; e <= 20.7; e += 0.1) { const c = con(m, t, 10 ** e); if (!(c.rhoc > 1e-10 && c.rhoc < 1e8)) return false; for (const V of [-0.2, 0, 0.2]) { const a = CT.at(c, V); if (!(isFinite(a.J) && a.W >= 0 && a.W < 2000)) return false; } } return true; })));
  truth('figure: the current rises monotonically with the bias and vanishes at V = 0', [['al', 'n', 1e16], ['ptsi', 'p', 1e15], ['au', 'p', 1e16], ['ti', 'n', 3e18], ['tisi2', 'n', 5e20]].every(([m, t, N]) => { const iv = CT.jv(con(m, t, N), -0.2, 0.2, 80); return Math.abs(iv.J[40]) < 1e-9 * Math.abs(iv.J[80]) && iv.J.every((j, i) => !i || j > iv.J[i - 1]); }));
  truth('figure: the energy distribution is normalised to 1 and peaks at the barrier top at light doping, near the Fermi level at 2e20 cm⁻³', (() => { const a = CT.at(con('al', 'n', 1e15), 0), b = CT.at(con('al', 'n', 2e20), 0); return Math.max(...a.d.w) === 1 && a.below < kT / 2 && Math.abs(b.peak - con('al', 'n', 2e20).xi) < 2 * kT; })());
}

section('Progress: points and achievements (engine, kept in the browser)');
{
  const MFWn = require(path.join(__dirname, '..', 'assets', 'mfw.js')), P = MFWn.progress, PT = P.POINTS;
  const truth = (name, ok) => { n++; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`); };
  const st = P.empty();
  check('an empty record has no points', P.total(st), 0, 0, 0);
  truth('and no achievements', P.earned(st).length === 0);
  P.record(st, { type: 'need', slug: 'dryetch', n: 2 });
  check('a wrong prediction still counts a little', P.record(st, { type: 'step', slug: 'dryetch', i: 1, kind: 'wrong' }), PT.wrong, 0, 0);
  check('answering it right later adds only the difference', P.record(st, { type: 'step', slug: 'dryetch', i: 1, kind: 'right' }), PT.right - PT.wrong, 0, 0);
  check('a worse repeat takes nothing away', P.record(st, { type: 'step', slug: 'dryetch', i: 1, kind: 'wrong' }), 0, 0, 0);
  truth('one step of two: tour not finished', !P.lessonDone(st, 'dryetch'));
  check('the last task gives its points plus the tour bonus', P.record(st, { type: 'step', slug: 'dryetch', i: 2, kind: 'solved' }), PT.solved + PT.tour, 0, 0);
  check('lesson total', P.lessonPoints(st, 'dryetch'), PT.right + PT.solved + PT.tour, 0, 0);
  truth('first answer, first tour and clean run are earned', ['first-answer', 'first-tour', 'clean-tour'].every(id => P.earned(st).includes(id)) && !P.earned(st).includes('five-tours'));
  { const s2 = P.empty(); P.record(s2, { type: 'need', slug: 'etching', n: 1 }); P.record(s2, { type: 'step', slug: 'etching', i: 3, kind: 'hint' });
    truth('a tour finished with “Show me” is finished but not a clean run', P.lessonDone(s2, 'etching') && !P.earned(s2).includes('clean-tour') && P.earned(s2).includes('first-tour')); }
  // every lesson finished → module marks and the full flow
  { const s3 = P.empty(), lessons = MFWn.PAGES.filter(p => p.slug !== 'processgame');
    lessons.forEach(p => { P.record(s3, { type: 'need', slug: p.slug, n: 1 }); P.record(s3, { type: 'step', slug: p.slug, i: 1, kind: 'solved' }); });
    const e = P.earned(s3);
    check('number of lessons with a tour', lessons.length, 42, 0, 0);
    truth('all tours → full process flow, five lessons, every module mark, own hands', e.includes('all-tours') && e.includes('five-tours') && e.includes('own-hands') && P.ACHIEVEMENTS.filter(a => a.module).every(a => e.includes(a.id)));
    check('one module mark per lesson module', P.ACHIEVEMENTS.filter(a => a.module).length, 8, 0, 0);
    truth('no game achievement without a run', !e.some(id => id.startsWith('game-'))); }
  // game
  check('the game counts with its score', P.record(st, { type: 'game', score: 72, reworks: 1, scraps: 0, docs: false }), 72, 0, 0);
  check('a better run adds the difference', P.record(st, { type: 'game', score: 95, reworks: 0, scraps: 0, docs: true }), 23, 0, 0);
  check('a worse run changes nothing', P.record(st, { type: 'game', score: 40, reworks: 0, scraps: 3, docs: false }), 0, 0, 0);
  truth('game achievements', ['game-done', 'game-90', 'game-first', 'game-docs', 'game-scrap'].every(id => P.earned(st).includes(id)));
  { const s4 = P.empty(); P.record(s4, { type: 'game', score: 85, reworks: 1, scraps: 0, docs: false }); truth('80 points after a rework is not first-pass yield', !P.earned(s4).includes('game-first') && P.earned(s4).includes('game-done')); }
  for (let i = 0; i < 5; i++) P.record(st, { type: 'source', slug: 'p' + i });
  truth('five source notes opened → fine print', P.earned(st).includes('fine-print'));
  truth('achievement ids are unique', new Set(P.ACHIEVEMENTS.map(a => a.id)).size === P.ACHIEVEMENTS.length);
  truth('ranks: Visitor at 0, Trainee from 100, top rank has no next', P.rank(0).name === 'Visitor' && P.rank(99).name === 'Visitor' && P.rank(100).name === 'Trainee' && P.rank(1e6).next === null && P.rank(1e6).frac === 1);
  check('rank bar: 200 points are halfway from Trainee to Operator', P.rank(200).frac, 0.5, 1e-12);
  check('most points of a tour with two predictions and one task', P.lessonMax([{}, { ask: 1 }, { ask: 1 }, { goal: 1 }]), 2 * PT.right + PT.solved + PT.tour, 0, 0);
  check('a tour without questions gives no points', P.lessonMax([{}, {}]), 0, 0, 0);
  truth('every badge has a mark and a colour family', P.ACHIEVEMENTS.every(a => a.mark && a.family));
}

console.log(`\n${n - fails}/${n} checks passed${fails ? `, ${fails} FAILED` : ''}.`);
process.exit(fails ? 1 : 0);
