/* Conformality: a trench in cross-section (schematic) with the film on its walls, the coverage and the gas pressure
   along the wall (same depth scale as the trench), and on the right the coverage against the exposure (self-limiting
   pulse, ALD) or the step coverage against the aspect ratio (steady growth, CVD). Topic: thin films. */
(function () {
  const { C, fmt, MAT } = MFW;
  const CF = MFW_CONF;
  const HITS1 = CF.hitsPerSite(1);                                // wall collisions per site and Pa·s (TMA, 300 °C)
  const E_MIN = 0.01, E_MAX = 1000, AR_MIN = 5, AR_MAX = 2000;
  const pct = x => (x > 0.9995 ? '100 %' : x < 0.0005 ? (x < 5e-6 ? '0 %' : `${fmt.sig(100 * x, 1)} %`) : `${fmt.sig(100 * x, x < 0.1 ? 2 : 3)} %`);
  const stick = s => (s >= 0.1 ? fmt.sig(s, 2) : fmt.sci(s, 1));
  const expo = E => `${fmt.sig(E, E < 10 ? 2 : 3)} Pa·s`;
  const arFmt = a => fmt.sig(a, a < 100 ? 2 : 3);
  const nmFmt = x => `${x < 0.05 ? fmt.sig(x, 1) : x < 10 ? fmt.num(x, 1) : fmt.sig(x, 3)} nm`;
  const big = x => (x >= 1e4 ? fmt.sci(x, 1) : fmt.sig(x, 3));
  const isALD = v => v.proc === 'ald';

  // the history of the bottom of the wall depends on the trench and the sticking probability only: keep the last one
  let memoKey = '', memo = null;
  const historyOf = (AR, s) => { const k = AR + '|' + s; if (k !== memoKey) { memoKey = k; memo = CF.history(AR, s); } return memo; };

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XA0 = -6.9, XA1 = -3.9, XC = -5.4, HW = 0.5, FT = 0.3;   // trench panel: centre, half width, largest film drawn
  const YT = 3.1, YB = -3.5, YS = -4.02;                          // wafer surface, trench bottom, lower edge of the wafer
  const BX = -2.3, BW = 2.5;                                      // profile plot (same y range as the trench)
  const PX = 1.85, PW = 4.6;                                      // plot on the right
  const Y_TITLE = 4.24, Y_K1 = 3.86, Y_K2 = 3.52, Y_F1 = -4.72, Y_F2 = -5.04;
  const T_TITLE = 0.23, T_KEY = 0.2, T_TICK = 0.2, T_FOOT = 0.19;
  const DASH = [0.09, 0.07], DOT = [0.03, 0.06], LONG = [0.2, 0.1];      // LONG: the second curve of a plot, so that it differs by more than its colour
  const N_SL = 66;

  MFW.widget('#app', {
    title: 'Conformal coating of a trench',
    aspect: 4 / 3,
    alt: v => (isALD(v)
      ? `Trench of aspect ratio ${arFmt(v.AR)} after one precursor pulse of ${expo(v.E)} with sticking probability ${stick(v.s)}: flat top surface ${pct(v.r.thetaTop)} covered, bottom of the wall ${pct(v.r.thetaBottom)}, ${v.r.half >= 1 ? 'the whole wall above half coverage' : `half coverage ${arFmt(v.r.half * v.AR)} widths down`}. After ${v.cycles} cycles the film on top is ${nmFmt(v.tTop)} thick.`
      : `Trench of aspect ratio ${arFmt(v.AR)} coated by steady growth with reaction probability ${stick(v.s)}: the film at the bottom of the wall is ${pct(v.sc)} as thick as at the top.`),
    source: 'One-dimensional Knudsen diffusion down a trench with loss to the walls: reaction–diffusion model in the form of K. Arts et al., <i>J. Vac. Sci. Technol. A</i> 37 (2019) 030908, eqs. 1–2, α = ¾·s·AR²; wall collision rate, Langmuir adsorption, growth per cycle (0.1056 nm), sticking coefficient of trimethylaluminium (5.72 × 10⁻³ at 300 °C), q = 5 × 10¹⁸ m⁻² and the sharp-front estimate of Gordon et al.: M. Ylilammi, O. M. E. Ylivaara, R. L. Puurunen, <i>J. Appl. Phys.</i> 123 (2018) 205301. Step coverage and reaction probability in CVD: J. R. Abelson, G. S. Girolami, <i>J. Vac. Sci. Technol. A</i> 38 (2020) 030802. The steady profile is the same equation with the self-limiting factor removed. The trench drawing is schematic: its depth is compressed and the film is thickened; the two plots are to scale.',
    freeText: v => (isALD(v)
      ? `Explore – one precursor pulse. The flat top is ${pct(v.r.thetaTop)} covered, the bottom of the wall ${pct(v.r.thetaBottom)}. Raise the <b>Exposure</b>, deepen the trench, or switch the <b>Surface reaction</b> to see the same gas without self-limitation.`
      : `Explore – steady growth. The film at the bottom of the wall is ${pct(v.sc)} as thick as at the top. Lower the <b>Sticking probability</b> or the <b>Aspect ratio</b> and watch the step coverage.`),

    params: {
      proc: { value: 'ald', label: 'Surface reaction', options: { ald: 'Self-limiting: one ALD pulse', cvd: 'Not self-limiting: steady growth (CVD)' } },
      AR: { value: 100, min: AR_MIN, max: AR_MAX, log: true, label: 'Aspect ratio of the trench <i>L</i>/<i>w</i>', format: arFmt },
      s: { value: CF.S_TMA, min: 1e-5, max: 1, log: true, label: 'Sticking probability <i>s</i>', format: stick },
      E: { value: 0.5, min: E_MIN, max: E_MAX, log: true, label: 'Exposure <i>p</i>·<i>t</i> of the pulse', format: expo, when: isALD },
      cycles: { value: 500, min: 10, max: 1000, step: 10, label: 'Number of cycles <i>N</i>', digits: 0, when: isALD },
    },
    layers: { ahead: false },
    explore: { show: ['ahead'] },

    derived: v => {
      const alpha = CF.alpha(v.AR, v.s);
      if (!isALD(v)) return { alpha, sc: CF.stepCoverage(v.AR, v.s), s90: CF.stickingFor(v.AR, 0.9) };
      const u = CF.dose(v.s, v.E), r = CF.pulse(v.AR, v.s, u);
      return { alpha, u, r, hits: HITS1 * v.E, tTop: v.cycles * CF.GPC * r.thetaTop, tBot: v.cycles * CF.GPC * r.thetaBottom, Egordon: CF.gordonExposure(v.AR), Eflat: Math.log(100) / (v.s * HITS1) };
    },

    draw(p, v) {
      const ald = isALD(v), r = v.r;
      // relative film thickness and gas pressure at the relative depth xi
      const at = (arr, xi) => { const n = arr.length - 1, x = Math.min(n, Math.max(0, xi * n)), i = Math.min(n - 1, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
      const film = xi => (ald ? at(r.theta, xi) : CF.cvdProfile(v.AR, v.s, xi));
      const gas = xi => (ald ? at(r.gas, xi) : CF.cvdProfile(v.AR, v.s, xi));
      const relTop = ald ? r.thetaTop : 1, relEnd = ald ? r.thetaEnd : v.sc;
      const YD = xi => YT - xi * (YT - YB);

      // ---------------------------------------------------------- heading
      p.text(ald ? 'Self-limiting: one ALD pulse' : 'Not self-limiting: steady growth', XA0, 5.03, { size: 0.31, bold: true, color: ald ? C.teal : C.gold });
      // two short lines, one above the trench and one above the plot on the right: a phone shows one part of the figure
      // at a time, and a line across the whole figure would be cut in each
      p.text(ald ? `top ${pct(r.thetaTop)} covered, bottom of the wall ${pct(r.thetaBottom)}` : `bottom of the wall: ${pct(v.sc)} of the film at the top`, XA0, 4.66, { size: 0.21, color: C.text });
      p.text(ald ? `${fmt.num(v.cycles, 0)} cycles: top ${nmFmt(v.tTop)}, bottom ${nmFmt(v.tBot)}` : `step coverage ${pct(v.sc)} at L/w = ${arFmt(v.AR)}`, PX, 4.66, { size: 0.21, color: C.text });

      // ---------------------------------------------------------- trench (schematic)
      p.text('trench (schematic)', XA0, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      // gas: above the wafer at full pressure, inside the trench fading with depth
      const gasCol = g => MFW.mix(C.bg, C.blue, 0.4 * g);                 // opaque, so that the slices can overlap without bands
      p.box(XA0, YT, XA1, YT + 0.62, { fill: gasCol(1), stroke: null, noOcc: true });
      for (let i = 0; i < N_SL; i++) {
        const g = gas((i + 0.5) / N_SL);
        p.box(XC - HW, YD(i / N_SL), XC + HW, YD((i + 1) / N_SL) - 0.006, { fill: gasCol(g), stroke: null, noOcc: true });
      }
      // wafer
      const si = { fill: MAT.si.fill, stroke: null, noOcc: true };
      p.box(XA0, YS, XC - HW, YT, si); p.box(XC + HW, YS, XA1, YT, si); p.box(XC - HW - 0.01, YS, XC + HW + 0.01, YB, si);
      // film: top surface, both walls, bottom
      const gold = { fill: C.gold, stroke: null, noOcc: true };
      if (relTop > 0.003) { p.box(XA0, YT, XC - HW, YT + FT * relTop, gold); p.box(XC + HW, YT, XA1, YT + FT * relTop, gold); }
      { const L = [], R = [];
        for (let i = 0; i <= N_SL; i++) { const xi = i / N_SL, t = FT * film(xi), y = Math.max(YD(xi), YB); L.push([XC - HW + t, y]); R.push([XC + HW - t, y]); }
        p.polygon([[XC - HW, YT + FT * relTop], [L[0][0], YT + FT * relTop], ...L, [XC - HW, YB]], gold);
        p.polygon([[XC + HW, YT + FT * relTop], [R[0][0], YT + FT * relTop], ...R, [XC + HW, YB]], gold);
        if (relEnd > 0.003) p.box(XC - HW, YB, XC + HW, YB + FT * relEnd, gold); }
      p.path([[XA0, YT], [XC - HW, YT], [XC - HW, YB], [XC + HW, YB], [XC + HW, YT], [XA1, YT]], { color: MAT.si.stroke, width: 1.6, noOcc: true });
      p.text('Si', XA0 + 0.15, YS + 0.28, { size: 0.22, color: C.text });
      // dimensions
      p.dim(XC - HW, YT + 0.82, XC + HW, YT + 0.82, '', { color: C.greyB });
      p.text('w', XC + HW + 0.12, YT + 0.82, { size: 0.22, color: C.greyA });
      p.dim(XA1 + 0.2, YT, XA1 + 0.2, YB, '', { color: C.greyB });
      p.text('L', XA1 + 0.32, (YT + YB) / 2, { size: 0.22, color: C.greyA });
      // key and notes
      { let x = XA0; const y = -4.38;
        for (const [colr, t] of [[C.gold, 'film'], [gasCol(1), ald ? 'precursor gas' : 'reactive gas']]) {
          p.box(x, y - 0.09, x + 0.22, y + 0.09, { fill: colr, stroke: null, noOcc: true }); p.text(t, x + 0.3, y, { size: T_KEY, color: C.text }); x += 0.3 + p.measure(t, T_KEY) + 0.35; } }
      p.text(`L = ${arFmt(v.AR)} × w`, XA0, Y_F1, { size: T_FOOT, color: C.text });
      p.text('Schematic: depth compressed, film thickened.', XA0, Y_F2, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- along the wall: coverage (or film) and gas pressure
      p.text('along the wall', BX, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      const key = (x, y, colr, dash, label, a = 1) => p.alpha(a, () => { p.line(x, y, x + 0.42, y, { color: colr, width: 3, dash, noOcc: true }); p.text(label, x + 0.54, y, { size: T_KEY, color: C.text }); });
      key(BX, Y_K1, C.gold, null, ald ? 'coverage θ' : 'film, relative to the top');
      key(BX, Y_K2, C.blue, DASH, 'gas pressure p/p₀', ald ? 1 : 0.001);
      const axB = p.axes({ x: BX, y: YB, w: BW, h: YT - YB, xr: [0, 1], yr: [0, 1], xticks: [0, 0.5, 1], yticks: [0, 0.25, 0.5, 0.75, 1], grid: true, size: T_TICK,
        xfmt: x => `${fmt.num(100 * x, 0)} %`, yfmt: y => ({ 0: 'L', 0.25: '¾ L', 0.5: '½ L', 0.75: '¼ L', 1: '0' })[y] }).draw();
      { const n = 160, pf = [], pg = [];
        for (let i = 0; i <= n; i++) { const xi = i / n; pf.push([axB.X(film(xi)), YD(xi)]); pg.push([axB.X(gas(xi)), YD(xi)]); }
        if (ald) p.path(pg, { color: C.blue, width: 2.4, dash: DASH });
        p.path(pf, { color: C.gold, width: 3.4 }); }
      p.text(ald ? (r.half >= 1 ? 'whole wall above ½ coverage' : r.half <= 0 ? 'no part of the wall at ½ coverage' : `½ coverage ${arFmt(r.half * v.AR)} × w down`) : `at ½ L: ${pct(film(0.5))} of the top`, BX - 0.55, Y_F1, { size: T_FOOT, color: C.gold });

      // ---------------------------------------------------------- right: against the exposure (ALD) or the aspect ratio (CVD)
      if (ald) {
        const h = historyOf(v.AR, v.s), top = E => CF.flat(v.s * HITS1 * E), bot = E => CF.historyAt(h, v.s * HITS1 * E);
        p.text('coverage during the pulse', PX, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
        key(PX, Y_K1, C.teal, LONG, 'flat top surface');
        key(PX, Y_K2, C.gold, null, 'bottom of the wall');
        const ax = p.axes({ x: PX, y: YB, w: PW, h: YT - YB, xr: [E_MIN, E_MAX], yr: [0, 1.06], xlog: true, xticks: [0.01, 0.1, 1, 10, 100, 1000], yticks: [0, 0.25, 0.5, 0.75, 1], grid: true, size: T_TICK,
          xfmt: x => String(x), yfmt: y => `${fmt.num(100 * y, 0)} %`, xlabel: 'exposure p·t (Pa·s)' }).draw();
        const pts = (f, a, b, n) => { const xs = [], ys = []; for (let i = 0; i <= n; i++) { const E = a * (b / a) ** (i / n); xs.push(E); ys.push(f(E)); } return [xs, ys]; };
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          p.layer('ahead', () => {
            if (v.E < E_MAX * 0.999) { ax.curve(...pts(top, v.E, E_MAX, 160), { color: C.teal, width: 2, alpha: 0.45, dash: LONG }); ax.curve(...pts(bot, v.E, E_MAX, 400), { color: C.gold, width: 2, alpha: 0.45 }); }
            if (v.Egordon > E_MIN && v.Egordon < E_MAX) ax.vline(v.Egordon, { color: C.greyB, width: 1.5, dash: DOT });
          });
          ax.vline(v.E, { color: C.yellow, width: 1.6, dash: null });
          if (v.E > E_MIN * 1.001) { ax.curve(...pts(top, E_MIN, v.E, 160), { color: C.teal, width: 3.2, dash: LONG }); ax.curve(...pts(bot, E_MIN, v.E, 400), { color: C.gold, width: 3.2 }); }
        });
        ax.dot(v.E, r.thetaTop, { color: C.teal, r: 0.085 });
        ax.dot(v.E, r.thetaBottom, { color: C.gold, r: 0.085 });
        p.text(`flat surface 99 % covered after ${expo(v.Eflat)}`, PX, Y_F1, { size: T_FOOT, color: C.teal });
        p.text(`dotted: sharp-front estimate, ${expo(v.Egordon)}`, PX, Y_F2, { size: T_FOOT, color: C.greyA, alpha: Math.max(0.001, p.vis('ahead')) });
      } else {
        p.text('step coverage against aspect ratio', PX, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
        key(PX, Y_K1, C.gold, null, `s = ${stick(v.s)}`);
        key(PX, Y_K2, C.grey, DASH, 's = 10⁻¹ … 10⁻⁵ (left to right)');
        const ax = p.axes({ x: PX, y: YB, w: PW, h: YT - YB, xr: [AR_MIN, AR_MAX], yr: [0, 1.06], xlog: true, xticks: [5, 10, 100, 1000], yticks: [0, 0.25, 0.5, 0.75, 1], grid: true, size: T_TICK,
          xfmt: x => String(x), yfmt: y => `${fmt.num(100 * y, 0)} %`, xlabel: 'aspect ratio L/w' }).draw();
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          for (let e = -1; e >= -5; e--) ax.plot(a => CF.stepCoverage(a, 10 ** e), { color: C.grey, width: 1.5, dash: DASH, samples: 160 });
          ax.hline(0.9, { color: C.greyB, width: 1.5, dash: DOT });
          ax.vline(v.AR, { color: C.yellow, width: 1.6, dash: null });
          ax.plot(a => CF.stepCoverage(a, v.s), { color: C.gold, width: 3.4, samples: 200 });
        });
        ax.dot(v.AR, v.sc, { color: C.gold, r: 0.085 });
        p.text('90 %', ax.x + ax.w + 0.08, ax.Y(0.9), { size: T_FOOT, color: C.greyA });
        p.text(`90 % at this depth needs s ≤ ${stick(v.s90)}`, PX, Y_F1, { size: T_FOOT, color: C.gold });
        p.text(`inner area of the trench: ${fmt.num(CF.areaRatio(v.AR), 0)} × its opening`, PX, Y_F2, { size: T_FOOT, color: C.greyA });
      }
    },

    readout: v => {
      const common = [['reaction against diffusion', 'α', big(v.alpha), '', { f: '¾·s·(L/w)²' }]];
      if (!isALD(v)) return MFW.chars([
        ['step coverage', 'SC', pct(v.sc), undefined, { hl: true, f: 'film at the bottom of the wall over film at the top' }],
        ['sticking probability for 90 % at this depth', 's', stick(v.s90), '', { f: `growth is then ${fmt.sig(v.s / v.s90, 2)} times slower than now` }],
        ...common,
        ['inner area over the opening', '', fmt.num(CF.areaRatio(v.AR), 0), '', { f: '2·L/w + 1' }],
      ]);
      const r = v.r;
      return MFW.chars([
        ['coverage at the bottom of the wall', 'θ', pct(r.thetaBottom), undefined, { hl: true }],
        ['coverage of the flat top surface', 'θ', pct(r.thetaTop), undefined, { f: `1 − e<sup>−u</sup>, u = s·Q·p·t/q = ${big(v.u)}` }],
        ['half coverage reached', '', r.half >= 1 ? 'down to the bottom' : r.half <= 0 ? 'nowhere on the wall' : `${arFmt(r.half * v.AR)} widths down`],
        ['film on top', '', nmFmt(v.tTop), undefined, { f: `${v.cycles} cycles × ${CF.GPC} nm × θ` }],
        ['film at the bottom of the wall', '', nmFmt(v.tBot)],
        ['wall collisions per site in this pulse', '', big(v.hits), '', { f: 'Q·p·t/q' }],
        ['sharp-front estimate for the full depth', '', expo(v.Egordon), undefined, { f: '(2·L/w + ⅜·(L/w)²)·q/Q' }],
        ...common,
      ]);
    },

    steps: [
      { name: 'A trench and a gas', caption: 'One precursor pulse: the film ends halfway down', set: { proc: 'ald', AR: 100, s: CF.S_TMA, E: 0.5, cycles: 500 }, duration: 1,
        text: v => `A trench ${arFmt(v.AR)} times deeper than wide, in a gas of trimethylaluminium (TMA), the aluminium precursor of Al₂O₃ ALD. At these pressures the molecules collide with the walls far more often than with each other, so they diffuse down the trench from wall to wall. Each collision with a free surface site reacts with probability s = ${stick(v.s)}. A site reacts once; then it is used up until the water pulse renews it. After ${expo(v.E)} the flat top is ${pct(v.r.thetaTop)} covered, but in the trench the coverage ends ${arFmt(v.r.half * v.AR)} widths down. The blue dashed line is the gas pressure: it falls along the coated part and is used up at the front.` },
      { name: 'Self-limiting', view: 'right', caption: v => `Ten times the exposure: still ${CF.GPC} nm per cycle on top`, from: { proc: 'ald', AR: 100, s: CF.S_TMA, E: 0.5, cycles: 500 }, set: { E: 5 }, duration: 2.5,
        ask: { q: 'The flat top surface is 99.9 % covered after this pulse of 0.5 Pa·s. The pulse is made ten times longer. How much more film does the top surface get in this cycle?',
          options: ['About ten times more', 'About twice as much', 'Practically none'], correct: 2 },
        text: v => `No free sites are left on top, so the extra molecules bounce off: the cycle adds ${CF.GPC} nm of Al₂O₃ there whatever the exposure, and ${v.cycles} cycles give ${nmFmt(v.tTop)}. The longer pulse was not wasted, though. The molecules that found no site on top went deeper, and the wall is now covered down to the bottom (${pct(v.r.thetaBottom)}).` },
      { name: 'Thickness by counting', caption: v => `${v.cycles} cycles × ${CF.GPC} nm = ${nmFmt(v.tTop)}`, set: { proc: 'ald', AR: 100, s: CF.S_TMA, E: 5, cycles: 500 }, duration: 1,
        task: 'The film is to be 20 nm thick. Set the <b>Number of cycles</b> (20 ± 0.6 nm; see “film on top” in the readout).',
        goal: v => v.proc === 'ald' && Math.abs(v.tTop - 20) <= 0.6, solution: { cycles: 190 },
        text: v => `${v.cycles} cycles × ${CF.GPC} nm = ${nmFmt(v.tTop)}, on top and at the bottom of the trench alike (${nmFmt(v.tBot)}). In ALD the thickness is set by counting saturated cycles; exposure, pressure and temperature only have to stay inside the window in which every pulse saturates. The price is time: with 4 s of purge after each pulse, as in the experiment behind these numbers, one cycle takes about 8 s and ${v.cycles} cycles take ${fmt.num(v.cycles * 8.2 / 60, 0)} min.` },
      { name: 'Ten times deeper', view: 'right', caption: 'Ten times deeper: about a hundred times the exposure', from: { proc: 'ald', AR: 100, s: CF.S_TMA, E: 2, cycles: 190 }, set: { AR: 1000, E: 180 }, duration: 3,
        ask: { q: 'A pulse of 2 Pa·s just covers this trench (L/w = 100) down to the bottom. The trench is made ten times deeper at the same width. Roughly how much exposure does its bottom need?',
          options: ['The same: every site still needs one molecule', 'About 10 times more', 'About 100 times more'], correct: 2 },
        text: v => `The deeper trench has ten times the wall area, so it needs ten times as many molecules. They also arrive more slowly: the flow through the coated part of the trench is inversely proportional to its length. Both together give an exposure that grows with the square of the aspect ratio, (2·L/w + ⅜·(L/w)²)·q/Q in the sharp-front estimate of Gordon and co-workers: ${expo(CF.gordonExposure(100))} for L/w = 100 and ${expo(v.Egordon)} for L/w = ${arFmt(v.AR)}.` },
      { name: 'Dose for a deep trench', caption: v => `L/w = ${arFmt(v.AR)}: bottom ${pct(v.r.thetaBottom)} covered after ${expo(v.E)}`, set: { proc: 'ald', AR: 300, s: CF.S_TMA, E: 2, cycles: 190 }, duration: 1.5,
        task: 'This trench has L/w = 300. Raise the <b>Exposure</b> until the bottom of the wall is at least 95 % covered, with no more than 20 Pa·s. The sharp-front estimate in the readout tells you where to look.',
        goal: v => v.proc === 'ald' && v.r.thetaBottom >= 0.95 && v.E <= 20, solution: { E: 15 },
        text: v => `With ${expo(v.E)} the bottom of the wall is ${pct(v.r.thetaBottom)} covered; the estimate was ${expo(v.Egordon)}. A flat surface needs only ${expo(v.Eflat)}, so this trench takes ${fmt.sig(v.E / v.Eflat, 2)} times the exposure of a flat wafer. Any less and the lower part of the wall stays bare in every cycle: the film then ends at a depth set by the exposure, however many cycles follow.` },
      { name: 'Without the limit', caption: v => `Same gas, no self-limitation: step coverage ${pct(v.sc)}`, from: { proc: 'ald', AR: 100, s: CF.S_TMA, E: 5, cycles: 190 }, set: { proc: 'cvd' }, duration: 2,
        ask: { q: 'Same trench (L/w = 100), same sticking probability. Now the surface does not saturate: every molecule that reacts adds film and leaves a fresh site behind, as in CVD. What does the film in the trench look like?',
          options: ['Uniform, as before: the sticking probability has not changed', 'Thick at the top, almost nothing at the bottom', 'Thickest at the bottom, where the gas collects'], correct: 1 },
        text: v => `The upper walls now consume the gas for as long as the process runs, and the pressure falls off within a fraction of the depth. The growth rate follows the pressure, so the film at the bottom is only ${pct(v.sc)} of the film at the top. What counts is α = ¾·s·(L/w)² = ${big(v.alpha)}, the rate of reaction over the rate of diffusion: for α well below 1 the gas reaches the bottom before it reacts. In the ALD pulse the same α only made the front sharp; saturation behind the front let the gas pass.` },
      { name: 'A conformal CVD process', view: 'right', caption: v => `L/w = ${arFmt(v.AR)}, s = ${stick(v.s)}: step coverage ${pct(v.sc)}`, set: { proc: 'cvd', AR: 40, s: CF.S_TMA }, duration: 1.5,
        task: 'A trench with L/w = 40 is to be coated with a step coverage between 90 % and 93 %. Lower the <b>Sticking probability</b> until it is.',
        goal: v => v.proc === 'cvd' && v.sc >= 0.9 && v.sc <= 0.93, solution: { s: 1.5e-4 },
        text: v => `With s = ${stick(v.s)} the step coverage is ${pct(v.sc)}. For small α the loss is 1 − SC ≈ ⅜·s·(L/w)·(L/w + 1), so each factor of ten in depth costs a factor of a hundred in s. A process engineer lowers s with a less reactive precursor or a lower temperature. The growth rate falls in proportion: here it is ${fmt.sig(CF.S_TMA / v.s, 2)} times slower than with s = ${stick(CF.S_TMA)}.` },
      { name: 'Your turn', caption: 'Other trenches, other gases', set: { s: 1.5e-4 }, show: ['ahead'], duration: 1,
        text: `Now switch to <b>Explore</b>. Water, the second reactant of the Al₂O₃ process, sticks with s ≈ 10⁻⁴ at about 220 °C: set it and compare the width of the coverage front with that of TMA. Find the exposure that coats L/w = 2000. In CVD mode, compare s = 1 with s = 10⁻⁵ at L/w = 10.` },
    ],
  });
}());
