/* MOS capacitor: band diagram of gate / oxide / silicon at the chosen gate voltage (energies and depth to scale),
   the charges per area below it, and on the right the C–V curve at low and high frequency and the surface potential
   against the gate voltage – exact (Poisson–Boltzmann) with the depletion approximation dashed. Topic: fundamentals. */
(function () {
  const { C, fmt, MAT } = MFW;
  const MOS = MFW_MOS, Q = MFW_SEMI.Q;
  const conc = c => `${fmt.sci(c, 1)} cm⁻³`;
  const volt = v => `${fmt.num(Math.abs(v) < 0.005 ? 0 : v, 2)} V`;
  const nm = x => `${fmt.sig(x, x < 10 ? 2 : 3)} nm`;
  const um = x => (x >= 1 ? `${fmt.sig(x, 3)} µm` : `${fmt.sig(x * 1000, 3)} nm`);
  const cap = c => `${fmt.sig(c * 1e9, 3)} nF/cm²`;
  const sheet = q => (Math.abs(q / Q) < 1e7 ? '0 cm⁻²' : `${fmt.sci(q / Q, 1)} cm⁻²`);
  const noxFmt = x => (x === 0 ? 'none' : `${fmt.num(x, 1)} × 10¹¹ cm⁻²`);
  const GATE_SHORT = { npoly: 'n⁺ poly-Si', ppoly: 'p⁺ poly-Si', al: 'Al' };
  const REGIME = { accumulation: 'Accumulation', flatband: 'Flat band', depletion: 'Depletion', threshold: 'Threshold', inversion: 'Inversion' };
  const maj = v => (v.type === 'n' ? 'electrons' : 'holes'), mino = v => (v.type === 'n' ? 'holes' : 'electrons');
  const regimeText = v => ({
    accumulation: `${maj(v)} pile up at the surface`,
    flatband: 'no band bending, no charge in the silicon',
    depletion: `${maj(v)} pushed away, bare ${v.type === 'n' ? 'donor' : 'acceptor'} ions`,
    threshold: `surface ${mino(v)} as dense as the doping`,
    inversion: `a sheet of ${mino(v)} at the surface`,
  })[v.a.regime];
  // a tour question is waiting for its answer (tour only): 'vfb' hides the flat-band voltage, 'ahead' the part of the
  // curves beyond the gate voltage
  const quizOf = (v, w) => (w && w.mode === 'tour' ? v.quiz : 'none');
  const regimeColor = v => ({ accumulation: v.type === 'n' ? C.blue : C.red, flatband: C.text, depletion: C.teal, threshold: C.gold, inversion: v.type === 'n' ? C.red : C.blue })[v.a.regime];

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XG0 = -6.45, XG1 = -5.5, XO1 = -4.8, XS1 = -0.85;      // gate | oxide | silicon (surface at XO1)
  const BY0 = 0.25, BY1 = 4.12;                                // band diagram
  const QY0 = -4.45, QY1 = -1.35;                              // charge panel
  const PX = 1.3, PW = 5.45;                                   // plots on the right
  const VMIN = -5, VMAX = 5;
  const T_TITLE = 0.24, T_KEY = 0.2, T_TICK = 0.2, T_LAB = 0.2, T_FOOT = 0.17;
  const DASH = [0.07, 0.07];
  const HF_DASH = [0.2, 0.08];             // high-frequency curve: long dashes, so it differs from the low-frequency one by more than colour
  const E_LIST = [1.5, 2, 2.5, 3, 4, 5, 6, 7.5];
  const X_LIST = [0.01, 0.015, 0.02, 0.03, 0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10];
  const Q_LIST = [1e9, 1e10, 1e11, 1e12, 1e13, 1e14].flatMap(e => [1, 2, 5].map(m => m * e)).concat([1e15]);

  // the two curves depend on the device only, not on the gate voltage: keep the last one
  let memoKey = '', memo = null;
  const curvesOf = (d, v) => {
    const key = [v.type, v.N, v.tox, v.gate, v.Nox].join('|');
    if (key !== memoKey) { memoKey = key; memo = MOS.curves(d, VMIN, VMAX, 400); }
    return memo;
  };

  MFW.widget('#app', {
    title: 'MOS capacitor',
    aspect: 4 / 3,
    alt: v => `Ideal MOS capacitor: ${GATE_SHORT[v.gate]} gate, ${nm(v.tox)} of SiO₂, ${v.type}-type silicon with ${conc(v.N)}, gate voltage ${volt(v.VG)}. Band diagram in ${REGIME[v.a.regime].toLowerCase()}: surface potential ${volt(v.a.psi)}. Flat-band voltage ${volt(v.d.Vfb)}, threshold voltage ${volt(v.d.VT)}. Capacitance ${fmt.num(v.a.CLF / v.d.Cox, 2)} of the oxide capacitance at low frequency and ${fmt.num(v.a.CHF / v.d.Cox, 2)} at high frequency.`,
    source: 'Black and coloured curves: exact charge of the silicon from the first integral of the Poisson–Boltzmann equation (R. Lindner, <i>Bell Syst. Tech. J.</i> 41 (1962) 803, eq. 1), V<sub>G</sub> = V<sub>FB</sub> + ψ<sub>s</sub> − Q<sub>s</sub>/C<sub>ox</sub>; high-frequency curve (purple, long dashes): Lindner’s eqs. 7–8 (minority carriers do not follow). Grey, short dashes: depletion approximation, flat-band and threshold voltage, work functions, ε<sub>ox</sub> = 3.9 (C. Hu, <i>Modern Semiconductor Devices for Integrated Circuits</i>, 2010, ch. 5). n<sub>i</sub>, ε<sub>s</sub> and E<sub>g</sub> as in “Carriers &amp; the pn junction”. Ideal oxide, uniform doping, 300 K. Energies and the depth in the silicon are to scale; the widths of gate and oxide and the carrier symbols are schematic.',
    freeText: v => `Explore – ${REGIME[v.a.regime]}: ${regimeText(v)}. Move the <b>Gate voltage</b> through V<sub>FB</sub> = ${volt(v.d.Vfb)} and V<sub>T</sub> = ${volt(v.d.VT)}, then change the oxide, the doping, the gate and the oxide charge and watch the C–V curve.`,

    params: {
      VG: { value: 0, min: VMIN, max: VMAX, step: 0.01, label: 'Gate voltage <i>V</i>_G', format: volt },
      type: { value: 'p', label: 'Silicon body', options: { p: 'p-type (acceptors)', n: 'n-type (donors)' } },
      N: { value: 1e16, min: 1e14, max: 1e18, log: true, label: 'Doping of the body <i>N</i>', format: conc },
      tox: { value: 20, min: 2, max: 100, log: true, label: 'Oxide thickness <i>t</i>_{ox}', format: nm },
      gate: { value: 'npoly', label: 'Gate', options: { npoly: 'n⁺ poly-Si (4.05 V)', ppoly: 'p⁺ poly-Si (5.17 V)', al: 'Aluminium (4.1 V)' } },
      Nox: { value: 0, min: 0, max: 10, step: 0.1, label: 'Fixed oxide charge <i>Q</i>_{ox}/q', format: noxFmt },
      approx: { value: true, label: 'Show the depletion approximation (grey, short dashes)' },
      quiz: { value: 'none', hidden: true, options: { none: 'none', vfb: 'flat-band voltage hidden', ahead: 'curves beyond the gate voltage hidden' } },
    },

    derived: v => {
      const d = MOS.device({ type: v.type, N: v.N, tox: v.tox, gate: v.gate, Nox: v.Nox * 1e11 });
      return { d, a: MOS.at(d, v.VG) };
    },

    draw(p, v, w) {
      const d = v.d, a = v.a, b = d.b, s = b.s, cv = curvesOf(d, v);
      const acc = s * a.psi < 0;
      const colMaj = v.type === 'n' ? C.blue : C.red, colMin = v.type === 'n' ? C.red : C.blue;
      const quiz = quizOf(v, w);

      // ---------------------------------------------------------- heading: the regime
      p.text(REGIME[a.regime], XG0, 5.02, { size: 0.32, bold: true, color: regimeColor(v) });
      p.text(`V_G = ${volt(v.VG)}:  ψ_s = ${volt(a.psi)},  V_{ox} = ${volt(a.Vox)}`, XG0, 4.66, { size: T_LAB, color: C.text });
      // the two voltages of the device, also where a phone shows only this half of the figure
      p.text(`V_{FB} = ${volt(d.Vfb)},  V_T = ${volt(d.VT)}`, XS1, 5.02, { size: T_LAB, color: C.greyA, align: 'right', alpha: quiz === 'vfb' ? 0.001 : 1 });

      // ---------------------------------------------------------- band diagram: electron energy, body E_F = 0
      const Ecb = MOS.Eg / 2 + s * b.phiF, Evb = Ecb - MOS.Eg, Eib = s * b.phiF;      // bulk band edges above E_F (eV)
      const EFg = -v.VG;                                                               // Fermi level of the gate
      const gTop = EFg + (v.gate === 'ppoly' ? MOS.Eg : 0), gBot = EFg - (v.gate === 'npoly' ? MOS.Eg : 0);
      const oxG = EFg + (d.g.phi - MOS.CHI_SI);                    // silicon E_c continued through the oxide, at the gate
      const hi = w.smooth('ehi', w.nice('ehi', E_LIST, Math.max(1.3, Ecb + Math.max(0, -a.psi) + 0.25, gTop + 0.3, oxG + 0.3)));
      const lo = w.smooth('elo', w.nice('elo', E_LIST, Math.max(1.3, -(Evb - Math.max(0, a.psi)) + 0.25, -gBot + 0.3, -(oxG - MOS.Eg) + 0.3)));
      const ke = (BY1 - BY0) / (hi + lo), YE = E => BY0 + (E + lo) * ke;              // scene units per eV
      // depth window of the silicon: fixed by the doping, not by the gate voltage
      const XD = w.smooth('xd', w.nice('xd', X_LIST, 1.45 * b.Wmax + 4 * b.LD * 1e4), { log: true });   // µm
      const kx = (XS1 - XO1) / XD, XX = x => XO1 + x * kx;

      // materials as a backdrop
      const gm = d.g.poly ? MAT.poly : MAT.metal;
      p.box(XG0, BY0, XG1, BY1, { fill: gm.fill, fillAlpha: 0.45, stroke: null, noOcc: true });
      p.box(XG1, BY0, XO1, BY1, { fill: MAT.sio2.fill, fillAlpha: 0.6, stroke: null, noOcc: true });
      p.box(XO1, BY0, XS1, BY1, { fill: MAT.si.fill, fillAlpha: 0.22, stroke: null, noOcc: true });
      p.text(GATE_SHORT[v.gate], (XG0 + XG1) / 2, BY1 + 0.17, { size: 0.18, color: C.muted, align: 'center' });
      p.text('SiO₂', (XG1 + XO1) / 2, BY1 + 0.17, { size: 0.18, color: C.muted, align: 'center' });
      p.text(`${v.type}-type silicon, ${conc(v.N)}`, (XO1 + XS1) / 2, BY1 + 0.17, { size: 0.18, color: C.muted, align: 'center' });

      const pr = MOS.profile(d, a.psi, XD * 1.02);
      p.clip(XG0, BY0, XS1, BY1, () => {
        // gate
        if (d.g.poly) {
          p.line(XG0, YE(gTop), XG1, YE(gTop), { color: C.text, width: 2.6 });
          p.line(XG0, YE(gBot), XG1, YE(gBot), { color: C.text, width: 2.6 });
        } else p.box(XG0, BY0, XG1, YE(EFg), { fill: MAT.metal.fill, fillAlpha: 0.75, stroke: null, noOcc: true });   // filled states of the metal
        p.line(XG0, YE(EFg), XG1, YE(EFg), { color: C.gold, width: 2.4, dash: [0.12, 0.06] });
        // oxide: the silicon band edges continued (the 3.1 eV step of the oxide conduction band is cut out)
        const Ec0 = Ecb - a.psi;
        p.line(XG1, YE(oxG), XO1, YE(Ec0), { color: C.blueD, width: 2.2 });
        p.line(XG1, YE(oxG - MOS.Eg), XO1, YE(Ec0 - MOS.Eg), { color: C.blueD, width: 2.2 });
        // silicon: depletion approximation first (dashed), exact bands on top
        if (v.approx && Math.abs(a.psiDep) > 0) {
          const pts = k => { const out = []; for (let i = 0; i <= 80; i++) { const x = XD * i / 80; out.push([XX(x), YE(k - MOS.psiDepAt(d, v.VG, x))]); } return out; };
          p.path(pts(Ecb), { color: C.greyB, width: 1.8, dash: DASH });
          p.path(pts(Evb), { color: C.greyB, width: 1.8, dash: DASH });
        }
        const band = k => pr.x.map((x, i) => [XX(x), YE(k - pr.psi[i])]);
        p.path(band(Eib), { color: C.grey, width: 1.6, dash: [0.03, 0.06] });
        p.path(band(Ecb), { color: C.text, width: 3 });
        p.path(band(Evb), { color: C.text, width: 3 });
        p.line(XO1, YE(0), XS1, YE(0), { color: C.gold, width: 2.4, dash: [0.12, 0.06] });
        // mobile carriers at the surface (schematic): up to six symbols, the last one fading in
        const qMob = acc ? a.Qmaj : a.Qmin, nSym = Math.min(6, 6 * Math.abs(qMob) / (d.Cox * 3));
        const electrons = qMob < 0;
        for (let i = 0; i < Math.ceil(nSym - 1e-9); i++) {
          const al = Math.min(1, nSym - i), yy = electrons ? YE(Ec0) + 0.1 + i * 0.14 : YE(Ec0 - MOS.Eg) - 0.1 - i * 0.14;
          if (electrons) p.circle(XO1 + 0.1, yy, 0.05, { fill: C.blue, stroke: null, alpha: al });
          else p.circle(XO1 + 0.1, yy, 0.045, { fill: C.bg, stroke: C.red, width: 1.8, alpha: al });
        }
      });
      p.box(XG0, BY0, XS1, BY1, { stroke: C.axis, width: 1.5, fill: null });
      p.line(XG1, BY0, XG1, BY1, { color: C.axis, width: 1.2, noOcc: true });
      p.line(XO1, BY0, XO1, BY1, { color: C.axis, width: 1.2, noOcc: true });
      // band labels at the right edge (bulk values)
      const lx = XS1 + 0.1;
      // labels keep a minimum spacing: where the energy scale is small they are spread around their lines (E_i is left out first)
      { const GAP = 0.27, yEc = YE(Ecb), yEv = YE(Evb);
        const L = [['E_c', yEc, C.text], ['E_F', YE(0), C.gold], ['E_v', yEv, C.text]];
        if (yEc - yEv >= 3.2 * GAP && Math.abs(YE(Eib) - YE(0)) >= GAP) L.push(['E_i', YE(Eib), C.muted]);
        L.sort((u, t) => t[1] - u[1]);
        const want = L.map(l => l[1]);
        for (let i = 1; i < L.length; i++) L[i][1] = Math.min(L[i][1], L[i - 1][1] - GAP);
        const shift = (want[L.length - 1] - L[L.length - 1][1]) / 2;
        for (const [t, y, colr] of L) p.text(t, lx, y + shift, { size: T_LAB, color: colr }); }
      // qV_G between the two Fermi levels, in the gate
      if (Math.abs(v.VG) * ke > 0.5) {
        const ax = XG0 - 0.22;
        p.line(XG0 - 0.34, YE(0), XG0, YE(0), { color: C.gold, width: 1.4 });
        p.arrow(ax, YE(0), ax, YE(EFg), { color: C.gold, width: 2, head: 0.14 });
      }
      p.place('E_F', [[XG0 + 0.08, YE(EFg) + 0.17, 'left'], [XG0 + 0.08, YE(EFg) - 0.17, 'left']], { size: T_FOOT, color: C.gold, key: 'efg', within: [XG0, BY0, XG1, BY1], bg: true, bgAlpha: 1 });   // plate behind the label: the gate fill is too dark for gold text
      p.text('qV_G', XG0 - 0.1, BY0 - 0.2, { size: T_FOOT, color: C.gold, align: 'left', alpha: Math.abs(v.VG) * ke > 0.5 ? 1 : 0.001 });
      // depth scale: W of the depletion approximation and the window
      const Wd = a.Wdep;
      if (Wd * kx > 0.5) p.dim(XO1, BY0 - 0.2, XX(Wd), BY0 - 0.2, '', { color: C.teal });
      p.text(Wd > 0 ? `W = ${um(Wd)}` : 'no depletion layer', XO1, BY0 - 0.46, { size: T_FOOT, color: C.teal });
      p.text(`depth shown: ${um(XD)}`, XS1, BY0 - 0.46, { size: T_FOOT, color: C.muted, align: 'right' });

      // ---------------------------------------------------------- charges per area (signed bars where the charge sits)
      const qMob = acc ? a.Qmaj : a.Qmin, qIon = acc ? 0 : a.Qmaj;
      const need = 1.12 * Math.max(Math.abs(a.Qgate), Math.abs(qMob), Math.abs(qIon), d.Qox, 0.6 * b.Qdmax) / Q;   // never finer than the depletion charge at threshold: flat band shows empty bars
      const RT = w.nice('qr', Q_LIST, need), R = w.smooth('qr', RT, { log: true });
      const ex = Math.floor(Math.log10(RT) + 1e-9), unit = 10 ** ex;
      const tickOf = y => { const f = y / (R / unit); return String(+(f * RT / unit).toPrecision(2)).replace('-', '−'); };
      p.box(XG0, QY0, XG1, QY1, { fill: gm.fill, fillAlpha: 0.3, stroke: null, noOcc: true });
      p.box(XG1, QY0, XO1, QY1, { fill: MAT.sio2.fill, fillAlpha: 0.45, stroke: null, noOcc: true });
      p.box(XO1, QY0, XS1, QY1, { fill: MAT.si.fill, fillAlpha: 0.15, stroke: null, noOcc: true });
      const axQ = p.axes({ x: XG0, y: QY0, w: XS1 - XG0, h: QY1 - QY0, xr: [0, 1], yr: [-R / unit, R / unit], xticks: [], yticks: [-R / unit, 0, R / unit], yfmt: tickOf, size: T_TICK }).draw();
      p.text(`charge per area (10${fmt.sup(ex)} q/cm²)`, XG0, QY1 + 0.62, { size: T_TITLE, color: C.greyA, bold: true });
      // key
      { const items = [[C.greyB, 'gate'], [C.gold, 'oxide'], [colMaj, maj(v)], [colMin, mino(v)], [C.teal, 'ions']];
        let x = XG0;
        for (const [colr, t] of items) { p.box(x, QY1 + 0.2, x + 0.2, QY1 + 0.36, { fill: colr, stroke: null, noOcc: true }); p.text(t, x + 0.27, QY1 + 0.28, { size: T_KEY, color: C.text }); x += 0.27 + p.measure(t, T_KEY) + 0.3; } }
      const y0 = axQ.Y(0), bar = (x1, x2, q, colr, al) => { const y1 = axQ.Y(Math.max(-R, Math.min(R, q / Q)) / unit); if (Math.abs(y1 - y0) > 0.004) p.box(x1, y0, x2, y1, { fill: colr, fillAlpha: al === undefined ? 0.9 : al, stroke: null, noOcc: true }); };
      p.clip(XG0, QY0, XS1, QY1, () => {
        bar(XO1, Math.min(XS1, XX(Wd)), qIon, C.teal, 0.55);              // bare dopant ions: as wide as the depletion layer
        bar(XG1 - 0.3, XG1, a.Qgate, C.greyB);
        bar(XO1 - 0.2, XO1, d.Qox, C.gold);
        bar(XO1, XO1 + 0.2, qMob, qMob < 0 ? C.blue : C.red);
      });
      p.line(XG0, y0, XS1, y0, { color: C.axis, width: 1.5, noOcc: true });
      p.line(XG1, QY0, XG1, QY1, { color: C.axis, width: 1.2, noOcc: true });
      p.line(XO1, QY0, XO1, QY1, { color: C.axis, width: 1.2, noOcc: true });
      p.text('Bar height: charge per area. The ion block is as wide as W.', XG0, QY0 - 0.26, { size: T_FOOT, color: C.muted });
      p.text('Energies and silicon depth to scale; gate and oxide widths not.', XG0, QY0 - 0.54, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- C–V curve
      const inV = V => V > VMIN + 0.02 && V < VMAX - 0.02;
      const marks = ax => {
        if (inV(d.Vfb) && quiz !== 'vfb') ax.vline(d.Vfb, { color: C.greyB, width: 1.3, dash: [0.03, 0.06] });
        if (inV(d.VT) && quiz !== 'vfb') ax.vline(d.VT, { color: C.greyB, width: 1.3, dash: [0.03, 0.06] });
        ax.vline(v.VG, { color: C.yellow, width: 1.6, dash: null });
      };
      const CY0 = 0.95, CH = 2.95;
      const axC = p.axes({ x: PX, y: CY0, w: PW, h: CH, xr: [VMIN, VMAX], yr: [0, 1.1], xticks: [-4, -2, 0, 2, 4], yticks: [0, 0.5, 1], grid: true, size: T_TICK, xfmt: x => fmt.num(x, 0) }).draw();
      p.text('capacitance C/C_{ox}', PX, 5.02, { size: T_TITLE, color: C.greyA, bold: true });
      const keyRow = (y, list) => { let x = PX + PW;
        for (const k of list.slice().reverse()) { x -= p.measure(k.label, T_KEY); p.alpha(k.a === undefined ? 1 : k.a, () => { p.text(k.label, x, y, { size: T_KEY, color: C.text }); p.line(x - 0.5, y, x - 0.12, y, { color: k.color, width: 2.6, dash: k.dash, noOcc: true }); }); x -= 0.5 + 0.3; } };
      keyRow(5.02, [{ label: 'depletion approx. (grey)', color: C.greyB, dash: DASH, a: v.approx ? 1 : 0.001 }]);
      keyRow(4.68, [{ label: 'low frequency', color: C.teal }, { label: 'high frequency', color: C.purple, dash: HF_DASH }]);
      // while a question about the rest of the curve is open, the curves end at the gate voltage
      const upTo = ax => (quiz === 'ahead' ? Math.min(ax.x + ax.w, Math.max(ax.x, ax.X(v.VG))) : ax.x + ax.w);
      const veil = (ax, f) => { if (quiz === 'ahead' && ax.x + ax.w - upTo(ax) > 2.2) p.text('after your answer', (upTo(ax) + ax.x + ax.w) / 2, ax.y + ax.h * f, { size: T_KEY, color: C.muted, align: 'center', bg: true }); };
      p.clip(axC.x, axC.y, axC.x + axC.w, axC.y + axC.h, () => marks(axC));
      p.clip(axC.x, axC.y, upTo(axC), axC.y + axC.h, () => {
        if (v.approx) { axC.curve(cv.V, cv.CdepLF, { color: C.greyB, width: 1.8, dash: DASH }); axC.curve(cv.V, cv.CdepHF, { color: C.greyB, width: 1.8, dash: DASH }); }
        axC.curve(cv.V, cv.CLF, { color: C.teal, width: 3 });
        axC.curve(cv.V, cv.CHF, { color: C.purple, width: 3, dash: HF_DASH });
      });
      veil(axC, 0.68);
      axC.dot(v.VG, a.CLF / d.Cox, { color: C.teal, r: 0.08 });
      axC.dot(v.VG, a.CHF / d.Cox, { color: C.purple, r: 0.08 });
      // V_FB and V_T above the plot, each on the outer side of its line so that they cannot meet
      const top = CY0 + CH + 0.17, lab = (V, t, side) => { if (inV(V) && quiz !== 'vfb') p.text(t, axC.X(V) + side * 0.05, top, { size: T_LAB, color: C.greyA, align: side < 0 ? 'right' : 'left' }); };
      lab(d.Vfb, 'V_{FB}', -s); lab(d.VT, 'V_T', s);

      // ---------------------------------------------------------- surface potential
      const SY0 = -4.25, SH = 2.75, yr = s > 0 ? [-0.5, 1.4] : [-1.4, 0.5];
      const axS = p.axes({ x: PX, y: SY0, w: PW, h: SH, xr: [VMIN, VMAX], yr, xticks: [-4, -2, 0, 2, 4], yticks: s > 0 ? [0, 0.5, 1] : [-1, -0.5, 0], grid: true, size: T_TICK,
        xfmt: x => fmt.num(x, 0), yfmt: y => fmt.num(y, 1), xlabel: 'gate voltage V_G (V)' }).draw();
      p.text('surface potential ψ_s (V)', PX, SY0 + SH + 0.3, { size: T_TITLE, color: C.greyA, bold: true });
      p.clip(axS.x, axS.y, axS.x + axS.w, axS.y + axS.h, () => {
        marks(axS);
        axS.hline(0, { color: C.axis, width: 1.3, dash: null });
        axS.hline(s * 2 * b.phiF, { color: C.gold, width: 1.5, dash: [0.03, 0.06] });
      });
      p.clip(axS.x, axS.y, upTo(axS), axS.y + axS.h, () => {
        if (v.approx) axS.curve(cv.V, cv.psiDep, { color: C.greyB, width: 1.8, dash: DASH });
        axS.curve(cv.V, cv.psi, { color: C.green, width: 3 });
      });
      veil(axS, 0.38);
      axS.dot(v.VG, a.psi, { color: C.green, r: 0.08 });
      // 2φ_F: key in the title row
      { const t = `${s > 0 ? '' : '−'}2φ_F = ${volt(s * 2 * b.phiF)}`, y = SY0 + SH + 0.3, x = PX + PW - p.measure(t, T_KEY);
        p.text(t, x, y, { size: T_KEY, color: C.text }); p.line(x - 0.5, y, x - 0.12, y, { color: C.gold, width: 2, dash: [0.03, 0.06], noOcc: true }); }
    },

    readout: (v, w) => {
      const d = v.d, a = v.a, hideFb = quizOf(v, w) === 'vfb', off = V => (V < VMIN || V > VMAX ? { note: 'beyond the slider' } : {});
      return MFW.chars([
        ['regime', '', `${REGIME[a.regime]}: ${regimeText(v)}`, undefined, { hl: true }],
        hideFb ? ['flat-band voltage', 'V<sub>FB</sub>', '?', undefined, { note: 'predict it first' }] : ['flat-band voltage', 'V<sub>FB</sub>', volt(d.Vfb), undefined, { f: `Φ<sub>g</sub> − Φ<sub>s</sub> − Q<sub>ox</sub>/C<sub>ox</sub> = ${fmt.num(d.g.phi, 2)} − ${fmt.num(d.b.phiS, 2)} − ${fmt.num(d.Qox / d.Cox, 2)} V`, ...off(d.Vfb) }],
        ['threshold voltage', 'V<sub>T</sub>', volt(d.VT), undefined, { f: `V<sub>FB</sub> ${d.b.s > 0 ? '+' : '−'} 2φ<sub>F</sub> ${d.b.s > 0 ? '+' : '−'} √(2ε<sub>s</sub>qN·2φ<sub>F</sub>)/C<sub>ox</sub>; 2φ<sub>F</sub> = ${fmt.num(2 * d.phiF, 2)} V`, ...off(d.VT) }],
        ['surface potential', 'ψ<sub>s</sub>', volt(a.psi), undefined, { f: `depletion approximation: ${volt(a.psiDep)}` }],
        ['oxide capacitance', 'C<sub>ox</sub>', cap(d.Cox), undefined, { f: 'ε<sub>ox</sub>/t<sub>ox</sub>' }],
        ['capacitance, low / high frequency', 'C', `${fmt.num(a.CLF / d.Cox, 3)} / ${fmt.num(a.CHF / d.Cox, 3)}`, 'C<sub>ox</sub>', { f: `depletion approximation: ${fmt.num(a.CdepLF / d.Cox, 3)} / ${fmt.num(a.CdepHF / d.Cox, 3)}` }],
        ['high-frequency minimum', 'C<sub>min</sub>', cap(d.Cmin), undefined, { f: `${fmt.num(d.Cmin / d.Cox, 3)} C<sub>ox</sub>; with W<sub>max</sub>: ${fmt.num(d.CminHu / d.Cox, 3)} C<sub>ox</sub>` }],
        ['largest depletion width', 'W<sub>max</sub>', um(d.Wmax), undefined, { f: '√(2ε<sub>s</sub>·2φ<sub>F</sub>/(qN))' }],
        ['charge in the silicon', 'Q<sub>s</sub>/q', sheet(a.Qs), '', { f: `of it ${mino(v)}: ${sheet(a.Qmin)}` }],
        ['field in the oxide', 'E<sub>ox</sub>', `${fmt.sig(a.Eox / 1e6, 3)} MV/cm`, undefined, a.Eox > 1e7 ? { warn: true, note: 'a real oxide breaks down' } : {}],
      ]);
    },

    steps: [
      { name: 'Three layers', caption: 'Gate, oxide, silicon: the gate voltage bends the bands', set: { VG: 0, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0, approx: true }, duration: 1,
        text: v => `A gate on ${nm(v.tox)} of SiO₂ on p-type silicon with ${conc(v.N)}. No current flows through the oxide, so the Fermi level in the silicon stays flat and the gate voltage only shifts the gate's Fermi level against it, by qV<sub>G</sub>. The left panel shows the band edges to scale, and below them where the charge sits. Even at V<sub>G</sub> = 0 the bands are bent by ${volt(v.a.psi)}: the n⁺ poly-Si gate has a smaller work function than the p-type body, and the difference acts like a built-in gate voltage.` },
      { name: 'Flat band', caption: v => `V_{FB} = Φ_g − Φ_s = ${volt(v.d.Vfb)}`, from: { VG: 0, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0, quiz: 'vfb' }, set: { VG: -0.92, quiz: 'none' }, duration: 2,
        ask: { q: 'The work function of the n⁺ gate is 4.05 V, that of this p-type body 4.97 V. Which gate voltage makes the bands in the silicon flat?',
          options: ['+0.92 V', '0 V', '−0.92 V'], correct: 2 },
        text: v => `At V<sub>G</sub> = Φ<sub>g</sub> − Φ<sub>s</sub> = ${volt(v.d.Vfb)} the two vacuum levels line up: no field in the oxide, no charge in the silicon, flat bands. A gate voltage away from this flat-band voltage divides into band bending and oxide voltage, V<sub>G</sub> − V<sub>FB</sub> = ψ<sub>s</sub> + V<sub>ox</sub>.` },
      { name: 'Depletion', view: 'right', caption: 'The depletion layer adds a second capacitor in series', from: { VG: -0.92, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0, quiz: 'ahead' }, set: { VG: -0.3, quiz: 'none' }, duration: 2.5,
        ask: { q: 'Below V<sub>FB</sub> holes pile up at the surface and the capacitance is close to that of the oxide, C<sub>ox</sub>. The gate voltage is now raised above V<sub>FB</sub>, which pushes the holes away from the surface. What happens to the capacitance?',
          options: ['It stays at C_{ox}: the oxide has not changed', 'It falls: the charge now changes at the far edge of a depleted layer', 'It rises: the bare acceptor ions add charge'], correct: 1 },
        text: v => `The holes leave a layer of bare acceptor ions, ${um(v.a.Wdep)} deep in the depletion approximation. A small change of V<sub>G</sub> now moves the edge of this layer, so the charge changes ${um(v.a.Wdep)} below the surface: a capacitor ε<sub>s</sub>/W in series with the oxide. The total falls to ${fmt.num(v.a.CLF / v.d.Cox, 2)} C<sub>ox</sub> and keeps falling as the layer widens. The grey curves with short dashes are this approximation; the black and coloured ones solve Poisson's equation with the carriers included, which rounds the corner at V<sub>FB</sub>.` },
      { name: 'Threshold', view: 'right', caption: v => (Math.abs(v.VG - v.d.VT) <= 0.02 ? `ψ_s = 2φ_F = ${volt(2 * v.d.phiF)} at V_T = ${volt(v.d.VT)}` : `V_G = ${volt(v.VG)}: ψ_s = ${volt(v.a.psi)}, 2φ_F = ${volt(2 * v.d.phiF)}`), set: { VG: -0.3, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0 }, duration: 1,
        task: 'Raise the <b>Gate voltage</b> until the surface potential ψ<sub>s</sub> reaches 2φ<sub>F</sub> (the dotted line in the lower plot): the regime then reads “Threshold” (V<sub>T</sub> ± 0.02 V).',
        goal: v => Math.abs(v.VG - v.d.VT) <= 0.02, solution: { VG: 0.08 },
        text: v => `At ψ<sub>s</sub> = 2φ<sub>F</sub> = ${volt(2 * v.d.phiF)} the bands at the surface are bent so far that E<sub>F</sub> lies as close to E<sub>c</sub> there as it lies to E<sub>v</sub> in the bulk: the surface holds as many electrons per volume as the bulk holds holes (${conc(v.a.ns)} here). The surface is inverted. The gate voltage that does this is the threshold voltage, V<sub>T</sub> = V<sub>FB</sub> + 2φ<sub>F</sub> + √(2ε<sub>s</sub>qN<sub>A</sub>·2φ<sub>F</sub>)/C<sub>ox</sub> = ${volt(v.d.VT)}: flat band, plus the band bending, plus the oxide voltage that balances the ions of a layer W<sub>max</sub> = ${um(v.d.Wmax)} deep.` },
      { name: 'Two C–V curves', view: 'right', caption: 'Low frequency: back to C_{ox}. High frequency: stays at C_{min}', from: { VG: 0.08, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0, quiz: 'ahead' }, set: { VG: 2, quiz: 'none' }, duration: 2.5,
        ask: { q: 'Beyond V<sub>T</sub> every extra volt on the gate is balanced by more electrons at the surface, and ψ<sub>s</sub> hardly grows. In a capacitor these electrons come from thermal generation, which takes far longer than one period of a 1 MHz signal. What does a C–V meter at 1 MHz read beyond V<sub>T</sub>?',
          options: ['C_{ox}: the electron sheet lies right at the oxide', 'About the minimum: only the edge of the depletion layer follows the signal', 'Zero: nothing can follow'], correct: 1 },
        text: v => `The bias is held long enough for the electron sheet to form (${sheet(Math.abs(v.a.Qmin))} here), but the 1 MHz signal is too fast for it: the electrons cannot be generated and removed in time. Only the holes at the edge of the depletion layer follow, so the high-frequency capacitance stays at C<sub>min</sub> = ${fmt.num(v.a.CHF / v.d.Cox, 2)} C<sub>ox</sub>. Measured slowly enough (or in a transistor, whose source supplies the electrons), the sheet follows and the capacitance returns to ${fmt.num(v.a.CLF / v.d.Cox, 2)} C<sub>ox</sub>. The two curves differ only in inversion.` },
      { name: 'Oxide thickness', view: 0.63, caption: v => `t_{ox} = ${nm(v.tox)}: V_T = ${volt(v.d.VT)}`, set: { VG: 2, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0 }, duration: 1,
        task: 'The oxidation step sets t<sub>ox</sub>. Change the <b>Oxide thickness</b> until the threshold voltage is 0.50 V (± 0.03 V; V<sub>T</sub> is written above the band diagram).',
        goal: v => Math.abs(v.d.VT - 0.5) <= 0.03, solution: { tox: 50 },
        text: v => `With ${nm(v.tox)} of oxide V<sub>T</sub> = ${volt(v.d.VT)}. Only the third term of V<sub>T</sub> contains the oxide: the ions of the depletion layer, ${sheet(v.d.b.Qdmax)}, need the oxide voltage Q/C<sub>ox</sub> = ${volt(v.d.b.Qdmax / v.d.Cox)}, and C<sub>ox</sub> = ε<sub>ox</sub>/t<sub>ox</sub> falls as the oxide grows. V<sub>FB</sub> = ${volt(v.d.Vfb)} and 2φ<sub>F</sub> = ${volt(2 * v.d.phiF)} stay. In the C–V plot the minimum also changes: C<sub>min</sub>/C<sub>ox</sub> = ${fmt.num(v.d.Cmin / v.d.Cox, 2)}, because the same depletion layer is now in series with a ${v.tox > 20 ? 'smaller' : v.tox < 20 ? 'larger' : 'given'} oxide capacitance.` },
      { name: 'Oxide charge', view: 'right', caption: v => `Q_{ox}/q = ${noxFmt(v.Nox)}: the curve shifts by ${volt(-v.d.Qox / v.d.Cox)}`, from: { VG: 0, type: 'p', N: 1e16, tox: 20, gate: 'npoly', Nox: 0 }, set: { Nox: 3 }, duration: 2.5,
        ask: { q: 'After oxidation a real oxide holds fixed positive charge at the silicon interface. Suppose it is 3 × 10¹¹ charges per cm² on this 20 nm oxide. What happens to the measured C–V curve?',
          options: ['It shifts to more negative gate voltages, shape unchanged', 'It shifts to more positive gate voltages, shape unchanged', 'It keeps its place, but C_{min} rises'], correct: 0 },
        text: v => `The positive sheet attracts electrons and repels holes just as a positive gate voltage would, so the gate needs Q<sub>ox</sub>/C<sub>ox</sub> = ${volt(v.d.Qox / v.d.Cox)} less to reach the same state: V<sub>FB</sub> = ${volt(v.d.Vfb)} and V<sub>T</sub> = ${volt(v.d.VT)}, the whole curve moved by the same amount. This is how a C–V measurement checks an oxidation: C<sub>ox</sub> gives the thickness, C<sub>min</sub> the doping under the oxide, and the distance of the measured flat-band voltage from Φ<sub>g</sub> − Φ<sub>s</sub> the oxide charge.` },
      { name: 'Your turn', caption: 'Other gates, other bodies', duration: 1,
        text: 'Now switch to <b>Explore</b>. Make the body n-type and watch every sign flip. Compare the n⁺ and the p⁺ poly-Si gate on the same body: the curves differ by the silicon band gap. Raise the doping to 10¹⁸ cm⁻³ and see C<sub>min</sub> approach C<sub>ox</sub>; lower it to 10¹⁴ cm⁻³ and find where the depletion approximation and the exact curve differ most.' },
    ],
  });
}());
