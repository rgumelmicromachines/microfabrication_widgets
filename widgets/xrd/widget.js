/* X-ray diffraction, θ–2θ scan. Left: the diffractometer with tube and detector at the angle θ to the sample
   (angles true), and below it two rays reflected by neighbouring lattice planes with their wavelength, on one scale.
   Right: the scan (one line per reflection) and the reflection nearest to the detector enlarged, with its line
   shape. Topic: characterization. */
(function () {
  const { C, fmt, MAT } = MFW;
  const XR = MFW_XRD, RAD = Math.PI / 180;
  const deg = (x, d = 2) => `${fmt.num(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x, d)}°`;
  const ang = (x, d = 3) => `${fmt.num(x, d)} Å`;
  const nm = x => (x >= 999.5 ? `${fmt.sig(x / 1000, 3)} µm` : `${fmt.sig(x, 3)} nm`);
  const pct = (x, d = 0) => `${fmt.num(100 * x, d)} %`;
  const lam = (x, d = 2) => `${fmt.num(x, d)} λ`;
  const r2 = x => Math.round(x * 100) / 100;
  const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '.': '.' };
  const sub = x => String(+x.toFixed(2)).split('').map(c => SUB[c] || c).join('');
  const alloy = x => `Si${sub(1 - x)}Ge${sub(x)}`;
  const SHORT = { powder: 'Si powder', w100: 'Si wafer (100)', w110: 'Si wafer (110)', w111: 'Si wafer (111)', al: 'Al film', sige: 'SiGe on Si (100)' };
  const isSi = v => XR.SAMPLES[v.sample].lattice === 'diamond';
  const isPoly = v => !!XR.SAMPLES[v.sample].poly;
  const isLayer = v => !!XR.SAMPLES[v.sample].layer;
  const absF = r => (r.F === 0 ? '0' : Math.abs(r.F - 8) < 1e-6 ? '8 f' : Math.abs(r.F - 4) < 1e-6 ? '4 f' : '4√2 f');
  // tour only: the scan is drawn as far as the detector has come (rec), and the line of the layer stays hidden
  // while the question about it is open. Explore ignores what a step has left in these two values.
  const inTour = () => { for (const g of MFW.instances) return g.mode === 'tour'; return false; };

  // ---------------------------------------------------------- numbers of the tour, all from the model
  const CU = XR.ANODES.cu.lam;
  const SI = XR.reflections('diamond', XR.A_SI, CU, 'si'), si = l => SI.find(r => r.label.split('/').includes(l));
  const AL = XR.reflections('fcc', XR.A_AL, CU, 'al');
  const T111 = r2(si('111').tt), T200 = r2(si('200').tt), T220 = r2(si('220').tt), T400 = r2(si('400').tt), TAL = r2(AL[0].tt);
  const X_ASK = 0.2, TLAY = r2(XR.layer(X_ASK, 0, CU).tt);
  const SPLIT = 1;                                                       // task: the layer line this far below the Si line (°)
  const X_SOL = Math.round(XR.xFromSplit(-SPLIT, CU) / 0.005) * 0.005;
  const W_TARGET = 0.5;                                                  // task: width of the Al 111 line (°)
  const L_SOL = XR.sizeFromWidth(W_TARGET - XR.WI_DEFAULT, CU, AL[0].th);
  const BASE = { sample: 'powder', anode: 'cu', L: XR.SRM_DOMAIN, wi: XR.WI_DEFAULT, marks: false, x: X_ASK, R: 0, hf: 100, quiz: 'none' };

  // ---------------------------------------------------------- what the detector sees, in words
  const headOf = st => (st.kind === 'peak' ? `Reflection ${st.sel.name}: waves in step`
    : st.kind === 'layer' ? `Layer reflection ${st.sel.name}: waves in step`
      : st.kind === 'cancelled' ? `${st.sel.name}: cancelled by the second atom`
        : st.flank ? `Flank of the ${st.sel.name} line: nearly in step`
          : st.remark ? `${st.remark.label} planes are tilted ${deg(st.remark.tilt, 1)}: no reflection`
            : 'No reflection at this angle');
  const statusOf = st => (st.kind === 'peak' ? `on the ${st.sel.name} line`
    : st.kind === 'layer' ? `on the ${st.sel.name} line of the layer`
      : st.kind === 'cancelled' ? `at the angle of ${st.sel.name}, which is cancelled`
        : st.flank ? `on the flank of the ${st.sel.name} line`
          : st.remark ? `no line: ${st.remark.label} planes tilted ${deg(st.remark.tilt, 1)}`
            : 'between the lines');
  // the same for the table: short enough for one line of the value column on a phone
  const statusShort = st => (st.kind === 'peak' ? `on the ${st.sel.name} line`
    : st.kind === 'layer' ? 'on the layer line'
      : st.kind === 'cancelled' ? `line ${st.sel.name} cancelled`
        : st.flank ? `on the ${st.sel.name} flank`
          : st.remark ? `${st.remark.label} planes tilted`
            : 'between the lines');
  const widthText = (v, r) => (r.size > 0 ? `${deg(r.fwhm, r.fwhm < 0.1 ? 3 : 2)} = ${deg(v.wi, 3)} instrument + ${deg(r.size, r.size < 0.1 ? 3 : 2)} size` : `${deg(r.fwhm, 3)}: the instrument alone`);

  // ---------------------------------------------------------- layout (scene units, 4:3 frame: x ±7.11, y ±5.33)
  const LX0 = -6.9;
  const GX = -3.55, GY = 1.55, GR = 2.1;                        // diffractometer: sample centre, radius of the circle
  const BX0 = -6.9, BX1 = -0.75, BY0 = -3.8, BY1 = -0.3;        // two rays on neighbouring planes
  const DP = 1.15, YP = -1.15, OX = -3.7;                       // drawn plane spacing, top plane, point of reflection
  const F1 = -4.08, F2 = -4.38, F3 = -4.68, F4 = -4.98;         // lines of text under it
  const PX = 1.0, PW = 5.9;                                     // plots on the right
  const SY0 = 1.55, SH = 2.7, ZY0 = -4.1, ZH = 3.85;            // scan; enlarged line
  const T_HEAD = 0.32, T_TITLE = 0.24, T_KEY = 0.19, T_TICK = 0.19, T_FOOT = 0.18, T_HKL = 0.17;
  const LAY_DASH = [0.14, 0.08];
  let prevN = null;                                             // reflection chosen last (see nearest() in model.js)

  MFW.widget('#app', {
    title: 'X-ray diffraction: θ–2θ scan',
    aspect: 4 / 3,
    alt: v => {
      const st = v.st, part = v.upto < XR.TT_MAX - 0.5, L = st.all.filter(r => r.present && r.tt <= v.upto), n = L.length;
      return `θ–2θ diffractometer with ${st.A.el} Kα₁ radiation (${ang(st.lam, 4)}) on ${st.S.name}; the detector stands at 2θ = ${deg(v.tt)}, ${statusOf(st)}. `
        + (part ? `The scan is recorded from 20° to ${deg(v.upto)}, the rest is not scanned yet; so far it has ` : 'The scan from 20° to 140° has ') + (n ? `${n} line${n === 1 ? '' : 's'}: ${L.map(r => `${r.name} at ${deg(r.tt)}`).join(', ')}.` : 'no line.')
        + (!st.lay ? '' : st.hideLay ? ` The line of the ${alloy(v.x)} layer is not shown yet.` : st.lay.tt > v.upto ? '' : ` The 400 line of the ${alloy(v.x)} layer stands at ${deg(st.lay.tt)}, ${deg(Math.abs(st.lay.dtt))} below the silicon line.`)
        + ` Planes drawn: ${st.kind === 'layer' ? 'layer ' : ''}${st.sel.name}, spacing ${ang(st.dNow, 4)}, path difference of neighbouring planes ${lam(st.pd, 3)}.`;
    },
    source: 'Line positions: Bragg’s law, 2d·sin θ = λ, with d = a/√(h² + k² + l²) (M. Birkholz, <i>Thin Film Analysis by X-Ray Scattering</i>, 2006, ch. 1). Silicon: a = 5.431 020 511 Å (CODATA 2022); aluminium: a = 4.049 Å (Birkholz). Cu Kα₁ = 1.540 5929 Å as in the NIST certificate of the silicon powder SRM 640f, whose table of line positions the model returns within 0.001° when given that powder’s lattice parameter. Which lines exist: structure factor of the diamond and of the face-centred cubic cell. Powder and film line heights: |F|²·multiplicity·Lorentz-polarization factor with tabulated atomic scattering factors (B. D. Cullity, <i>Elements of X-Ray Diffraction</i>, 1956, eq. 4-12 and Appendix 8), without thermal vibration and absorption. Line width: Scherrer formula (Cullity eq. 3-13) plus an instrument width, which is a free parameter. Wafer and layer: positions only, heights not modelled. Si₁₋ₓGeₓ as in the lesson “Heteroepitaxy”. Angles in the diffractometer sketch are true, its parts are schematic; planes, rays and wavelength in the lower panel are on one scale.',
    freeText: v => `Explore – detector ${statusOf(v.st)}. Turn the <b>Detector angle</b> through the scan and watch the two rays fall in and out of step. Then change the <b>Sample</b>: a wafer keeps only the planes parallel to its surface, the aluminium film has other lines, and the SiGe layer puts a second line beside that of silicon.`,

    params: {
      tt: { value: T111, min: XR.TT_MIN, max: XR.TT_MAX, step: 0.01, label: 'Detector angle 2<i>θ</i>', format: x => deg(x) },
      sample: { value: 'powder', label: 'Sample', options: { powder: 'Silicon powder (grains in all orientations)', w100: 'Silicon wafer (100)', w110: 'Silicon wafer (110)', w111: 'Silicon wafer (111)', al: 'Aluminium film (polycrystalline)', sige: 'SiGe layer on a silicon wafer (100)' } },
      anode: { value: 'cu', label: 'X-ray tube anode (Kα₁ line)', options: Object.fromEntries(Object.entries(XR.ANODES).map(([k, a]) => [k, `${a.el}: λ = ${fmt.num(a.lam, 4)} Å`])) },
      marks: { value: false, label: 'Mark the lines cancelled by silicon’s second atom per lattice point', when: isSi },
      L: { value: XR.SRM_DOMAIN, min: 10, max: 1000, log: true, label: 'Crystallite size <i>L</i>', format: nm, when: isPoly },
      x: { value: X_ASK, min: 0, max: XR.X_MAX, step: 0.005, label: 'Germanium fraction <i>x</i>', format: x => fmt.num(x, 3), when: isLayer },
      R: { value: 0, min: 0, max: 1, step: 0.01, label: 'Relaxation of the layer <i>R</i>', format: x => pct(x), when: isLayer },
      hf: { value: 100, min: 10, max: 1000, log: true, label: 'Layer thickness', format: nm, when: isLayer },
      wi: { value: XR.WI_DEFAULT, min: 0.02, max: 0.3, log: true, label: 'Instrument width (free parameter)', format: x => deg(x, 3) },
      rec: { value: XR.TT_MAX, min: XR.TT_MIN, max: XR.TT_MAX, hidden: true },
      quiz: { value: 'none', hidden: true, options: { none: 'none', layer: 'line of the layer hidden' } },
    },

    // ly: the layer also when another sample is chosen, so that the texts of the tour never lack it
    derived: v => { const tour = inTour(), st = XR.state({ ...v, hideLayer: tour && v.quiz === 'layer' }, prevN); prevN = st.sel.N; return { st, upto: tour ? v.rec : Infinity, ly: st.lay || { ...XR.layer(v.x, v.R, st.lam), fwhm: v.wi + XR.scherrer(v.hf, st.lam, XR.layer(v.x, v.R, st.lam).th) } }; },

    draw(p, v, w) {
      const st = v.st, sel = st.sel, lay = st.lay, th = st.th, t = th * RAD;
      const rec = v.upto, hideLay = st.hideLay, showLay = !!lay && !hideLay;
      // enlarged plot: the room around the line grows in steps and glides, the line itself keeps its place
      const zk = `z${sel.N}`, win = XR.windowOf(st.zoom.c, w.smooth(`${zk}l`, w.nice(`${zk}l`, XR.WIN_STEPS, st.zoom.lo)), w.smooth(`${zk}h`, w.nice(`${zk}h`, XR.WIN_STEPS, st.zoom.hi)));
      const cs = Math.cos(t), sn = Math.sin(t);
      const hue = st.kind === 'peak' ? C.teal : st.kind === 'layer' ? C.purple : st.kind === 'cancelled' ? C.red : C.text;

      // ---------------------------------------------------------- heading
      p.text(headOf(st), LX0, 5.02, { size: T_HEAD, bold: true, color: hue });
      p.text(`Detector at 2θ = ${deg(v.tt)}: both beams at θ = ${deg(th)} to the surface.`, LX0, 4.66, { size: 0.2, color: C.text });

      // ---------------------------------------------------------- diffractometer (angles true, parts schematic)
      p.arc(GX, GY, GR, 0, 180, { color: C.grid, width: 1.5 });
      // sample: a plate whose upper face is the surface
      { const top = st.S.el === 'al' ? MAT.metal : MAT.si, hw = 0.85;
        p.box(GX - hw, GY - 0.2, GX + hw, GY, { fill: st.S.el === 'al' ? MAT.glass.fill : top.fill, stroke: st.S.el === 'al' ? MAT.glass.stroke : top.stroke, width: 1.5, noOcc: true });
        if (st.S.el === 'al') p.box(GX - hw, GY - 0.06, GX + hw, GY, { fill: MAT.metal.fill, stroke: MAT.metal.stroke, width: 1.2, noOcc: true });
        if (lay) p.box(GX - hw, GY - 0.06, GX + hw, GY, { fill: C.purple, fillAlpha: 0.55, stroke: C.purple, width: 1.2, noOcc: true });
        if (st.S.poly && st.S.el === 'si') for (let i = 0; i < 8; i++) p.line(GX - hw + 0.1 + i * 0.21, GY - 0.2, GX - hw + 0.22 + i * 0.21, GY, { color: top.stroke, width: 1, noOcc: true }); }
      const tube = [GX - GR * cs, GY + GR * sn], det = [GX + GR * cs, GY + GR * sn];
      // beams: in, out (as strong as the signal), and the incident beam continued
      p.line(tube[0], tube[1], GX, GY, { color: C.yellow, width: 3 });
      p.line(GX, GY, det[0], det[1], { color: C.yellow, width: 3, alpha: 0.12 + 0.88 * st.signal });
      p.line(GX, GY, GX + 1.15 * cs, GY - 1.15 * sn, { color: C.muted, width: 1.5, dash: [0.07, 0.07] });
      p.arc(GX, GY, 1.0, -th, th, { color: C.text, width: 1.5 });
      p.arc(GX, GY, 0.7, 180 - th, 180, { color: C.text, width: 1.5 });
      p.text('2θ', GX + 1.1, GY, { size: 0.2, color: C.text });
      // tube and detector: boxes turned with their arms
      const turned = (c, a, lx, ly) => [[-lx, -ly], [lx, -ly], [lx, ly], [-lx, ly]].map(q => [c[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), c[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)]);
      p.polygon(turned(tube, -t, 0.3, 0.17), { fill: MAT.metal.fill, stroke: MAT.metal.stroke, width: 1.5 });
      p.polygon(turned(det, t, 0.3, 0.17), { fill: C.bg, stroke: C.text, width: 1.5 });
      p.polygon(turned(det, t, 0.3, 0.17), { fill: C.yellow, fillAlpha: st.signal, stroke: null });
      p.text('X-ray tube', tube[0], tube[1] + 0.47, { size: 0.18, color: C.text, align: 'center' });
      p.text('detector', det[0], det[1] + 0.47, { size: 0.18, color: C.text, align: 'center' });
      p.text(`Sample: ${SHORT[v.sample]}`, LX0, 0.98, { size: T_FOOT, color: C.text });
      p.text('Angles true, parts schematic.', LX0, 0.7, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- two rays on neighbouring planes, one scale
      const cancelled = st.kind === 'cancelled', dNow = st.dNow;
      const depth = (cancelled ? 0.5 : 1) * DP, lamU = st.lam * DP / dNow;        // scene units
      const pdDraw = st.pd * depth / DP;                                          // path difference of the two rays drawn, in wavelengths
      p.text(`Inside the crystal: ${st.kind === 'layer' ? 'layer ' : ''}planes (${sel.name}), d = ${ang(dNow, st.kind === 'layer' || dNow < 1.4 ? 4 : 3)}`, LX0, -0.03, { size: 0.2, bold: true, color: C.greyA });
      const mat = st.S.el === 'al' ? MAT.metal : MAT.si;
      p.clip(BX0, BY0, BX1, BY1, () => {
        p.box(BX0, BY0 - 1, BX1, YP, { fill: mat.fill, fillAlpha: 0.35, stroke: null, noOcc: true });
        for (let i = 0; i < 4; i++) p.line(BX0, YP - i * DP, BX1, YP - i * DP, { color: C.text, width: i === 0 ? 2.4 : 1.8, cap: 'butt' });
        if (sel.shift > 0) for (let i = 0; i < 4; i++) { const y = YP - (i + sel.shift) * DP; p.line(BX0 + 1.3, y, BX1, y, { color: cancelled ? C.red : C.greyA, width: cancelled ? 2.2 : 1.6, dash: [0.16, 0.1], cap: 'butt' }); }
        // geometry of the two rays
        const kin = [cs, -sn], kout = [cs, sn], O = [OX, YP], B = [OX, YP - depth], ds = depth * sn;
        const A = [B[0] - ds * kin[0], B[1] - ds * kin[1]], Cc = [B[0] + ds * kout[0], B[1] + ds * kout[1]];
        const wave = (P0, k, s0, s1, ph) => { const n = [-k[1], k[0]], pts = [], N = Math.max(40, Math.ceil(Math.abs(s1 - s0) / lamU * 22));
          for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N, a = 0.085 * Math.sin(2 * Math.PI * (s / lamU - ph)); pts.push([P0[0] + s * k[0] + a * n[0], P0[1] + s * k[1] + a * n[1]]); }
          return pts; };
        const Ls = 9;
        p.path(wave(O, kin, -Ls, 0, 0), { color: C.yellow, width: 2.4 });
        p.path(wave(A, kin, -Ls, 0, 0), { color: C.yellow, width: 2.4 });
        p.path(wave(O, kout, 0, Ls, 0), { color: C.yellow, width: 2.4 });
        p.path(wave(Cc, kout, 0, Ls, pdDraw), { color: C.yellow, width: 2.4 });
        // wave fronts through the point of reflection, and the detour of the lower ray between them
        p.line(O[0], O[1], A[0], A[1], { color: C.muted, width: 1.3, dash: [0.05, 0.06] });
        p.line(O[0], O[1], Cc[0], Cc[1], { color: C.muted, width: 1.3, dash: [0.05, 0.06] });
        p.path([A, B, Cc], { color: C.red, width: 3.4 });
        p.dot(O[0], O[1], { color: C.text, r: 0.055 }); p.dot(B[0], B[1], { color: C.text, r: 0.055 });
      });
      p.box(BX0, BY0, BX1, BY1, { stroke: C.axis, width: 1.5, fill: null });
      // spacing, in the margin where no ray passes
      p.dim(BX0 + 0.4, YP - DP, BX0 + 0.4, YP - 2 * DP, '', { color: C.text });
      p.text('d', BX0 + 0.58, YP - 1.5 * DP, { size: 0.2, color: C.text });
      const step = Math.abs(pdDraw - Math.round(pdDraw));
      p.text(cancelled ? `Detour to the second atom's plane: ${lam(pdDraw)}` : `Detour of the lower ray (red): 2d·sin θ = ${lam(pdDraw)}`, LX0, F1, { size: T_FOOT, color: C.text });
      p.text(cancelled ? 'Half a wave late: the two atoms cancel each other.' : st.on ? 'In step: every plane adds to the reflected wave.' : st.flank ? 'Nearly in step: the waves cancel only in part.' : 'Out of step: over many planes the waves cancel.', LX0, F2, { size: T_FOOT, color: hue });
      p.text(st.S.lattice === 'fcc' ? 'Aluminium: one atom per lattice point, one set of planes.' : sel.shift > 0 ? `Dashed: second atom of each lattice point, ${fmt.num(sel.shift, 2)} d below.` : 'The second atom of silicon lies on the same planes.', LX0, F3, { size: T_FOOT, color: C.text });
      // one scale for planes, rays and wavelength: the bar is 1 Å
      { const t = 'Planes, rays, wavelength: one scale. Bar: 1 Å', x = LX0 + p.measure(t, T_FOOT) + 0.15;
        p.text(t, LX0, F4, { size: T_FOOT, color: C.muted });
        p.line(x, F4, x + DP / dNow, F4, { color: C.text, width: 2.6, cap: 'butt' }); }

      // ---------------------------------------------------------- the scan
      const top = SY0 + SH;
      p.text(`θ–2θ scan: ${SHORT[v.sample]}, ${st.A.el} Kα₁`, PX, 5.02, { size: T_TITLE, bold: true, color: C.greyA });
      // key row
      { const y = 4.66;
        if (lay) {
          let x = PX;
          for (const [name, colr, dash] of [['Si substrate', C.blue, null], ['layer', C.purple, LAY_DASH]]) {
            p.line(x, y, x + 0.45, y, { color: colr, width: 3, dash, noOcc: true }); p.text(name, x + 0.55, y, { size: T_KEY, color: C.text }); x += 0.55 + p.measure(name, T_KEY) + 0.3; }
          p.text('(heights not modelled)', x, y, { size: T_KEY, color: C.muted, alpha: v.marks ? 0.001 : 1 });   // gives way to the key of the marks
        } else p.text(st.S.poly ? 'Line height: relative intensity' : 'Single crystal: heights not modelled', PX, y, { size: T_KEY, color: C.text });
        const mk = 'cancelled, F = 0', xm = PX + PW - p.measure(mk, T_KEY);
        p.alpha(v.marks && isSi(v) ? 1 : 0.001, () => { p.circle(xm - 0.17, y, 0.07, { stroke: C.red, width: 1.8, fill: null }); p.text(mk, xm, y, { size: T_KEY, color: C.text }); }); }
      const axS = p.axes({ x: PX, y: SY0, w: PW, h: SH, xr: [XR.TT_MIN, XR.TT_MAX], yr: [0, 1.45], xticks: [20, 40, 60, 80, 100, 120, 140], yticks: [0, 0.5, 1], size: T_TICK,
        xfmt: x => fmt.num(x, 0), yfmt: y => fmt.num(y, y === 0.5 ? 1 : 0), xlabel: 'detector angle 2θ (°)' });
      // the part shown enlarged below, and the part not scanned yet
      p.box(axS.X(win[0]), SY0, axS.X(win[1]), top, { fill: C.yellow, fillAlpha: 0.16, stroke: null, noOcc: true });
      if (rec < XR.TT_MAX - 0.5) {
        p.box(axS.X(rec), SY0, PX + PW, top, { fill: C.grid, fillAlpha: 0.5, stroke: null, noOcc: true });
        if (PX + PW - axS.X(rec) > 1.7) p.text('not scanned yet', (axS.X(rec) + PX + PW) / 2, axS.Y(0.72), { size: T_KEY, color: C.muted, align: 'center' });
      }
      axS.draw();
      for (const r of st.all) {
        if (r.tt > rec) continue;
        const X = axS.X(r.tt);
        if (r.present) {
          p.line(X, SY0, X, axS.Y(r.height), { color: C.blue, width: r === sel ? 3.6 : 2.6, cap: 'butt' });
          p.text(r.name, X, axS.Y(r.height) + 0.09, { size: T_HKL, color: C.text, rotate: 90 });
        } else if (r.cand && r.cancelled) p.circle(X, SY0 + 0.1, 0.07, { stroke: C.red, width: 1.8, fill: null });
      }
      if (showLay && lay.tt <= rec) p.line(axS.X(lay.tt), SY0, axS.X(lay.tt), axS.Y(XR.LAYER_HEIGHT), { color: C.purple, width: 2.6, dash: [0.1, 0.06], cap: 'butt' });
      // the detector
      { const X = axS.X(v.tt); p.polygon([[X - 0.1, top + 0.2], [X + 0.1, top + 0.2], [X, top + 0.03]], { fill: C.yellow, stroke: C.text, width: 1.2, noOcc: true }); }

      // ---------------------------------------------------------- the nearest reflection enlarged
      const zt = ZY0 + ZH, shown = sel.tt <= rec;
      p.text(`Line ${sel.name} enlarged`, PX, 0.5, { size: T_TITLE, bold: true, color: C.greyA });
      const row = sel.cancelled ? 'No line: the second atom cancels it (F = 0).'
        : lay && sel.N === 16 ? (hideLay ? 'Solid: Si substrate. The layer: after your answer.' : `Solid: Si substrate. Dashed: layer, ${deg(lay.dtt)} from it.`)
          : `Width at half height ${widthText(v, sel)}`;
      p.text(shown ? row : 'Not scanned yet.', PX, 0.14, { size: T_KEY, color: C.text });
      const span = win[1] - win[0], tkS = span > 6.5 ? 2 : 1, tk = []; for (let x = Math.ceil(win[0] / tkS - 1e-6) * tkS; x <= win[1] + 1e-6; x += tkS) tk.push(x);
      const axZ = p.axes({ x: PX, y: ZY0, w: PW, h: ZH, xr: win, yr: [0, 1.15], xticks: tk, yticks: [0, 0.5, 1], grid: true, size: T_TICK,
        xfmt: x => fmt.num(x, 0), yfmt: y => fmt.num(y, y === 0.5 ? 1 : 0), xlabel: '2θ (°); height 1 = top of the line' }).draw();
      const xEnd = Math.min(PX + PW, Math.max(PX, axZ.X(Math.min(rec, win[1]))));
      p.clip(PX, ZY0, xEnd, zt, () => {
        const xs = [], ys = [], yl = [], n = 480;
        for (let i = 0; i <= n; i++) { const x = win[0] + span * i / n, pr = XR.profile(st, x); xs.push(x); ys.push(pr.sub); yl.push(pr.lay); }
        // refine around the centres, where a narrow line has its top
        for (const c of [sel.tt, lay ? lay.tt : NaN]) if (isFinite(c)) for (let i = -30; i <= 30; i++) { const x = c + i * sel.hw / 10; if (x > win[0] && x < win[1]) { const pr = XR.profile(st, x); xs.push(x); ys.push(pr.sub); yl.push(pr.lay); } }
        const ord = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]);
        axZ.curve(ord.map(i => xs[i]), ord.map(i => ys[i]), { color: C.blue, width: 3 });
        if (showLay) axZ.curve(ord.map(i => xs[i]), ord.map(i => yl[i]), { color: C.purple, width: 3, dash: LAY_DASH });
        // width at half height of a line broad enough to show it, and all of it inside the window
        if (sel.present && !(lay && sel.N === 16) && sel.fwhm * PW / span > 0.45 && sel.tt - sel.fwhm / 2 >= win[0] && sel.tt + sel.fwhm / 2 <= win[1]) p.dim(axZ.X(sel.tt - sel.fwhm / 2), axZ.Y(0.5), axZ.X(sel.tt + sel.fwhm / 2), axZ.Y(0.5), '', { color: C.text });
      });
      // the detector: a line in the window, an arrow at its edge when it stands outside
      if (v.tt >= win[0] && v.tt <= win[1]) {
        p.line(axZ.X(v.tt), ZY0, axZ.X(v.tt), zt, { color: C.yellow, width: 2 });
        // the dot rides on the upper of the two curves drawn (their sum is not drawn)
        if (shown) { const pr = XR.profile(st, v.tt); axZ.dot(v.tt, Math.min(1.15, Math.max(pr.sub, pr.lay)), { color: C.yellow, r: 0.085 }); }
      } else {
        const left = v.tt < win[0], X = left ? PX + 0.12 : PX + PW - 0.12, s = left ? -1 : 1, y = axZ.Y(0.8);
        p.polygon([[X, y + 0.13], [X, y - 0.13], [X + s * 0.2, y]], { fill: C.yellow, stroke: C.text, width: 1.2, noOcc: true });
      }
    },

    readout: (v, w) => {
      const st = v.st, sel = st.sel, lay = st.lay, hideLay = st.hideLay, ahead = sel.tt > v.upto, onLay = st.kind === 'layer';
      const N = sel.N, later = { note: 'after your answer' };
      const rows = [
        ['detector', '', statusShort(st), undefined, { hl: true, split: false }],
        ['nearest reflection', 'hkl', sel.name, '', { f: st.Nw ? 'of the planes parallel to the surface' : 'of all planes: every orientation is in the sample' }],
        // the planes the detector is on: those of the layer on its line, else those of the sample itself
        onLay ? ['plane spacing of the layer', 'd', ang(lay.d, 4), undefined, { f: `a<sub>⊥</sub>/√(h² + k² + l²) = ${fmt.num(lay.aPerp, 4)} Å/√${N}; silicon ${ang(sel.d, 4)}` }]
          : ['plane spacing', 'd', ang(sel.d, 4), undefined, { f: `a/√(h² + k² + l²) = ${fmt.num(st.S.a, 4)} Å/√${N}` }],
        ahead ? ['Bragg angle', '2θ<sub>B</sub>', '?', undefined, { note: 'not scanned yet' }]
          : onLay ? ['Bragg angle of the layer', '2θ<sub>B</sub>', deg(lay.tt), undefined, { f: `2·arcsin(λ/2d), λ = ${fmt.num(st.lam, 4)} Å; silicon ${deg(sel.tt)}` }]
            : ['Bragg angle', '2θ<sub>B</sub>', deg(sel.tt), undefined, { f: `2·arcsin(λ/2d), λ = ${fmt.num(st.lam, 4)} Å` }],
        ['detour between neighbouring planes', '2d·sin θ', lam(st.pd, 3), undefined, { f: 'at the detector angle; a reflection needs 1 λ' }],
        ['structure factor', '|F|', absF(sel), '', { f: st.S.lattice === 'fcc' ? '4 atoms of the cell in step' : sel.F === 0 ? 'the second atom of the basis cancels the first' : Math.abs(sel.F - 8) < 1e-6 ? 'all 8 atoms of the cell in step' : 'second atom a quarter wave off' }],
      ];
      if (st.S.poly) rows.push(['line intensity', 'I', sel.present ? fmt.num(sel.rel, 2) : '0', '', { f: `relative to the strongest; multiplicity ${sel.m}, f = ${fmt.num(sel.f, 1)}` }]);
      if (sel.present) rows.push(['line width at half height', 'B', deg(sel.fwhm, sel.fwhm < 0.1 ? 3 : 2), undefined, { f: sel.size > 0 ? `instrument ${deg(v.wi, 3)} + size 0.9λ/(L·cos θ) = ${deg(sel.size, sel.size < 0.1 ? 3 : 2)}` : 'the instrument width: one large crystal' }]);
      if (lay) {
        rows.push(hideLay ? ['layer, lattice parameter along the normal', 'a<sub>⊥</sub>', '?', undefined, later]
          : ['layer, lattice parameter along the normal', 'a<sub>⊥</sub>', ang(lay.aPerp, 4), undefined, { f: `in the plane ${ang(lay.aPar, 4)}; relaxed alloy ${ang(lay.aRel, 4)}; silicon ${ang(XR.A_SI, 4)}` }]);
        rows.push(hideLay ? ['layer line against the silicon line', 'Δ(2θ)', '?', undefined, later]
          : ['layer line against the silicon line', 'Δ(2θ)', deg(lay.dtt), undefined, { f: `layer line at ${deg(lay.tt)}, ${deg(lay.fwhm, lay.fwhm < 0.1 ? 3 : 2)} wide` }]);
        rows.push(['a film this thick', '', lay.zone === 'stable' ? 'stays coherent' : lay.zone === 'meta' ? 'coherent until annealed' : 'relaxes', undefined, { f: isFinite(lay.he) ? `limits of the lesson “Heteroepitaxy”: ${nm(lay.he)} and ${nm(lay.hm)}` : 'no germanium, no misfit: the lesson “Heteroepitaxy” sets no limit' }]);
      }
      return MFW.chars(rows);
    },

    steps: [
      { name: 'Two rays, one angle', caption: 'Tube and detector turn together; a line appears where the rays are in step',
        set: { ...BASE, tt: T111, rec: T111 + 0.6 }, duration: 1,
        text: v => `X-rays of one wavelength, λ = ${ang(v.st.lam, 4)} from a copper tube, fall on silicon powder at the angle θ, and the detector looks at the same angle from the other side. The lower panel shows two rays reflected by neighbouring lattice planes. The lower ray travels farther by the red detour, 2d·sin θ. Here the planes are (111), ${ang(v.st.sel.d)} apart, and at 2θ = ${deg(v.st.sel.tt)} the detour is exactly one wavelength: the rays leave in step, and so do the rays from every plane below. That is Bragg's law, 2d·sin θ = λ. Move the <b>Detector angle</b> a little and watch the rays fall out of step.` },
      { name: 'Closer planes', caption: v => `(${v.st.sel.name}): d = ${ang(v.st.sel.d)}, line at 2θ = ${deg(v.st.sel.tt)}`,
        from: { ...BASE, tt: T111, rec: T111 + 0.6 }, set: { tt: T220, rec: T220 + 0.6 }, duration: 3,
        ask: { q: `The (111) planes are ${ang(si('111').d)} apart and reflect at 2θ = ${deg(T111)}. The next planes of silicon that give a line, (220), lie closer together: ${ang(si('220').d)}. Where does the detector find their line?`,
          options: ['At a smaller angle', 'At a larger angle', 'At the same angle, but weaker'], correct: 1 },
        text: v => `Closer planes make a shorter detour, so the beam has to fall more steeply before the detour is one wavelength again: sin θ = λ/2d. For d = ${ang(v.st.sel.d)} that gives θ = ${deg(v.st.sel.th)}, and the detector stands at 2θ = ${deg(v.st.sel.tt)}. Each line of the scan is one plane spacing, and a = d·√(h² + k² + l²) returns the lattice parameter, ${ang(v.st.S.a)}, from any of them, which is how lattice parameters are measured.` },
      { name: 'A line that is missing', caption: v => `(${v.st.sel.name}): Bragg's law holds, the structure factor is zero`,
        from: { ...BASE, tt: T220, rec: T220 + 0.6 }, set: { tt: T200, marks: true }, duration: 2.5,
        ask: { q: `The (200) planes are ${ang(si('200').d)} apart, so Bragg's law puts a line at 2θ = ${deg(T200)}. Aluminium, which has the same face-centred cubic lattice, shows its 200 line. The scan of silicon has passed ${deg(T200)} and recorded nothing. Why?`,
          options: ['Silicon has a second atom at every lattice point, and its planes lie half-way between', 'The (200) planes are too far apart for this wavelength', 'No grain of the powder has (200) planes parallel to the surface'], correct: 0 },
        text: v => `Silicon is two face-centred lattices, the second one shifted by a quarter of the cube diagonal. Seen along [200], the planes of the second atom (dashed) lie half-way between those of the first. Their detour is ${lam(v.st.pd / 2)} when that of the full spacing is ${lam(v.st.pd)}: the second atom sends its wave half a wave late and cancels the first. The structure factor F, the sum over the eight atoms of the cell, is zero. The same happens for 222, 420 and every line with h + k + l = 4n + 2. Lines with mixed even and odd indices are missing in both silicon and aluminium, because of the face centring.` },
      { name: 'One crystal instead of many', view: 'right', caption: v => `(100) wafer: only ${v.st.all.filter(r => r.present).map(r => r.name).join(', ')} is left`,
        from: { ...BASE, tt: T220, rec: XR.TT_MAX }, set: { sample: 'w100', tt: T400 }, duration: 2.5,
        ask: { q: v => `The powder gives ${v.st.all.filter(r => r.present).length} lines up to 140°, because some grain always has the right planes parallel to the surface. It is now replaced by a (100) wafer: one crystal. What does the same scan show?`,
          options: ['The same lines: the crystal structure is the same', 'One line: only planes parallel to the surface reflect into the detector', 'No line: a single crystal has no grains to reflect'], correct: 1 },
        text: v => `With tube and detector at equal angles, only planes parallel to the surface send their reflection into the detector. A (100) wafer offers (100), (200), (300), (400): 100 and 300 are removed by the face centring, 200 by the second atom, and ${v.st.sel.name} remains, at 2θ = ${deg(v.st.sel.tt)}. The other planes still reflect, but into directions where no detector stands. One θ–2θ scan therefore gives the orientation of a wafer. In a film whose grains prefer one orientation (texture), the lines of that family come out too strong and the others too weak.` },
      { name: 'Which wafer?', view: 'right', caption: v => `${SHORT[v.sample]} at 2θ = ${deg(v.tt)}: ${v.st.on ? `line ${v.st.sel.name}` : 'no line'}`,
        set: { ...BASE, sample: 'w100', tt: T220, rec: XR.TT_MAX }, duration: 1,
        task: `The detector stands at 2θ = ${deg(T220)}, where the powder had its 220 line. The (100) wafer gives nothing there. Choose a wafer as <b>Sample</b> that puts a line under the detector.`,
        goal: v => !!XR.SAMPLES[v.sample].wafer && !isLayer(v) && v.st.kind === 'peak' && Math.abs(v.tt - T220) <= 0.5, solution: { sample: 'w110' },
        text: v => (v.st.on ? `The ${SHORT[v.sample].replace('Si wafer ', '')} wafer has its (${v.st.sel.name}) planes parallel to the surface, ${ang(v.st.sel.d)} apart, and they reflect at 2θ = ${deg(v.st.sel.tt)}.` : v.st.remark ? `In this wafer the {${v.st.remark.label}} planes are tilted by at least ${deg(v.st.remark.tilt, 1)} to the surface, so their reflection misses the detector.` : `Nothing reflects into the detector at 2θ = ${deg(v.tt)}.`)
          + ' A (100) wafer shows 400, a (110) wafer 220 and 440, a (111) wafer 111 and 333: each orientation has its own short list, and one scan tells them apart.' },
      { name: 'A strained layer', view: 'right', caption: v => `Coherent ${alloy(v.x)}: layer line ${deg(Math.abs(v.ly.dtt))} below the silicon line`,
        from: { ...BASE, sample: 'sige', tt: T400, rec: XR.TT_MAX, quiz: 'layer' }, set: { quiz: 'none', tt: TLAY }, duration: 2.5,
        ask: { q: v => `A ${nm(v.hf)} layer of ${alloy(v.x)} is grown on the (100) wafer. Relaxed, its atoms would be ${pct(v.ly.f, 2)} farther apart than in silicon. Grown coherently, the layer keeps the spacing of the substrate in the plane of the wafer. Where is the layer's own 400 line?`,
          options: ['Below the silicon line: squeezed in the plane, the layer stretches along the normal', 'Above the silicon line: the layer is compressed', 'On the silicon line: the layer has taken over the lattice of the substrate'], correct: 0 },
        text: v => `Squeezed in the plane, the layer expands along the surface normal, as any elastic solid does: its lattice parameter there is ${ang(v.ly.aPerp, 4)}, against ${ang(v.ly.aRel, 4)} for the relaxed alloy and ${ang(XR.A_SI, 4)} for silicon. The scan measures exactly this direction. Wider planes reflect at a smaller angle, so the layer line stands at 2θ = ${deg(v.ly.tt)}, ${deg(Math.abs(v.ly.dtt))} below the silicon line. The layer is thin, which makes its line ${deg(v.ly.fwhm)} wide.` },
      { name: 'Read the composition', view: 'right', caption: v => `${alloy(v.x)}: layer line ${deg(Math.abs(v.ly.dtt))} below the silicon line`,
        set: { ...BASE, sample: 'sige', x: 0.05, tt: T400, rec: XR.TT_MAX }, duration: 1,
        task: `On another wafer the line of a coherent layer stands ${deg(SPLIT)} below the silicon line. Set the <b>Germanium fraction</b> until this page shows the same distance (± 0.03°).`,
        goal: v => isLayer(v) && v.R <= 0.005 && Math.abs(v.ly.dtt + SPLIT) <= 0.03, solution: { x: X_SOL },
        text: v => `With x = ${fmt.num(v.x, 3)} the ${v.R > 0.005 ? `${pct(v.R)} relaxed ` : 'coherent '}layer has a<sub>⊥</sub> = ${ang(v.ly.aPerp, 4)}, ${pct(v.ly.strain, 2)} more than silicon, and its line stands ${deg(Math.abs(v.ly.dtt))} below the silicon line. The distance of the two lines gives the germanium fraction of a layer, but only if the layer is known to be coherent. Raise the <b>Relaxation</b> and the same alloy moves its line back towards silicon, so one line cannot tell composition from relaxation.` },
      { name: 'Small grains, broad lines', view: 'right', caption: v => `L = ${nm(v.L)}: the ${v.st.sel.name} line is ${deg(v.st.sel.fwhm)} wide`,
        set: { ...BASE, sample: 'al', tt: TAL, rec: XR.TT_MAX }, duration: 1,
        task: v => `The 111 line of an aluminium film is ${deg(W_TARGET)} wide at half its height. Of that, ${deg(v.wi, 3)} is the instrument and the rest the size of the grains. With the ${nm(v.L)} grains set here the line is ${deg(v.st.sel.fwhm, 3)} wide. Lower the <b>Crystallite size</b> until the line is ${deg(W_TARGET)} wide (± 0.03°).`,
        goal: v => v.sample === 'al' && v.st.sel.N === 3 && Math.abs(v.st.sel.fwhm - W_TARGET) <= 0.03, solution: { L: L_SOL },
        text: v => `A grain ${nm(v.L)} thick holds only ${fmt.sig(v.L * 10 / v.st.sel.d, 2)} planes (${v.st.sel.name}). So few planes do not cancel completely just beside the Bragg angle, and the line spreads: B = 0.9·λ/(L·cos θ) = ${deg(v.st.sel.size, v.st.sel.size < 0.1 ? 3 : 2)} (Scherrer's formula), on top of the ${deg(v.wi, 3)} of the instrument. Read backwards, the width of a line gives the grain size of a film. It stops working once the grains are so large that the instrument width hides their share.` },
      { name: 'Your turn', caption: 'Other wavelengths, other samples', set: { L: L_SOL }, duration: 1,
        text: 'Now switch to <b>Explore</b>. Change the tube to chromium and count how many lines of silicon are left below 140°, and where 111 has gone. Scan the aluminium film and compare its list of lines with that of silicon. Put the SiGe layer back, relax it step by step and watch its line. Widen the <b>Instrument width</b> until it hides a layer of 2 % germanium.' },
    ],
  });
}());
