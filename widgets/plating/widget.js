/* Electroplating through a resist mould: Faraday's law, current efficiency, filling of the mould, overgrowth over the
   resist, an isolated feature that receives more current. Topic: thin-film deposition. */
(function () {
  const { C, M, fmt, MAT } = MFW;
  const PL = MFW_PLATE;
  const umS = x => `${fmt.num(x, x < 9.995 ? 2 : 1)} µm`;
  const minS = t => `${fmt.num(t, t < 99.95 ? 1 : 0)} min`;
  const jS = j => `${fmt.num(j, Math.abs(j - Math.round(j)) < 1e-9 ? 0 : 1)} mA/cm²`;
  const rateS = r => `${fmt.sig(r, 3)} µm/min`;
  const pctS = x => `${fmt.num(100 * x, 0)} %`;
  const LINE = { cu: 'orange', ni: 'blue', au: 'yellow' };                       // palette roles of the three rate lines
  const siteS = s => (s.H <= 0 ? 'nothing plated yet' : s.over ? `over the resist: cap ${umS(s.capW)} wide` : `${umS(s.height)} in the mould`);

  const widget = MFW.widget('#app', {
    title: 'Electroplating through a resist mould',
    alt: v => `Electroplating of ${v.S.name} from a ${v.S.bath} through an opening ${umS(v.w)} wide in ${umS(v.hr)} of resist on a seed layer. Current density ${jS(v.j)}, current efficiency ${pctS(v.eta / 100)}: deposition rate ${rateS(v.R)}. After ${minS(v.t)} the metal is ${umS(v.dense.height)} high in the dense area (${siteS(v.dense)}) and ${umS(v.iso.height)} at an isolated feature that receives ${fmt.num(v.c, 0)} % more current (${siteS(v.iso)}).`,
    source: 'Faraday’s law with the Faraday constant of CODATA 2022 (NIST), standard atomic weights of IUPAC (2024) and bulk densities from NIST’s table of material constants. Current densities: technical data sheets of three wafer-plating baths (NB Technologies, NB Semiplate Cu 100, Ni 100 and Au 100). Squares: rate table of the nickel data sheet, its entries read as minutes. The current efficiency is set by the reader. Shape of the overgrowth: equal growth on the whole free metal surface with the charge through the opening unchanged – an assumption, as is the bulk density of the deposit. The extra current at an isolated feature is a free parameter; one measured example (US patent 6,896,784, Table 3) found 31 % more copper in an isolated area than in a dense one. Both cross-sections are to scale, except the seed layer, which is drawn 0.2 µm thick.',
    freeText: v => `Explore – ${v.S.name} grows at ${rateS(v.R)}; the mould is full after ${minS(v.dense.tFill)} in the dense area${v.c > 0 ? ` and after ${minS(v.iso.tFill)} at the isolated feature` : ''}. Press <b>▶ Run plating</b> on the picture to watch it from the start.`,

    params: {
      metal: { value: 'cu', label: 'Metal and bath', options: { cu: 'Cu from acid copper sulphate (Cu²⁺)', ni: 'Ni from nickel sulphamate (Ni²⁺)', au: 'Au from gold sulphite (Au⁺)' } },
      j: { value: 20, min: 1, max: 80, step: 0.5, label: 'Current density <i>j</i>', format: jS },
      t: { value: 15, min: 0, max: 120, step: 0.5, label: 'Plating time <i>t</i>', format: minS },
      eta: { value: 100, min: 50, max: 100, step: 1, label: 'Current efficiency <i>η</i>', format: x => `${fmt.num(x, 0)} %` },
      hr: { value: 10, min: 1, max: 30, step: 0.5, label: 'Resist thickness <i>h</i><sub>r</sub>', format: umS, group: 'Mould' },
      w: { value: 10, min: 2, max: 30, step: 1, label: 'Width of the opening <i>w</i>', format: umS, group: 'Mould' },
      c: { value: 30, min: 0, max: 40, step: 1, label: 'Extra current at an isolated feature <i>c</i> (free parameter)', format: x => `+ ${fmt.num(x, 0)} %`, group: 'Mould' },
    },

    derived: v => PL.state({ metal: v.metal, j: v.j, t: v.t, eta: v.eta / 100, hr: v.hr, w: v.w, c: v.c / 100 }),

    draw(p, v, w) {
      const S = v.S, mat = MAT[S.mat];
      // ======================================================== two cross-sections, same scale (to scale, x = y)
      const X0 = -6.9, X1 = -0.5, XC = (X0 + X1) / 2;
      const PH = 2.85, SUB = 0.3;                                             // height of a panel, substrate strip in it
      const rMax = v.iso.r, top = Math.max(v.hr, v.iso.height);
      const half = v.w / 2 + Math.max(rMax + 0.3 * v.w, 0.8 * v.w, 2);        // µm shown left and right of the centre
      const k = w.smooth('k', Math.min((X1 - X0) / (2 * half), (PH - SUB - 0.2) / (top + PL.SEED)), { log: true });   // scene units per µm
      const X = x => XC + x * k;
      const panel = (site, yTitle, name) => {
        const yT = yTitle - 0.47, yB = yT - PH, ys = yB + SUB, y0 = ys + PL.SEED * k;      // y0: top of the seed layer
        p.text(`${name}: ${jS(site.j)}`, X0, yTitle, { size: 0.19, color: C.muted });
        const [msg, colr] = site.H <= 0 ? ['not plated yet', C.muted]
          : site.over ? [`over the resist by ${umS(site.r)} – cap ${umS(site.capW)} wide`, C.red]
          : [`${umS(site.height)} of ${S.sym}, ${umS(v.hr - site.height)} below the resist top`, C.green];
        p.text(msg, X0, yTitle - 0.26, { size: 0.19, color: colr, bold: true });
        p.clip(X0, yB, X1, yT, () => {
          p.box(X0, ys, X1, yT, { fill: C.teal, fillAlpha: 0.1, stroke: null, noOcc: true });               // electrolyte
          p.material('si', X0, yB, X1, ys, { stroke: null });
          p.box(X0, ys, X1, Math.max(y0, ys + 0.035), { fill: MAT.chrome.fill, stroke: null, noOcc: true });    // seed layer
          const yR = y0 + v.hr * k;
          p.material('resist', X0 - 1, y0, X(-v.w / 2), yR, { width: 1.2, noOcc: true });
          p.material('resist', X(v.w / 2), y0, X1 + 1, yR, { width: 1.2, noOcc: true });
          if (site.H > 0) {
            let pts;
            if (!site.over) pts = [[X(-v.w / 2), y0], [X(-v.w / 2), y0 + site.H * k], [X(v.w / 2), y0 + site.H * k], [X(v.w / 2), y0]];
            else {
              const r = site.r, arc = M.linspace(0, Math.PI / 2, 24);
              pts = [[X(-v.w / 2), y0], [X(-v.w / 2), yR],
                ...arc.map(a => [X(-v.w / 2 - r * Math.cos(a)), yR + r * Math.sin(a) * k]),
                ...arc.map(a => [X(v.w / 2 + r * Math.sin(a)), yR + r * Math.cos(a) * k]),
                [X(v.w / 2), yR], [X(v.w / 2), y0]];
            }
            p.polygon(pts, { fill: mat.fill, stroke: mat.stroke, width: 1.5, noOcc: true });
          }
        });
      };
      panel(v.dense, 3.72, 'dense area');
      panel(v.iso, 0.14, v.c > 0 ? `isolated feature, +${fmt.num(v.c, 0)} % current` : 'isolated feature, no extra current');
      // colour chips and scale bar under the two panels
      let cx = X0;
      [['resist', MAT.resist.fill, MAT.resist.stroke, 1], [S.sym, mat.fill, mat.stroke, 1], ['seed layer', MAT.chrome.fill, MAT.chrome.stroke, 1], ['Si', MAT.si.fill, MAT.si.stroke, 1], ['bath', C.teal, C.teal, 0.18]].forEach(([lab, fill, stroke, fa]) => {
        p.box(cx, -3.56, cx + 0.22, -3.4, { fill, fillAlpha: fa, stroke, width: 1, noOcc: true });
        p.text(lab, cx + 0.3, -3.48, { size: 0.18, color: C.text });
        cx += 0.3 + p.measure(lab, 0.18) + 0.26;
      });
      const sb = w.nice('sb', [1, 2, 5, 10, 20, 50], 0.6 / k);
      p.line(X1 - 0.05 - sb * k, -3.8, X1 - 0.05, -3.8, { color: C.white, width: 3 });
      p.text(`${sb} µm`, X1 - 0.17 - sb * k, -3.8, { size: 0.18, align: 'right', color: C.text });
      p.text('to scale; seed layer drawn 0.2 µm', X0, -3.8, { size: 0.18, color: C.muted });

      // ======================================================== deposition rate against current density
      const a1 = p.axes({ x: 1.0, y: 1.0, w: 5.7, h: 1.45, xr: [1, 100], yr: [0.02, 5], xlog: true, ylog: true, grid: true, size: 0.19,
        xticks: [1, 2, 5, 10, 20, 50, 100], yticks: [0.03, 0.1, 0.3, 1, 3], xfmt: x => fmt.num(x, 0), yfmt: y => String(y),
        xlabel: 'current density (mA/cm²)', ylabel: 'rate (µm/min)', ylabelOffset: 0.78 }).draw();
      p.clip(a1.x, a1.y, a1.x + a1.w, a1.y + a1.h, () => {
        Object.keys(PL.METALS).sort((a, b) => (a === v.metal) - (b === v.metal)).forEach(m => {
          const Q = PL.METALS[m], colr = C[LINE[m]], f = jj => PL.rate(m, jj);
          p.alpha(m === v.metal ? 1 : 0.45, () => {
            const dash = [0.07, 0.07];
            a1.plot(f, { from: 1, to: Q.jMin, color: colr, width: 2, dash, samples: 12 });
            a1.plot(f, { from: Q.jMax, to: 100, color: colr, width: 2, dash, samples: 12 });
            a1.plot(f, { from: Q.jMin, to: Q.jMax, color: colr, width: 4, samples: 12 });
            if (m === 'ni') PL.NI_TABLE.rows.forEach(([asd, min]) => { const x = a1.X(10 * asd), y = a1.Y(PL.NI_TABLE.um / min); p.box(x - 0.055, y - 0.055, x + 0.055, y + 0.055, { fill: C.bg, stroke: colr, width: 1.8, noOcc: true }); });
            p.circle(a1.X(Q.jOpt), a1.Y(f(Q.jOpt)), 0.075, { fill: colr, stroke: C.bg, width: 1.5 });
          });
        });
      });
      // each line carries the symbol of its metal at the optimum (Cu and Ni almost coincide, and colour alone is no cue):
      // the points and the ring of the chosen state are reserved first, the chosen metal is placed first
      const ring = a1.inRange(v.j, v.R);
      Object.keys(PL.METALS).forEach(m => { const Q = PL.METALS[m], x = a1.X(Q.jOpt), y = a1.Y(PL.rate(m, Q.jOpt)); p.reserve(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 'dot'); });
      if (ring) p.reserve(a1.X(v.j) - 0.14, a1.Y(v.R) - 0.14, a1.X(v.j) + 0.14, a1.Y(v.R) + 0.14, 'dot');
      Object.keys(PL.METALS).sort((a, b) => (b === v.metal) - (a === v.metal)).forEach(m => {
        const Q = PL.METALS[m], y = PL.rate(m, Q.jOpt);
        a1.labelCurve(Q.sym, () => y, { from: Q.jOpt, to: Q.jOpt, at: [0], gap: 0.2, below: m === 'ni', extra: a1.around(Q.jOpt, y, 0.3), color: C.text, size: 0.18, bold: true, key: `sym-${m}` });
      });
      if (ring) p.circle(a1.X(v.j), a1.Y(v.R), 0.12, { fill: null, stroke: C.text, width: 2.5 });
      p.text(`${S.sym}, ${jS(v.j)}, η = ${fmt.num(v.eta, 0)} %: ${rateS(v.R)}`, a1.x, a1.y + a1.h + 0.75, { size: 0.19, color: C.text, bold: true });
      // the chosen state and the key, in three rows above the plot (left of the buttons in the top right corner)
      const ky1 = a1.y + a1.h + 0.48, ky2 = a1.y + a1.h + 0.21;
      let kx = a1.x;
      [['Cu', 'cu'], ['Ni', 'ni'], ['Au', 'au']].forEach(([lab, m]) => {
        p.line(kx, ky1, kx + 0.35, ky1, { color: C[LINE[m]], width: 4, noOcc: true });
        p.text(lab, kx + 0.43, ky1, { size: 0.17, color: C.text });
        kx += 0.43 + p.measure(lab, 0.17) + 0.25;
      });
      p.text('Faraday’s law at η = 100 %', kx + 0.05, ky1, { size: 0.17, color: C.muted });
      kx = a1.x;
      p.line(kx, ky2, kx + 0.35, ky2, { color: C.text, width: 4, noOcc: true }); p.text('data-sheet range', kx + 0.43, ky2, { size: 0.17, color: C.text }); kx += 0.43 + p.measure('data-sheet range', 0.17) + 0.3;
      p.circle(kx + 0.06, ky2, 0.075, { fill: C.text, stroke: C.bg, width: 1.5 }); p.text('optimum', kx + 0.2, ky2, { size: 0.17, color: C.text }); kx += 0.2 + p.measure('optimum', 0.17) + 0.3;
      p.box(kx, ky2 - 0.055, kx + 0.11, ky2 + 0.055, { fill: C.bg, stroke: C[LINE.ni], width: 1.8, noOcc: true }); p.text('Ni rate table', kx + 0.2, ky2, { size: 0.17, color: C.text });

      // ======================================================== height of the metal against time
      const tMax = w.smooth('tmax', w.nice('tmax', null, Math.max(1.5 * v.dense.tFill, v.t * 1.05, 2)), { log: true });
      const hEnd = PL.heightAt(v.iso.R, tMax, v.hr, v.w);
      const hMax = w.smooth('hmax', w.nice('hmax', null, Math.max(1.25 * v.hr, 1.05 * hEnd)), { log: true });
      const a2 = p.axes({ x: 1.0, y: -2.95, w: 5.7, h: 2.1, xr: [0, tMax], yr: [0, hMax], grid: true, size: 0.19, nticks: 5,
        xlabel: 'plating time (min)', ylabel: 'metal height (µm)', ylabelOffset: 0.78 }).draw();
      p.clip(a2.x, a2.y, a2.x + a2.w, a2.y + a2.h, () => {
        p.box(a2.x, a2.Y(v.hr), a2.x + a2.w, a2.y + a2.h, { fill: C.red, fillAlpha: 0.12, stroke: null, noOcc: true });
        a2.hline(v.hr, { color: MAT.resist.stroke, width: 2, dash: [0.05, 0.07] });
        a2.plot(tt => PL.heightAt(v.dense.R, tt, v.hr, v.w), { color: mat.stroke, width: 3.5, samples: 400 });
        if (v.c > 0) a2.plot(tt => PL.heightAt(v.iso.R, tt, v.hr, v.w), { color: C.muted, width: 2.5, dash: [0.12, 0.08], samples: 400 });
      });
      a2.vline(v.t, { color: C.text, width: 1.5 });
      if (v.t <= tMax && v.dense.height <= hMax) a2.dot(v.t, v.dense.height, { color: mat.stroke });
      const ky3 = a2.y + a2.h + 0.46, ky4 = a2.y + a2.h + 0.2;
      p.text('shaded: above the resist, where the metal also spreads sideways', a2.x, ky3, { size: 0.17, color: C.red });
      let lx = a2.x;
      [['dense area', mat.stroke, null, 3.5], ['isolated feature', C.muted, [0.08, 0.06], 2.5], ['resist top', MAT.resist.stroke, [0.05, 0.07], 2]].forEach(([lab, colr, dash, wd]) => {
        p.line(lx, ky4, lx + 0.35, ky4, { color: colr, width: wd, dash, noOcc: true });
        p.text(lab, lx + 0.43, ky4, { size: 0.17, color: C.text });
        lx += 0.43 + p.measure(lab, 0.17) + 0.28;
      });
    },

    readout: v => MFW.chars([
      ['deposition rate', 'R', rateS(v.R), undefined, { note: `${v.S.sym} from ${v.S.ion}, ${rateS(600 * v.K)} per mA/cm² at 100 %`, f: 'η·M·j / (z·F·ρ)' }],
      ['charge per area', 'q', `${fmt.sig(v.q, 3)} C/cm²`, undefined, { f: 'j·t' }],
      ['thickness on an open surface', 'h', umS(v.dense.H), undefined, { hl: true, f: 'R·t' }],
      ['time to fill the mould', 't<sub>fill</sub>', minS(v.dense.tFill), undefined, { f: 'h<sub>r</sub>/R', note: v.c > 0 ? `isolated feature: ${minS(v.iso.tFill)}` : '' }],
      ['metal height, dense area', '', umS(v.dense.height), undefined, { note: siteS(v.dense) }],
      ['metal height, isolated feature', '', umS(v.iso.height), undefined, { note: siteS(v.iso) }],
      ['overgrowth per side, dense … isolated', 'r', v.iso.over ? `${fmt.num(v.dense.r, 2)} … ${fmt.num(v.iso.r, 2)} µm` : '–'],
      ['data sheet of this bath', '', `${fmt.sig(v.S.jMin, 2)}–${fmt.sig(v.S.jMax, 2)} mA/cm²`, undefined, { note: `optimum ${v.S.jOpt} mA/cm² at ${v.S.T} °C` }],
      ['current efficiency in the data sheet', '', v.metal === 'ni' ? '92–95 %' : v.metal === 'au' ? 'about 100 %' : 'not given', undefined,
        { note: v.metal === 'ni' ? 'from its rate table' : v.metal === 'au' ? 'from its replenishment rule' : '' }],
      !v.inRange && { warn: `${jS(v.j)} is outside the range the data sheet gives for this bath (${fmt.sig(v.S.jMin, 2)}–${fmt.sig(v.S.jMax, 2)} mA/cm²).` },
      v.iso.over && { warn: v.dense.over ? 'The metal has grown over the resist at both places.' : 'The metal has grown over the resist at the isolated feature.' }]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'A mould on a seed layer', caption: 'Metal grows only where the bath touches the seed layer', set: { metal: 'cu', j: 20, t: 10, eta: 100, hr: 10, w: 10, c: 0 }, duration: 0.5,
        text: v => `The wafer carries a thin conducting seed layer and, on it, a resist with openings. In the bath the seed layer is the cathode: copper ions take two electrons each and become metal, Cu²⁺ + 2e⁻ → Cu. The resist insulates, so the metal grows only in the openings and takes their shape. At ${jS(v.j)} the copper grows ${rateS(v.R)}; after ${minS(v.t)} it is ${umS(v.dense.height)} high in a ${umS(v.hr)} mould. The two plots on the right (on a phone, swipe the figure) show the rate for three baths and, below it, the height against time.` },
      { name: 'Charge decides', caption: v => `${fmt.sig(v.q, 3)} C/cm² give ${umS(v.dense.H)} of copper`, from: { metal: 'cu', j: 20, t: 10, eta: 100, hr: 10, c: 0 }, set: { j: 40 }, duration: 2,
        ask: { q: 'The current density is raised from 20 to 40 mA/cm². The plating time stays 10 min. How thick is the copper now?',
          options: ['The same 4.4 µm: the time sets the thickness', 'Twice as thick, 8.8 µm', 'Four times as thick, 17.6 µm'], correct: 1 },
        text: v => `Every two electrons deposit one copper atom, so the thickness follows the charge per area, q = j·t. Twice the current density in the same time is twice the charge, ${fmt.sig(v.q, 3)} C/cm², and twice the copper: ${umS(v.dense.H)}. This is Faraday's law, h = M·j·t / (z·F·ρ). The data sheets count the use of a bath in ampere-hours or ampere-minutes for the same reason.` },
      { name: 'Plate to thickness', caption: v => `${jS(v.j)} for ${minS(v.t)}: ${umS(v.dense.H)}`, set: { metal: 'cu', j: 20, t: 3, eta: 100, hr: 10, w: 10, c: 0 }, duration: 1,
        task: 'Plate 5 µm of copper, to within 0.1 µm. Stay inside the current densities the data sheet allows for this bath, 10 to 40 mA/cm² (the bold part of the line in the upper plot on the right).',
        goal: v => v.metal === 'cu' && v.inRange && v.dense.H >= 4.9 && v.dense.H <= 5.1, solution: { j: 20, t: 11.5 },
        text: v => `At ${jS(v.j)} copper grows ${rateS(v.R)}, so ${umS(v.dense.H)} take ${minS(v.t)}. The data sheet of this bath gives 20 mA/cm² as the optimum and 10 to 40 mA/cm² as the working range. Faraday's law holds at any current density; the range is about the quality of the deposit. Slow growth gives the smoother layer (MicroChemicals), and the nickel data sheet warns of burning at high current density.` },
      { name: 'Nickel and hydrogen', caption: v => `Nickel: ${umS(v.dense.H)} where copper gave 5.07 µm`, from: { metal: 'cu', j: 20, t: 11.5, eta: 100, hr: 10, c: 0 }, set: { metal: 'ni', eta: 94 }, duration: 2,
        ask: { q: 'The bath is changed to nickel. Current density and time stay the same, and a nickel ion also takes two electrons. The rate table of the data sheet of this bath, read as minutes, means that about 6 % of the current makes hydrogen. How does the nickel thickness compare with the 5.07 µm of copper?',
          options: ['The same: the same charge and the same z', 'About 6 % thinner, from the hydrogen alone', 'About 13 % thinner: hydrogen, and a mole of nickel takes less room'], correct: 2 },
        text: v => `The same charge deposits the same number of atoms of copper and of nickel, but a mole of nickel fills 6.59 cm³ against 7.09 cm³ for copper: 7 % less thickness. The second loss is the current efficiency η. Nickel is less noble than hydrogen (standard potential −0.24 V against 0 V; copper +0.345 V; both from the table of the MicroChemicals note, and tabulated values differ slightly between compilations), so some of the current reduces H⁺ to H₂ gas. With η = ${fmt.num(v.eta, 0)} % the layer is ${umS(v.dense.H)}. The squares are the rate table of the nickel data sheet; they lie at 92 to 95 % of the line for η = 100 %.` },
      { name: 'Gold', caption: v => `Gold at ${jS(v.j)}: ${rateS(v.R)}`, set: { metal: 'au', j: 1.5, t: 5, eta: 100, hr: 5, w: 10, c: 0 }, duration: 1,
        task: 'Gold is plated here from a sulphite bath, where the ion is Au⁺. Plate 2 µm of gold, to within 0.1 µm, at the optimum of the data sheet, 1.5 mA/cm².',
        goal: v => v.metal === 'au' && v.j === 1.5 && v.dense.H >= 1.9 && v.dense.H <= 2.1, solution: { j: 1.5, t: 21 },
        text: v => `Gold needs one electron per atom and its atoms are large, so each mA/cm² gives ${rateS(600 * v.K)}, almost three times as much as for copper. The bath, however, works at 1 to 6 mA/cm² only: at ${jS(v.j)} the rate is ${rateS(v.R)} and ${umS(v.dense.H)} take ${minS(v.t)}. The data sheet's rule for topping up the gold, 7.5 g after 60 A·min, is the Faraday value for Au⁺ within 2 %: almost all of the current deposits gold.` },
      { name: 'Over the resist', caption: v => `Cap ${umS(v.dense.capW)} wide over a ${umS(v.w)} opening`, from: { metal: 'cu', j: 20, t: 11, eta: 100, hr: 5, w: 10, c: 0 }, set: { t: 23 }, duration: 3,
        ask: { q: 'After 11 min the copper has almost filled the 5 µm mould. The plating runs on to 23 min. What does the copper look like?',
          options: ['It stopped at the resist top', 'A column 10 µm high with straight walls, as wide as the opening', 'It has spread over the resist: wider than the opening and less than 10 µm high'], correct: 2 },
        text: v => `Above the resist nothing holds the metal back sideways. It grows from its whole free surface, so the cap is rounded and reaches ${umS(v.dense.r)} over the resist on each side: ${umS(v.dense.capW)} wide over a ${umS(v.w)} opening. The charge is the same as for a ${umS(v.dense.H)} column, but it is spread over a growing surface, so the height is only ${umS(v.dense.height)} and the curve in the lower plot on the right bends. Caps of neighbouring lines can grow together. For a line with the shape of the opening the resist must be thicker than the metal.` },
      { name: 'An isolated feature', caption: v => `Dense area ${umS(v.dense.height)}, isolated feature ${umS(v.iso.height)}`, set: { metal: 'cu', j: 20, t: 11, eta: 100, hr: 5, w: 10, c: 30 }, duration: 1,
        task: 'The current is not spread evenly: here an isolated feature receives 30 % more current than the dense area. Choose the <b>Resist thickness</b> and the <b>Plating time</b> so that the dense area gets at least 5 µm and the metal stays inside the mould at both places.',
        goal: v => v.dense.H >= 5 && !v.iso.over && !v.dense.over, solution: { hr: 7, t: 11.5 },
        text: v => `With ${minS(v.t)} the dense area has ${umS(v.dense.height)} and the isolated feature ${umS(v.iso.height)}, still below the top of the ${umS(v.hr)} resist. The rectifier fixes the total current, not how it spreads over the wafer, and the current density varies with the shape of the electrode (MicroChemicals). On one patterned substrate the copper was measured 31 % thicker in an isolated area than in a dense one (5.06 against 6.63 µm). The 30 % here is a free parameter. The mould is made thick enough for the fastest place, and the thinnest place sets the time.` },
      { name: 'Your turn', caption: 'Choose the bath, the charge and the mould', duration: 1,
        text: 'Switch to <b>Explore</b>: plate 12 µm of nickel at 20 mA/cm² with 94 % efficiency and find a resist thickness that keeps an isolated feature with 30 % more current inside the mould. Then narrow the opening and watch how much faster the cap rises once the metal has left a narrow mould.' },
    ],
  });

  // ------------------------------------------------------------ "Run plating" / "Reset" buttons on the stage
  if (widget && widget.stage && typeof document !== 'undefined') widget.stageBar([
    { icon: '▶', label: 'Run plating', title: 'Plate from the start until the dense area has filled the mould, plus 30 %', onClick: () => {
      if (widget.mode === 'tour') widget.setMode('explore');
      const v = widget.values;
      widget.set({ t: 0 });
      widget.animate({ t: Math.min(120, Math.ceil(1.3 * v.dense.tFill)) }, 7, 'linear');
    } },
    { icon: '↺', label: 'Reset', title: 'Back to the start of the plating', onClick: () => { if (widget.mode === 'tour') widget.setMode('explore'); widget.set({ t: 0 }); } },
  ], { right: true });
}());
