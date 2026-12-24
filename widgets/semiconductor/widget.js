/* Carriers in silicon and the abrupt pn junction: Fermi level, built-in voltage, depletion region, field, capacitance.
   Topic: fundamentals. */
(function () {
  const { C, M, fmt } = MFW;
  const S = MFW_SEMI;
  const conc = c => `${fmt.sci(c, 1)} cm⁻³`;
  const um = x => (x >= 1 ? `${fmt.sig(x, 3)} µm` : `${fmt.sig(x * 1000, 3)} nm`);
  const volt = v => `${fmt.num(v, Math.abs(v) < 10 ? 2 : 1)} V`;
  const NICE = [0.02, 0.03, 0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20];

  MFW.widget('#app', {
    title: 'Carriers and the pn junction',
    alt: v => `Abrupt silicon pn junction, N_A = ${conc(v.NA)}, N_D = ${conc(v.ND)}, ${fmt.num(v.T, 0)} K, applied ${volt(v.V)}: built-in voltage ${volt(v.Vbi)}, ${v.defined ? `depletion width ${um(v.W)}, maximum field ${fmt.sig(v.Emax / 1000, 3)} kV/cm` : 'forward bias at or above the built-in voltage, where the depletion approximation has no solution'}.`,
    source: 'Intrinsic density n_i(T) after Misiakos &amp; Tsamakis (1993); band gap after Alex et al. (1996); ε_r = 11.7 (Dunlap &amp; Watters 1953). Full ionisation, Boltzmann statistics, abrupt junction in the depletion approximation (Sze &amp; Ng 2007, ch. 2). E_i is drawn at mid-gap. Breakdown: two published approximations (Sze &amp; Gibbons 1966 as given by Sze &amp; Ng; Baliga 2008) that differ by about 15 %.',
    freeText: 'Explore – change the doping on both sides, the applied voltage and the temperature. Watch where the depletion region grows and how the bands bend.',

    params: {
      NA: { value: 1e17, min: 1e14, max: 1e19, log: true, label: 'Acceptor doping <i>N</i>_A (p side)', format: conc },
      ND: { value: 1e16, min: 1e14, max: 1e19, log: true, label: 'Donor doping <i>N</i>_D (n side)', format: conc },
      V: { value: 0, min: -20, max: 0.6, step: 0.05, label: 'Applied voltage <i>V</i> (forward +, reverse −)', format: volt },
      T: { value: 300, min: 200, max: 500, step: 5, label: 'Temperature <i>T</i>', unit: 'K', digits: 0 },
    },
    layers: { field: true, levels: false },
    explore: { show: ['levels'] },

    derived: v => {
      const j = S.junction(v.NA, v.ND, v.V, v.T), cp = S.carriers(0, v.NA, v.T), cn = S.carriers(v.ND, 0, v.T);
      // V_bi is computed from the majority densities n_n·p_p; the textbook form with N_A·N_D is printed only where
      // the two agree to the three decimals shown
      const plainVbi = Math.abs(j.Vbi - S.kT(v.T) * Math.log(v.NA * v.ND / (j.ni * j.ni))) < 5e-4;
      // V ≥ V_bi: no depletion approximation. The scales of the figure then follow the junction at zero bias.
      const ref = j.defined ? j : S.junction(v.NA, v.ND, 0, v.T);
      return { ...j, ref, plainVbi, Eg: S.Eg(v.T), kT: S.kT(v.T), pp: cp.p, np: cp.n, nn: cn.n, pn: cn.p, EFp: cp.EFi, EFn: cn.EFi,
        Wtxt: j.W >= 1 ? `${fmt.sig(j.W, 3)}\\ \\mathrm{\\mu m}` : `${fmt.sig(j.W * 1000, 3)}\\ \\mathrm{nm}` };
    },

    tex: [
      // one formula above each half of the figure: a phone shows one half at a time
      { at: [-3.4, 3.42], tex: v => `V_{bi} = \\frac{kT}{q}\\ln\\frac{${v.plainVbi ? 'N_A N_D' : 'n_n\\,p_p'}}{n_i^2} = {{Vbi:3}}\\ \\mathrm{V}`, size: 0.32 },
      { at: [3.55, 3.42], tex: v => `W = \\sqrt{\\frac{2\\varepsilon_s (V_{bi}-V)}{q}\\,\\frac{N_A+N_D}{N_A N_D}}${v.defined ? ' = {{Wtxt}}' : '\\ \\text{: not defined for}\\ V \\ge V_{bi}'}`, size: 0.32 },
    ],

    draw(p, v, w) {
      // ---------------------------------------------------------- band diagram (x to scale, energy to scale)
      const BX0 = -6.1, BX1 = -0.7, BY0 = -2.6, BY1 = 2.35;
      const def = v.defined;                                      // false for V ≥ V_bi: flat bands, no depletion region, no field curve
      const span = w.smooth('span', w.nice('span', NICE, 1.3 * Math.max(v.ref.xp, v.ref.xn)), { log: true });
      const X = x => BX0 + (x + span) / (2 * span) * (BX1 - BX0);
      const Eip = v.EFp < 0 ? -v.EFp : 0;                          // E_i − E_F on the p side (eV, > 0)
      const Vj = def ? v.Vj : 0, xp = def ? v.xp : 0, xn = def ? v.xn : 0;
      const Ecp = Eip + v.Eg / 2, Emin = Ecp - Vj - v.Eg;           // energies relative to the p-side Fermi level
      const ey = w.smooth('ey', (BY1 - BY0) / (Vj + v.Eg), { log: true });
      const Y = E => BY0 + (E - Emin) * ey;
      // band bending δ(x): 0 deep in the p side, V_bi − V deep in the n side, parabolic in each depletion part
      const Vp = def ? Vj * xp / v.W : 0, Vn = Vj - Vp;
      const bend = x => (!def || x <= -xp ? 0 : x <= 0 ? Vp * ((x + xp) / xp) ** 2 : x < xn ? Vp + Vn * (1 - ((xn - x) / xn) ** 2) : Vj);
      const xs = M.linspace(-span, span, 241);
      // quasi-Fermi level of the n side above that of the p side: qV, and with flat bands (V ≥ V_bi) what the doping fixes, qV_bi
      const EFn = def ? v.V : v.Vbi;
      if (def) p.box(X(-xp), BY0 - 0.05, X(xn), BY1 + 0.05, { fill: C.grid, fillAlpha: 0.6, stroke: null, noOcc: true });
      p.clip(BX0, BY0 - 0.1, BX1, BY1 + 0.1, () => {
        p.path(xs.map(x => [X(x), Y(Ecp - bend(x))]), { color: C.blue, width: 3 });
        p.path(xs.map(x => [X(x), Y(Ecp - v.Eg - bend(x))]), { color: C.red, width: 3 });
        p.layer('levels', () => p.path(xs.map(x => [X(x), Y(Ecp - v.Eg / 2 - bend(x))]), { color: C.muted, width: 1.5, dash: [0.06, 0.06] }));
        // Fermi level(s): one flat line in equilibrium; quasi-Fermi levels split by qV under bias (schematic in the depletion region)
        p.line(X(-span), Y(0), X(xn), Y(0), { color: C.yellow, width: 2.5, dash: Math.abs(v.V) > 1e-3 ? [0.1, 0.06] : null });
        p.line(X(-xp), Y(EFn), X(span), Y(EFn), { color: C.yellow, width: 2.5, dash: Math.abs(v.V) > 1e-3 ? [0.1, 0.06] : null });
      });
      // level names at the left edge, spread apart when the levels lie close together (short leader lines)
      const labs = [{ t: 'E_c', y: Y(Ecp), c: C.blue }, { t: Math.abs(v.V) > 1e-3 ? 'E_{Fp}' : 'E_F', y: Y(0), c: C.yellow },
        { t: 'E_v', y: Y(Ecp - v.Eg), c: C.red }];
      if (p.vis('levels') > 0.01) labs.push({ t: 'E_i', y: Y(Ecp - v.Eg / 2), c: C.muted, a: p.vis('levels') });
      labs.sort((a, b) => b.y - a.y);
      const gap = 0.26, ys = labs.map(l => l.y);
      for (let i = 1; i < ys.length; i++) ys[i] = Math.min(ys[i], ys[i - 1] - gap);
      const shift = labs.reduce((s2, l, i) => s2 + l.y - ys[i], 0) / labs.length;
      labs.forEach((l, i) => {
        const y = ys[i] + shift;
        p.alpha(l.a === undefined ? 1 : l.a, () => {
          if (Math.abs(y - l.y) > 0.03) p.line(BX0 - 0.3, y, BX0 - 0.02, l.y, { color: l.c, width: 1.2, noOcc: true });
          p.text(l.t, BX0 - 0.34, y, { size: 0.21, align: 'right', color: l.c });
        });
      });
      p.text(Math.abs(v.V) > 1e-3 ? 'E_{Fn}' : 'E_F', BX1 + 0.08, Y(EFn), { size: 0.21, color: C.yellow });
      p.text(`p side, N_A = ${fmt.sci(v.NA, 1)}`, BX0, BY1 + 0.32, { size: 0.19, color: C.red, bold: true });
      p.text(`n side, N_D = ${fmt.sci(v.ND, 1)}`, BX1, BY1 + 0.32, { size: 0.19, align: 'right', color: C.blue, bold: true });
      // band offset q(V_bi − V) at the right edge
      const yTop = Y(Ecp), yBot = Y(Ecp - Vj);
      if (yTop - yBot > 0.35) {
      p.line(X(0.25 * span), yTop, BX1, yTop, { color: C.greyB, width: 1.2, dash: [0.05, 0.05] });
      p.dim(BX1 - 0.25, yTop, BX1 - 0.25, yBot, '');
      p.place(`q(V_{bi} − V) = ${fmt.num(v.Vj, 2)} eV`, [0.5, 0.3, 0.7, 0.15, 0.85, 0.4, 0.6, 0.22].map(f => [BX1 - 0.37, yBot + f * (yTop - yBot), 'right']).concat([[BX1 - 0.37, yBot - 0.3, 'right']], [0.3, 0.55, 0.8, 1.05, 1.3].filter(d => yTop - d > yBot + 0.15).map(d => [BX1 - 0.37, yTop - d, 'right'])),   // then under the n-side band edge (small step) and fixed steps below the top
        { size: 0.19, color: C.greyA, bg: false, key: 'vbi' });
      }
      // depletion width
      if (def) {
        p.dim(X(-xp), BY0 - 0.3, X(xn), BY0 - 0.3, '');
        p.place(`W = ${um(v.W)}`, [[(X(-xp) + X(xn)) / 2, BY0 - 0.55, 'center'], [X(xn) + 0.1, BY0 - 0.3, 'left'], [X(-xp) - 0.1, BY0 - 0.3, 'right']], { size: 0.2, color: C.text, key: 'wdim' });
      } else {
        p.text('V ≥ V_{bi}: the depletion approximation has no solution.', (BX0 + BX1) / 2, BY0 - 0.28, { size: 0.18, color: C.text, align: 'center' });
        p.text('Bands drawn flat, no depletion region.', (BX0 + BX1) / 2, BY0 - 0.54, { size: 0.18, color: C.text, align: 'center' });
      }
      p.text(`x: ±${um(span)}, to scale`, BX0, BY0 - 0.82, { size: 0.17, color: C.muted });
      // the capacitance of the depletion region, next to the width it follows from (a phone shows this half alone)
      if (def) p.text(`C_j = ε_s/W = ${fmt.sig(v.Cj * 1e9, 3)} nF/cm²`, BX0, BY0 - 1.1, { size: 0.19, color: C.text });
      const eb = 1 / w.nice('eb', [0.1, 0.2, 0.5, 1, 2, 5, 10], ey / 0.7);                                    // energy scale bar
      p.line(BX1 - 0.05, BY0 - 0.92, BX1 - 0.05, BY0 - 0.92 + eb * ey, { color: C.text, width: 3 });
      p.text(`${fmt.num(eb, eb < 1 ? 1 : 0)} eV`, BX1 - 0.15, BY0 - 0.92 + eb * ey / 2, { size: 0.17, align: 'right', color: C.text });

      // ---------------------------------------------------------- electric field in the depletion region
      const fmax = w.smooth('fmax', w.nice('fmax', [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], v.ref.Emax / 1000 * 1.15), { log: true });
      const ax = p.axes({ x: 1.0, y: 0.55, w: 5.6, h: 2.15, xr: [-span, span], yr: [0, fmax], grid: true, size: 0.19, nticks: 4,
        xticks: [-span, -span / 2, 0, span / 2, span], xfmt: x => (Math.abs(x) < 1e-12 ? '0' : fmt.sig(x, 2)),
        xlabel: 'position x (µm)', ylabel: '|E| (kV/cm)', ylabelOffset: 0.75 }).draw();
      if (!def) p.layer('field', () => p.text('not defined for V ≥ V_{bi}', ax.x + ax.w / 2, ax.y + ax.h / 2, { color: C.purple, size: 0.19, align: 'center', bg: true }));
      else p.layer('field', () => {
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          ax.curve([-span, -v.xp, 0, v.xn, span], [0, 0, v.Emax / 1000, 0, 0], { color: C.purple, width: 3 });
        });
        ax.place(`E_{max} = ${fmt.sig(v.Emax / 1000, 3)} kV/cm`, ax.around(0, v.Emax / 1000, 0.15).concat(ax.around(0, v.Emax / 1000, 0.45), [[ax.x + ax.w - 0.1, ax.y + ax.h - 0.1, 'right', 'top'], [ax.x + 0.1, ax.y + ax.h - 0.1, 'left', 'top'], [ax.x + 0.1, ax.y + ax.h * 0.5, 'left'], [ax.x + ax.w - 0.1, ax.y + ax.h * 0.5, 'right']]), { color: C.purple, size: 0.19, key: 'emax' });
      });

      // ---------------------------------------------------------- intrinsic density vs temperature
      const bx = p.axes({ x: 1.0, y: -2.75, w: 5.6, h: 2.3, xr: [200, 500], yr: [1e4, 1e20], ylog: true, grid: true, size: 0.19, nticks: 4,
        yticks: [1e4, 1e8, 1e12, 1e16, 1e20], xlabel: 'temperature (K)', ylabel: 'cm⁻³ (log)', ylabelOffset: 0.75 }).draw();
      p.clip(bx.x, bx.y, bx.x + bx.w, bx.y + bx.h, () => {
        bx.hline(v.NA, { color: C.red, dash: [0.08, 0.07] });
        bx.hline(v.ND, { color: C.blue, dash: [0.03, 0.06] });
        bx.plot(T => S.ni(T), { color: C.yellow, width: 3.5 });
      });
      bx.dot(v.T, v.ni, { r: 0.08 });
      bx.legend([{ label: 'n_i(T)', color: C.yellow, width: 3.5 }, { label: 'N_A', color: C.red, dash: [0.08, 0.07] }, { label: 'N_D', color: C.blue, dash: [0.03, 0.06] }],
        { corner: 'br', size: 0.16 });
      bx.place(`n_i = ${fmt.sci(v.ni, 2)}`, bx.around(v.T, v.ni, 0.15).concat(bx.around(v.T, v.ni, 0.4), bx.around(v.T, v.ni, 0.7), [[bx.x + 0.1, bx.y + bx.h * 0.45, 'left'], [bx.x + 0.1, bx.y + bx.h * 0.35, 'left']]), { color: C.yellow, size: 0.18, key: 'ni' });
    },

    readout: v => MFW.chars([
      ['intrinsic carrier density', 'n<sub>i</sub>', conc(v.ni)],
      ['p side: holes', 'p<sub>p</sub>', `${fmt.sci(v.pp, 1)} cm⁻³`],
      ['p side: electrons', 'n<sub>p</sub>', `${fmt.sci(v.np, 1)} cm⁻³`],
      ['n side: electrons', 'n<sub>n</sub>', `${fmt.sci(v.nn, 1)} cm⁻³`],
      ['n side: holes', 'p<sub>n</sub>', `${fmt.sci(v.pn, 1)} cm⁻³`],
      ['Fermi level, p side', 'E<sub>F</sub> − E<sub>i</sub>', `${fmt.num(v.EFp, 3)} eV`],
      ['Fermi level, n side', 'E<sub>F</sub> − E<sub>i</sub>', `${fmt.num(v.EFn, 3)} eV`],
      ['built-in voltage', 'V<sub>bi</sub>', volt(v.Vbi), undefined, { hl: true }],
      ['depletion width', 'W', v.defined ? um(v.W) : '–', undefined, { f: v.defined ? `x<sub>p</sub> + x<sub>n</sub> = ${um(v.xp)} + ${um(v.xn)}` : 'x<sub>p</sub> + x<sub>n</sub>: not defined for V ≥ V<sub>bi</sub>' }],
      ['maximum field', 'E<sub>max</sub>', v.defined ? `${fmt.sig(v.Emax / 1000, 3)} kV/cm` : '–'],
      ['junction capacitance', 'C<sub>j</sub>', v.defined ? `${fmt.sig(v.Cj * 1e9, 3)} nF/cm²` : '–', undefined, { f: 'ε<sub>s</sub>/W' }],
      ['avalanche breakdown, one-sided estimate', 'V<sub>B</sub>', v.VB[1] < 4 * v.Eg ? `below ${fmt.sig(4 * v.Eg, 2)} V: tunnelling (Zener), not avalanche` : `≈ ${fmt.sig(v.VB[0], 2)}–${fmt.sig(v.VB[1], 2)} V`, undefined,
        { f: `from the lighter doping N<sub>B</sub> = ${fmt.sci(Math.min(v.NA, v.ND), 1)} cm⁻³${Math.max(v.NA, v.ND) < 10 * Math.min(v.NA, v.ND) ? '; with similar doping on both sides the junction holds more' : ''}` }],
      Math.max(v.NA, v.ND) > 1.4e18 && { warn: 'Doping above ~10¹⁸ cm⁻³: the Fermi level approaches the band edge; Boltzmann statistics and full ionisation become inaccurate.' },
      v.ni > 0.1 * Math.min(v.NA, v.ND) && { warn: 'n<sub>i</sub> is no longer small against the doping: the lightly doped side is turning intrinsic, the junction fades and the depletion approximation is only a rough guide. V<sub>bi</sub> is computed from the majority densities, (kT/q)·ln(n<sub>n</sub>p<sub>p</sub>/n<sub>i</sub>²).' },
      -v.V > v.VB[0] && v.VB[1] >= 4 * v.Eg && { warn: 'The reverse voltage exceeds the estimated avalanche breakdown voltage: a real junction would break down and conduct.' },
      -v.V > 4 * v.Eg && v.VB[1] < 4 * v.Eg && { warn: 'The reverse voltage exceeds about 4E<sub>g</sub>/q on a junction this heavily doped: it already conducts by tunnelling.' },
      !v.defined && { warn: 'Forward bias at or above V<sub>bi</sub>: the depletion approximation has no solution, so W, E<sub>max</sub> and C<sub>j</sub> are not defined. The junction is in high injection.' },
      v.defined && !v.valid && v.V > 0 && { warn: 'Forward bias within 4kT/q of V<sub>bi</sub>: the depletion approximation no longer holds (high injection).' }]),

    steps: [
      { name: 'Intrinsic silicon', view: 'right', caption: 'n_i ≈ 10¹⁰ cm⁻³ at room temperature – and very temperature-sensitive', set: { NA: 1e17, ND: 1e16, V: 0, T: 300 }, duration: 1,
        text: v => `Pure silicon has only n<sub>i</sub> = ${conc(v.ni)} free electrons (and as many holes) at ${fmt.num(v.T, 0)} K – out of 5×10²² atoms per cm³. The band gap is E<sub>g</sub> = ${fmt.num(v.Eg, 3)} eV. Because carriers are created thermally across the gap, n<sub>i</sub> grows roughly as exp(−E<sub>g</sub>/2kT): look at the lower plot. (Older textbooks quote 1.45×10¹⁰ cm⁻³; measurements since 1990 give 9.65 to 9.7×10⁹ cm⁻³ at 300 K: Altermatt et al. 2003, Misiakos &amp; Tsamakis 1993.)` },
      { name: 'Doping moves the Fermi level', caption: 'E_F − E_i = kT·ln(n/n_i)', show: ['levels'], duration: 1,
        text: v => `Doping overrides the intrinsic carriers by many orders: on the p side ${conc(v.pp)} holes, on the n side ${conc(v.nn)} electrons, and the minority carriers drop to n<sub>i</sub>²/N. The Fermi level moves away from the intrinsic level E<sub>i</sub> by kT·ln(N/n<sub>i</sub>): ${fmt.num(-v.EFp, 2)} eV towards E<sub>v</sub> on the p side, ${fmt.num(v.EFn, 2)} eV towards E<sub>c</sub> on the n side.` },
      { name: 'The built-in voltage', caption: 'In equilibrium E_F is flat – so the bands bend', duration: 1,
        text: v => `Put the two sides together. Electrons diffuse to the p side, holes to the n side, and leave behind fixed ionised dopants: a dipole layer forms until the Fermi level is the same everywhere. The bands bend by qV<sub>bi</sub> = kT·ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²) = ${fmt.num(v.Vbi, 3)} eV – the sum of the two Fermi-level shifts.` },
      { name: 'Depletion region and field', view: 'right', caption: 'Charge ±qN in the depletion region, a triangular field', duration: 1,
        text: v => `Around the junction the mobile carriers are swept out; what remains is the space charge of the dopants. Charge neutrality N<sub>A</sub>x<sub>p</sub> = N<sub>D</sub>x<sub>n</sub> sets the split: x<sub>p</sub> = ${um(v.xp)}, x<sub>n</sub> = ${um(v.xn)}, W = ${um(v.W)}. Poisson's equation gives a triangular field peaking at the junction, E<sub>max</sub> = 2(V<sub>bi</sub> − V)/W = ${fmt.sig(v.Emax / 1000, 3)} kV/cm.` },
      { name: 'One-sided junction', caption: 'The depletion region lies in the lightly doped side', set: { NA: 1e17, ND: 1e16, V: 0, T: 300 }, duration: 1,
        task: 'A shallow diffused or implanted layer in a lightly doped wafer is far more heavily doped than the wafer. Raise the <b>Acceptor doping <i>N</i><sub>A</sub> (p side)</b>, lower the <b>Donor doping <i>N</i><sub>D</sub> (n side)</b>, or both, until at least 99 % of the depletion width lies on the n side.',
        goal: v => v.xn >= 0.99 * v.W, solution: { NA: 1e19, ND: 1e15 },
        text: v => `A p⁺n junction (N<sub>A</sub> ≫ N<sub>D</sub>): with N<sub>A</sub> = ${conc(v.NA)} and N<sub>D</sub> = ${conc(v.ND)} practically the whole depletion region (${um(v.xn)} of ${um(v.W)}) lies on the lightly doped n side, and W ≈ √(2ε<sub>s</sub>(V<sub>bi</sub> − V)/(qN<sub>D</sub>)) depends only on the lower doping. That is why the substrate doping sets the diode capacitance and breakdown.${Math.max(v.NA, v.ND) > 1.4e18 ? ' (This doping is at the edge of the model: see the note in the readout.)' : ''}` },
      { name: 'Reverse bias', caption: 'W ∝ √(V_{bi} − V)', from: { NA: 1e18, ND: 1e15, V: 0 }, set: { NA: 1e18, ND: 1e15, V: -10 }, duration: 2,
        ask: { q: 'The junction is now p⁺n with N<sub>A</sub> = 10¹⁸ and N<sub>D</sub> = 10¹⁵ cm⁻³. A reverse voltage of 10 V is applied, so the voltage across the junction, V<sub>bi</sub> − V, rises about 14-fold, from 0.78 V to 10.8 V. How does the depletion width respond?',
          options: ['It grows about 14×', 'It grows about 3.7×', 'It does not change: the doping fixes it'], correct: 1 },
        text: v => { const W0 = S.junction(v.NA, v.ND, 0, v.T).W;
          return `A reverse voltage adds to the built-in voltage: at ${volt(v.V)} the depletion region is ${um(v.W)} wide instead of ${um(W0)} at zero bias – ${fmt.sig(v.W / W0, 2)}× wider, the square root of the ratio of the junction voltages, because W ∝ √(V<sub>bi</sub> − V). The field grows as well, here to ${fmt.sig(v.Emax / 1000, 3)} kV/cm; at about ${fmt.sig(v.VB[0], 2)}–${fmt.sig(v.VB[1], 2)} V (for ${conc(Math.min(v.NA, v.ND))} on the lightly doped side) avalanche breakdown sets in.`; } },
      { name: 'Junction capacitance', caption: 'C_j = ε_s/W ∝ 1/√(V_{bi} − V)', set: { V: 0 }, duration: 1.5,
        task: 'The depletion region acts as a capacitor with plate distance W: C<sub>j</sub> = ε<sub>s</sub>/W, here 10.3 nF/cm² at zero bias (C<sub>j</sub> under the band diagram). Use the <b>Applied voltage <i>V</i></b> to find the reverse bias that halves this capacitance.',
        goal: v => v.V < 0 && Math.abs(v.Cj / S.junction(v.NA, v.ND, 0, v.T).Cj - 0.5) <= 0.025, solution: { V: -2.35 },
        text: v => { const C0 = S.junction(v.NA, v.ND, 0, v.T).Cj;
          return `At ${volt(v.V)} the capacitance per area is ${fmt.sig(v.Cj * 1e9, 3)} nF/cm², ${fmt.num(v.Cj / C0, 2)} of its zero-bias value ${fmt.sig(C0 * 1e9, 3)} nF/cm². Half the capacitance needs twice the depletion width, i.e. four times the junction voltage: V<sub>bi</sub> − V = 4V<sub>bi</sub>, a reverse bias of 3V<sub>bi</sub> = ${volt(3 * v.Vbi)}. A capacitance set by a voltage is the principle of the varactor diode and of C–V doping profiling.`; } },
      { name: 'Temperature', caption: 'Hotter → more n_i → smaller V_{bi}', from: { V: 0, T: 300 }, set: { V: 0, T: 450 }, duration: 2,
        ask: { q: 'The junction is heated from 300 K to 450 K. In V<sub>bi</sub> = (kT/q)·ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²) the factor kT/q grows, and n<sub>i</sub> grows as well. What happens to the built-in voltage?',
          options: ['It rises', 'It stays about the same', 'It falls'], correct: 2 },
        text: v => `At ${fmt.num(v.T, 0)} K n<sub>i</sub> has grown to ${conc(v.ni)} and V<sub>bi</sub> has dropped to ${volt(v.Vbi)}: kT grows only in proportion to T, but ln(N<sub>A</sub>N<sub>D</sub>/n<sub>i</sub>²) shrinks much faster, because n<sub>i</sub> rises by orders of magnitude (lower plot on the right; on a phone, swipe the figure).` },
      { name: 'Turning intrinsic', view: 'right', caption: 'When n_i approaches the doping, the junction fades', set: { T: 450 }, duration: 1,
        task: 'Heat the junction further: raise the <b>Temperature <i>T</i></b> until n<sub>i</sub> reaches one tenth of the doping of the lightly doped side. In the lower plot the yellow dot on the n<sub>i</sub>(T) curve climbs towards the dotted N<sub>D</sub> line.',
        goal: v => v.ni >= 0.1 * Math.min(v.NA, v.ND), solution: { T: 480 },
        text: v => `At ${fmt.num(v.T, 0)} K n<sub>i</sub> = ${conc(v.ni)} is ${fmt.sig(100 * v.ni / Math.min(v.NA, v.ND), 2)} % of the lighter doping (${conc(Math.min(v.NA, v.ND))}), V<sub>bi</sub> is down to ${volt(v.Vbi)}, and the readout warns that the depletion approximation is now only a rough guide. If n<sub>i</sub> reached the doping, the material would turn intrinsic and the junction would disappear – the reason why silicon devices stop working at a few hundred °C, and why lightly doped regions fail first. Now switch to <b>Explore</b>.` },
    ],
  });
}());
