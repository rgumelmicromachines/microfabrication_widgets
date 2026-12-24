/* Inside the pn junction: fixed ions and mobile carriers in a cross-section, and below it, on the same x scale, the
   carrier densities, the space charge, the field and the potential – exact (Poisson–Boltzmann) and in the depletion
   approximation. Topic: fundamentals. */
(function () {
  const { C, fmt } = MFW;
  const PN = MFW_PN;
  const conc = c => `${fmt.sci(c, 1)} cm⁻³`;
  const um = x => (x >= 1 ? `${fmt.sig(x, 3)} µm` : `${fmt.sig(x * 1000, 3)} nm`);
  const volt = v => `${fmt.num(v, Math.abs(v) < 10 ? 2 : 1)} V`;
  const kvcm = e => `${fmt.sig(e / 1000, 3)} kV/cm`;
  const dens = c => (c < 1 ? '≈ 0 cm⁻³' : `${fmt.sci(c, 1)} cm⁻³`);       // 10⁻¹⁶⁶ cm⁻³ is no carrier at all
  const NODEF = 'not defined for V ≥ V<sub>bi</sub>';
  const EG4 = 4 * MFW_SEMI.Eg(PN.T);                                       // V: below about 4E_g/q a junction breaks down by tunnelling
  const ratioOf = v => Math.max(v.NA, v.ND) / Math.min(v.NA, v.ND);
  const RHO_NICE = [1e13, 1e14, 1e15, 1e16, 1e17, 1e18].flatMap(e => [1, 1.5, 2, 3, 5, 7.5].map(m => m * e));
  const NICE = [0.03, 0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 30, 50];
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const T0 = nowMs();
  const still = () => typeof window !== 'undefined' && (typeof window.MFW_PN_T === 'number'
    || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const X0 = -6.0, X1 = 6.85, XC = (X0 + X1) / 2;           // common horizontal extent of the cross-section and plots
  const SY0 = 2.8, SY1 = 4.25;                               // cross-section
  // text sizes (scene units; 14.22 units = figure width): about 14 px on a 780 px wide figure
  const T_KEY = 0.24, T_TITLE = 0.24, T_TICK = 0.21, T_LAB = 0.21, T_FOOT = 0.18;   // drawn at 0.26 / 0.24 / 0.22 (MFW.config.textBoost)
  const RATIO = 10;                                         // symbol densities follow the doping up to this ratio

  // a fixed, jittered lattice of sites in screen space: as the window zooms, a site keeps its place and only changes
  // what it shows (an ion with its carrier, a bare ion, or nothing), so nothing jumps while a slider moves
  const A = 0.15, SITES = [];
  {
    let s = 12345;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const nx = Math.floor((X1 - X0 - 0.1) / A), ny = Math.floor((SY1 - SY0 - 0.1) / A);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = X0 + 0.05 + (i + 0.5) * A + (rnd() - 0.5) * 0.45 * A, y = SY0 + 0.05 + (j + 0.5) * A + (rnd() - 0.5) * 0.45 * A;
      const ang = rnd() * 2 * Math.PI;
      SITES.push({ x, y, occ: rnd(), maj: rnd(), min: rnd(), dx: 0.062 * Math.cos(ang), dy: 0.062 * Math.sin(ang), ph: rnd() * 6.283, w: 0.6 + rnd() });
    }
  }

  MFW.widget('#app', {
    title: 'Inside the pn junction',
    aspect: 4 / 3,
    loop: true,                                                            // the free carriers jiggle (thermal motion)
    alt: v => `Abrupt silicon pn junction at 300 K, N_A = ${conc(v.NA)}, N_D = ${conc(v.ND)}, applied ${volt(v.V)}. Cross-section with fixed acceptor and donor ions and mobile holes and electrons; ${v.dep.defined ? `the depletion region is ${um(v.dep.W)} wide in the depletion approximation` : 'the forward bias is at or above the built-in voltage, where the depletion approximation is not defined'}. Below: carrier densities, space charge, field (peak ${kvcm(v.Emax)}) and potential (barrier ${volt(v.barrier)}).`,
    source: 'Exact curves: numerical solution of Poisson’s equation with Boltzmann carriers and flat quasi-Fermi levels (W. Shockley, <i>Bell Syst. Tech. J.</i> 28 (1949) 435, eqs. 2.8–2.13, 2.25–2.27). Dashed: depletion approximation (C. Hu, <i>Modern Semiconductor Devices for Integrated Circuits</i>, 2010, ch. 4). n<sub>i</sub> = 9.7 × 10⁹ cm⁻³ (Misiakos &amp; Tsamakis 1993), ε<sub>r</sub> = 11.7. Abrupt junction, full ionisation, 300 K. Symbols: schematic, density proportional to the local density up to a doping ratio of 10 : 1.',
    freeText: 'Explore – change the doping of each side and the applied voltage. Watch which ions lose their carriers, and compare the exact curves with the grey dashed depletion approximation.',

    params: {
      NA: { value: 1e17, min: 1e14, max: 1e18, log: true, label: 'Acceptor doping <i>N</i>_A (p side)', format: conc },
      ND: { value: 1e16, min: 1e14, max: 1e18, log: true, label: 'Donor doping <i>N</i>_D (n side)', format: conc },
      V: { value: 0, min: -10, max: 0.8, step: 0.01, label: 'Applied voltage <i>V</i> (forward +, reverse −)', format: volt },
      approx: { value: true, label: 'Show the depletion approximation (grey, dashed)' },
    },

    derived: v => {
      const j = PN.junction(v.NA, v.ND, v.V);
      return { ...j, eP: PN.halfEdge(j.sol, false), eN: PN.halfEdge(j.sol, true), E0dep: j.dep.Emax };
    },

    draw(p, v, w) {
      const sol = v.sol, dep = v.dep, depOk = dep.defined;     // depOk false (V ≥ V_bi): no depletion approximation to draw
      const H = w.smooth('span', w.nice('span', NICE, v.X), { log: true });          // half-width of the window, µm
      const sc = (X1 - X0) / (2 * H), Xs = x => XC + x * sc, xOf = sx => (sx - XC) / sc;
      const vApprox = v.approx ? 1 : 0;
      const approxLayer = fn => { if (v.approx && depOk) fn(); };
      const tAnim = typeof window !== 'undefined' && typeof window.MFW_PN_T === 'number' ? window.MFW_PN_T : (nowMs() - T0) / 1000;
      const jig = still() ? 0 : 1;

      // ---------------------------------------------------------- key row: what the symbols are (centred, measured)
      const ky = 5.02, ks = T_KEY;
      const ion = (x, y, sign, colr, a) => {
        p.circle(x, y, 0.058, { stroke: colr, width: 1.5, fill: null, alpha: a });
        p.line(x - 0.031, y, x + 0.031, y, { color: colr, width: 1.5, alpha: a, noOcc: true });
        if (sign > 0) p.line(x, y - 0.031, x, y + 0.031, { color: colr, width: 1.5, alpha: a, noOcc: true });
      };
      const electron = (x, y, a) => p.circle(x, y, 0.042, { fill: C.blue, stroke: null, alpha: a });
      const hole = (x, y, a) => p.circle(x, y, 0.038, { fill: C.bg, stroke: C.red, width: 1.8, alpha: a });
      const keys = [
        [s => ion(s, ky, -1, C.red, 1), 'acceptor ion (fixed)'],
        [s => hole(s, ky, 1), 'hole (mobile)'],
        [s => ion(s, ky, 1, C.blue, 1), 'donor ion (fixed)'],
        [s => electron(s, ky, 1), 'electron (mobile)'],
      ];
      const kw = keys.map(k => 0.22 + p.measure(k[1], ks));
      let kx = -(kw.reduce((a, b) => a + b, 0) + 0.6 * (keys.length - 1)) / 2;
      keys.forEach(([sym, t], i) => { sym(kx + 0.06); p.text(t, kx + 0.22, ky, { size: ks, color: C.text }); kx += kw[i] + 0.6; });

      // ---------------------------------------------------------- cross-section (x to scale, height schematic)
      p.material('pdoped', X0, SY0, XC, SY1, { stroke: null, noOcc: true });
      p.material('ndoped', XC, SY0, X1, SY1, { stroke: null, noOcc: true });
      // the region that is actually depleted: majority carriers below half the doping (exact solution)
      const dl = Math.max(X0, Xs(-v.eP)), dr = Math.min(X1, Xs(v.eN));
      if (dr - dl > 0.002) p.box(dl, SY0, dr, SY1, { fill: C.bg, fillAlpha: 0.72, stroke: null, noOcc: true });
      // ions and carriers
      const nMin = Math.min(v.NA, v.ND), occOf = N => Math.min(1, N / (RATIO * nMin));
      const occP = occOf(v.NA), occN = occOf(v.ND);
      for (const s of SITES) {
        const x = xOf(s.x), onN = x >= 0, N = onN ? v.ND : v.NA;
        if (s.occ >= (onN ? occN : occP)) continue;
        const a = PN.at(sol, x);
        const bare = Math.min(1, Math.abs(a.rho) / N);                         // share of the ion charge not compensated
        ion(s.x, s.y, onN ? 1 : -1, onN ? C.blue : C.red, 0.3 + 0.7 * bare);
        const majD = onN ? a.n : a.p, minD = onN ? a.p : a.n;
        const ph = s.ph + tAnim * s.w * 2.2, jx = jig * 0.022 * Math.cos(ph), jy = jig * 0.022 * Math.sin(1.3 * ph);
        if (s.maj < majD / N) (onN ? electron : hole)(s.x + s.dx + jx, s.y + s.dy + jy, 1);
        if (s.min < minD / N) (onN ? hole : electron)(s.x - s.dx - jy, s.y - s.dy + jx, 1);
      }
      p.box(X0, SY0, X1, SY1, { stroke: C.axis, width: 1.5, fill: null });
      p.line(XC, SY0, XC, SY1, { color: C.axis, width: 1.2, dash: [0.04, 0.05] });
      // side labels in the upper corners (neutral regions: the window always reaches beyond the depletion region)
      p.text('p', X0 + 0.12, SY1 - 0.24, { size: 0.36, bold: true, color: C.red, bg: true });
      p.text('n', X1 - 0.12, SY1 - 0.24, { size: 0.36, bold: true, color: C.blue, align: 'right', bg: true });
      // the field: from the positive (n) to the negative (p) side, across the depletion region
      const fy = 4.53, fl = Math.max(X0, Xs(-v.eP)), fr = Math.min(X1, Xs(v.eN));
      if (fr - fl > 0.35) {
        p.arrow(fr, fy, fl, fy, { color: C.purple, width: 2.8, head: 0.18 });
        p.place('E', [[fl - 0.12, fy, 'right'], [fr + 0.12, fy, 'left']], { size: 0.3, bold: true, color: C.purple, bg: false, key: 'farrow' });
      } else p.text('E: depleted region too narrow for an arrow – see the field plot', XC, fy, { size: T_LAB, color: C.purple, align: 'center' });

      // ---------------------------------------------------------- plots on the same x scale
      const xfmt = x => (Math.abs(x) < 1e-12 ? '0' : fmt.sig(x, 2));
      // sample points: the solver's nodes (dense where things change) plus an even grid
      const xs = [];
      for (let i = 0; i <= 360; i++) xs.push(-H + 2 * H * i / 360);
      for (const xx of sol.pSide.x) if (xx < H) xs.push(-xx, -xx - 1e-9);
      for (const xx of sol.nSide.x) if (xx < H) xs.push(xx);
      xs.sort((a, b) => a - b);
      const pts = xs.map(x => PN.at(sol, x));
      // a title over each plot, and its curve keys right-aligned on the same line
      const title = (ax, t, keyList) => {
        const y = ax.y + ax.h + 0.24;
        p.text(t, X0, y, { size: T_TITLE, color: C.greyA, bold: true });
        let x = X1;
        for (const k of (keyList || []).slice().reverse()) {
          const tw = p.measure(k.label, T_LAB);
          x -= tw;
          p.alpha(k.a === undefined ? 1 : k.a, () => {
            p.text(k.label, x, y, { size: T_LAB, color: k.color === C.greyB ? C.text : k.color });
            p.line(x - 0.5, y, x - 0.12, y, { color: k.color, width: 2.6, dash: k.dash, noOcc: true });
          });
          x -= 0.5 + 0.45;
        }
      };
      const edges = ax => {
        approxLayer(() => {
          for (const xe of [-dep.xp, dep.xn]) if (Math.abs(xe) < H) ax.vline(xe, { color: C.greyB, width: 1.2, dash: [0.05, 0.06] });
        });
      };
      const DASH = [0.07, 0.07], DASH_P = [0.17, 0.09];                     // holes: long dashes, so that n and p differ by more than their colour
      // tick labels of a gliding range show the round values of the range it is gliding to (no "0.501" mid-glide)
      const tickOf = (cur, target) => y => { const f = Math.abs(y) < 1e-12 ? 0 : y / cur; const val = Math.abs(f) < 1e-9 ? 0 : f * target;
        return String(+val.toPrecision(3)).replace('-', '−'); };
      const PH = 1.21, axis = (y, o) => p.axes({ x: X0, y, w: X1 - X0, h: PH, xr: [-H, H], grid: true, size: T_TICK, xfmt: () => '', ylabelOffset: 0.8, ...o }).draw();

      // (a) carrier densities, log scale
      const axA = axis(1.14, { yr: [1, 1e19], ylog: true, yticks: [1, 1e6, 1e12, 1e18] });
      title(axA, 'carrier densities (cm⁻³, log)', [{ label: 'electrons n', color: C.blue }, { label: 'holes p', color: C.red, dash: DASH_P }, { label: 'doping', color: C.greyB, dash: DASH }]);
      p.clip(axA.x, axA.y, axA.x + axA.w, axA.y + axA.h, () => {
        axA.hline(v.NA, { to: 0, color: C.greyB, width: 1.6, dash: DASH });
        axA.hline(v.ND, { from: 0, color: C.greyB, width: 1.6, dash: DASH });
        edges(axA);
        axA.curve(xs, pts.map(a => a.n), { color: C.blue, width: 3 });
        axA.curve(xs, pts.map(a => a.p), { color: C.red, width: 3, dash: DASH_P });
      });

      // (b) space charge ρ/q, linear; the heavily doped side is cut off when it is more than 12× the light side
      const cap = Math.min(Math.max(v.NA, v.ND), 12 * nMin);
      const ryT = w.nice('ry', RHO_NICE, 1.15 * cap), ry = w.smooth('ry', ryT, { log: true });
      const ex = Math.floor(Math.log10(ryT) + 1e-9), unitRho = 10 ** ex;
      const axB = axis(-0.52, { yr: [-ry / unitRho, ry / unitRho], yticks: [-ry / unitRho, 0, ry / unitRho], yfmt: tickOf(ry / unitRho, ryT / unitRho) });
      title(axB, `space charge ρ/q (10${fmt.sup(ex)} cm⁻³)`, [{ label: 'exact solution', color: C.greyB }, { label: depOk ? 'depletion approximation' : 'depletion approximation: not defined for V ≥ V_{bi}', color: C.greyB, dash: DASH, a: vApprox }]);
      p.clip(axB.x, axB.y, axB.x + axB.w, axB.y + axB.h, () => {
        edges(axB);
        approxLayer(() => axB.curve([-H, -dep.xp, -dep.xp, 0, 0, dep.xn, dep.xn, H].map(x => Math.max(-H, Math.min(H, x))),
          [0, 0, -v.NA, -v.NA, v.ND, v.ND, 0, 0].map(r => r / unitRho), { color: C.greyB, width: 2, dash: DASH }));
        axB.curve(xs, pts.map(a => a.rho / unitRho), { color: C.teal, width: 3 });
      });
      if (Math.max(v.NA, v.ND) > ry * 1.001) {
        const neg = v.NA > v.ND, yv = (neg ? -1 : 1) * ry / unitRho;
        axB.place(`${neg ? '−' : ''}${fmt.sci(Math.max(v.NA, v.ND), 0)} off scale`, axB.around(0, yv, 0.14).filter(c => (neg ? c[3] === 'bottom' : c[3] === 'top')),
          { size: T_LAB, color: C.teal, key: 'rhoclip', bg: true });
      }
      // majority carriers of the heavy side spill a few Debye lengths into the light side: a spike that can leave the plot too
      { const lightN = v.NA > v.ND, spill = Math.abs(PN.at(sol, lightN ? 0 : -1e-12).rho);
        if (spill > ry * 1.001) axB.place(`spilled ${lightN ? 'holes: +' : 'electrons: −'}${fmt.sci(spill, 0)} off scale`,
          axB.around(0, (lightN ? 1 : -1) * ry / unitRho, 0.14).filter(c => (lightN ? c[3] === 'top' : c[3] === 'bottom')),
          { size: T_LAB, color: C.teal, key: 'rhospill', bg: true }); }

      // (c) field |E| (it points from n to p)
      // scaled to the exact peak; only the thin sheet of a strongly one-sided junction is cut off (and labelled), so
      // that the triangle of the depletion approximation stays readable
      const sheet = depOk && dep.valid && ratioOf(v) > 30;
      const eTop = sheet ? Math.max(v.E0dep, Math.min(v.Emax, 1.6 * v.E0dep)) : depOk ? Math.max(v.E0dep, v.Emax) : v.Emax;
      const fyT = w.nice('fy', [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], 1.18 * eTop / 1000), fy2 = w.smooth('fy', fyT, { log: true });
      const axC = axis(-2.18, { yr: [0, fy2], yticks: [0, fy2 / 2, fy2], yfmt: tickOf(fy2, fyT) });
      title(axC, 'field |E| (kV/cm), points from n to p');
      // width and charge of the depletion region, at the right end of the title row: a phone shows the right half of
      // the figure while the doping or the voltage is set
      p.text(`${depOk ? `W = ${um(dep.W)} · ` : ''}charge per area Q/q = ${fmt.sci(v.Qs / 1.602176634e-19, 2)} cm⁻²`, X1, axC.y + axC.h + 0.24, { size: T_LAB, color: C.text, align: 'right' });
      p.clip(axC.x, axC.y, axC.x + axC.w, axC.y + axC.h, () => {
        edges(axC);
        approxLayer(() => axC.curve([-H, -dep.xp, 0, dep.xn, H].map(x => Math.max(-H, Math.min(H, x))), [0, 0, v.E0dep / 1000, 0, 0], { color: C.greyB, width: 2, dash: DASH }));
        axC.curve(xs, pts.map(a => a.E / 1000), { color: C.purple, width: 3 });
      });
      const peakTxt = `peak ${kvcm(v.Emax)}${v.Emax / 1000 > fy2 ? ' (off scale)' : ''}`;
      axC.place(peakTxt, axC.around(0, Math.min(v.Emax / 1000, fy2 * 0.98), 0.16).concat([[axC.x + axC.w - 0.1, axC.y + axC.h - 0.14, 'right', 'top'], [axC.x + 0.1, axC.y + axC.h - 0.14, 'left', 'top']]),
        { size: T_LAB, color: C.purple, key: 'epeak', bg: true });

      // (d) potential ψ, from the p bulk
      const pyT = w.nice('py', [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15], 1.2 * Math.max(v.barrier, 0.05)), py = w.smooth('py', pyT, { log: true });
      const axD = axis(-3.84, { yr: [0, py], yticks: [0, py / 2, py], yfmt: tickOf(py, pyT), xfmt, xlabel: 'position x (µm), metallurgical junction at 0' });
      title(axD, 'potential ψ (V), from the p side');
      p.clip(axD.x, axD.y, axD.x + axD.w, axD.y + axD.h, () => {
        edges(axD);
        if (vApprox > 0.01) {
          const Vp = (v.Vbi - v.V) * dep.xp / dep.W, Vn = (v.Vbi - v.V) - Vp;
          const psiDep = x => (x <= -dep.xp ? 0 : x <= 0 ? Vp * ((x + dep.xp) / dep.xp) ** 2 : x < dep.xn ? Vp + Vn * (1 - ((dep.xn - x) / dep.xn) ** 2) : Vp + Vn);
          approxLayer(() => axD.plot(psiDep, { color: C.greyB, width: 2, dash: DASH, samples: 240 }));
        }
        axD.curve(xs, pts.map(a => a.psi), { color: C.gold, width: 3 });
      });
      // barrier height at the right edge
      const bx = axD.x + axD.w - 0.25, by0 = axD.Y(0), by1 = axD.Y(Math.min(v.barrier, py));
      if (by1 - by0 > 0.34) {
        p.dim(bx, by0, bx, by1, '', { color: C.gold });
        axD.place(`barrier: ${fmt.num(v.barrier, 2)} V`, [[bx - 0.14, (by0 + by1) / 2, 'right'], [bx - 0.14, by1 - 0.14, 'right', 'top'], [bx - 0.14, by0 + 0.14, 'right', 'bottom']],
          { size: T_LAB, color: C.gold, key: 'barrier', bg: true });
      } else axD.place(`barrier: ${fmt.num(v.barrier, 3)} V`, [[axD.x + axD.w - 0.1, axD.y + axD.h - 0.14, 'right', 'top']], { size: T_LAB, color: C.gold, key: 'barrier', bg: true });
      // footnote: what is to scale
      const ratio = Math.max(v.NA, v.ND) / nMin;
      p.text(`Cross-section: x to scale, height and symbols schematic${ratio > RATIO * 1.001 ? `; doping ratio ${fmt.sig(ratio, 2)} : 1 drawn as ${RATIO} : 1` : ''}.`, X0, -5.0, { size: T_FOOT, color: C.muted });
      p.text(`window ±${fmt.sig(H, 2)} µm`, X1, -5.0, { size: T_FOOT, color: C.muted, align: 'right' });
    },

    readout: v => MFW.chars([
      ['built-in voltage', 'V<sub>bi</sub>', volt(v.Vbi), undefined, { f: '(kT/q)·ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²)' }],
      ['barrier height (exact solution)', 'qΔψ', `${fmt.num(v.barrier, 3)} eV`, undefined, { hl: true, f: '= q(V<sub>bi</sub> − V) at low injection' }],
      ['depletion width (approximation)', 'W', v.dep.defined ? um(v.dep.W) : NODEF, undefined, v.dep.defined ? { f: `x<sub>p</sub> + x<sub>n</sub> = ${um(v.dep.xp)} + ${um(v.dep.xn)}` } : {}],
      ['space charge per area, each side', 'Q/q', `${fmt.sci(v.Qs / 1.602176634e-19, 2)} cm⁻²`, undefined, { f: `depletion approximation: ${v.dep.defined ? `N<sub>A</sub>x<sub>p</sub> = ${fmt.sci(v.QsDep / 1.602176634e-19, 2)} cm⁻²` : NODEF}` }],
      ['peak field', 'E<sub>max</sub>', kvcm(v.Emax), undefined, { f: `depletion approximation: ${v.dep.defined ? kvcm(v.E0dep) : NODEF}` }],
      ['Debye length, p side / n side', 'L<sub>D</sub>', `${um(v.LDp)} / ${um(v.LDn)}`, '', { f: '√(ε<sub>s</sub>kT/(q²N))' }],
      ['electrons at the p-side edge', 'n<sub>p</sub>', dens(v.npEx), undefined, { f: 'exact solution; n<sub>p0</sub>·e<sup>qV/kT</sup> at low injection' }],
      ['holes at the n-side edge', 'p<sub>n</sub>', dens(v.pnEx), undefined, { f: 'exact solution; p<sub>n0</sub>·e<sup>qV/kT</sup> at low injection' }],
      ['current density', 'J/J<sub>s</sub>', Math.abs(v.Jrel) < 1e4 ? fmt.sig(v.Jrel, 3) : fmt.sci(v.Jrel, 2), '', { f: 'e<sup>qV/kT</sup> − 1 (ideal diode)' }],
      v.highInj && { warn: 'High injection: the injected minority carriers reach more than a tenth of the doping. The model ignores the voltage drop in the neutral regions and recombination, so the curves are only a rough guide here.' },
      -v.V > v.dep.VB[0] && v.dep.VB[1] >= EG4 && { warn: `The reverse voltage exceeds the estimated avalanche breakdown voltage (about ${fmt.sig(v.dep.VB[0], 2)}–${fmt.sig(v.dep.VB[1], 2)} V for a one-sided junction with ${conc(Math.min(v.NA, v.ND))} on the light side${ratioOf(v) < 10 ? '; with similar doping on both sides the junction holds more' : ''}). A real junction would break down and conduct: the curves show the junction without breakdown.` },
      -v.V > EG4 && v.dep.VB[1] < EG4 && { warn: `The reverse voltage exceeds about 4E<sub>g</sub>/q = ${fmt.sig(EG4, 2)} V on a junction this heavily doped: a real junction already conducts by tunnelling (Zener breakdown). The curves show the junction without breakdown.` },
      v.dep.defined && v.dep.valid && ratioOf(v) > 30 && v.Emax > 1.3 * v.E0dep && { text: 'The peak field sits in a thin sheet at the junction: majority carriers of the heavily doped side spread a few Debye lengths across the abrupt step. A diffused or implanted junction is graded and has no such sheet.' },
    ]),

    steps: [
      { name: 'Ions and carriers', view: 0.5, caption: 'Fixed ions, mobile carriers, and a region without carriers in between', set: { NA: 1e17, ND: 1e16, V: 0, approx: true }, duration: 1,
        text: v => `On the p side every acceptor atom has taken an electron from the lattice: it is a fixed negative ion, and a mobile hole moves nearby. The n side is the mirror image, with fixed positive donor ions and free electrons. Near the junction the carriers have left. Electrons diffused to the p side and recombined there with holes, holes did the same on the n side, and the bare ions they left behind charge the region: negative on the p side, positive on the n side. Their field points from n to p and pushes carriers back until diffusion and drift balance. This depletion region is ${um(v.dep.W)} wide here.` },
      { name: 'Equal charge on both sides', view: 'right', caption: 'N_A·x_p = N_D·x_n', from: { NA: 1e16, ND: 1e16, V: 0 }, set: { NA: 1e17, ND: 1e16, V: 0 }, duration: 1.5,
        ask: { q: 'Both sides now carry 10¹⁶ cm⁻³ and the depletion region is symmetric. The p side is made ten times more heavily doped. The bare charge on the two sides must stay equal and opposite. What happens to the p-side part of the depletion region compared with the n-side part?',
          options: ['It becomes about ten times narrower than the n-side part', 'Both parts stay equally wide', 'It becomes about ten times wider than the n-side part'], correct: 0 },
        text: v => `The p side now holds ten times more acceptor ions per volume, so a strip ten times narrower holds the same charge: x<sub>p</sub> = ${um(v.dep.xp)} against x<sub>n</sub> = ${um(v.dep.xn)}. In the cross-section the lightly doped n side shows its bare ions spread over a wide region, the p side packs as many into a narrow strip. In the charge plot the two areas are equal (${fmt.sci(v.Qs / 1.602176634e-19, 2)} charges per cm² on each side).` },
      { name: 'A 1 µm wide junction', view: 'right', caption: 'The lightly doped side sets the width', set: { NA: 1e17, V: 0 }, duration: 1,
        task: 'The p side stays at 10¹⁷ cm⁻³. Change the <b>Donor doping <i>N</i><sub>D</sub> (n side)</b> until the depletion region is 1 µm wide (0.95–1.05 µm; W is written above the field plot).',
        goal: v => Math.abs(v.dep.W - 1) <= 0.05, solution: { ND: 9.5e14 },
        text: v => { const j0 = PN.junction(v.NA, 1e16, v.V), f = 1e16 / v.ND;      // the state the task started from
          return `With N<sub>D</sub> = ${conc(v.ND)} the depletion region is ${um(v.dep.W)} wide, and ${fmt.num(100 * v.dep.xn / v.dep.W, 0)} % of it lies on the n side. For a junction with one heavily doped side W ≈ √(2ε<sub>s</sub>V<sub>bi</sub>/(qN<sub>D</sub>)): to widen it you lower the doping of the light side.${f > 1.5 && v.dep.defined && j0.dep.defined ? ` Here ${fmt.sig(f, 3)} times less doping than the 10¹⁶ cm⁻³ at the start made the region ${fmt.sig(v.dep.W / j0.dep.W, 2)} times wider. That is a little less than the square root, ${fmt.sig(Math.sqrt(f), 2)}, because V<sub>bi</sub> falls with the doping as well, from ${volt(j0.Vbi)} to ${volt(v.Vbi)}, and because the p-side share of the width shrinks from ${fmt.num(100 * j0.dep.xp / j0.dep.W, 0)} % to ${fmt.num(100 * v.dep.xp / v.dep.W, 0)} %.` : ''}`; } },
      { name: 'Soft edges', view: 'right', caption: 'The carriers fade over a few Debye lengths', from: { NA: 1e16, ND: 1e15, V: 0, approx: true }, set: { NA: 1e16, ND: 1e15, V: 0, approx: true }, duration: 1,
        ask: { q: 'This junction has 10¹⁶ cm⁻³ acceptors on the p side and 10¹⁵ cm⁻³ donors on the n side. The depletion approximation draws sharp edges: carriers fully present outside, fully absent inside. In the exact solution the majority density falls over a few Debye lengths, L<sub>D</sub> = √(ε<sub>s</sub>kT/(q²N)). Which edge is softer, measured in micrometres?',
          options: ['The edge on the lightly doped n side', 'The edge on the heavily doped p side', 'Both are equally soft'], correct: 0 },
        text: v => `L<sub>D</sub> falls with the square root of the doping: ${um(v.LDn)} on the n side against ${um(v.LDp)} on the p side. In the carrier plot the electron density rolls off over a few tenths of a micrometre around x<sub>n</sub>; on the p side the hole density drops three times faster. The dashed boxes of the depletion approximation miss these tails, and so they overestimate the bare charge slightly: ${fmt.sci(v.QsDep / 1.602176634e-19, 2)} instead of ${fmt.sci(v.Qs / 1.602176634e-19, 2)} charges per cm².` },
      { name: 'Forward bias', caption: 'A lower barrier lets carriers across: n_p = n_{p0}·e^{qV/kT}', from: { NA: 1e17, ND: 1e16, V: 0 }, set: { NA: 1e17, ND: 1e16, V: 0.5 }, duration: 2,
        ask: { q: 'A forward voltage of 0.5 V lowers the barrier by 0.5 eV, about 19 kT at room temperature. By how much does the density of electrons at the p-side edge of the depletion region rise?',
          options: ['About 19-fold', 'About 2.5 × 10⁸-fold', 'Not at all: only majority carriers respond'], correct: 1 },
        text: v => `The electrons on the n side have a Boltzmann distribution of energies, and the share that can climb the barrier grows by e<sup>qV/kT</sup> = ${fmt.sci(Math.exp(v.V / v.Vt), 1)}. At the p-side edge their density rises from ${fmt.sci(v.np0, 1)} to ${fmt.sci(v.npEx, 1)} cm⁻³. That is still far below the ${conc(v.NA)} holes, so the cross-section shows no electrons there: the log plot does. The barrier fell to ${fmt.num(v.barrier, 2)} eV, ${v.dep.defined ? `the depletion region shrank to ${um(v.dep.W)}` : 'the depletion approximation has no solution any more'}, and the ideal diode current is ${fmt.sci(v.Jrel, 1)} times J<sub>s</sub>.` },
      { name: 'Reverse bias', view: 'right', caption: 'More bare ions, a wider region: Q ∝ √(V_{bi} − V)', set: { NA: 1e17, ND: 1e16, V: 0 }, duration: 1,
        task: 'Use the <b>Applied voltage <i>V</i></b> to reverse-bias the junction until the bare charge Q/q (written above the field plot) is twice its zero-bias value, 2.93 × 10¹¹ cm⁻² (target 5.6 to 6.1 × 10¹¹ cm⁻²).',
        goal: v => v.V < 0 && Math.abs(v.Qs / PN.junction(v.NA, v.ND, 0).Qs - 2) <= 0.08, solution: { V: -2.4 },
        text: v => { const q0 = PN.junction(v.NA, v.ND, 0).Qs;
          return `At ${volt(v.V)} the junction holds ${fmt.sig(v.Qs / q0, 3)} times its zero-bias charge. The reverse voltage adds to the built-in voltage, and the charge grows with the square root of the total: twice the charge needs about four times V<sub>bi</sub> − V, so roughly three times V<sub>bi</sub> of reverse bias. More ions on both sides lose their carriers, the region widens to ${um(v.dep.W)}, and the current settles at −J<sub>s</sub>.`; } },
      { name: 'Your turn', caption: 'Try the extremes', duration: 1,
        text: 'Now switch to <b>Explore</b>. Make one side 10¹⁸ and the other 10¹⁴ cm⁻³ and look at the peak field; push the forward voltage until the readout warns of high injection; switch off the dashed depletion approximation to see the exact curves alone.' },
    ],
  });
}());
