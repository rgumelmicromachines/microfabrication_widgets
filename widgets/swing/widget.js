/* Standing waves in a resist film on a reflecting substrate and the swing curve of reflected and absorbed light
   against resist thickness. Topic: lithography. */
(function () {
  const { C, M, fmt, MAT } = MFW;
  const SW = MFW_SWING;
  const nmS = x => `${fmt.num(x, 0)} nm`;
  const pct = x => `${fmt.num(100 * x, 1)} %`;
  const pct0 = x => `${fmt.num(100 * x, 0)} %`;
  const alS = a => `${fmt.num(a, 2)} /µm`;
  const UNDER = { ox: 'SiO₂', barc: 'bottom coating' };
  const hasUnder = v => v.sub === 'ox' || v.sub === 'barc';
  // second cue besides the colour: the reflected share and the exposure profile under a baked one are dashed
  const REFL_DASH = [0.18, 0.06], EXP_DASH = [0.07, 0.05];

  // swing curves over the whole thickness range: recomputed only when something other than the thickness changes
  const D_MIN = 500, D_MAX = 1500, DS = M.linspace(D_MIN, D_MAX, 401);
  const DOSE_TICKS = { 1.25: [0.8, 0.9, 1, 1.1, 1.25], 1.5: [0.7, 0.8, 1, 1.25, 1.5], 2: [0.5, 0.7, 1, 1.4, 2], 3: [0.4, 0.6, 1, 1.6, 2.5] };
  let swKey = '', swData = null;
  const sweepFor = o => {
    const k = [o.sub, o.du, o.alpha, o.tarc, o.spec].join('|');
    if (k !== swKey) { swKey = k; swData = SW.sweep(o, DS); swData.dose = Array.from(swData.A, (a, j) => swData.Abar[j] / a); }
    return swData;
  };

  MFW.widget('#app', {
    title: 'Standing waves and the swing curve',
    alt: v => `${nmS(v.D)} of resist on ${SW.SUBSTRATES[v.sub].name}${hasUnder(v) ? ` (${nmS(v.du)} of ${UNDER[v.sub]})` : ''}${v.tarc ? ' with a top anti-reflective coating' : ''}, exposed with ${v.spec === 'i' ? 'the i-line (365 nm)' : 'the g-, h- and i-line together'}. The light intensity in the resist oscillates with depth${v.spec === 'i' ? `, period ${nmS(v.period)}` : ''}; the modulation in the lowest period is ${pct0(v.ripple)}${v.sigma > 0 ? ` and ${pct0(v.rippleS)} after the bake` : ''}. The coated wafer reflects ${pct(v.R)} and the resist absorbs ${pct(v.A)} of the incident light; over one period of resist thickness the absorbed energy swings by ${pct0(v.swingA)}.`,
    source: 'Exact field in the stack air / top coating / resist / oxide or bottom coating / substrate for a plane wave at normal incidence: the amplitudes of the waves going down and up in every layer follow from the continuity of E and H at the interfaces (Born &amp; Wolf, <i>Principles of Optics</i>; C. A. Mack, <i>Appl. Opt.</i> 25 (1986) 1958). Resist: AZ 1500, unbleached, n and κ at 365, 405 and 435 nm and the Dill parameters A + B = 1.23 /µm from the MicroChemicals application note “Optical parameters of photoresists”. Silicon at 365 nm: Aspnes &amp; Studna 1983; at 405 and 435 nm: Green 2008. Aluminium: Rakić 1995. SiO₂: Malitson 1965. Bottom coating: example index 1.8 − 0.2i from Mack’s column on antireflective coatings (1997), not a product. Top coating: ideal transparent quarter-wave layer. Swing ratio 4√(R₁R₂)·e^(−αD): Mack 1999, quoting Brunner 1991. Broadband: i-line 40 % of the light (MicroChemicals), g- and h-line 30 % each (assumed). The diffusion length σ of the bake is a free parameter. The resist does not bleach in this model. Heights are to scale; the mask and the sidewall line are schematic.',
    freeText: v => `Explore – move the <b>Resist thickness</b> and watch the dot run along the swing curve. Here the resist absorbs ${pct0(v.A)} of the light and the wafer reflects ${pct0(v.R)}; the same absorbed energy needs ${fmt.num(v.dose, 2)} times the dose of a film without interference.`,

    params: {
      sub: { value: 'si', label: 'Under the resist', options: { si: 'Bare silicon', al: 'Aluminium', ox: 'SiO₂ on silicon', barc: 'Bottom anti-reflective coating on silicon' } },
      du: { value: 100, min: 0, max: 300, step: 1, label: 'Thickness of the oxide or coating', format: nmS, when: v => hasUnder(v) },
      D: { value: 1000, min: D_MIN, max: D_MAX, step: 1, label: 'Resist thickness <i>D</i>', format: nmS },
      alpha: { value: 1.23, min: 0.1, max: 3, step: 0.01, label: 'Absorption of the resist <i>α</i> (unbleached AZ 1500: 1.23, bleached: 0.22)', format: alS },
      tarc: { value: false, label: 'Top anti-reflective coating (ideal quarter-wave layer)' },
      spec: { value: 'i', label: 'Exposure light', options: { i: 'i-line only, 365 nm', ghi: 'g-, h- and i-line together' } },
      sigma: { value: 0, min: 0, max: 60, step: 1, label: 'Diffusion length in the post-exposure bake <i>σ</i> (free parameter)', format: nmS },
    },

    derived(v) {
      const du = hasUnder(v) ? v.du : 0;
      const o = { sub: v.sub, du, D: v.D, alpha: v.alpha, tarc: v.tarc, spec: v.spec };
      const sol = SW.solve(o), q = sol.i, nz = Math.round(v.D / 4), dz = v.D / nz;
      const prof = SW.profile(o, nz, sol), profS = v.sigma > 0 ? SW.diffuse(prof, dz, v.sigma) : prof, trend = SW.diffuse(profS, dz, 70);
      const per = SW.onePeriod(o, 32), nP = Math.round(SW.PERIOD / dz), near = SW.nearSubstrate(o, sol);
      // the two intensity maxima nearest to the substrate (heights above the bottom of the resist)
      const peaks = [];
      for (let m = nz - 1; m >= 1 && peaks.length < 2; m--) if (prof[m] > prof[m - 1] && prof[m] >= prof[m + 1]) peaks.push(v.D - m * dz);
      return { o, duE: du, sol, q, nz, dz, prof, profS, trend, peaks, R: sol.R, A: sol.A, T: 1 - sol.R - sol.A, Abar: sol.Abar, dose: sol.Abar / sol.A,
        R1: q.R1, R2: q.R2, S: q.S, period: q.period, swingA: per.swingA, swingR: per.swingR, DRmin: per.DRmin,
        ripple: near.mod, node: near.ratio, rippleS: v.sigma > 0 ? SW.modulation(profS, nz - nP, nz) : near.mod, iMax: Math.max(...prof), sw: sweepFor(o) };
    },

    draw(p, v, w) {
      const S = SW.SUBSTRATES[v.sub], mono = v.spec === 'i';
      const barc = { fill: MFW.mix(C.bg, C.red, 0.4), stroke: C.red }, tarc = { fill: MFW.mix(C.bg, C.teal, 0.4), stroke: C.teal };
      // ======================================================== cross-section and intensity against height (to scale)
      const X0 = -6.9, XM = -6.1, X1 = -4.95, XA = -3.95, XB = -1.7;        // cross-section; mask edge; intensity plot
      const YB = -3.15, YS = -2.75, KZ = 0.0031, YTOP = YS + 1800 * KZ;       // substrate strip; scene units per nm
      const yU = YS + v.duE * KZ, yT = yU + v.D * KZ, yC = yT + (v.tarc ? SW.TARC.d * KZ : 0);
      const iMax = w.nice('imax', [2, 3, 4, 6], v.iMax * 1.04), XI = i => XA + (XB - XA) * Math.min(i, iMax) / iMax;
      const yOf = m => yT - m * v.dz * KZ;

      p.text('resist at a mask edge', X0, 3.74, { size: 0.19, color: C.muted });
      p.text('intensity in the resist, I/I_0', XA, 3.74, { size: 0.19, color: C.muted });
      // light and mask (schematic)
      p.box(X0, 3.2, XM, 3.3, { fill: MAT.chrome.fill, stroke: MAT.chrome.stroke, width: 1, noOcc: true });
      [0.3, 0.65, 1.0].forEach(dx => p.arrow(XM + dx, 3.5, XM + dx, yC + 0.04, { color: C.yellow, width: 2, head: 0.12, noOcc: true }));
      p.clip(X0, YB, X1, 3.1, () => {
        p.material(S.mat, X0, YB, X1, YS, { stroke: null, noOcc: true });
        if (v.duE > 0) p.box(X0, YS, X1, yU, { fill: v.sub === 'ox' ? MAT.sio2.fill : barc.fill, stroke: null, noOcc: true });
        p.material('resist', X0, yU, X1, yT, { stroke: null, noOcc: true });
        // exposed part: shaded with the local intensity (after the bake: with the smoothed profile)
        const hz = v.dz * KZ;
        for (let m = 0; m < v.nz; m++) {
          const t = M.clamp((v.profS[m] + v.profS[m + 1]) / (2 * iMax), 0, 1);
          p.box(XM, yOf(m + 1) - (m < v.nz - 1 ? 0.6 * hz : 0), X1, yOf(m), { fill: MFW.mix(MAT.resist.fill, C.yellow, t), stroke: null, noOcc: true });
        }
        if (v.tarc) p.box(X0, yT, X1, yC, { fill: tarc.fill, stroke: null, noOcc: true });
        p.line(X0, YS, X1, YS, { color: MAT[S.mat].stroke, width: 1.5, noOcc: true });
        if (v.duE > 0) p.line(X0, yU, X1, yU, { color: v.sub === 'ox' ? MAT.sio2.stroke : barc.stroke, width: 1.2, noOcc: true });
        p.line(X0, yT, X1, yT, { color: MAT.resist.stroke, width: 1.5, noOcc: true });
        if (v.tarc) p.line(X0, yC, X1, yC, { color: tarc.stroke, width: 1.2, noOcc: true });
        // where the sidewall will be after development (schematic): it follows the exposure, ripple by ripple
        const wall = [];
        for (let m = 0; m <= v.nz; m++) wall.push([XM - M.clamp(0.55 * (v.profS[m] - v.trend[m]) / iMax, -0.3, 0.3), yOf(m)]);
        p.path(wall, { color: C.white, width: 2.2, noOcc: true });
      });
      p.box(X0, YB, X1, yC, { stroke: C.axis, width: 1, noOcc: true });
      // what comes back from below the resist, written into the substrate (a phone shows this half of the figure alone)
      p.text(`R_2 = ${pct(v.R2)}`, X0 + 0.1, (YB + YS) / 2, { size: 0.17, color: C.text });

      // intensity against height, same vertical scale
      p.line(XA, YB, XB, YB, { color: C.axis, width: 2, cap: 'butt' });
      p.line(XA, YB, XA, YTOP, { color: C.axis, width: 2, cap: 'butt' });
      for (let i = 0; i <= iMax; i++) {
        if (i) p.line(XI(i), YB, XI(i), YTOP, { color: C.grid, width: 1.5 });
        p.line(XI(i), YB, XI(i), YB - 0.06, { color: C.axis, width: 1.5 });
        p.text(String(i), XI(i), YB - 0.1, { size: 0.19, color: C.muted, align: 'center', baseline: 'top' });
      }
      [0, 500, 1000, 1500].forEach(h => {
        const y = YS + h * KZ;
        p.line(XA - 0.06, y, XA, y, { color: C.axis, width: 1.5 });
        p.text(String(h), XA - 0.12, y, { size: 0.19, color: C.muted, align: 'right' });
      });
      p.text('height above the substrate (nm)', XA - 0.78, (YS + YTOP) / 2, { size: 0.19, color: C.greyA, align: 'center', rotate: 90 });
      p.line(XA, yT, XB, yT, { color: MAT.resist.stroke, width: 1.2, dash: [0.05, 0.06] });
      p.line(XA, yU, XB, yU, { color: MAT.resist.stroke, width: 1.2, dash: [0.05, 0.06] });
      p.clip(XA, yU - 0.01, XB + 0.02, yT + 0.01, () => {
        const pts = [], ptsS = [];
        for (let m = 0; m <= v.nz; m++) { pts.push([XI(v.prof[m]), yOf(m)]); ptsS.push([XI(v.profS[m]), yOf(m)]); }
        // with a bake the exposure profile becomes the thin dashed reference, so the two differ by more than colour
        p.path(pts, { color: C.yellow, width: v.sigma > 0 ? 2 : 3.2, dash: v.sigma > 0 ? EXP_DASH : null });
        if (v.sigma > 0) p.path(ptsS, { color: C.teal, width: 3.2 });
      });
      // period of the standing wave between the two maxima nearest to the substrate
      if (mono && v.peaks.length === 2) {
        const ya = yU + v.peaks[0] * KZ, yb = yU + v.peaks[1] * KZ, xd = XB + 0.2;
        p.line(XB + 0.08, ya, xd + 0.08, ya, { color: C.text, width: 1.5 });
        p.line(XB + 0.08, yb, xd + 0.08, yb, { color: C.text, width: 1.5 });
        p.line(xd, ya, xd, yb, { color: C.text, width: 1.5 });
        // in two short lines: the label ends before the middle of the figure, where a phone cuts the view
        p.text('λ/2n =', xd + 0.14, (ya + yb) / 2 + 0.13, { size: 0.19, color: C.text });
        p.text(nmS(v.period), xd + 0.14, (ya + yb) / 2 - 0.13, { size: 0.19, color: C.text });
      }
      // keys under the two panels
      let cx = X0;
      const chip = (lab, fill, stroke) => {
        p.box(cx, -3.86, cx + 0.22, -3.7, { fill, stroke, width: 1, noOcc: true });
        p.text(lab, cx + 0.29, -3.78, { size: 0.18, color: C.text });
        cx += 0.29 + p.measure(lab, 0.18) + 0.24;
      };
      chip('resist', MAT.resist.fill, MAT.resist.stroke);
      chip(S.short, MAT[S.mat].fill, MAT[S.mat].stroke);
      chip('mask', MAT.chrome.fill, MAT.chrome.stroke);
      if (v.duE > 0) chip(UNDER[v.sub], v.sub === 'ox' ? MAT.sio2.fill : barc.fill, v.sub === 'ox' ? MAT.sio2.stroke : barc.stroke);
      if (v.tarc) chip('top coating', tarc.fill, tarc.stroke);
      // the sidewall in a row of its own: with both coatings the row of materials is as long as half the figure
      p.line(X0, -3.52, X0 + 0.3, -3.52, { color: C.white, width: 2.2, noOcc: true });
      p.text('sidewall (schematic)', X0 + 0.38, -3.52, { size: 0.18, color: C.text });
      // key of the intensity plot
      const kyI = 3.42;
      p.line(XA, kyI, XA + 0.35, kyI, { color: C.yellow, width: v.sigma > 0 ? 2 : 3.2, dash: v.sigma > 0 ? EXP_DASH : null, noOcc: true });
      p.text('exposure', XA + 0.43, kyI, { size: 0.18, color: C.text });
      if (v.sigma > 0) {                                   // shown only while its curve is drawn (no greyed-out text)
        p.line(XA + 1.45, kyI, XA + 1.8, kyI, { color: C.teal, width: 3.2, noOcc: true });
        p.text('after the bake', XA + 1.88, kyI, { size: 0.18, color: C.text });
      }

      // ======================================================== swing curve: reflected and absorbed light against resist thickness
      const AX = 1.2, AW = 5.6, um = d => d / 1000, xs = DS.map(um);
      const a1 = p.axes({ x: AX, y: 0.85, w: AW, h: 2.0, xr: [um(D_MIN), um(D_MAX)], yr: [0, 1], grid: true, size: 0.19,
        xticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yfmt: y => fmt.num(100 * y, 0),
        ylabel: 'share of the light (%)', ylabelOffset: 0.68 }).draw();
      p.clip(a1.x, a1.y, a1.x + a1.w, a1.y + a1.h, () => {
        a1.curve(xs, v.sw.Abar, { color: C.grey, width: 2, dash: [0.09, 0.07] });
        a1.curve(xs, v.sw.R, { color: C.teal, width: 2.6, dash: REFL_DASH });
        a1.curve(xs, v.sw.A, { color: C.yellow, width: 3.2 });
      });
      a1.vline(um(v.D), { color: C.text, width: 1.5, dash: null });
      a1.dot(um(v.D), v.A, { color: C.yellow });
      a1.dot(um(v.D), v.R, { color: C.teal });
      const ky1 = a1.y + a1.h + 0.22, ky0 = a1.y + a1.h + 0.5;
      p.text(`${nmS(v.D)} of resist: absorbed ${pct0(v.A)}, reflected ${pct0(v.R)}`, a1.x, ky0, { size: 0.19, color: C.text, bold: true });
      let lx = a1.x;
      [['absorbed', C.yellow, null, 3.2], ['reflected', C.teal, REFL_DASH, 2.6], ['without interference', C.grey, [0.08, 0.06], 2]].forEach(([lab, colr, dash, wd]) => {
        p.line(lx, ky1, lx + 0.35, ky1, { color: colr, width: wd, dash, noOcc: true });
        p.text(lab, lx + 0.43, ky1, { size: 0.17, color: C.text });
        lx += 0.43 + p.measure(lab, 0.17) + 0.26;
      });

      // ======================================================== dose for the same absorbed energy (relative)
      let dMax = 1;
      for (let j = 0; j < DS.length; j++) dMax = Math.max(dMax, v.sw.dose[j], 1 / v.sw.dose[j]);
      const ym = w.nice('dose', [1.25, 1.5, 2, 3], dMax * 1.03);
      const a2 = p.axes({ x: AX, y: -3.0, w: AW, h: 1.9, xr: [um(D_MIN), um(D_MAX)], yr: [1 / ym, ym], ylog: true, grid: true, size: 0.19,
        xticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5], yticks: DOSE_TICKS[ym], yfmt: y => String(y),
        xlabel: 'resist thickness D (µm)', ylabel: 'relative dose', ylabelOffset: 0.68 }).draw();
      p.clip(a2.x, a2.y, a2.x + a2.w, a2.y + a2.h, () => {
        a2.hline(1, { color: C.grey, width: 2, dash: [0.09, 0.07] });
        if (mono) {
          const env = s => xs.map((x, j) => 1 / (1 + s * 0.5 * 4 * Math.sqrt(v.R1 * v.R2) * Math.exp(-v.alpha * x)));
          a2.curve(xs, env(1), { color: C.purple, width: 2, dash: [0.05, 0.06] });
          a2.curve(xs, env(-1), { color: C.purple, width: 2, dash: [0.05, 0.06] });
        }
        a2.curve(xs, v.sw.dose, { color: C.gold, width: 3.2 });
      });
      a2.vline(um(v.D), { color: C.text, width: 1.5, dash: null });
      a2.dot(um(v.D), M.clamp(v.dose, 1 / ym, ym), { color: C.gold });
      const ky2 = a2.y + a2.h + 0.22, ky3 = a2.y + a2.h + 0.5;
      p.text(`dose for the same absorbed energy: × ${fmt.num(v.dose, 2)}`, a2.x, ky3, { size: 0.19, color: C.text, bold: true });
      p.line(a2.x, ky2, a2.x + 0.35, ky2, { color: C.gold, width: 3.2, noOcc: true });
      p.text('computed', a2.x + 0.43, ky2, { size: 0.17, color: C.text });
      if (mono) {                                            // the envelope exists for one wavelength only
        const x2 = a2.x + 0.43 + p.measure('computed', 0.17) + 0.26;
        p.line(x2, ky2, x2 + 0.35, ky2, { color: C.purple, width: 2, dash: [0.05, 0.06], noOcc: true });
        p.text('analytical envelope 1/(1 ± S/2)', x2 + 0.43, ky2, { size: 0.17, color: C.text });
      }
    },

    readout: v => MFW.chars([
      ['absorbed in the resist', 'A', pct(v.A), undefined, { hl: true, note: `without interference ${pct(v.Abar)}` }],
      ['reflected by the coated wafer', 'R', pct(v.R)],
      ['absorbed below the resist', '', pct(v.T)],
      ['dose for the same absorbed energy', '', `× ${fmt.num(v.dose, 2)}`, '', { note: 'against no interference' }],
      ['period of standing wave and swing curve', 'λ/2n', v.spec === 'i' ? nmS(v.period) : '107 / 120 / 128 nm', undefined, { note: v.spec === 'i' ? '' : 'i / h / g' }],
      ['reflectivity of the resist surface, from inside', 'R<sub>1</sub>', pct(v.R1), undefined, { note: v.spec === 'i' ? '' : 'i-line' }],
      ['reflectivity of what lies under the resist', 'R<sub>2</sub>', pct(v.R2), undefined, { note: v.spec === 'i' ? '' : 'i-line' }],
      ['swing ratio, analytical', 'S', v.spec === 'i' ? pct(v.S) : '–', v.spec === 'i' ? undefined : '', { f: '4√(R<sub>1</sub>R<sub>2</sub>)·e<sup>−αD</sup>' }],
      ['swing of the absorbed energy, computed', '', pct(v.swingA), undefined, { f: '(A<sub>max</sub> − A<sub>min</sub>)/A over one period around D' }],
      ['modulation of the intensity above the substrate', '', pct0(v.ripple), undefined, { note: v.sigma > 0 ? `after the bake ${pct0(v.rippleS)}` : '', f: '(I<sub>max</sub> − I<sub>min</sub>)/(I<sub>max</sub> + I<sub>min</sub>), lowest period' }]]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'Light comes back from the wafer', caption: 'Incoming and reflected light interfere inside the resist', set: { sub: 'si', du: 100, D: 1000, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, duration: 0.5,
        text: v => `A resist film ${nmS(v.D)} thick lies on bare silicon and is exposed at 365 nm. Silicon reflects ${pct0(v.R2)} of the light that reaches it, and the reflected wave meets the incoming one inside the film. Where the two are in step the intensity is high, half a period further it is low: a <b>standing wave</b> with the period λ/2n = ${nmS(v.period)}. The pattern is fixed to the substrate, with a minimum just above the silicon. The plot on the right shows what the whole film does with the light as its thickness changes.` },
      { name: 'A better mirror', caption: v => `Under the resist: ${SW.SUBSTRATES[v.sub].name}. ${pct0(v.R2)} of the light comes back`, from: { sub: 'si', D: 1000, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, set: { sub: 'al' }, duration: 2,
        ask: { q: 'The same resist film is coated on aluminium instead of bare silicon. What happens to the stripes of high and low intensity in the resist?',
          options: ['They become weaker: the metal absorbs the light', 'They become stronger: more light comes back', 'Nothing: they depend on the resist only'], correct: 1 },
        text: v => `Aluminium returns ${pct0(v.R2)} of the light into the resist, silicon only 40 %. The reflected wave is now almost as strong as the incoming one. At the antinodes the intensity reaches ${fmt.num(v.iMax, 1)} times the incident one (silicon: 1.4), and at the nodes it falls to ${fmt.sig(100 * v.node, 1)} % of the neighbouring maximum (silicon: 6 %). The light reaches a little way into the metal, so the lowest node lies 94 nm above the aluminium and not on it. The developer follows this pattern, so the sidewall of the resist line comes out rippled, and the nearly unexposed layers at the nodes develop slowly.` },
      { name: 'A slightly thicker film', view: 'right', caption: v => `${nmS(v.D)}: reflected ${pct0(v.R)}, absorbed ${pct0(v.A)}`, from: { sub: 'si', D: 1010, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, set: { D: 1063 }, duration: 3,
        ask: { q: 'Back on silicon. With 1010 nm of resist the coated wafer reflects less than 1 % of the light and the resist absorbs 82 %. The next wafer comes out 53 nm thicker. How much does its resist absorb?',
          options: ['A little more: a thicker film absorbs more', 'About the same: 53 nm is 5 % of the film', 'Clearly less, about 69 %'], correct: 2 },
        text: v => `The light reflected at the resist surface and the light that returns from the silicon also interfere outside the film. At 1010 nm they cancel and nearly everything goes in. Half a period more, at ${nmS(v.D)}, they add: the wafer reflects ${pct0(v.R)} and the resist absorbs ${pct0(v.A)}. For the same absorbed energy this film needs ${fmt.num(0.817 / v.A, 2)} times the dose of the thinner one. This is the <b>swing curve</b>, and it has the period of the standing wave, ${nmS(v.period)}.` },
      { name: 'Choose the thickness', view: 'right', caption: v => `${nmS(v.D)}: reflected ${pct(v.R)}`, set: { sub: 'si', D: 1063, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, duration: 1,
        task: 'A process is least sensitive to the film thickness at an extreme of the swing curve, where the curve is flat. Set the <b>Resist thickness</b> between 1100 and 1300 nm so that the wafer reflects less than 3 % (row “reflected by the coated wafer”).',
        goal: v => v.sub === 'si' && !v.tarc && v.spec === 'i' && v.D >= 1100 && v.D <= 1300 && v.R < 0.03, solution: { D: 1117 },
        text: v => `At ${nmS(v.D)} the wafer reflects ${pct(v.R)} and the dose needed is at a minimum. Around an extreme a few nanometres of thickness change little; halfway between a minimum and a maximum 10 nm change the absorbed energy by 5 %. The minima lie ${nmS(v.period)} apart. Over steps on the wafer the resist thickness varies by a period of the swing curve or more, and the line width varies with it (Mack 1994).` },
      { name: 'Absorption', view: 'right', caption: v => `α = ${alS(v.alpha)}: swing ratio ${pct0(v.S)}`, from: { sub: 'si', D: 1117, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, set: { alpha: 0.22 }, duration: 3,
        ask: { q: 'During the exposure a DNQ resist bleaches: its absorption falls from 1.23 /µm towards 0.22 /µm. What does that do to the swing curve?',
          options: ['The swing grows: more light survives the way down and back', 'The swing shrinks: less light is absorbed', 'Nothing: the swing is set by the two reflectivities'], correct: 0 },
        text: v => `The wave from the substrate crosses the film twice before it meets the reflection at the surface, and loses the factor e^{−αD} in amplitude on the way. The analytical swing ratio is S = 4√(R_1R_2)·e^{−αD}: with α = ${alS(v.alpha)} it is ${pct0(v.S)}, with 1.23 /µm it was 17 %. A dyed resist uses this the other way round: more absorption, less swing, at the price of less light at the bottom of the film (Mack 1994, 1999).` },
      { name: 'A coating under the resist', caption: v => `${v.sub === 'barc' ? nmS(v.du) + ' of bottom coating' : SW.SUBSTRATES[v.sub].name}: R_2 = ${pct(v.R2)}`, set: { sub: 'si', du: 100, D: 1117, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, duration: 1,
        task: 'Remove the reflection at its source. Choose <b>Bottom anti-reflective coating on silicon</b> under the resist and find a coating thickness of at most 200 nm that brings the reflectivity under the resist, R₂, below 3 %. R₂ is written in the substrate of the cross-section.',
        goal: v => v.sub === 'barc' && v.du <= 200 && v.R2 < 0.03, solution: { sub: 'barc', du: 170 },
        text: v => `${v.sub === 'barc' ? `With ${nmS(v.du)} of coating only ${pct(v.R2)} of the light returns into the resist` : `Here ${pct(v.R2)} of the light returns into the resist`}. The swing ratio is ${pct(v.S)}, against 17 % on bare silicon. The stripes are weaker too, but less so: their amplitude follows √R_2, and the modulation above the substrate is still ${pct0(v.ripple)} (bare silicon: 89 %). The coating absorbs (index 1.8 − 0.2i in this example), and at the right thickness the reflection from its top cancels what still returns from the silicon. At 100 nm the same coating reflects 11 %.` },
      { name: 'Post-exposure bake', caption: v => `σ = ${nmS(v.sigma)}: modulation ${pct0(v.rippleS)} after the bake`, from: { sub: 'si', du: 100, D: 1117, alpha: 1.23, tarc: false, spec: 'i', sigma: 0 }, set: { sigma: 40 }, duration: 3,
        ask: { q: 'Bare silicon again, no coating. After the exposure the wafer is baked, and the exposed photoactive compound diffuses about 40 nm. What does the bake change?',
          options: ['The stripes in depth fade, and the swing curve flattens with them', 'The stripes in depth fade; the swing curve stays as it is', 'Nothing: 40 nm is less than the period of 107 nm'], correct: 1 },
        text: v => `Diffusion over σ = ${nmS(v.sigma)} multiplies a modulation of period ${nmS(v.period)} by exp(−2π²σ²/Λ²) = ${fmt.sig(SW.damping(v.sigma, v.period), 2)}: the modulation of ${pct0(v.ripple)} above the substrate becomes ${pct0(v.rippleS)} and the sidewall comes out smooth. The swing curve does not move, because the bake cannot change how much light the film took up during the exposure. The value of σ is a free parameter here; no measured diffusion length for this resist was found.` },
      { name: 'Your turn', caption: 'Oxide thickness, top coating, three lines at once', duration: 1,
        text: 'Switch to <b>Explore</b>. Put <b>SiO₂ on silicon</b> under the resist and change the oxide thickness: the swing curve slides sideways, and 62 nm of oxide (a quarter wave) turn a minimum into a maximum. Tick the <b>top anti-reflective coating</b> and compare the swing curve with the stripes. Then expose with <b>g-, h- and i-line together</b>: three swing curves with periods of 107, 120 and 128 nm partly cancel.' },
    ],
  });
}());
