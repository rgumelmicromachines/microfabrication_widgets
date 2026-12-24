/* Metal–semiconductor contact: band diagram of a metal on n- or p-type silicon at the chosen bias (energies and depth
   to scale) with the energies at which the carriers cross, the depletion width on a fixed scale, measured barrier
   heights against the work function, and on the right the I–V curve and the specific contact resistance against the
   doping. Topic: fundamentals. */
(function () {
  const { C, fmt, MAT } = MFW;
  const CT = MFW_CONTACT;
  const VMIN = -0.2, VMAX = 0.2, NMIN = 1e15, NMAX = 5e20;
  const conc = c => `${fmt.sci(c, 1)} cm⁻³`;
  const volt = v => `${fmt.num(Math.abs(v) < 0.005 ? 0 : v, 2)} V`;
  const bias = v => (Math.abs(v) < 0.005 ? '0.00 V' : `${v > 0 ? '+' : ''}${fmt.num(v, 2)} V`);
  const nmf = x => (x >= 1000 ? `${fmt.sig(x / 1000, 3)} µm` : `${fmt.sig(x, x < 10 ? 2 : 3)} nm`);
  const rho = r => `${fmt.sci(r, 1)} Ω·cm²`;
  const amp = j => (Math.abs(j) < 1e-30 ? '0 A/cm²' : `${fmt.sci(j, 1)} A/cm²`);
  const ohm = r => (r >= 1e9 ? `${fmt.sci(r, 1)} Ω` : r >= 1e6 ? `${fmt.sig(r / 1e6, 3)} MΩ` : r >= 1e3 ? `${fmt.sig(r / 1e3, 3)} kΩ` : `${fmt.sig(r, r < 10 ? 2 : 3)} Ω`);
  const meV = e => `${fmt.sig(e * 1000, e < 0.01 ? 2 : 3)} meV`;
  const who = v => (v.type === 'n' ? 'electrons' : 'holes');
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const REGIME = {
    TE: ['Thermionic emission', 'cross at the top of the barrier'],
    TFE: ['Thermionic-field emission', 'tunnel through the upper part of the barrier'],
    FE: ['Field emission', 'tunnel through the barrier at the Fermi level'],
    flat: ['No depletion layer', 'meet a barrier lower than the distance of E<sub>F</sub> from the band edge in the bulk'],
  };
  const regimeColor = r => ({ TE: C.gold, TFE: C.teal, FE: C.purple, flat: C.text })[r];
  // Tour only: what a later step asks about stays out of the figure until that step is answered.
  // intro, iv: no I–V curve, no measured barrier heights, no tunnelling hints; b, pin: I–V shown; c, tun: only the
  // tunnelling hints are still held back. The value names the question that is open (iv, pin, tun) or the stretch before it.
  const quizOf = (v, w) => (w && w.mode === 'tour' ? v.quiz : 'none');
  const veilText = (quiz, own) => (quiz === own ? 'after your answer' : 'later in the tour');

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const XM0 = -6.45, XI = -4.95, XS1 = -0.85;                  // metal | silicon (interface at XI)
  const BY0 = 0.62, BY1 = 4.12, EW = 1.4;                      // band diagram: ±1.4 eV about the Fermi level of the metal
  const RY = -0.55, RW0 = 0.7, RW1 = 2000;                     // ruler for W, nm, log
  const KX = -6.05, KW = 5.2, KY0 = -4.1, KH = 2.3;            // barrier-height chart
  const PX = 1.4, PW = 5.35;                                   // plots on the right
  const T_TITLE = 0.24, T_KEY = 0.2, T_TICK = 0.2, T_LAB = 0.2, T_FOOT = 0.17;
  const DASH = [0.07, 0.07], LONG = [0.2, 0.08], DOT = [0.03, 0.06];
  const X_LIST = [2, 3, 5, 7.5, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000];   // nm
  const J_LIST = []; for (let e = -12; e <= 12; e++) for (const m of [1, 2, 5]) J_LIST.push(m * 10 ** e);
  const NV = 160, NR = 120;
  // n-type plot: chromium lies between aluminium's circle, titanium, tungsten and the two lines, and its name beside the
  // dot read as the name of a neighbour. It stands above the cluster with a leader line; the names of its two
  // neighbours keep the places they had. [dx, dy, align, baseline, leader] in scene units from the dot – the points of
  // the table do not move.
  const NAME_AT = { nCr: [-0.1, 0.4, 'center', 'bottom', [-0.085, 0.37, -0.025, 0.09]], nW: [0.24, -0.24, 'left', 'top'], nAl: [-0.11, 0.11, 'right', 'bottom'] };
  const SHAPE = 1.0;                                           // longest reach of the energy distribution into the metal: its tip stays clear of the metal's E_F label

  // curves that do not depend on the bias (I–V) or on the doping (ρ_c against N): keep the last one
  let ivKey = '', ivMemo = null, rcKey = '', rcMemo = null;
  const ivOf = (c, v) => { const k = [v.metal, v.type, v.N].join('|'); if (k !== ivKey) { ivKey = k; ivMemo = CT.jv(c, VMIN, VMAX, NV); } return ivMemo; };
  const rcOf = v => { const k = [v.metal, v.type].join('|'); if (k !== rcKey) { rcKey = k; rcMemo = CT.rhoCurve(v.metal, v.type, NMIN, NMAX, NR); } return rcMemo; };

  // ---------------------------------------------------------- numbers of the tour, from the model
  const PT = CT.HU_44.find(m => m.m === 'Pt'), MG = CT.HU_44.find(m => m.m === 'Mg');
  const VF = 0.2, N_LIGHT = 1e16, N_HEAVY = 1e20, N_TASK = 1e19, N_PLUS = 2e20, N_TURN = 1e17;
  const AL = CT.CONTACTS.al, AU = CT.CONTACTS.au, PTSI = CT.CONTACTS.ptsi;
  const cOf = (metal, type, N) => CT.contact({ metal, type, N });
  const N_SOL = 1.25e20;                                       // a little above the doping at which TiSi₂ on n-type reaches the measured 140 Ω

  MFW.widget('#app', {
    title: 'Metal–semiconductor contact',
    aspect: 4 / 3,
    alt: v => `${cap(v.c.m.name)} on ${v.type}-type silicon with ${conc(v.N)}, forward bias ${bias(v.V)}. Band diagram with a barrier of ${volt(v.c.phiB)} for ${who(v)} and a depletion layer ${v.a.W > 0 ? nmf(v.a.W) + ' wide' : 'of zero width'}. ${REGIME[v.c.regime][0]}: the ${who(v)} ${REGIME[v.c.regime][1].replace(/<[^>]*>/g, '')}. Current density ${amp(v.a.J)}, specific contact resistance ${rho(v.c.rhoc)}.`,
    source: 'Barrier heights: measured values from C. Hu, <i>Modern Semiconductor Devices for Integrated Circuits</i> (2010), Tables 4–4 and 4–5, and for aluminium from B. Van Zeghbroeck, <i>Principles of Semiconductor Devices</i>, Table 3.2.1 (a table that names no source). Depletion layer and thermionic emission (dashed curve; A* ≈ 100 A/(cm²K²)): Hu, eqs. 4.16.4–4.16.5 and 4.18.5–4.18.6. Solid curves: one integral over the carrier energy (as eq. A1 of W. Li, D. Jena, H. G. Xing, <i>J. Appl. Phys.</i> 131 (2022) 015702), with the WKB transparency of the parabolic barrier and the energy E<sub>00</sub> of F. A. Padovani, R. Stratton, <i>Solid-State Electron.</i> 9 (1966) 695; tunnelling mass 0.26 m<sub>0</sub> (Li et al.). Long dashes: Hu’s estimate for a tunnelling contact, eq. 4.21.7. Barrier heights are taken independent of doping and bias; no image force. Energies and depth are to scale; the width of the metal and the height of the energy distribution are schematic.',
    freeText: v => `Explore – ${REGIME[v.c.regime][0]}: the ${who(v)} ${REGIME[v.c.regime][1]}. Raise the <b>Doping</b> and watch the barrier keep its height and lose its width, then compare contacts and the two silicon types.`,

    params: {
      metal: { value: 'al', label: 'Contact', options: { al: 'Aluminium', ti: 'Titanium', au: 'Gold', tisi2: 'TiSi₂ (titanium silicide)', nisi2: 'NiSi₂ (nickel silicide)', ptsi: 'PtSi (platinum silicide)' } },
      type: { value: 'n', label: 'Silicon', options: { n: 'n-type (donors)', p: 'p-type (acceptors)' } },
      N: { value: 1e16, min: NMIN, max: NMAX, log: true, label: 'Doping <i>N</i>', format: conc },
      V: { value: 0, min: VMIN, max: VMAX, step: 0.01, label: 'Forward bias <i>V</i>', format: bias },
      quiz: { value: 'none', hidden: true, options: { none: 'none', intro: 'before the first question', iv: 'I–V question open', b: 'before the barrier question', pin: 'barrier question open', c: 'before the doping question', tun: 'doping question open' } },
    },

    derived: v => {
      const c = CT.contact({ metal: v.metal, type: v.type, N: v.N });
      const jf = CT.current(c, 0.1).J, jr = CT.current(c, -0.1).J;
      return { c, a: CT.at(c, v.V), ratio: jr < 0 ? jf / -jr : Infinity };
    },

    draw(p, v, w) {
      const c = v.c, a = v.a, s = c.s, quiz = quizOf(v, w);
      const hideIV = quiz === 'intro' || quiz === 'iv', hidePin = hideIV || quiz === 'b' || quiz === 'pin', hideTun = quiz !== 'none';
      const colMaj = v.type === 'n' ? C.blue : C.red;
      const sub = v.type === 'n' ? 'Bn' : 'Bp';

      // ---------------------------------------------------------- heading
      p.text(REGIME[c.regime][0], XM0, 5.02, { size: 0.32, bold: true, color: regimeColor(c.regime) });
      p.text(`V = ${bias(v.V)}: ${a.W > 0 ? `W = ${nmf(a.W)}` : 'flat band'}`, XM0, 4.66, { size: T_LAB, color: C.text });
      p.text(`φ_{${sub}} = ${volt(c.phiB)},  V_{bi} = ${volt(c.Vbi)}`, XS1, 4.66, { size: T_LAB, color: C.greyA, align: 'right' });

      // ---------------------------------------------------------- band diagram: electron energy, Fermi level of the metal = 0
      const ke = (BY1 - BY0) / (2 * EW), YE = E => (BY0 + BY1) / 2 + Math.max(-EW, Math.min(EW, E)) * ke;
      // depth window: set by contact and doping (the widest layer the bias slider can make), not by the bias
      // (the label below names the window the figure settles on, not the values it glides through)
      const XDT = w.nice('xd', X_LIST, 1.25 * CT.width(c.phiB - VMIN + c.xi, c.N)), XD = w.smooth('xd', XDT, { log: true });   // nm
      const kx = (XS1 - XI) / XD, XX = x => XI + Math.min(x, XD) * kx;
      const bend = x => (a.W > 0 && x < a.W ? a.Eb * (1 - x / a.W) ** 2 : 0);
      const Emaj = x => s * (v.V - c.xi + bend(x)), EFs = s * v.V;
      const mm = v.metal === 'au' ? MAT.gold : MAT.metal;
      p.box(XM0, BY0, XI, BY1, { fill: mm.fill, fillAlpha: 0.22, stroke: null, noOcc: true });
      p.box(XI, BY0, XS1, BY1, { fill: MAT.si.fill, fillAlpha: 0.22, stroke: null, noOcc: true });
      p.text(c.m.short, (XM0 + XI) / 2, BY1 + 0.17, { size: 0.18, color: C.muted, align: 'center' });
      p.text(`${v.type}-type silicon, ${conc(v.N)}`, (XI + XS1) / 2, BY1 + 0.17, { size: 0.18, color: C.muted, align: 'center' });
      const yTop = YE(s * c.phiB);
      p.clip(XM0, BY0, XS1, BY1, () => {
        // metal: filled states up to its Fermi level
        p.box(XM0, BY0, XI, YE(0), { fill: mm.fill, fillAlpha: 0.6, stroke: null, noOcc: true });
        p.line(XM0, yTop, XI, yTop, { color: C.purple, width: 1.2, dash: DOT, noOcc: true });
        // where the carriers cross: energy distribution of the current, height normalised
        { const d = a.d, pts = [[XI, YE(s * (v.V - c.xi + d.e[0]))]];
          for (let i = 0; i < d.e.length; i++) pts.push([XI - SHAPE * d.w[i], YE(s * (v.V - c.xi + d.e[i]))]);
          pts.push([XI, YE(s * (v.V - c.xi + d.e[d.e.length - 1]))]);
          p.polygon(pts, { fill: colMaj, fillAlpha: 0.4, stroke: null, noOcc: true });
          p.path(pts.slice(1, -1).filter((q, i) => d.w[i] > 0.004 || (d.w[i + 1] || 0) > 0.004 || (d.w[i - 1] || 0) > 0.004), { color: colMaj, width: 2, noOcc: true }); }
        p.line(XM0, YE(0), XI, YE(0), { color: C.gold, width: 2.4, dash: [0.12, 0.06] });
        // silicon
        if (Math.abs(v.V) * ke > 0.03) p.line(XI, YE(0), XS1, YE(0), { color: C.gold, width: 1.2, dash: DOT, noOcc: true });
        const band = k => { const out = []; for (let i = 0; i <= 120; i++) { const x = XD * i / 120; out.push([XI + x * kx, YE(Emaj(x) - k)]); } return out; };
        p.path(band(0), { color: C.text, width: 3 });
        p.path(band(s * CT.Eg), { color: C.text, width: 3 });
        p.line(XI, YE(EFs), XS1, YE(EFs), { color: C.gold, width: 2.4, dash: [0.12, 0.06] });
      });
      p.box(XM0, BY0, XS1, BY1, { stroke: C.axis, width: 1.5, fill: null });
      p.line(XI, BY0, XI, BY1, { color: C.axis, width: 1.2, noOcc: true });
      // band labels at the right edge (bulk values), kept apart
      { const GAP = 0.27, EcB = s > 0 ? Emaj(XD) : Emaj(XD) + CT.Eg, EvB = EcB - CT.Eg;
        const cl = y => Math.max(BY0 + 0.1, Math.min(BY1 - 0.1, y));
        const L = [['E_c', cl(YE(EcB)), C.text, EcB], ['E_F', cl(YE(EFs)), C.gold, EFs], ['E_v', cl(YE(EvB)), C.text, EvB]];
        L.sort((u, t) => t[1] - u[1]);
        const want = L.map(l => l[1]);
        for (let i = 1; i < L.length; i++) L[i][1] = Math.min(L[i][1], L[i - 1][1] - GAP);
        const shift = Math.max(0, (want[L.length - 1] - L[L.length - 1][1]) / 2);
        // a band edge that has left the energy window (heavy doping under reverse bias) has no line to name
        for (const [t, y, colr, E] of L) p.text(t, XS1 + 0.1, y + shift, { size: T_LAB, color: colr, alpha: Math.abs(E) <= EW ? 1 : 0.001 }); }
      p.place('E_F', [[XM0 + 0.08, YE(0) - 0.19, 'left'], [XM0 + 0.08, YE(0) + 0.19, 'left']], { size: T_FOOT, color: C.gold, key: 'efm', bg: true, bgAlpha: 1 });
      // barrier height: between the Fermi level of the metal and the band edge at the interface
      { const ax = XM0 - 0.2;
        p.line(XM0 - 0.34, YE(0), XM0, YE(0), { color: C.purple, width: 1.4 });
        p.line(XM0 - 0.34, yTop, XM0, yTop, { color: C.purple, width: 1.4 });
        p.arrow(ax, YE(0), ax, yTop, { color: C.purple, width: 2, head: 0.14, both: true });
        p.text(`qφ_{${sub}}`, XM0 - 0.34, BY0 - 0.2, { size: T_FOOT, color: C.purple }); }
      // qV between the two Fermi levels, in the right margin
      { const ax = XS1 + 0.66, on = Math.abs(v.V) * ke > 0.12;
        if (on) { p.line(XS1 + 0.5, YE(0), ax + 0.08, YE(0), { color: C.gold, width: 1.2, dash: DOT }); p.arrow(ax, YE(0), ax, YE(EFs), { color: C.gold, width: 2, head: 0.12 }); }
        p.text('qV', ax + 0.14, (YE(0) + YE(EFs)) / 2, { size: T_FOOT, color: C.gold, alpha: on ? 1 : 0.001 }); }
      // depth: W of the depletion approximation and the window
      if (a.W * kx > 0.5) p.dim(XI, BY0 - 0.2, XX(a.W), BY0 - 0.2, '', { color: C.teal });
      p.text('W', XX(a.W) + 0.1, BY0 - 0.2, { size: T_FOOT, color: C.teal, alpha: a.W * kx > 0.5 ? 1 : 0.001 });
      p.box(XM0 - 0.34, BY0 - 0.54, XM0 - 0.14, BY0 - 0.38, { fill: colMaj, fillAlpha: 0.4, stroke: colMaj, width: 1.5, noOcc: true });
      p.text(`where the ${who(v)} cross`, XM0 - 0.06, BY0 - 0.46, { size: T_FOOT, color: C.text });
      p.text(`depth shown: ${nmf(XDT)}`, XS1, BY0 - 0.46, { size: T_FOOT, color: C.muted, align: 'right' });

      // ---------------------------------------------------------- the width on a fixed scale
      { const RX = x => XM0 + (Math.log10(x) - Math.log10(RW0)) / (Math.log10(RW1) - Math.log10(RW0)) * (XS1 - XM0);
        if (!hideTun) {
          p.box(XM0, RY - 0.07, RX(CT.W_TUNNEL), RY + 0.07, { fill: C.teal, fillAlpha: 0.45, stroke: null, noOcc: true });
          p.text(`up to ${CT.W_TUNNEL} nm: thin enough to tunnel`, XM0, RY + 0.37, { size: T_FOOT, color: C.teal });
        }
        p.line(XM0, RY, XS1, RY, { color: C.axis, width: 2, cap: 'butt' });
        for (const [t, lab] of [[1, '1 nm'], [10, '10 nm'], [100, '100 nm'], [1000, '1 µm']]) {
          p.line(RX(t), RY - 0.07, RX(t), RY + 0.07, { color: C.axis, width: 1.5 });
          p.text(lab, RX(t), RY - 0.12, { size: T_FOOT, color: C.muted, align: 'center', baseline: 'top' });
        }
        p.text('W on a fixed log scale', XS1, RY + 0.37, { size: T_FOOT, color: C.muted, align: 'right' });
        if (a.W > 0) { const x = RX(Math.max(RW0, Math.min(RW1, a.W)));
          p.polygon([[x, RY + 0.02], [x - 0.09, RY + 0.19], [x + 0.09, RY + 0.19]], { fill: C.teal, stroke: null }); } }

      // ---------------------------------------------------------- measured barrier heights against the work function
      { const ax = p.axes({ x: KX, y: KY0, w: KW, h: KH, xr: [3.5, 6], yr: [0, 1.2], xticks: [3.5, 4, 4.5, 5, 5.5, 6], yticks: [0, 0.4, 0.8, 1.2], grid: true, size: T_TICK,
          xfmt: x => fmt.num(x, 1), yfmt: y => fmt.num(y, 1), xlabel: 'work function of the metal ψ_M (V)' }).draw();
        p.text(`barrier height φ_{${sub}} (V)`, XM0 - 0.34, KY0 + KH + 0.62, { size: T_TITLE, color: C.greyA, bold: true });
        // the open circle (aluminium, from the second table) has its key beside the heading: the row below is full
        { const t = 'Al: second source', y = KY0 + KH + 0.62;
          p.alpha(hidePin ? 0.001 : 1, () => { p.text(t, XS1, y, { size: T_KEY, color: C.text, align: 'right' }); p.circle(XS1 - p.measure(t, T_KEY) - 0.2, y, 0.07, { fill: C.bg, stroke: C.text, width: 2 }); }); }
        // key
        { let x = XM0 - 0.34; const y = KY0 + KH + 0.28;
          const item = (draw, t, al) => p.alpha(al, () => { draw(x); p.text(t, x + 0.5, y, { size: T_KEY, color: C.text }); x += 0.5 + p.measure(t, T_KEY) + 0.3; });
          item(x0 => p.line(x0, y, x0 + 0.38, y, { color: C.greyB, width: 2.2, dash: DASH, noOcc: true }), 'ideal contact', 1);
          item(x0 => p.circle(x0 + 0.2, y, 0.07, { fill: C.text, stroke: null }), 'measured', hidePin ? 0.001 : 1);
          item(x0 => p.line(x0, y, x0 + 0.38, y, { color: C.purple, width: 2.2, dash: LONG, noOcc: true }), 'fit to the table', hidePin ? 0.001 : 1);
          p.text(`measured values: ${veilText(quiz, 'pin')}`, XS1, y, { size: T_KEY, color: C.muted, align: 'right', alpha: hidePin ? 1 : 0.001 }); }
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          ax.plot(x => CT.idealPhi(x, v.type), { color: C.greyB, width: 2.2, dash: DASH, samples: 2 });
          if (!hidePin) {
            ax.plot(x => CT.pinnedPhi(x, v.type), { color: C.purple, width: 2.2, dash: LONG, samples: 2 });
            p.line(ax.x + ax.w - 0.3, ax.Y(c.phiB), ax.x + ax.w, ax.Y(c.phiB), { color: C.yellow, width: 3.5, cap: 'butt' });
          }
        });
        if (!hidePin) {
          // the table of eight metals, and aluminium from the second source as an open circle
          const key = v.type, pts = CT.HU_44.filter(m => m[key] !== undefined);
          for (const m of pts) ax.dot(m.psi, m[key], { color: C.text, r: 0.065 });
          p.circle(ax.X(AL.psi), ax.Y(AL[key]), 0.07, { fill: C.bg, stroke: C.text, width: 2 });
          p.reserve(ax.X(AL.psi) - 0.08, ax.Y(AL[key]) - 0.08, ax.X(AL.psi) + 0.08, ax.Y(AL[key]) + 0.08, 'dot');
          if (c.m.psi !== null) p.circle(ax.X(c.m.psi), ax.Y(c.phiB), 0.15, { fill: null, stroke: C.yellow, width: 2.6 });
          // names: metals that share a place share a label
          const groups = [];
          for (const m of pts.concat([{ m: 'Al', psi: AL.psi, [key]: AL[key] }])) {
            const g = groups.find(q => Math.abs(q.psi - m.psi) < 0.03 && Math.abs(q.y - m[key]) < 0.05);
            if (g) g.names.push(m.m); else groups.push({ psi: m.psi, y: m[key], names: [m.m] });
          }
          for (const g of groups) {
            const t = g.names.join(', '), at = NAME_AT[key + g.names[0]];
            if (at) {
              const x = ax.X(g.psi), y = ax.Y(g.y);
              if (at[4]) p.line(x + at[4][0], y + at[4][1], x + at[4][2], y + at[4][3], { color: C.greyB, width: 1.2 });
              p.text(t, x + at[0], y + at[1], { size: T_FOOT, color: C.text, align: at[2], baseline: at[3] });
            }
            else ax.place(t, ax.around(g.psi, g.y, 0.11).concat(ax.around(g.psi, g.y, 0.24)), { size: T_FOOT, color: C.text, key: `m${key}${g.names[0]}` });
          }
          p.text(`${c.m.short}: ${volt(c.phiB)}`, ax.x + ax.w + 0.08, ax.Y(c.phiB), { size: T_FOOT, color: C.yellow });
        }
        p.text('Energies and depth to scale; metal width not.', XM0 - 0.34, -5.18, { size: T_FOOT, color: C.muted }); }

      // ---------------------------------------------------------- I–V curve
      { const iv = ivOf(c, v);
        let need = 0; for (let i = 0; i <= NV; i++) need = Math.max(need, Math.abs(iv.J[i]));
        const RT = w.nice('jr', J_LIST, 1.08 * need), R = w.smooth('jr', RT, { log: true });
        const ex = Math.floor(Math.log10(RT) + 1e-9), unit = 10 ** ex;
        const tickOf = y => { const f = y / (R / unit); return String(+(f * RT / unit).toPrecision(2)).replace('-', '−'); };
        const ax = p.axes({ x: PX, y: 1.35, w: PW, h: 3.0, xr: [VMIN, VMAX], yr: [-R / unit, R / unit], xticks: [-0.2, -0.1, 0, 0.1, 0.2], yticks: [-R / unit, 0, R / unit], yfmt: tickOf, xfmt: x => fmt.num(x, 1),
          grid: true, size: T_TICK, xlabel: 'forward bias V (V)' }).draw();
        p.text(hideIV ? 'current density J' : `current density J (10${fmt.sup(ex)} A/cm²)`, PX, 5.02, { size: T_TITLE, color: C.greyA, bold: true });
        // key
        { let x = PX + PW; const y = 4.68;
          for (const k of [{ label: 'thermionic emission only', color: C.greyB, dash: DASH }, { label: 'this model', color: C.teal }]) {
            x -= p.measure(k.label, T_KEY); p.text(k.label, x, y, { size: T_KEY, color: C.text }); p.line(x - 0.5, y, x - 0.12, y, { color: k.color, width: 2.6, dash: k.dash, noOcc: true }); x -= 0.5 + 0.3; } }
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          ax.hline(0, { color: C.axis, width: 1.3, dash: null });
          ax.vline(0, { color: C.axis, width: 1.3, dash: null });
          ax.vline(v.V, { color: C.yellow, width: 1.6, dash: null });
        });
        if (!hideIV) {
          // beyond flat band the junction no longer limits the current: that part is dotted
          const cut = Math.min(NV, Math.max(0, Math.floor((c.Vbi - VMIN) / (VMAX - VMIN) * NV)));
          const sc = arr => arr.map(j => j / unit);
          p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
            ax.curve(iv.V.slice(0, cut + 1), sc(iv.JTE.slice(0, cut + 1)), { color: C.greyB, width: 2, dash: DASH });
            ax.curve(iv.V.slice(0, cut + 1), sc(iv.J.slice(0, cut + 1)), { color: C.teal, width: 3 });
            if (cut < NV) ax.curve(iv.V.slice(cut), sc(iv.J.slice(cut)), { color: C.teal, width: 2, dash: DOT });
          });
          p.text('dotted: beyond flat band, not modelled', PX, 0.36, { size: T_FOOT, color: C.muted, alpha: cut < NV ? 1 : 0.001 });
        } else p.text(`the curve: ${veilText(quiz, 'iv')}`, PX, 0.36, { size: T_FOOT, color: C.muted });
        if (Math.abs(a.J) <= R) ax.dot(v.V, a.J / unit, { color: C.teal, r: 0.08 }); }

      // ---------------------------------------------------------- specific contact resistance against the doping
      { const rc = rcOf(v);
        const ax = p.axes({ x: PX, y: -4.1, w: PW, h: 3.05, xr: [NMIN, 1e21], yr: [1e-10, 1e8], xlog: true, ylog: true, yticks: [1e-9, 1e-6, 1e-3, 1, 1e3, 1e6], grid: true, size: T_TICK, xlabel: 'doping N (cm⁻³)' }).draw();
        p.text('specific contact resistance ρ_c (Ω·cm²)', PX, -0.14, { size: T_TITLE, color: C.greyA, bold: true });
        { let x = PX + PW; const y = -0.5;
          p.alpha(hideTun ? 0.001 : 1, () => { for (const k of [{ label: 'Hu’s estimate', color: C.purple, dash: LONG }, { label: 'measured (TiSi₂ contact, Hu)', color: C.text, dash: DOT }]) {
            x -= p.measure(k.label, T_KEY); p.text(k.label, x, y, { size: T_KEY, color: C.text }); p.line(x - 0.5, y, x - 0.12, y, { color: k.color, width: 2.2, dash: k.dash, noOcc: true }); x -= 0.5 + 0.3; } });
          p.text(`the rest of the curve: ${veilText(quiz, 'tun')}`, PX + PW, y, { size: T_KEY, color: C.muted, align: 'right', alpha: hideTun ? 1 : 0.001 }); }
        const xN = ax.X(v.N), upTo = hideTun ? xN : ax.x + ax.w;
        p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
          ax.hline(rc.te, { color: C.greyB, width: 2, dash: DASH });
          if (!hideTun) {
            ax.vline(CT.NofE00(CT.kT), { color: C.gold, width: 1.5, dash: DOT });
            ax.hline(CT.HU_CONTACT.R * CT.AREA_03, { color: C.text, width: 1.3, dash: DOT });
            ax.curve(rc.N, rc.hu, { color: C.purple, width: 2, dash: LONG });
          }
          ax.vline(v.N, { color: C.yellow, width: 1.6, dash: null });
        });
        p.clip(ax.x, ax.y, upTo, ax.y + ax.h, () => ax.curve(rc.N, rc.rho, { color: C.teal, width: 3 }));
        p.text('E_{00} = kT', ax.X(CT.NofE00(CT.kT)), ax.y + ax.h + 0.14, { size: T_FOOT, color: C.gold, align: 'center', alpha: hideTun ? 0.001 : 1 });
        ax.dot(v.N, c.rhoc, { color: C.teal, r: 0.08 });
        // the two numbers of the green point in words: the tasks of the tour ask for them, and on a phone the table is out of sight
        // (the row runs from the left end of the first tick label to the right end of the last, which fits the longest values)
        p.circle(PX - 0.15, -5.18, 0.07, { fill: C.teal, stroke: null });
        p.text(`ρ_c = ${rho(c.rhoc)}`, PX + 0.01, -5.18, { size: T_LAB, color: C.text });
        p.text(`${CT.HU_CONTACT.d} µm contact: R = ${ohm(c.R03)}`, PX + PW + 0.22, -5.18, { size: T_LAB, color: C.text, align: 'right' }); }
    },

    readout: (v, w) => {
      const c = v.c, a = v.a, quiz = quizOf(v, w), hideIV = quiz === 'intro' || quiz === 'iv', hidePin = hideIV || quiz === 'b' || quiz === 'pin';
      const sub = v.type === 'n' ? 'Bn' : 'Bp';
      return MFW.chars([
        ['transport', '', `${REGIME[c.regime][0]}: the ${who(v)} ${REGIME[c.regime][1]}`, undefined, { hl: true }],
        ['barrier height, measured', `φ<sub>${sub}</sub>`, volt(c.phiB), undefined, hidePin ? {} : { f: c.ideal === null ? 'a silicide: no work function in the table' : `ideal contact, ${v.type === 'n' ? 'ψ<sub>M</sub> − χ' : 'E<sub>g</sub>/q − (ψ<sub>M</sub> − χ)'}: ${volt(c.ideal)}` }],
        ['built-in voltage', 'V<sub>bi</sub>', volt(c.Vbi), undefined, { f: `φ<sub>B</sub> − (${v.type === 'n' ? 'E<sub>c</sub> − E<sub>F</sub>' : 'E<sub>F</sub> − E<sub>v</sub>'})/q in the bulk` }],
        ['depletion width', 'W', a.W > 0 ? nmf(a.W) : 'none', undefined, { f: '√(2ε<sub>s</sub>(V<sub>bi</sub> − V)/(qN))' }],
        ['largest field', 'E<sub>max</sub>', `${fmt.sig(a.Emax / 1e6, 3)} MV/cm`, undefined, { f: '2(V<sub>bi</sub> − V)/W, at the interface' }],
        ['characteristic energy', 'E<sub>00</sub>', meV(c.E00), undefined, { f: `(qħ/2)·√(N/(m*ε<sub>s</sub>)); E<sub>00</sub>/kT = ${fmt.sig(c.x, 2)}` }],
        [`most ${who(v)} cross`, '', a.flat ? 'no barrier layer left' : a.below < 0.5 * CT.kT ? 'at the top of the barrier' : `${fmt.num(a.below, 2)} eV below the top`, undefined, {}],
        ['saturation current density', 'J<sub>0</sub>', amp(c.J0), undefined, { f: 'A*T²·exp(−qφ<sub>B</sub>/kT), thermionic emission alone' }],
        ['current density at this bias', 'J', amp(a.J), undefined, a.flat ? { note: 'beyond flat band: not modelled' } : {}],
        hideIV ? ['forward : reverse at ±0.1 V', '', '?', undefined, { note: 'predict it first' }] : ['forward : reverse at ±0.1 V', '', isFinite(v.ratio) ? `${fmt.sig(v.ratio, 2)} : 1` : '–', undefined, { f: `thermionic emission alone: ${fmt.sig(Math.exp(0.1 / CT.kT), 2)} : 1` }],
        ['specific contact resistance', 'ρ<sub>c</sub>', rho(c.rhoc), undefined, { f: `(dJ/dV)⁻¹ at V = 0; thermionic emission alone: ${rho(c.rhocTE)}` }],
        [`contact ${CT.HU_CONTACT.d} µm in diameter`, 'R', ohm(c.R03), undefined, { f: 'ρ<sub>c</sub> divided by its area' }],
      ]);
    },

    steps: [
      { name: 'A barrier at the metal', caption: v => `${v.c.m.short} on ${v.type}-type silicon: a barrier of ${volt(v.c.phiB)}`, set: { metal: 'al', type: 'n', N: N_LIGHT, V: 0, quiz: 'intro' }, duration: 1,
        text: v => `Aluminium on n-type silicon with ${conc(v.N)}. No voltage is applied, so one Fermi level runs through metal and silicon. At the interface the conduction band lies qφ<sub>B</sub> = ${fmt.num(v.c.phiB, 2)} eV above it. This barrier height is a measured value. Next to the metal the silicon has lost its electrons: a depletion layer ${nmf(v.a.W)} wide holds the band bending qV<sub>bi</sub> = ${fmt.num(v.c.Vbi, 2)} eV. The blue shape in the metal shows at which energy electrons cross between the two sides: here at the top of the barrier. Energies and depth are drawn to scale.` },
      { name: 'Forward and reverse', caption: v => `V = ${bias(v.V)}: J = ${amp(v.a.J)}`, from: { metal: 'al', type: 'n', N: N_LIGHT, V: 0, quiz: 'iv' }, set: { V: VF, quiz: 'b' }, duration: 2.5,
        ask: { q: `The metal is made ${fmt.num(VF, 1)} V positive against the silicon. This raises the Fermi level and the bands of the silicon by ${fmt.num(VF, 1)} eV against the metal; the band edge at the interface stays where it is. What happens to the two electron flows across the barrier?`,
          options: ['Both grow by the same factor', `Silicon → metal grows about ${fmt.sig(Math.exp(VF / CT.kT), 2)}-fold, metal → silicon stays as it was`, 'Silicon → metal stays as it was, metal → silicon grows'], correct: 1 },
        text: v => `Seen from the silicon the barrier is now q(V<sub>bi</sub> − V) = ${fmt.num(v.c.Vbi - v.V, 2)} eV high instead of ${fmt.num(v.c.Vbi, 2)} eV, and e<sup>qV/kT</sup> = ${fmt.sig(Math.exp(v.V / CT.kT), 2)} times as many electrons have the energy to pass. Seen from the metal it is still ${fmt.num(v.c.phiB, 2)} eV, so that flow keeps its value J<sub>0</sub> = A*T²·e<sup>−qφ<sub>B</sub>/kT</sup> = ${amp(v.c.J0)} (A* is the Richardson constant, ${CT.A_STAR} A/(cm²K²) here). The difference is the current, J = J<sub>0</sub>(e<sup>qV/kT</sup> − 1): the dashed curve in the upper right plot. With the metal negative the flow from the silicon dies out and only J<sub>0</sub> is left. The contact is a diode, called a Schottky diode. The solid curve is the full model of this page, ${fmt.sig(v.a.J / v.a.JTE, 2)} times the dashed one at this bias; why it lies higher comes later in the tour.` },
      { name: 'Which metal?', caption: 'Measured barrier heights follow the work function only weakly', from: { metal: 'al', type: 'n', N: N_LIGHT, V: 0, quiz: 'pin' }, set: { quiz: 'c' }, duration: 1,
        ask: { q: `A simple rule says: the barrier for electrons, in volts, is the work function of the metal minus the electron affinity of silicon, ${fmt.num(CT.CHI_SI, 2)} V (both are energies divided by the electron charge; the rule is the dashed line in the lower left plot). Platinum has a work function of ${fmt.num(PT.psi, 1)} V, magnesium ${fmt.num(MG.psi, 1)} V, so the rule puts their barriers ${fmt.num(PT.psi - MG.psi, 1)} V apart. What do measurements on n-type silicon show?`,
          options: [`${fmt.num(PT.psi - MG.psi, 1)} V apart, as the rule says`, `${fmt.num(PT.n - MG.n, 1)} V apart: ${fmt.num(MG.n, 1)} V and ${fmt.num(PT.n, 1)} V`, 'No difference: the barrier belongs to the silicon alone'], correct: 1 },
        text: v => `The measured barriers rise by about 0.2 V for each volt of work function, not by one (long dashes: φ<sub>Bn</sub> ≈ 0.7 V + 0.2(ψ<sub>M</sub> − 4.75 V)). The interface between metal and silicon has states in the band gap. They take up charge and hold the Fermi level near one place in the gap whatever the metal. This is called Fermi-level pinning. For aluminium a measured value is ${volt(AL.n)} where the rule gives ${volt(CT.idealPhi(AL.psi, 'n'))}; for magnesium the rule gives no barrier at all, the measurement ${volt(MG.n)}. The figure therefore takes every barrier height from a table of measurements.` },
      { name: 'Holes see the rest', caption: v => `${v.c.m.short}: ${volt(v.c.m.n)} for electrons, ${volt(v.c.m.p)} for holes`, from: { metal: 'au', type: 'n', N: N_LIGHT, V: 0, quiz: 'c' }, set: { type: 'p' }, duration: 1.5,
        ask: { q: `This is gold on n-type silicon: at the interface the conduction band lies ${fmt.num(AU.n, 1)} eV above the Fermi level. The same gold is put on p-type silicon. How high is the barrier that holes meet?`,
          options: [`Also ${fmt.num(AU.n, 1)} V: the barrier belongs to the metal`, `About ${fmt.num(CT.Eg - AU.n, 1)} V: what is left of the band gap`, 'None: a metal attracts holes'], correct: 1 },
        text: v => `Measured: ${volt(AU.p)}. The Fermi level sits at one place in the gap at the interface, ${fmt.num(AU.n, 1)} eV below the conduction band, which leaves about E<sub>g</sub> − ${fmt.num(AU.n, 1)} eV = ${fmt.num(CT.Eg - AU.n, 2)} eV down to the valence band: φ<sub>Bn</sub> + φ<sub>Bp</sub> ≈ E<sub>g</sub>/q. A metal with a high barrier for electrons has a low one for holes. In p-type silicon the bands bend down towards the metal, the depletion layer holds negative acceptor ions, and forward bias means metal negative. J<sub>0</sub> is now ${amp(v.c.J0)}, ${fmt.sci(v.c.J0 / cOf('au', 'n', v.N).J0, 0)} times that of gold on n-type silicon.` },
      { name: 'Heavy doping', caption: v => `N = ${conc(v.N)}: W = ${nmf(v.a.W)}, ρ_c = ${rho(v.c.rhoc)}`, from: { metal: 'al', type: 'n', N: N_LIGHT, V: 0, quiz: 'tun' }, set: { N: N_HEAVY, quiz: 'none' }, duration: 3,
        ask: { q: `Aluminium on n-type silicon again. The doping is raised from ${conc(N_LIGHT)} to ${conc(N_HEAVY)}; the barrier height stays at ${volt(AL.n)}. What changes at the contact?`,
          options: ['Nothing that matters: same barrier, same small current', 'The depletion layer gets so thin that electrons tunnel through it', 'The barrier vanishes, because the Fermi level moves into the conduction band'], correct: 1 },
        text: v => `The depletion width falls as 1/√N: ${nmf(v.a.W)} now, ${nmf(cOf('al', 'n', N_LIGHT).W0)} before. The barrier is as high as ever, but electrons at the Fermi level tunnel through it (the blue shape has moved down). This is field emission. The measure is a characteristic energy E<sub>00</sub> that grows as √N: far below the thermal energy kT the carriers go over the top, far above it they tunnel. Here it is ${meV(v.c.E00)} against kT = ${meV(CT.kT)}. In the plots on the right the specific contact resistance has fallen from ${rho(cOf('al', 'n', N_LIGHT).rhoc)} to ${rho(v.c.rhoc)}, and the I–V curve is nearly the same in both directions (${fmt.sig(v.ratio, 2)} : 1 at ±0.1 V). The diode has become an ohmic contact. That is why contacts are made on n⁺ and p⁺ regions.` },
      { name: 'How much doping?', view: 'right', caption: v => `${v.c.m.short}, ${conc(v.N)}: ${ohm(v.c.R03)} for a ${CT.HU_CONTACT.d} µm contact`, set: { metal: 'tisi2', type: 'n', N: N_TASK, V: 0, quiz: 'none' }, duration: 1,
        task: v => `A measured contact: TiSi₂ on heavily doped silicon, ${CT.HU_CONTACT.d} µm in diameter, about ${CT.HU_CONTACT.R} Ω (the dotted line in the lower right plot). With ${conc(v.N)} this model gives ${ohm(v.c.R03)}. Raise the <b>Doping</b> until it gives ${CT.HU_CONTACT.R} Ω or less: R is written under that plot.`,
        goal: v => v.metal === 'tisi2' && v.type === 'n' && v.c.R03 <= CT.HU_CONTACT.R, solution: { N: N_SOL },
        text: v => `With ${conc(v.N)} the model gives ρ<sub>c</sub> = ${rho(v.c.rhoc)}, which is ${ohm(v.c.R03)} for this contact. Between ${conc(N_TASK)} and here the doping rose ${fmt.sig(v.N / N_TASK, 2)}-fold and ρ<sub>c</sub> fell ${fmt.sci(cOf('tisi2', 'n', N_TASK).rhoc / v.c.rhoc, 0)}-fold, because ρ<sub>c</sub> ∝ e<sup>qφ<sub>B</sub>/E<sub>00</sub></sup> and E<sub>00</sub> grows as √N. Read the result as an order of magnitude: the mass of the tunnelling electron is known only roughly, and a more detailed model in Hu's textbook gives values two to six times higher.` },
      { name: 'n⁺ and p⁺', view: 'right', caption: v => `${v.c.m.short} on ${v.type}⁺ silicon: φ_B = ${volt(v.c.phiB)}, ρ_c = ${rho(v.c.rhoc)}`, set: { metal: 'al', type: 'p', N: N_PLUS, V: 0, quiz: 'none' }, duration: 1,
        task: v => `Now p⁺ silicon with ${conc(v.N)}. ${cap(v.c.m.name)} gives ρ<sub>c</sub> = ${rho(v.c.rhoc)}. Choose the <b>Contact</b> that gives the lowest ρ<sub>c</sub> on this p⁺ silicon; its value is written under the lower right plot.`,
        goal: v => v.metal === 'ptsi' && v.type === 'p', solution: { metal: 'ptsi' },
        text: v => `${v.c.m.short} has the lowest barrier for holes on the list, ${volt(v.c.phiB)}, and gives ρ<sub>c</sub> = ${rho(v.c.rhoc)}. The barrier height still counts when the carriers tunnel, through e<sup>qφ<sub>B</sub>/E<sub>00</sub></sup>. The same PtSi has the highest barrier for electrons, ${volt(PTSI.n)}: on n⁺ silicon of this doping it would give ${rho(cOf('ptsi', 'n', v.N).rhoc)}, about ${Math.round(cOf('ptsi', 'n', v.N).rhoc / cOf('ti', 'n', v.N).rhoc)} times the value of titanium. No single material is the best contact to both n⁺ and p⁺ silicon.` },
      { name: 'Your turn', caption: 'Between diode and ohmic contact', set: { metal: 'al', type: 'n', N: N_TURN, V: 0, quiz: 'none' }, duration: 1,
        text: v => `Now switch to <b>Explore</b>. The figure is back at aluminium on n-type silicon, with ${conc(N_TURN)}. Raise the doping slowly to 10²⁰ cm⁻³: the blue shape slides below the top of the barrier from about 10¹⁷ cm⁻³ (the heading turns to thermionic-field emission at 4 × 10¹⁷ cm⁻³) and reaches the Fermi level at about 5 × 10¹⁹ cm⁻³. Watch the reverse branch of the I–V curve in the upper right plot grow on the way. Then go down to 10¹⁶ cm⁻³. Even there the solid curve lies above the dashed one: in this model electrons up to about 10 meV below the top already pass through the thin tip of the barrier. At that doping try the other contacts: from titanium (barrier ${volt(CT.CONTACTS.ti.n)}) to PtSi (${volt(PTSI.n)}) the saturation current J<sub>0</sub> in the table falls by a factor of ${fmt.sci(cOf('ti', 'n', N_LIGHT).J0 / cOf('ptsi', 'n', N_LIGHT).J0, 1)}.` },
    ],
  });
}());
