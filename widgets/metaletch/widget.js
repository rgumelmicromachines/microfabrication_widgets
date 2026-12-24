/* Wet etching of a metal film through a resist line: isotropic undercut, etch rate against temperature, over-etch
   for a film of uneven thickness, selectivity. Topic: etching. */
(function () {
  const { C, M, fmt, MAT } = MFW;
  const ME = MFW_METAL;
  const nmS = x => (Math.abs(x) >= 1000 ? `${fmt.sig(x / 1000, 3)} µm` : `${fmt.num(x, 0)} nm`);
  const umS = x => `${fmt.num(x / 1000, 2)} µm`;
  const secS = s => `${fmt.num(s, 0)} s`;
  const rateS = r => `${fmt.sig(r, 3)} nm/min`;
  const pctS = x => `${fmt.num(100 * x, 0)} %`;
  const pair = S => `${S.metal} in ${S.short}`;
  const resistS = S => (S.resistLim ? `< ${S.resist} nm/min` : `${S.resist} nm/min`);

  const widget = MFW.widget('#app', {
    title: 'Wet etching of metals: undercut and over-etch',
    alt: v => `Wet etching of ${nmS(v.h)} of ${v.S.name} in ${v.S.etchant} at ${fmt.num(v.Tm, 0)} °C through a resist line ${umS(v.Wn)} wide, film thickness varying by ±${fmt.num(v.u, 0)} % across the wafer. Etch rate ${rateS(v.R)}; after ${secS(v.t)} the etch has advanced ${nmS(v.r)} in every direction. ${v.clearAll ? `The film is clear everywhere; the line is ${umS(Math.max(0, v.top))} wide at its top.` : v.clearAny ? 'The film is clear at the thinnest place only.' : 'The film is not clear yet.'}`,
    source: 'Geometric model of an ideal isotropic etch: the wall under each resist edge is a quarter circle of radius r = R·t (the etch front of the dry-etching lesson with equal vertical and lateral rate). Aluminium: 30 Å/s at 25 °C and 80 Å/s at 40 °C for aluminium etchant Type A (Transene Company, product data), joined by an Arrhenius law; its activation energy of 0.53 eV rests on these two points. Type F points from the same data sheet and the rate measured at 50 °C by Williams et al. are drawn for comparison. Cr, Au, Cu, Ti, photoresist and thermal oxide: one measured rate each from K. R. Williams, K. Gupta, M. Wasilik, <i>J. Microelectromech. Syst.</i> 12 (2003) 761, Tables III and V–VII. The thickness variation ±u is a free parameter. Hydrogen bubbles, the start-up on the native oxide and stirring are not modelled. Both cross-sections are to scale; the resist is drawn 1.5 µm thick.',
    freeText: v => `Explore – ${pair(v.S)} removes ${rateS(v.R)}. ${v.clearAll ? `The wafer is clear with ${pctS(v.over)} over-etch and the line has lost ${nmS(2 * v.r)} at its top.` : 'Metal is still left between the lines.'} Press <b>▶ Run etch</b> on the picture to watch the etch from the start.`,

    params: {
      sys: { value: 'al', label: 'Metal and etchant', options: { al: 'Al in etchant Type A (H₃PO₄/HNO₃)', cr: 'Cr in CR-7 (ceric ammonium nitrate)', au: 'Au in AU-5 (KI/I₂)', cu: 'Cu in APS 100 (persulfate)', ti: 'Ti in dilute HF/H₂O₂' } },
      T: { value: 25, min: 20, max: 50, step: 1, label: 'Bath temperature <i>T</i>', unit: '°C', digits: 0, when: v => v.sys === 'al' },
      t: { value: 190, min: 0, max: 600, step: 1, label: 'Etch time <i>t</i>', format: secS },
      h: { value: 500, min: 50, max: 1000, step: 10, label: 'Film thickness <i>h</i> (nominal)', format: nmS },
      W: { value: 5, min: 1, max: 10, step: 0.5, label: 'Width of the resist line <i>W</i>', unit: 'µm', digits: 1 },
      u: { value: 10, min: 0, max: 25, step: 1, label: 'Thickness variation across the wafer ±<i>u</i> (free parameter)', format: x => `± ${fmt.num(x, 0)} %` },
    },

    derived: v => ({ ...ME.state({ sys: v.sys, T: v.T, h: v.h, W: v.W * 1000, u: v.u / 100, t: v.t }), Wn: v.W * 1000 }),

    draw(p, v, w) {
      const S = v.S, mat = MAT[S.mat], Wn = v.Wn, isAl = v.sys === 'al';
      // ======================================================== two cross-sections, same scale (to scale, x = y)
      const X0 = -6.9, X1 = -0.5, XC = (X0 + X1) / 2;
      const PH = 2.85, SUB = 0.42;                                           // height of a panel, substrate strip in it
      const half = 0.7 * Wn + 1000;                                          // nm shown left and right of the centre
      const hMax = v.h * (1 + v.u / 100);
      const k = w.smooth('k', Math.min((X1 - X0) / (2 * half), (PH - SUB - 0.15) / (ME.HR + hMax)), { log: true });   // scene units per nm
      const X = x => XC + x * k;
      const panel = (site, yTitle, name) => {
        const yT = yTitle - 0.47, yB = yT - PH, ys = yB + SUB, yTop = ys + site.h * k;
        p.text(`${name}: ${nmS(site.h)} of ${S.metal}`, X0, yTitle, { size: 0.19, color: C.muted });
        const [msg, colr] = v.t <= 0 ? ['not etched yet', C.muted]
          : !site.clear ? [`${nmS(site.rem)} of film left: the lines are shorted`, C.red]
          : site.none ? ['the line is etched away', C.red]
          : site.gone ? ['the undercuts have met under the resist', C.red]
          : [`clear – line ${umS(site.top)} at the top, ${umS(site.foot)} at the foot`, C.green];
        p.text(msg, X0, yTitle - 0.26, { size: 0.19, color: colr, bold: true });
        p.clip(X0, yB, X1, yT, () => {
          p.box(X0, ys, X1, yT, { fill: C.teal, fillAlpha: 0.1, stroke: null, noOcc: true });          // etchant
          p.material('sio2', X0, yB, X1, ys, { stroke: null });
          const D = Math.min(v.r, site.h), hw = y => Math.max(0, Wn / 2 - site.und(y));
          if (site.clear && site.subLoss > 0) {                               // oxide lost where the film has cleared
            const xf = X(hw(site.h)), d = site.subLoss * k;
            p.box(X0, ys - d, 2 * XC - xf, ys, { fill: C.bg, stroke: null, noOcc: true });
            p.box(xf, ys - d, X1, ys, { fill: C.bg, stroke: null, noOcc: true });
            p.box(X0, ys - d, 2 * XC - xf, ys, { fill: C.teal, fillAlpha: 0.1, stroke: null, noOcc: true });
            p.box(xf, ys - d, X1, ys, { fill: C.teal, fillAlpha: 0.1, stroke: null, noOcc: true });
          }
          if (!site.none) {
            const yApex = site.gone ? Math.min(D, Math.sqrt(Math.max(0, v.r * v.r - Wn * Wn / 4))) : 0;      // undercuts met: a ridge with its top at this depth
            const ysm = M.linspace(yApex, D, 48), right = ysm.map(y => [X(hw(y)), yTop - y * k]);          // top → bottom
            const left = right.map(([x, y]) => [2 * XC - x, y]).reverse();                              // bottom → top
            const fl = ys + site.rem * k;
            const pts = site.clear ? [...left, ...right] : [[X0 - 1, ys], [X0 - 1, fl], ...left, ...right, [X1 + 1, fl], [X1 + 1, ys]];
            p.polygon(pts, { fill: mat.fill, stroke: null, noOcc: true });
            p.path(site.clear ? [...left, ...right] : [[X0 - 1, fl], ...left, ...right, [X1 + 1, fl]], { color: mat.stroke, width: 1.5, noOcc: true });
          }
          p.alpha(site.gone ? 0.45 : 1, () => p.material('resist', X(-Wn / 2), yTop, X(Wn / 2), yTop + ME.HR * k, { width: 1.2, noOcc: true }));
        });
      };
      panel(v.thin, 3.72, 'thinnest place');
      panel(v.thick, 0.14, 'thickest place');
      // colour chips and scale bar under the two panels
      let cx = X0;
      [['resist', MAT.resist.fill, MAT.resist.stroke, 1], [S.metal, mat.fill, mat.stroke, 1], ['SiO₂', MAT.sio2.fill, MAT.sio2.stroke, 1], ['etchant', C.teal, C.teal, 0.18]].forEach(([lab, fill, stroke, fa]) => {
        p.box(cx, -3.56, cx + 0.22, -3.4, { fill, fillAlpha: fa, stroke, width: 1, noOcc: true });
        p.text(lab, cx + 0.3, -3.48, { size: 0.18, color: C.text });
        cx += 0.3 + p.measure(lab, 0.18) + 0.3;
      });
      const sb = w.nice('sb', [100, 200, 500, 1000, 2000, 5000], 0.6 / k);
      p.line(X1 - 0.05 - sb * k, -3.48, X1 - 0.05, -3.48, { color: C.white, width: 3 });
      p.text(sb >= 1000 ? `${sb / 1000} µm` : `${sb} nm`, X1 - 0.17 - sb * k, -3.48, { size: 0.18, align: 'right', color: C.text });
      p.text('two places on one wafer, to scale', X0, -3.8, { size: 0.18, color: C.muted });
      // how far the etch has run past the clearing time of the nominal film (a phone shows this half of the figure alone)
      p.text(v.t > 0 && v.over >= 0 ? `over-etch ${pctS(v.over)}` : 'nominal film not cleared', X0 + p.measure('two places on one wafer, to scale', 0.18) + 0.4, -3.8, { size: 0.18, color: C.text, bold: true });

      // ======================================================== etch rate against temperature
      const a1 = p.axes({ x: 1.0, y: 1.0, w: 5.7, h: 1.6, xr: [15, 80], yr: [50, 5000], ylog: true, grid: true, size: 0.19,
        xticks: [20, 30, 40, 50, 60, 70, 80], yticks: [50, 100, 200, 500, 1000, 2000, 5000], yfmt: y => fmt.num(y, 0),
        xlabel: 'bath temperature (°C)', ylabel: 'etch rate (nm/min)', ylabelOffset: 0.78 }).draw();
      const fade = isAl ? 1 : 0.4;
      p.alpha(fade, () => {
        const dash = [0.1, 0.08];
        a1.plot(ME.alRate, { from: 15, to: 25, color: C.yellow, width: 2.5, dash, samples: 30 });
        a1.plot(ME.alRate, { from: 25, to: 40, color: C.yellow, width: 3.5, samples: 30 });
        a1.plot(ME.alRate, { from: 40, to: 80, color: C.yellow, width: 2.5, dash, samples: 60 });
        ME.AL_F.slice(2).forEach(q => p.circle(a1.X(q.T), a1.Y(q.As * ME.AS), 0.07, { fill: C.bg, stroke: C.teal, width: 2.2 }));
        p.box(a1.X(ME.AL_W.T) - 0.06, a1.Y(ME.AL_W.evap) - 0.06, a1.X(ME.AL_W.T) + 0.06, a1.Y(ME.AL_W.evap) + 0.06, { fill: C.red, stroke: null, noOcc: true });
        ME.AL_A.forEach(q => p.circle(a1.X(q.T), a1.Y(q.As * ME.AS), 0.075, { fill: C.yellow, stroke: C.bg, width: 1.5 }));
      });
      // key in two rows above the plot
      const ky1 = a1.y + a1.h + 0.48, ky2 = a1.y + a1.h + 0.21;        // below the buttons in the top right corner
      p.line(a1.x, ky1, a1.x + 0.4, ky1, { color: C.yellow, width: 3.5, noOcc: true });
      p.text('Al in Type A: Arrhenius law through its two data-sheet points', a1.x + 0.5, ky1, { size: 0.17, color: C.text });
      let kx = a1.x + 0.1;
      p.circle(kx, ky2, 0.075, { fill: C.yellow, stroke: C.bg, width: 1.5 }); p.text('Type A', kx + 0.15, ky2, { size: 0.17, color: C.text }); kx += 0.15 + p.measure('Type A', 0.17) + 0.4;
      p.circle(kx, ky2, 0.07, { fill: C.bg, stroke: C.teal, width: 2.2 }); p.text('Type F (data sheet)', kx + 0.15, ky2, { size: 0.17, color: C.text }); kx += 0.15 + p.measure('Type F (data sheet)', 0.17) + 0.4;
      p.box(kx - 0.06, ky2 - 0.06, kx + 0.06, ky2 + 0.06, { fill: C.red, stroke: null, noOcc: true }); p.text('Williams 2003', kx + 0.15, ky2, { size: 0.17, color: C.text });
      // the chosen bath
      p.circle(a1.X(v.Tm), a1.Y(v.R), 0.12, { fill: null, stroke: C.text, width: 2.5 });
      if (!isAl) p.box(a1.X(v.Tm) - 0.06, a1.Y(v.R) - 0.06, a1.X(v.Tm) + 0.06, a1.Y(v.R) + 0.06, { fill: C.red, stroke: null, noOcc: true });
      p.text(`${pair(S)}, ${fmt.num(v.Tm, 0)} °C: ${rateS(v.R)}`, a1.x + a1.w - 0.1, a1.y + 0.2, { size: 0.19, align: 'right', color: C.text, bold: true });

      // ======================================================== line width against etch time
      const tMax = w.smooth('tmax', w.nice('tmax', null, Math.max(1.5 * v.thick.tc, v.t * 1.05, 10)), { log: true });
      const wMax = w.smooth('wmax', v.W * 1.1);
      const a2 = p.axes({ x: 1.0, y: -2.95, w: 5.7, h: 2.1, xr: [0, tMax], yr: [0, wMax], grid: true, size: 0.19, nticks: 5,
        xlabel: 'etch time (s)', ylabel: 'line width (µm)', ylabelOffset: 0.78 }).draw();
      const R = v.R / 60;                                                       // nm/s
      const DASH_THIN = [0.14, 0.08], DASH_THICK = [0.02, 0.08];                  // the three curves differ by their dash pattern as well as their colour
      const foot = site => tt => (Wn - 2 * Math.sqrt(Math.max(0, (R * tt) ** 2 - site.h ** 2))) / 1000;
      p.clip(a2.x, a2.y, a2.x + a2.w, a2.y + a2.h, () => {
        if (v.thick.tc > v.thin.tc) p.box(a2.X(v.thin.tc), a2.y, a2.X(Math.min(v.thick.tc, tMax)), a2.y + a2.h, { fill: C.red, fillAlpha: 0.14, stroke: null, noOcc: true });
        a2.plot(tt => (Wn - 2 * R * tt) / 1000, { color: C.yellow, width: 3.5, samples: 100 });
        a2.plot(foot(v.thin), { from: v.thin.tc, color: C.teal, width: 3, dash: DASH_THIN, samples: 500 });
        a2.plot(foot(v.thick), { from: v.thick.tc, color: C.blue, width: 3, dash: DASH_THICK, samples: 500 });
      });
      a2.vline(v.t, { color: C.text, width: 1.5 });
      if (v.top > 0 && v.t <= tMax) a2.dot(v.t, v.top / 1000, { color: C.yellow });
      const ky3 = a2.y + a2.h + 0.46, ky4 = a2.y + a2.h + 0.2;
      p.text('shaded: the film clears, from the thinnest to the thickest place', a2.x, ky3, { size: 0.17, color: C.red });
      let lx = a2.x;
      [['top of the line', C.yellow, null], ['foot, thinnest', C.teal, DASH_THIN], ['foot, thickest', C.blue, DASH_THICK]].forEach(([lab, colr, dash]) => {
        p.line(lx, ky4, lx + 0.45, ky4, { color: colr, width: 3, dash, noOcc: true });
        p.text(lab, lx + 0.53, ky4, { size: 0.17, color: C.text });
        lx += 0.53 + p.measure(lab, 0.17) + 0.28;
      });
    },

    readout: v => MFW.chars([
      ['etch rate', 'R', rateS(v.R), undefined, { note: `${pair(v.S)} at ${fmt.num(v.Tm, 0)} °C` }],
      ['time to clear the nominal film', 't<sub>c</sub>', secS(v.tc), undefined, { f: 'h/R' }],
      ['etched distance', 'r', nmS(v.r), undefined, { f: 'R·t' }],
      ['over-etch', '', v.t > 0 && v.over >= 0 ? pctS(v.over) : '– (nominal film not cleared)', undefined, { note: `the thickest place needs ${fmt.num(v.u, 0)} %`, f: 't/t<sub>c</sub> − 1' }],
      ['line width at the top', 'w<sub>t</sub>', v.gone ? 'none' : umS(v.top), undefined, { hl: true, f: 'W − 2r' }],
      ['width at the foot, thinnest … thickest place', 'w<sub>f</sub>', v.clearAll && !v.thin.none ? `${fmt.num(v.thin.foot / 1000, 2)} … ${fmt.num(v.thick.foot / 1000, 2)} µm` : '–'],
      ['mean width, thinnest … thickest place', '', v.clearAll && !v.gone ? `${fmt.num(v.thin.mean / 1000, 2)} … ${fmt.num(v.thick.mean / 1000, 2)} µm` : '–'],
      ['photoresist in this etchant', '', resistS(v.S)],
      ['SiO₂ lost where the film cleared first', '', v.thin.subLoss === null ? 'not measured in the source' : `${fmt.sig(v.thin.subLoss, 2)} nm`, undefined, { note: v.S.sub === null ? '' : `${v.S.sub} nm/min` }],
      v.t > 0 && !v.clearAll && { warn: 'Metal is left between the lines at the thickest place: neighbouring lines are shorted.' },
      v.gone && { warn: 'The undercuts from both sides have met under the resist: the line is lost.' }]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'Etching through a resist line', caption: 'The etchant removes the metal wherever it touches it', set: { sys: 'al', T: 25, t: 0, h: 500, W: 5, u: 10 }, duration: 0.5,
        text: v => `A ${nmS(v.h)} aluminium film carries a resist line ${umS(v.Wn)} wide. The wafer goes into a mixture of phosphoric, nitric and acetic acid: the nitric acid oxidises the aluminium, the phosphoric acid dissolves the oxide, and the acetic acid helps the liquid wet the surface (MicroChemicals). At 25 °C this etchant removes ${rateS(v.R)} (data sheet: 30 Å/s). The two cross-sections show the same line at two places on one wafer, where the film is ${nmS(v.thin.h)} and ${nmS(v.thick.h)} thick.` },
      { name: 'Undercut', caption: v => `Film just cleared: the line is ${nmS(2 * v.r)} narrower at its top`, from: { u: 0, t: 0 }, set: { u: 0, t: 167 }, duration: 3,
        ask: { q: 'Take a uniform 500 nm film. The etch stops at the moment the film between the lines has cleared. How much narrower than the 5 µm resist line is the aluminium line at its top?',
          options: ['Not narrower: the resist protects the metal under it', 'By the film thickness, 0.5 µm', 'By twice the film thickness, 1 µm'], correct: 2 },
        text: v => `The etchant attacks every metal surface it reaches at the same rate, sideways as fast as downwards. While it goes through the ${nmS(v.h)} film it goes just as far under each resist edge (r = R·t = ${nmS(v.r)} after ${fmt.num(v.t, 0)} s), so the wall is a quarter circle and the top of the line is 2r = ${nmS(2 * v.r)} narrower than the resist: ${umS(v.top)}. An isotropic etch cannot undercut less than it etches in depth.` },
      { name: 'Temperature', view: 'right', caption: v => `${fmt.num(v.T, 0)} °C: ${rateS(v.R)}, film clear after ${secS(v.tc)}`, set: { T: 25, u: 0, t: 167 }, duration: 1,
        task: 'The etch rate depends strongly on the bath temperature. Raise the <b>Bath temperature</b> until the rate is twice the 180 nm/min of 25 °C.',
        goal: v => v.sys === 'al' && v.R >= 340 && v.R <= 380, solution: { T: 35 },
        text: v => `At ${fmt.num(v.T, 0)} °C the rate is ${rateS(v.R)}: about 10 °C more doubles it, as the data sheet says. The film now clears after ${secS(v.tc)}, and the unchanged etch time of ${secS(v.t)} has become ${pctS(v.over)} over-etch with a line top of ${v.gone ? 'nothing' : umS(v.top)}. Near 25 °C one degree changes the rate by 7 %, so the bath temperature has to be held and noted.` },
      { name: 'Uneven film', caption: 'Clear at the thinnest place, metal left at the thickest', from: { T: 25, u: 10, t: 0 }, set: { T: 25, u: 10, t: 150 }, duration: 3,
        ask: { q: 'The film is 500 nm ± 10 % thick across the wafer. You stop the etch when the thinnest place has just cleared. What do you find at the thickest place?',
          options: ['It is clear as well: the etch rate is the same everywhere', 'A thin metal film still joins neighbouring lines', 'The line there is already etched away'], correct: 1 },
        text: v => `After ${secS(v.t)} the etch has removed ${nmS(v.r)} everywhere. That clears the ${nmS(v.thin.h)} film at the thinnest place, but ${nmS(v.thick.rem)} of the ${nmS(v.thick.h)} film remain at the thickest: every line there is connected to its neighbours. The shaded red band in the lower plot on the right (on a phone, swipe the figure) marks the time during which the film clears, place by place.` },
      { name: 'Over-etch', caption: v => `${v.over >= 0 ? pctS(v.over) + ' over-etch' : 'not cleared'}: top of the line ${v.gone ? 'gone' : umS(v.top)}`, set: { T: 25, u: 10, t: 150 }, duration: 1,
        task: 'Lengthen the <b>Etch time</b> until the thickest place is clear too. Keep the over-etch at 20 % or less; it is written under the two cross-sections.',
        goal: v => v.clearAll && v.over <= 0.2 + 1e-9, solution: { t: 190 },
        text: v => `With ${secS(v.t)} the etch runs ${pctS(v.over)} past the clearing time of the nominal film and the whole wafer is clear. The price is line width: the top is now ${umS(v.top)} everywhere, and the foot is ${umS(v.thin.foot)} at the thinnest place against ${umS(v.thick.foot)} at the thickest. The over-etch has to cover the variation of the film and of the rate, and each per cent of it is taken from the line.` },
      { name: 'Narrow lines', caption: 'Line width against film thickness: 2r must stay well below W', from: { T: 25, u: 10, h: 500, t: 190, W: 5 }, set: { W: 1 }, duration: 2.5,
        ask: { q: 'The same film and the same etch, but the resist line is only 1 µm wide. What is left under it?',
          options: ['A line about 0.9 µm wide', 'A line about half as wide as the resist', 'No usable line: the undercuts from both sides meet under the resist'], correct: 2 },
        text: v => `The etch has gone r = ${nmS(v.r)} under each edge, and 2r = ${nmS(2 * v.r)} is more than the ${umS(v.Wn)} of the resist. Only a ridge of metal is left under the middle, and the resist line has no contact any more; narrow resist structures then lift off (MicroChemicals). The undercut depends on the film thickness and the over-etch, not on the line width, so it takes the same ${nmS(2 * v.r)} from a 5 µm line and from a 1 µm line.` },
      { name: 'A thinner film', caption: v => `h = ${nmS(v.h)}: top of the line ${v.gone ? 'gone' : umS(v.top)}`, set: { T: 25, u: 10, h: 500, t: 190, W: 1 }, duration: 1,
        task: 'Keep the 1 µm resist line. Change the <b>Film thickness</b> and the <b>Etch time</b> so that the whole wafer is clear and the line is still at least 0.5 µm wide at its top.',
        goal: v => v.clearAll && v.top >= 500, solution: { h: 200, t: 75 },
        text: v => `A ${nmS(v.h)} film is clear everywhere after r = ${nmS(v.r)}, which leaves ${umS(v.top)} at the top of the line. For a wet-etched line the film has to be several times thinner than the line is wide; wider lines are drawn wider on the mask by the expected undercut, as in the cleanroom run, where a 5 µm resist line gives a 4 µm aluminium line. Finer lines need an anisotropic plasma etch (lesson 6.2).` },
      { name: 'Your turn', caption: 'Other metals, other rates', set: { W: 5 }, duration: 1,
        text: 'Switch to <b>Explore</b> and compare the five metals: chromium in CR-7 at 170 nm/min, copper in ammonium persulfate at 2500 nm/min, where a 500 nm film is gone in 12 s. Then find the etch time for 300 nm of aluminium at 40 °C with 15 % over-etch. A real bath is less even than this model: hydrogen bubbles stick to the aluminium and block the etchant, and short dips in water during the etch remove them for a while (MicroChemicals).' },
    ],
  });

  // ------------------------------------------------------------ "Run etch" / "Reset" buttons on the stage
  if (widget && widget.stage && typeof document !== 'undefined') widget.stageBar([
    { icon: '▶', label: 'Run etch', title: 'Etch from the start until the thickest place is clear, plus 10 %', onClick: () => {
      if (widget.mode === 'tour') widget.setMode('explore');
      const v = widget.values;
      widget.set({ t: 0 });
      widget.animate({ t: Math.min(600, Math.ceil(1.1 * v.thick.tc)) }, 7, 'linear');
    } },
    { icon: '↺', label: 'Reset', title: 'Back to the start of the etch', onClick: () => { if (widget.mode === 'tour') widget.setMode('explore'); widget.set({ t: 0 }); } },
  ], { right: true });
}());
