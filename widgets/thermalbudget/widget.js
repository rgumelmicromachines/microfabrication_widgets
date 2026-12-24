/* Thermal budget: a recipe of one or two hot steps (temperature to scale, time schematic), a bar of where the sum of
   D·t comes from (holds and ramps of each step) and a bar of what the width of the implanted profile is made of
   (ΔR_p² and 2·D·t, both to scale), and on the right the dopant profile before and after (to scale). Topic: doping. */
(function () {
  const { C, M, fmt } = MFW;
  const TB = MFW_TB, DF = MFW_DIFF;
  const NAME = { B: 'boron', P: 'phosphorus', As: 'arsenic' }, CAP = { B: 'Boron', P: 'Phosphorus', As: 'Arsenic' };
  const T_MIN = 800, T_MAX = 1200, t_MIN = 1, t_MAX = 28800, R_MIN = 0.1, R_MAX = 400;
  const NICE = [60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 10000, 15000];
  const tr = (x, n = 3) => String(+x.toPrecision(n));                     // significant figures without trailing zeros: 30, 11.6, 0.41
  const nm = x => (x === null || !isFinite(x) ? '–' : x >= 999.5 ? `${tr(x / 1000)} µm` : `${tr(x)} nm`);
  const secs = s => (s < 59.5 ? `${tr(s, s < 9.95 ? 2 : 3)} s` : s < 3570 ? `${tr(s / 60)} min` : `${tr(s / 3600)} h`);
  const rate = r => (r < 0.995 ? `${tr(r * 60, 2)} °C/min` : `${tr(r)} °C/s`);
  const degC = T => `${fmt.num(T, 0)} °C`;
  const keV = e => `${fmt.num(e, 0)} keV`;
  // whole per cent in the middle, one decimal near the ends, so that 99.6 % and 0.4 % do not read as 100 % and 0 %
  const pct = x => (x >= 0.9995 ? '100 %' : x <= 0 ? '0 %' : x < 0.00095 ? `${tr(100 * x, 1)} %` : `${fmt.num(100 * x, x > 0.99 || x < 0.0995 ? 1 : 0)} %`);
  const sci = (x, u) => `${fmt.sci(x, 1)} ${u}`;
  // shares under the bars: never longer than '99.9 %', so that every chip keeps the room measured for it
  const share = x => (x > 0 && x < 0.00095 ? '<0.1 %' : pct(x)), WIDEST = ['<0.1 %', '100 %', '99.9 %', '88.8 %', '44.4 %', '00.0 %'];

  // numbers of the tour, taken from the model so that the texts cannot drift from the figure
  const TOUR = (() => {
    const L1 = TB.length(TB.D('B', 1000) * 1800);
    const tEq = TB.D('B', 900) * 1800 / TB.D('B', 1100);                    // at 1100 °C, like 30 min at 900 °C
    const tEq1050 = TB.D('B', 900) * 1800 / TB.D('B', 1050);
    const spike = TB.step('B', { T: 1050, t: 1, r: 100, ramps: true });
    const hot = TB.step('B', { T: 1060, t: 1, r: 100, ramps: true }), deg = TB.step('B', { T: 1051, t: 1, r: 100, ramps: true });
    return { L1, tEq, tEq1050, rampGain: spike.total / spike.hold, budGain: hot.total / spike.total - 1, lenGain: Math.sqrt(hot.total / spike.total) - 1, lenPerDeg: Math.sqrt(deg.total / spike.total) - 1, dGain: TB.D('B', 1060) / TB.D('B', 1050) - 1 };
  })();

  let memoKey = null, memo = null;
  function compute(v) {
    const key = [v.dop, v.E, v.T1, v.t1, v.on2, v.T2, v.t2, v.ramps, v.r1, v.r2].join('|');
    if (key === memoKey) return memo;
    const steps = [{ T: v.T1, t: v.t1, r: v.r1, ramps: v.ramps }];
    if (v.on2) steps.push({ T: v.T2, t: v.t2, r: v.r2, ramps: v.ramps });
    const S = TB.solve(v.dop, v.E, steps), n = steps.length;
    const sig2 = S.sig[n] ** 2, part = x => 2 * x * 1e14 / sig2;             // shares of σ² (nm²)
    const share = { implant: S.dRp ** 2 / sig2, hold: S.parts.map(p => part(p.hold)), ramp: S.parts.map(p => part(p.ramp)) };
    const xj0 = S.junc[0].deep, xjN = S.junc[n].deep;
    memo = { S, n, steps, Rp: S.Rp, dRp: S.dRp, parts: S.parts, total: S.total, len: TB.length(S.total), sig0: S.sig[0], sigN: S.sig[n], share, heat: 1 - share.implant,
      xj0, xjN, shallow: S.junc[n].shallow, peak0: S.peak[0], peakN: S.peak[n], teq: TB.equivTime(v.dop, S.total, TB.T_REF),
      need: Math.max(1.45 * Math.max(xj0 || 0, xjN || 0), S.Rp + 3 * S.sig[n]),
      rs: steps.map(s => (v.ramps ? TB.rampSeconds(v.dop, s.T, s.r) : 0)),
      ratio21: n === 2 ? S.parts[1].total / S.parts[0].total : 0,
      niMin: Math.min(...steps.map(s => DF.ni(s.T))) };
    memoKey = key;
    return memo;
  }

  // ---------------------------------------------------------- layout (scene units, 16:9 frame: x ±7.11, y ±4)
  const LX0 = -6.2, LW = 5.2, SW = LW / 2;                       // recipe: left edge, width, width of one step
  const AY = 0.25, AH = 2.7, T_LO = 600, T_HI = 1300;            // temperature axis
  const BB0 = -0.92, BB1 = -0.62, BA0 = -2.46, BA1 = -2.16;     // bars: thermal budget, width
  const PX = 0.95, PY = -2.7, PW = 5.9, PH = 5.3;                // profile plot
  const T_TITLE = 0.22, T_KEY = 0.2, T_TICK = 0.2, T_FOOT = 0.18;
  const DASH = [0.1, 0.08], DOT = [0.03, 0.07], NBD = [0.08, 0.08];
  const rampW = r => 0.1 + 0.55 * (Math.log10(R_MAX) - Math.log10(r)) / (Math.log10(R_MAX) - Math.log10(R_MIN));

  MFW.widget('#app', {
    title: 'Thermal budget of a recipe',
    alt: v => `${CAP[v.dop]} implanted at ${keV(v.E)} (straggle ${nm(v.dRp)}), then ${degC(v.T1)} for ${secs(v.t1)}${v.on2 ? ` and ${degC(v.T2)} for ${secs(v.t2)}` : ''}${v.ramps ? ', ramps counted' : ''}. Diffusion length of the recipe ${nm(v.len)}, the same as ${secs(v.teq)} at ${degC(TB.T_REF)}. The width of the profile grows from ${nm(v.sig0)} to ${nm(v.sigN)}, the junction moves from ${nm(v.xj0)} to ${nm(v.xjN)}. The hot steps make up ${pct(v.heat)} of the squared width.`,
    source: 'Intrinsic diffusivities as in “Diffusion &amp; junction depth”; ranges and straggles as in “Ion implantation”. Sum of the D·t products, the Gaussian of an implant after diffusion (σ² = ΔR<sub>p</sub>² + 2Dt) and transient enhanced diffusion: J. D. Plummer, M. D. Deal, P. B. Griffin, <i>Silicon VLSI Technology</i> (2000), ch. 7 and 8, read in the authors’ course handouts. The profile is the exact solution for a sealed surface. Ramps: the Arrhenius law integrated along a linear ramp. Example implant: 10¹² cm⁻² into silicon with 10¹⁵ cm⁻³ of the other type, low enough for diffusion to stay intrinsic. Not modelled: transient enhanced diffusion after the implant, concentration-dependent diffusion, loss of dopant at the surface.',
    freeText: v => `Explore – build a recipe. The hot steps now make up ${pct(v.heat)} of σ²; the rest is the straggle the implant brought. Change the temperatures and times and watch which parts of the two bars grow.`,

    params: {
      dop: { value: 'B', label: 'Implanted dopant', options: { B: 'Boron ¹¹B⁺ (p-type)', P: 'Phosphorus ³¹P⁺ (n-type)', As: 'Arsenic ⁷⁵As⁺ (n-type)' } },
      E: { value: 50, min: 10, max: 200, log: true, label: 'Implant energy <i>E</i>', format: keV },
      T1: { value: 1000, min: T_MIN, max: T_MAX, step: 10, label: 'Step 1: temperature <i>T</i>_1', unit: '°C', digits: 0 },
      t1: { value: 1800, min: t_MIN, max: t_MAX, log: true, label: 'Step 1: hold time <i>t</i>_1', format: secs },
      on2: { value: true, label: 'Add a second hot step' },
      T2: { value: 1050, min: T_MIN, max: T_MAX, step: 10, label: 'Step 2: temperature <i>T</i>_2', unit: '°C', digits: 0, when: v => v.on2 },
      t2: { value: 10, min: t_MIN, max: t_MAX, log: true, label: 'Step 2: hold time <i>t</i>_2', format: secs, when: v => v.on2 },
      ramps: { value: true, label: 'Count the ramps up and down' },
      r1: { value: 1 / 6, min: R_MIN, max: R_MAX, log: true, label: 'Step 1: ramp rate <i>r</i>_1', format: rate, when: v => v.ramps },
      r2: { value: 100, min: R_MIN, max: R_MAX, log: true, label: 'Step 2: ramp rate <i>r</i>_2', format: rate, when: v => v.ramps && v.on2 },
    },

    derived: v => compute(v),

    draw(p, v, w) {
      const col = [C.teal, C.purple], colI = C.greyB;
      // diagonal hatching that stays inside its box, also for the label placement (the engine's own logs the unclipped lines)
      const hatch = (x, y, bw, bh, c) => p.clip(x, y, x + bw, y + bh, () => { for (let q = -bh; q < bw + bh; q += 0.09) p.line(x + q, y, x + q + bh, y + bh, { color: c, width: 1.6, noOcc: true }); });
      const st = [{ T: v.T1, t: v.t1, r: v.r1 }, { T: v.T2, t: v.t2, r: v.r2 }];

      // ---------------------------------------------------------- recipe: temperature to scale, time schematic
      const axT = p.axes({ x: LX0, y: AY, w: LW, h: AH, xr: [0, 1], yr: [T_LO, T_HI], xticks: [], yticks: [600, 800, 1000, 1200], grid: true, size: T_TICK, yfmt: y => fmt.num(y, 0) }).draw();
      p.text('°C', LX0 - 0.12, AY + AH + 0.2, { size: T_TICK, color: C.muted, align: 'right' });
      p.line(LX0 + SW, AY, LX0 + SW, AY + AH, { color: C.grid, width: 1.5, noOcc: true });
      for (let i = 0; i < 2; i++) {
        const x0 = LX0 + i * SW, xc = x0 + SW / 2, on = i === 0 || v.on2, s = st[i];
        if (!on) {
          p.text('step 2', xc, 3.72, { size: T_TITLE, bold: true, color: C.muted, align: 'center' });
          p.text('not in the recipe', xc, 3.44, { size: T_KEY, color: C.muted, align: 'center' });
          continue;
        }
        const wr = v.ramps ? rampW(s.r) : 0, xa = x0 + 0.18, xd = x0 + SW - 0.18, yT = axT.Y(s.T);
        const pts = [[xa, AY], [xa + wr, yT], [xd - wr, yT], [xd, AY]];
        p.clip(LX0, AY, LX0 + LW, AY + AH, () => {
          p.polygon(pts, { fill: col[i], fillAlpha: 0.2, stroke: null, noOcc: true });
          p.path(pts, { color: col[i], width: 3.2 });
        });
        p.text(`step ${i + 1}`, xc, 3.72, { size: T_TITLE, bold: true, color: col[i], align: 'center' });
        p.text(`${degC(s.T)} for ${secs(s.t)}`, xc, 3.44, { size: T_KEY, color: C.text, align: 'center' });
        p.text(v.ramps ? `ramps at ${rate(s.r)}` : 'no ramps: ideal step', xc, 3.16, { size: T_FOOT, color: C.muted, align: 'center' });
      }
      p.text('time, not to scale: each step is drawn equally wide', LX0, AY - 0.22, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- two bars, to scale: where ΣDt comes from, and what σ² is made of
      const bar = (y0, y1, segs) => {
        let x = LX0;
        for (const [f, c, hatched] of segs) {
          const x2 = Math.min(LX0 + LW, x + f * LW);
          if (x2 - x > 0.004) {
            p.box(x, y0, x2, y1, { fill: c, fillAlpha: hatched ? 0.35 : 0.9, stroke: null, noOcc: true });
            if (hatched) hatch(x, y0, x2 - x, y1 - y0, c);
          }
          x = x2;
        }
        p.box(LX0, y0, LX0 + LW, y1, { stroke: C.axis, width: 1.5, fill: null });
      };
      const chip = (x, y, c, label, o = {}) => p.alpha(o.alpha === undefined ? 1 : o.alpha, () => {
        p.box(x, y - 0.08, x + 0.2, y + 0.08, { fill: c, fillAlpha: o.hatched ? 0.35 : 0.9, stroke: null, noOcc: true });
        if (o.c2) p.box(x + 0.1, y - 0.08, x + 0.2, y + 0.08, { fill: o.c2, fillAlpha: 0.9, stroke: null, noOcc: true });
        if (o.hatched) hatch(x, y - 0.08, 0.2, 0.16, c);
        p.text(label, x + 0.28, y, { size: T_KEY, color: C.text });
      });
      // where the second chip of a row starts: under step 2 of the recipe, or further right if the widest first label needs it
      const second = lead => LX0 + Math.max(SW, 0.28 + Math.max(...WIDEST.map(q => p.measure(lead + q, T_KEY))) + 0.25);
      { // thermal budget: the D·t of every step, the part collected on its ramps hatched
        const tot = v.total, f = x => x / tot, segs = [];
        for (let i = 0; i < v.n; i++) { segs.push([f(v.parts[i].hold), col[i], false]); segs.push([f(v.parts[i].ramp), col[i], true]); }
        p.text('thermal budget ΣDt', LX0, -0.36, { size: T_TITLE, bold: true, color: C.greyA });
        p.text(`like ${secs(v.teq)} at ${degC(TB.T_REF)}`, LX0 + LW, -0.36, { size: T_KEY, color: C.text, align: 'right' });
        bar(BB0, BB1, segs);
        chip(LX0, -1.17, col[0], `step 1: ${share(f(v.parts[0].total))}`);
        chip(second('step 1: '), -1.17, col[1], `step 2: ${share(v.n === 2 ? f(v.parts[1].total) : 0)}`, { alpha: v.on2 ? 1 : 0.001 });
        // the ramps are a part of the steps, not a third share: a line of their own, worded as a part
        chip(LX0, -1.43, C.greyB, `of which on the ramps: ${share(f(v.parts.reduce((q, s) => q + s.ramp, 0)))}`, { alpha: v.ramps ? 1 : 0.001, hatched: true });
      }
      { // width of the profile: the straggle of the implant and the heat
        const sh = v.share, segs = [[sh.implant, colI, false]];
        for (let i = 0; i < v.n; i++) segs.push([sh.hold[i] + sh.ramp[i], col[i], false]);
        p.text('width σ of the profile', LX0, -1.9, { size: T_TITLE, bold: true, color: C.greyA });
        p.text('σ^2 = ΔR_p^2 + 2ΣDt', LX0 + LW, -1.9, { size: T_KEY, color: C.text, align: 'right' });
        bar(BA0, BA1, segs);
        chip(LX0, -2.71, colI, `implant: ${share(sh.implant)}`);
        chip(second('implant: '), -2.71, col[0], `hot steps: ${share(v.heat)}`, { c2: v.on2 ? col[1] : null });
      }
      p.text(`σ: ${nm(v.sig0)} → ${nm(v.sigN)} · √(ΣDt) = ${nm(v.len)}`, LX0, -3.06, { size: T_KEY, color: C.text });
      p.text('Temperatures and the bars are to scale.', LX0, -3.44, { size: T_FOOT, color: C.muted });
      p.text('Time axis and ramp slopes are schematic.', LX0, -3.72, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- profile (to scale)
      const xmaxT = w.nice('xmax', NICE, v.need), xmax = w.smooth('xmax', xmaxT, { log: true });
      const um = xmaxT >= 2000;
      p.text(`${CAP[v.dop]} profile · ${keV(v.E)}, 10¹² cm⁻² into 10¹⁵ cm⁻³`, PX - 0.7, 3.72, { size: T_TITLE, bold: true, color: C.greyA });
      const key = (x, y, c, dash, width, label, a = 1) => p.alpha(a, () => { p.line(x, y, x + 0.42, y, { color: c, width, dash, noOcc: true }); p.text(label, x + 0.54, y, { size: T_KEY, color: C.text }); });
      key(PX - 0.7, 3.36, C.yellow, null, 4, 'after the recipe');
      key(PX + 2.7, 3.36, col[0], DOT, 2.6, 'after step 1', v.on2 ? 1 : 0.001);
      key(PX - 0.7, 3.04, colI, DASH, 2.6, 'as implanted');
      key(PX + 2.7, 3.04, C.muted, NBD, 2, 'background N_B');
      const ax = p.axes({ x: PX, y: PY, w: PW, h: PH, xr: [0, xmax], yr: [1e14, 1e18], ylog: true, grid: true, size: T_TICK,
        xfmt: x => (um ? String(+(x / 1000).toFixed(2)) : fmt.num(x, 0)), xlabel: um ? 'depth (µm)' : 'depth (nm)', ylabel: 'concentration (cm⁻³)', ylabelOffset: 0.82 }).draw();
      const xs = M.linspace(0, xmax, 321), S = v.S;
      p.clip(ax.x, ax.y - 0.03, ax.x + ax.w, ax.y + ax.h + 0.03, () => {
        ax.hline(TB.NB, { color: C.muted, dash: NBD });
        ax.curve(xs, xs.map(S.prof(0)), { color: colI, width: 2.6, dash: DASH });
        if (v.n === 2) ax.curve(xs, xs.map(S.prof(1)), { color: col[0], width: 2.6, dash: DOT });
        ax.curve(xs, xs.map(S.prof(v.n)), { color: C.yellow, width: 4.5 });
        if (v.xjN && v.xjN < xmax) { ax.vline(v.xjN, { color: C.yellow, to: TB.NB }); ax.dot(v.xjN, TB.NB, { r: 0.09 }); }
      });
      if (v.xjN && v.xjN < xmax) ax.place(`x_j = ${nm(v.xjN)}`, ax.around(v.xjN, TB.NB, 0.14), { color: C.yellow, size: 0.22, key: 'xj' });
      p.text('To scale. D·t only: no transient enhanced diffusion.', PX - 0.7, -3.72, { size: T_FOOT, color: C.muted });
    },

    readout: v => MFW.chars([
      ['range and straggle of the implant', 'R<sub>p</sub>, ΔR<sub>p</sub>', `${nm(v.Rp)}, ${nm(v.dRp)}`],
      ['step 1', 'D<sub>1</sub>t<sub>1</sub>', sci(v.parts[0].total, 'cm²'), undefined, { f: `D = ${fmt.sci(v.parts[0].D, 1)} cm²/s${v.ramps ? `; each ramp counts like ${secs(v.rs[0])} at T<sub>1</sub>` : ''}` }],
      v.on2 && ['step 2', 'D<sub>2</sub>t<sub>2</sub>', sci(v.parts[1].total, 'cm²'), undefined, { f: `D = ${fmt.sci(v.parts[1].D, 1)} cm²/s${v.ramps ? `; each ramp counts like ${secs(v.rs[1])} at T<sub>2</sub>` : ''}` }],
      ['diffusion length of the recipe', '√(ΣDt)', nm(v.len), undefined, { hl: true }],
      [`the same D·t at ${degC(TB.T_REF)}`, 't<sub>eq</sub>', secs(v.teq)],
      ['width of the profile', 'σ', `${nm(v.sig0)} → ${nm(v.sigN)}`, undefined, { f: '√(ΔR<sub>p</sub>² + 2ΣDt)' }],
      ['share of the hot steps in σ²', '', pct(v.heat)],
      ['peak concentration', '', `${fmt.sci(v.peak0, 1)} → ${fmt.sci(v.peakN, 1)} cm⁻³`],
      ['junction depth', 'x<sub>j</sub>', `${nm(v.xj0)} → ${nm(v.xjN)}`, undefined, v.shallow ? { note: `buried layer: it begins ${nm(v.shallow)} below the surface` } : {}],
      v.peak0 > v.niMin && { warn: `The peak is above n<sub>i</sub> = ${fmt.sci(v.niMin, 1)} cm⁻³ at the coolest step: real diffusion is then faster than this model.` },
    ]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'Heat after the implant', caption: 'Every hot step widens the implanted profile', set: { dop: 'B', E: 50, T1: 1000, t1: 1800, on2: false, ramps: false }, duration: 1.5,
        text: v => `${CAP[v.dop]} was implanted at ${keV(v.E)}: a Gaussian ${nm(v.sig0)} wide (dashed, right). The wafer then spends ${secs(v.t1)} at ${degC(v.T1)}, where D = ${fmt.sci(v.parts[0].D, 1)} cm²/s. The profile stays close to a Gaussian and its width grows to σ = √(ΔR<sub>p</sub>² + 2Dt) = ${nm(v.sigN)}; the junction moves from ${nm(v.xj0)} to ${nm(v.xjN)}. The lower bar on the left shows how much of σ² the implant brought and how much the heat added.` },
      { name: 'The same step twice', view: 'left', caption: '(Dt)_{eff} = D_1t_1 + D_2t_2: the products add, the lengths do not', from: { dop: 'B', E: 50, T1: 1000, t1: 1800, on2: false, ramps: false }, set: { on2: true, T2: 1000, t2: 1800 }, duration: 2,
        ask: { q: v => `Later in the process the wafer goes through the same ${secs(v.t1)} at ${degC(v.T1)} a second time, during an oxidation, say. The diffusion length √(Dt) of one such step is ${nm(v.len)}. What is it for both together?`,
          options: [`${nm(2 * TOUR.L1)}: twice as far`, `${nm(Math.SQRT2 * TOUR.L1)}: √2 times as far`, `Still ${nm(TOUR.L1)}: this dopant has already diffused`], correct: 1 },
        text: v => `The final profile depends only on the sum of the D·t products of all steps: (Dt)<sub>eff</sub> = D<sub>1</sub>t<sub>1</sub> + D<sub>2</sub>t<sub>2</sub>. Two equal steps double D·t, so the length grows by √2, to ${nm(v.len)}. On the right, the profile after step 1 is dotted and the final one solid: σ = ${nm(v.sigN)}, junction at ${nm(v.xjN)}. Every oxidation, deposition and anneal that follows an implant adds to this sum, which is called the thermal budget.` },
      { name: 'Hot and short', caption: v => `D(${degC(v.T2)}) is ${tr(TB.D(v.dop, v.T2) / TB.D(v.dop, v.T1))} × D(${degC(v.T1)})`, from: { dop: 'B', E: 50, T1: 900, t1: 1800, on2: false, ramps: false }, set: { on2: true, T2: 1100, t2: TOUR.tEq }, duration: 2,
        ask: { q: v => `Step 1 is now ${secs(v.t1)} at ${degC(v.T1)}. A second step at 1100 °C is to add exactly the same D·t. How long may it last?`,
          options: [`About ${secs(1800 * 1173.15 / 1373.15)}: a little shorter, like the absolute temperature`, `About ${secs(180)}: ten times shorter`, `About ${secs(TOUR.tEq)}`], correct: 2 },
        text: v => `D follows exp(−E<sub>a</sub>/kT) with E<sub>a</sub> = 3.5 eV for boron: 200 °C more multiply it by ${tr(TB.D(v.dop, v.T2) / TB.D(v.dop, v.T1))}. So ${secs(v.t2)} at ${degC(v.T2)} move the boron as far as ${secs(v.t1)} at ${degC(v.T1)}, and the two steps share the budget bar equally. In a recipe with several steps the hottest one usually decides, and a short excursion in temperature can outweigh a long step.` },
      { name: 'Trade temperature for time', caption: v => `Step 2 adds ${tr(v.ratio21, 2)} × the D·t of step 1`, set: { dop: 'B', E: 50, T1: 900, t1: 1800, on2: true, T2: 1100, t2: TOUR.tEq, ramps: false }, duration: 1,
        task: 'The anneal tool is limited to 1050 °C. Lower <b>Step 2: temperature</b> to 1050 °C, then lengthen <b>Step 2: hold time</b> until step 2 again adds as much D·t as step 1 (within 10 %; watch the two parts of the budget bar).',
        goal: v => v.on2 && Math.abs(v.T2 - 1050) < 1 && v.ratio21 >= 0.9 && v.ratio21 <= 1.1, solution: { T2: 1050, t2: TOUR.tEq1050 },
        text: v => `At ${degC(v.T2)} the diffusivity is ${fmt.sci(TB.D(v.dop, v.T2), 1)} cm²/s, so step 2 needs ${secs(v.t2)} for a D·t of ${tr(v.ratio21, 2)} times that of step 1. 50 °C less cost ${tr(TB.D(v.dop, 1100) / TB.D(v.dop, 1050), 2)} times the time.` },
      { name: 'Ramps count', caption: v => `One ramp at ${rate(v.r1)} counts like ${secs(v.rs[0])} at ${degC(v.T1)}`, from: { dop: 'B', E: 50, T1: 1050, t1: 1, on2: false, ramps: false }, set: { ramps: true, r1: 100 }, duration: 2,
        ask: { q: v => `A spike anneal: ${secs(v.t1)} at ${degC(v.T1)}. So far the wafer jumped to temperature and back. A lamp heater ramps at a rate of the order of 100 °C/s; take 100 °C/s, up and down. How does the D·t of this step change when the ramps are counted?`,
          options: ['Hardly: less than 5 % more', `It grows about ${tr(TOUR.rampGain, 2)}-fold`, 'It grows about tenfold'], correct: 1 },
        text: v => `Close to the peak the wafer still diffuses: 50 °C below it D is still ${pct(TB.D(v.dop, v.T1 - 50) / TB.D(v.dop, v.T1))} of its peak value. A linear ramp at the rate r counts like kT²/(E<sub>a</sub>r) seconds at the peak, here ${secs(v.rs[0])} each, and the step collects ${tr(v.parts[0].total / v.parts[0].hold, 2)} times the D·t of its hold (the hatched part of the budget bar). One maker of anneal tools quotes the budget of a spike as the time above T − 50 °C, here ${secs(TB.timeAbove(v.t1, v.r1))}. On this profile, ${nm(v.sig0)} wide, the spike changes nothing that can be seen: √(2Dt) is ${nm(Math.SQRT2 * v.len)}.` },
      { name: 'Ten degrees', caption: v => `${degC(v.T1)}: √(ΣDt) = ${nm(v.len)}`, from: { dop: 'B', E: 50, T1: 1050, t1: 1, on2: false, ramps: true, r1: 100 }, set: { T1: 1060 }, duration: 2,
        ask: { q: v => `The temperature sensor of the tool reads 10 °C low, so the spike peaks at 1060 °C instead of ${degC(v.T1)}. By how much does the diffusion length √(Dt), now ${nm(v.len)}, grow?`,
          options: ['About 1 %, like the absolute temperature', `About ${fmt.num(100 * TOUR.lenGain, 0)} %`, `About ${fmt.num(100 * TOUR.dGain, 0)} %`], correct: 1 },
        text: v => `Ten degrees raise D at the peak by ${fmt.num(100 * TOUR.dGain, 0)} %. The D·t of the spike grows a little more, by ${fmt.num(100 * TOUR.budGain, 0)} %, because each ramp also counts for longer at the hotter peak. The length goes with the square root: ${fmt.num(100 * TOUR.lenGain, 0)} % more, ${nm(v.len)} now. A single degree makes ${fmt.num(100 * TOUR.lenPerDeg, 1)} %. A maker of anneal tools reported a similar figure for another quantity, the junction depth of a 500 eV boron implant: 1 % per °C for a spike at 1050 °C. Their tool held the peak to 1 °C from wafer to wafer and to 3 °C across a wafer, and even so they expected ten times more spread in junction depth from the temperature than from the time near the peak.` },
      { name: 'Shallow implants', caption: v => `${keV(v.E)}: the hot step makes up ${pct(v.heat)} of σ²`, set: { dop: 'B', E: 50, T1: 1000, t1: 600, on2: false, ramps: false }, duration: 1,
        task: v => `After ${secs(v.t1)} at ${degC(v.T1)} the heat makes up ${pct(v.heat)} of σ² of this ${keV(v.E)} implant; most of the width is still the straggle of the implant. Lower the <b>Implant energy</b> until the hot step makes up more than half of σ² (in the lower bar the coloured part is then longer than the grey one).`,
        goal: v => v.heat > 0.5, solution: { E: 15 },
        text: v => `At ${keV(v.E)} the straggle is ${nm(v.dRp)}, and √(2Dt) = ${nm(Math.SQRT2 * v.len)} of the same step now sets ${pct(v.heat)} of σ²: the profile is ${tr(v.sigN / v.sig0)} times as wide as implanted. A step that hardly changes a deep implant can double the width of a shallow one. Junctions a few tens of nanometres deep are therefore annealed for about a second, or for milliseconds with flash lamps and lasers.` },
      { name: 'Your turn', caption: 'A recipe of your own', set: { E: 15 }, duration: 1,       // the solved state of the task before it
        text: 'Now switch to <b>Explore</b>. Give arsenic the recipe that boron had and compare the diffusion lengths. Build a furnace step, 30 min at 1000 °C with ramps of 10 °C/min, and read how many minutes of hold the two ramps are worth. Then find the hottest 10 s that widens a 10 keV boron implant by less than 10 %.' },
    ],
  });
}());
