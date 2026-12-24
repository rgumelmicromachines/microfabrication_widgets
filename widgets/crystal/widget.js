/* The silicon crystal: cubic cell with a plane (hkl), the wafer seen from above with its flats and the traces of the
   {111} planes, and a cut through the wafer that shows the angle of the plane. Topic: substrate. */
(function () {
  const { C, fmt, MAT } = MFW;
  const X = MFW_XTAL;
  // Miller indices. A negative index is the digit with a bar: in the page text a span with an overline (mi), on the
  // canvas a drawn line (mc and T: a "~" in front of the digit marks it), in the text alternative a minus sign (ma).
  const mi = (n, br = '()') => br[0] + n.map(d => (d < 0 ? `<span class="ob">${-d}</span>` : String(d))).join(' ') + br[1];
  const ma = (n, br = '()') => br[0] + n.map(d => (d < 0 ? `−${-d}` : String(d))).join(' ') + br[1];
  const mc = (n, br = '()') => br[0] + n.map(d => (d < 0 ? `~${-d}` : String(d))).join(' ') + br[1];
  /** p.text for a string with barred digits ("~1"). */
  function T(p, str, x, y, o = {}) {
    if (str.indexOf('~') < 0) { p.text(str, x, y, o); return; }
    const parts = str.split('~'), plain = parts.join(''), wOf = q => p._tbox(q, 0, 0, o).total / p.k;
    const x0 = o.align === 'center' ? x - wOf(plain) / 2 : o.align === 'right' ? x - wOf(plain) : x, hgt = p.fs(o.size || 0.3);
    p.text(plain, x0, y, { ...o, align: 'left' });
    let acc = parts[0];
    for (let i = 1; i < parts.length; i++) {
      const a = x0 + wOf(acc), b = a + wOf(parts[i][0]);
      p.line(a + 0.012, y + hgt * 0.5, b - 0.012, y + hgt * 0.5, { color: o.color || C.text, width: o.bold ? 2 : 1.5, cap: 'butt', noOcc: true });
      acc += parts[i];
    }
  }
  const deg = x => (Math.abs(x - Math.round(x)) < 1e-6 ? `${Math.round(x)}°` : `${fmt.num(x, 2)}°`);
  const ang3 = x => `${fmt.num(x, 3)} Å`;
  const e14 = x => `${fmt.num(x / 1e14, 2)} × 10¹⁴ cm⁻²`;
  const root = s => (Number.isInteger(Math.sqrt(s)) ? String(Math.sqrt(s)) : `√${s}`);
  const sumsq = n => n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
  const TYPE = { p: 'p-type', n: 'n-type' };
  const FAMS = [['100', [1, 0, 0]], ['110', [1, 1, 0]], ['111', [1, 1, 1]]];
  const flatsLine = v => (v.size.notch ? 'notch: orientation only, no doping code'
    : !v.Wf.flat ? 'drawn without flats'
    : v.secondary === null ? `one flat only: ${TYPE[v.type]} ${v.Wf.name}`
    : `second flat at ${v.secondary}°: ${TYPE[v.type]} ${v.Wf.name}`);
  const traceLine = v => (v.wafer === '100' ? '{111} traces, 90° apart'
    : v.wafer === '111' ? '{111} traces, 60° apart'
    : '{111} at 90°: traces 70.53° apart');
  const grooveLine = v => (v.sec.parallel ? (v.is111 ? 'the {111} surface stops the etch' : 'the plane is the wafer surface')
    : !v.is111 ? 'angle true, position arbitrary'
    : !v.sec.groove ? 'no groove: the surface is {111} too'
    : v.sec.groove.kind === 'V' ? 'V-groove between two {111} planes'
    : 'trench with {111} walls at 90°');
  // a tour question about the atoms per area is waiting for its answer: the bars of the other planes stay hidden
  const asking = (v, w) => !!(v.quiz && w && w.mode === 'tour');
  const cosLine = v => `cos θ = |n·N| / (|n||N|) = ${Math.abs(X.dot(v.n, v.Wf.N))}/(${root(sumsq(v.n))}·${root(sumsq(v.Wf.N))})`;

  MFW.widget('#app', {
    title: 'Silicon crystal: planes, directions and wafer flats',
    alt: v => (v.valid ? `Cubic cell of silicon with the plane ${ma(v.n)} shaded: spacing ${ang3(v.d)}, ${e14(v.areal)} atoms on it. ${v.Wf.name} wafer, ${v.size.label}, seen from above: ${flatsLine(v)}. The plane makes ${deg(v.tilt)} with the wafer surface${v.tr.parallel ? '' : ` and meets it along ${ma(v.tr.dir, '[]')}`}.` : 'Cubic cell of silicon; the indices (0 0 0) do not describe a plane.'),
    source: 'Geometry of the ideal diamond-cubic crystal with the lattice parameter of silicon from CODATA 2022 (NIST): a = 5.431 020 511 Å. Angles, spacings, atoms and bonds per area follow from the atom positions alone; surfaces are counted as cut from the bulk, without reconstruction. Flats: arrangement after MicroChemicals, “Silicon wafer production and specifications”, Fig. 16; lengths from a supplier’s drawing (TopLine) and a wafer specification (EPFL CMI), not from the SEMI M1 standard itself, which was not read. Drawn on assumption: the {110} flat of the (111) wafer, the position of the notch, no flats on the (110) wafer. The cell is an oblique projection with atoms not to scale; flats are to scale, the notch is enlarged; the cut shows true angles at an arbitrary width.',
    freeText: v => (v.valid ? `Explore – plane ${mi(v.n)} and a ${v.Wf.name} wafer: ${v.tr.parallel ? 'parallel to the surface' : `${deg(v.tilt)} to the surface, trace along ${mi(v.tr.dir, '[]')}`}. Set the <b>Miller indices</b> to turn the plane, and the <b>Wafer</b> to see where the {111} planes come out.` : 'Explore – (0 0 0) is not a plane: at least one index must differ from zero.'),

    params: {
      h: { value: 1, min: -4, max: 4, step: 1, label: 'Miller index <i>h</i>', digits: 0 },
      k: { value: 1, min: -4, max: 4, step: 1, label: 'Miller index <i>k</i>', digits: 0 },
      l: { value: 1, min: -4, max: 4, step: 1, label: 'Miller index <i>l</i>', digits: 0 },
      wafer: { value: '100', label: 'Wafer surface', options: { 100: '(100)', 110: '(110)', 111: '(111)' } },
      type: { value: 'p', label: 'Doping type', options: { p: 'p-type', n: 'n-type' }, when: v => v.wafer !== '110' && !X.SIZES[v.dia].notch },
      dia: { value: '100', label: 'Wafer diameter', options: Object.fromEntries(Object.entries(X.SIZES).map(([k, s]) => [k, s.label + (s.notch ? ' (notch)' : '')])) },
      quiz: { value: false, hidden: true },                                  // tour only: a question about the bars is open
    },

    derived: v => X.state(v),

    draw(p, v, w) {
      const PC = C.gold, TC = C.teal, ask = asking(v, w);                                        // the chosen plane; the {111} family
      // ======================================================== 1 · cubic cell, oblique projection
      const OX = -5.0, OY = -1.3, S = 2.55, KX = 0.42, KZ = 0.27;
      const PR = q => [OX + S * (q[1] - KX * q[0]), OY + S * (q[2] - KZ * q[0])];
      const seg = (a, b, o) => { const A = PR(a), B = PR(b); p.line(A[0], A[1], B[0], B[1], o); };
      p.text(`cubic cell, a = ${fmt.num(X.A_SI, 3)} Å, 8 atoms`, -6.9, 3.72, { size: 0.19, color: C.muted });
      T(p, v.valid ? `plane ${mc(v.n)}: spacing d = ${ang3(v.d)}` : '(0 0 0) is not a plane', -6.9, 3.44, { size: 0.19, color: v.valid ? PC : C.red, bold: true });
      if (v.valid) p.text(`X-ray reflection ${v.n.map(Math.abs).join(' ')}: ${v.allowed ? 'allowed' : 'forbidden in diamond'}`, -6.9, 3.16, { size: 0.19, color: C.text });
      // the angle also here: a phone shows only this part of the figure while the indices are set
      if (v.valid) p.text(v.tr.parallel ? `parallel to the ${v.Wf.name} wafer surface (θ = 0°)` : `θ = ${deg(v.tilt)} to the ${v.Wf.name} wafer surface`, -6.9, 2.88, { size: 0.19, color: C.text });
      // hidden edges (they are the three axes), then the visible ones
      const E = { color: C.grey, width: 1.5, noOcc: true };
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(q => seg([0, 0, 0], q, { ...E, dash: [0.06, 0.06] }));
      const poly = v.valid ? X.planePolygon(v.n).map(PR) : [];
      const atoms = X.cellAtoms().slice().sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
      X.cellBonds().forEach(([a, b]) => seg(a, b, { color: C.grey, width: 2, noOcc: true }));
      atoms.forEach(a => { if (!(v.valid && X.onPlane(v.n, a.p))) { const q = PR(a.p); p.circle(q[0], q[1], 0.075, { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 1.5 }); } });
      if (poly.length >= 3) p.polygon(poly, { fill: PC, fillAlpha: 0.3, stroke: PC, width: 2.5, noOcc: true });
      [[[1, 0, 0], [1, 1, 0]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]],
        [[1, 1, 0], [1, 1, 1]], [[1, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 1]]].forEach(([a, b]) => seg(a, b, E));
      let onIt = 0;
      atoms.forEach(a => { if (v.valid && X.onPlane(v.n, a.p)) { onIt++; const q = PR(a.p); p.circle(q[0], q[1], 0.1, { fill: PC, stroke: C.white, width: 1.5 }); } });
      // axes beyond the cube
      [[[1, 0, 0], '[1 0 0]', -0.3, -0.16, 'center'], [[0, 1, 0], '[0 1 0]', 0, -0.24, 'center'], [[0, 0, 1], '[0 0 1]', 0, 0.2, 'center']].forEach(([q, lab, dx, dy, al]) => {
        const A = PR(q), B = PR(q.map(c => c * 1.17));
        p.arrow(A[0], A[1], B[0], B[1], { color: C.text, width: 1.5, head: 0.13, noOcc: true });
        T(p, lab, B[0] + dx, B[1] + dy, { size: 0.18, color: C.text, align: al });
      });
      if (v.valid) {
        p.text(v.onPlane ? `${e14(v.areal)} atoms on this plane` : 'no atom centre lies on this plane', -6.9, -2.86, { size: 0.19, color: PC, bold: true });
        p.text(v.onPlane ? `${v.onPlane} atoms per ${root(sumsq(v.prim.n)) === '1' ? '' : root(sumsq(v.prim.n)) + '·'}a²; ${onIt ? `${onIt} of the 18 drawn atoms` : 'none of them in this corner'}` : 'the atomic planes lie beside it', -6.9, -3.12, { size: 0.18, color: C.text });
      }
      p.circle(-6.8, -3.42, 0.085, { fill: PC, stroke: C.white, width: 1.5 });
      p.text('on the plane', -6.64, -3.42, { size: 0.18, color: C.text });
      p.circle(-5.3, -3.42, 0.075, { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 1.5 });
      p.text(`other atoms; bond ${ang3(v.bond)}`, -5.14, -3.42, { size: 0.18, color: C.text });
      p.text('oblique projection, atoms not to scale', -6.9, -3.72, { size: 0.18, color: C.muted });

      // ======================================================== 2 · wafer seen from above
      const WX = 0.72, WY = 0.62, WR = 1.95, Wf = v.Wf, sz = v.size, D2R = Math.PI / 180;
      p.text(`${Wf.name} wafer, ${sz.D} mm, from above`, -1.35, 3.72, { size: 0.19, color: C.muted });
      p.text(flatsLine(v), -1.35, 3.44, { size: 0.19, color: C.text, bold: true });
      const flats = [];                                                     // { pos (° on the drawing), half (°), colour }
      if (v.hasFlats) {
        flats.push({ pos: -90, half: X.flatGeometry(sz.D, sz.primary).half, color: C.white });
        if (v.secondary !== null) flats.push({ pos: -90 - v.secondary, half: X.flatGeometry(sz.D, sz.secondary).half, color: C.red });
      }
      const inFlat = a => flats.some(f => { const d = ((a - f.pos) % 360 + 540) % 360 - 180; return Math.abs(d) < f.half; });
      const rim = [];
      for (let a = -90; a < 270; a += 1.5) if (!inFlat(a) && !(sz.notch && Math.abs(a + 90) < 3.4)) rim.push([a, WR]);
      flats.forEach(f => { [-1, 1].forEach(s => { let a = f.pos + s * f.half; while (a < -90) a += 360; while (a >= 270) a -= 360; rim.push([a, WR]); }); });
      if (sz.notch) rim.push([-90 + 3.4, WR], [-90, WR - 0.13], [270 - 3.4, WR]);
      rim.sort((a, b) => a[0] - b[0]);
      const outline = rim.map(([a, r]) => [WX + r * Math.cos(a * D2R), WY + r * Math.sin(a * D2R)]);
      p.polygon(outline, { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 1.5, noOcc: true });
      p.clipPoly(outline, () => {
        const across = (a, off, o) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); p.line(WX - off * s - 2 * WR * c, WY + off * c - 2 * WR * s, WX - off * s + 2 * WR * c, WY + off * c + 2 * WR * s, o); };
        v.ts.angs.forEach(a => { const steep = v.ts.steepAngs.some(q => Math.abs(q - a) < 1e-6);
          for (let i = -3; i <= 3; i++) across(a, i * 0.58, { color: TC, width: 1.5, alpha: 0.75, dash: steep ? null : [0.07, 0.07], noOcc: true }); });
        if (v.valid && !v.tr.parallel) across(v.tr.ang, 0, { color: PC, width: 4, noOcc: true });
      });
      flats.forEach(f => { const a0 = (f.pos - f.half) * D2R, a1 = (f.pos + f.half) * D2R;
        p.line(WX + WR * Math.cos(a0), WY + WR * Math.sin(a0), WX + WR * Math.cos(a1), WY + WR * Math.sin(a1), { color: f.color, width: 4.5, noOcc: true }); });
      // what the lines mean
      let ty = -1.68;
      const row = (colr, dash, str, tc) => { p.line(-1.35, ty, -0.95, ty, { color: colr, width: 3.5, dash, noOcc: true }); T(p, str, -0.85, ty, { size: 0.18, color: tc || C.text }); ty -= 0.27; };
      if (v.hasFlats) {
        row(C.white, null, `primary flat, ${sz.primary} mm, a {110} plane`);
        if (v.secondary !== null) row(C.red, null, `second flat, ${sz.secondary} mm, ${v.secondary}° clockwise`);
        else { p.text('no secondary flat', -0.85, ty, { size: 0.18, color: C.text }); ty -= 0.27; }
      } else {
        p.text(sz.notch ? `notch ${X.NOTCH.depth} mm deep, drawn enlarged` : 'no flat convention found for (110)', -1.35, ty, { size: 0.18, color: C.text }); ty -= 0.27;
        p.text(sz.notch ? 'from 200 mm on: a notch for every type' : 'ask the supplier where the flat is', -1.35, ty, { size: 0.18, color: C.text }); ty -= 0.27;
      }
      row(TC, null, traceLine(v));
      p.text(v.wafer === '100' ? 'along and across the flat' : v.wafer === '111' ? 'a broken wafer leaves triangles' : 'dashed: {111} tilted by 35.26°', -0.85, ty, { size: 0.18, color: C.text }); ty -= 0.27;
      if (v.valid) row(PC, null, v.tr.parallel ? `${mc(v.n)}: parallel to the surface` : `${mc(v.n)}: trace along ${mc(v.tr.dir, '[]')}`);
      // crystal directions on the drawing
      const cx0 = -1.3, cy0 = -1.0;
      p.arrow(cx0, cy0, cx0 + 0.45, cy0, { color: C.text, width: 1.5, head: 0.13, noOcc: true });
      p.arrow(cx0, cy0, cx0, cy0 + 0.45, { color: C.text, width: 1.5, head: 0.13, noOcc: true });
      T(p, mc(X.primitive(Wf.x).n, '[]'), cx0 + 0.25, cy0 - 0.22, { size: 0.18, color: C.text, align: 'center' });
      T(p, mc(Wf.y, '[]'), cx0 + 0.2, cy0 + 0.62, { size: 0.18, color: C.text, align: 'right' });
      p.text(v.hasFlats ? 'flats to scale' : sz.notch ? 'notch not to scale' : 'outline only, no flats', -1.35, -3.72, { size: 0.18, color: C.muted });

      // ======================================================== 3 · cut through the wafer, at right angles to the trace
      const SX0 = 3.15, SX1 = 6.9, SY0 = 0.98, SY1 = 2.72, ys = 2.38, xc = (SX0 + SX1) / 2;
      p.text('cut across the trace: the angle θ', SX0, 3.72, { size: 0.19, color: C.muted });
      if (v.valid) {
        T(p, v.tr.parallel ? `${mc(v.n)} is the wafer surface: θ = 0°` : `${mc(v.n)}: θ = ${deg(v.tilt)} to the surface`, SX0, 3.44, { size: 0.19, color: PC, bold: true });
        T(p, cosLine(v), SX0, 3.16, { size: 0.18, color: C.text });
      }
      // The cut is always looked at from the side on which the plane falls to the right, so the angle sits in one place.
      const x0 = xc - 1.0, x1 = xc + 1.0;
      p.clip(SX0, SY0, SX1, SY1, () => {
        p.material('si', SX0, SY0, SX1, ys, { stroke: null, noOcc: true });
        if (!v.valid) { p.line(SX0, ys, SX1, ys, { color: MAT.si.stroke, width: 2, noOcc: true }); return; }
        if (v.sec.parallel) { p.line(SX0, ys, SX1, ys, { color: PC, width: 4, noOcc: true }); return; }
        const a = v.tilt * D2R, g = v.is111 ? v.sec.groove : null;
        if (g) {
          const other = v.sec.walls.find(q => !X.parallel(q.n, v.prim.n)), b = (other ? other.tilt : 90) * D2R;
          const depth = g.kind === 'V' ? (x1 - x0) / (1 / Math.tan(a) + 1 / Math.tan(b)) : 1.05;
          const floor = g.kind === 'V' ? [[x0 + depth / Math.tan(a), ys - depth]] : [[x0, ys - depth], [x1, ys - depth]];
          const fl = floor[0], fr = floor[floor.length - 1];
          p.polygon([[x0, ys], ...floor, [x1, ys]], { fill: C.bg, stroke: null, noOcc: true });
          p.line(SX0, ys, x0, ys, { color: MAT.si.stroke, width: 2, noOcc: true });
          p.line(x1, ys, SX1, ys, { color: MAT.si.stroke, width: 2, noOcc: true });
          p.material('si3n4', SX0, ys, x0, ys + 0.12, { noOcc: true });
          p.material('si3n4', x1, ys, SX1, ys + 0.12, { noOcc: true });
          if (g.kind === 'trench') p.line(fl[0], fl[1], fr[0], fr[1], { color: MAT.si.stroke, width: 2, noOcc: true });
          p.line(x1, ys, fr[0], fr[1], { color: g.kind === 'V' ? TC : PC, width: g.kind === 'V' ? 3 : 4, noOcc: true });
          p.line(x0, ys, fl[0], fl[1], { color: PC, width: 4, noOcc: true });
        } else {
          p.line(SX0, ys, SX1, ys, { color: MAT.si.stroke, width: 2, noOcc: true });
          p.line(x0, ys, x0 + 5 * Math.cos(a), ys - 5 * Math.sin(a), { color: PC, width: 4, noOcc: true });
        }
        p.arc(x0, ys, 0.45, -v.tilt, 0, { color: C.text, width: 2, noOcc: true });
      });
      if (v.valid) T(p, grooveLine(v), SX0, 0.72, { size: 0.18, color: v.is111 ? TC : C.muted });

      // ======================================================== 4 · atoms and bonds per area of the low-index planes
      const BX0 = 4.25, BX1 = 6.42, BS = (BX1 - BX0) / 14e14, AC = C.blue, BC = C.purple;
      p.text('per cm² of plane (×10¹⁴)', SX0, 0.3, { size: 0.19, color: C.text, bold: true });
      p.box(SX0, -0.08, SX0 + 0.22, 0.08, { fill: AC, stroke: null, noOcc: true });
      p.text('atoms on one plane', SX0 + 0.3, 0, { size: 0.18, color: C.text });
      p.box(SX0, -0.36, SX0 + 0.22, -0.2, { fill: BC, stroke: null, noOcc: true });
      p.text('bonds cut to split the crystal there', SX0 + 0.3, -0.28, { size: 0.18, color: C.text });
      const bars = (y, lab, n, on) => {
        const a = X.arealDensity(n), b = X.bondsCut(n).min.perArea;
        T(p, lab, SX0, y - 0.13, { size: 0.19, color: on ? PC : C.text, bold: on });
        if (ask && !on) { p.text('?', BX0 + 0.12, y - 0.035, { size: 0.24, color: C.muted, bold: true }); return; }
        p.box(BX0, y, BX0 + Math.max(0.02, a * BS), y + 0.19, { fill: AC, stroke: null, noOcc: true });
        p.text(fmt.num(a / 1e14, 2), BX0 + a * BS + 0.08, y + 0.095, { size: 0.17, color: C.text });
        p.box(BX0, y - 0.26, BX0 + b * BS, y - 0.07, { fill: BC, stroke: null, noOcc: true });
        p.text(fmt.num(b / 1e14, 2), BX0 + b * BS + 0.08, y - 0.165, { size: 0.17, color: C.text });
      };
      FAMS.forEach(([f, n], i) => bars(-0.82 - i * 0.66, `{${f}}`, n, v.valid && v.fam === f));
      if (v.valid && !v.fam) bars(-0.82 - 3 * 0.66, mc(v.prim.n), v.prim.n, true);
      else T(p, v.valid ? `${mc(v.n)} belongs to {${v.fam}}` : '', SX0, -0.82 - 3 * 0.66 - 0.03, { size: 0.18, color: PC });
      p.line(BX0, -0.56, BX0, -3.12, { color: C.axis, width: 1.5, noOcc: true });
      p.text(ask ? 'the other planes: after your answer' : '{111}: fewest bonds to cut', SX0, -3.42, { size: 0.18, color: C.text });
      p.text('ideal surfaces, not reconstructed', SX0, -3.72, { size: 0.18, color: C.muted });
    },

    readout: v => MFW.chars(v.valid ? [
      ['angle between the plane and the wafer surface', 'θ', deg(v.tilt), undefined, { hl: true, f: `${cosLine(v)} = ${fmt.num(v.cosT, 3)}` }],
      ['spacing of the planes', 'd', ang3(v.d), undefined, { f: `a/${root(sumsq(v.n))}`, note: v.allowed ? 'X-ray reflection allowed' : 'reflection forbidden in the diamond structure' }],
      ['atoms on the plane', '', v.onPlane ? e14(v.areal) : 'none', undefined, v.onPlane ? { f: `${v.onPlane}/(${root(sumsq(v.prim.n))}·a²)` } : { note: 'no atom centre on this plane' }],
      ['bonds cut to split the crystal there', '', e14(v.cut.perArea), undefined, v.fam ? { note: `${v.cut.perAtom} per surface atom` } : {}],
      ['atomic planes along the normal', '', v.gaps.length > 4 ? `${v.gaps.length} planes per ${ang3(X.spacing(v.prim.n))}` : v.gaps.every(g => Math.abs(g - v.gaps[0]) < 1e-9) ? `every ${ang3(v.gaps[0])}` : `${v.gaps.slice().sort((a, b) => a - b).map(g => fmt.num(g, 3)).join(' and ')} Å in turn`],
      ['trace on the wafer surface', '', v.tr.parallel ? 'none: parallel to the surface' : `along ${mi(v.tr.dir, '[]')}`],
      ['{111} planes on this wafer', '', v.wafer === '100' ? 'four at 54.74°, traces 90° apart' : v.wafer === '111' ? 'three at 70.53°, traces 60° apart' : 'two at 90°, traces 70.53° apart; two at 35.26°'],
      ['atoms per volume', '8/a³', `${fmt.num(v.atomic / 1e22, 2)} × 10²² cm⁻³`],
      ['usual wafer thickness', '', `${v.size.t} µm`, undefined, { note: `${v.size.label}` }],
    ] : [
      { warn: '(0 0 0) is not a plane: at least one Miller index must differ from zero.' },
      ['atoms per volume', '8/a³', `${fmt.num(v.atomic / 1e22, 2)} × 10²² cm⁻³`],
    ]),

    // interactive tour: predict (ask) and try (goal) steps
    steps: [
      { name: 'The cubic cell', caption: 'Silicon: 8 atoms in a cube of 5.431 Å', set: { h: 1, k: 0, l: 0, wafer: '100', type: 'p', dia: '100' }, duration: 0.5,
        text: v => `Silicon has the <b>diamond structure</b>: a face-centred cubic lattice with two atoms at every lattice point, the second one a quarter of the cube diagonal away. Each atom is bound to four neighbours at ${ang3(v.bond)}. The cube with the edge a = ${fmt.num(X.A_SI, 3)} Å holds 8 atoms: 8 corners shared by 8 cells, 6 face centres shared by 2, and 4 inside. That makes 8/a³ = ${fmt.num(v.atomic / 1e22, 2)} × 10²² atoms per cm³. A plane is named by its <b>Miller indices</b> (hkl): it cuts the axes at a/h, a/k and a/l, and in a cubic crystal the direction [hkl] is its normal. The shaded plane is (1 0 0).` },
      { name: 'Atoms per area', view: 'right', caption: v => `${mi(v.n)}: ${e14(v.areal)} atoms`, from: { h: 1, k: 0, l: 0, wafer: '100', type: 'p', dia: '100', quiz: true }, set: { k: 1, quiz: false }, duration: 2,
        ask: { q: 'The (100) plane carries 2 atoms on every square a × a, which is 6.78 × 10¹⁴ per cm². Which of the three low-index planes carries the most atoms per area on a single plane?',
          options: ['(100)', '(110)', '(111)'], correct: 1 },
        text: () => `(110): 4 atoms on a rectangle a × √2·a, ${e14(X.arealDensity([1, 1, 0]))}. A single (111) plane has ${e14(X.arealDensity([1, 1, 1]))}. The (111) planes come in pairs only ${fmt.num(X.layerGaps([1, 1, 1])[1], 2)} Å apart, held together by three bonds per atom; from one pair to the next there is a single bond per atom over ${fmt.num(X.layerGaps([1, 1, 1])[0], 2)} Å. The bars on the right count the bonds that must be cut to split the crystal along each plane: {111} needs the fewest, and silicon cleaves most easily there.` },
      { name: 'The 54.74° wall', view: 'right', caption: v => (v.valid ? `${mi(v.n)} on a ${v.Wf.name} wafer: ${deg(v.tilt)}` : ''), set: { h: 1, k: 1, l: 0, wafer: '100', type: 'p', dia: '100' }, duration: 1,
        task: 'The walls of a groove etched in KOH into a (100) wafer stand at 54.74° to the surface. Set the <b>Miller indices</b> to a plane that makes this angle with the (100) surface.',
        goal: v => v.valid && v.wafer === '100' && Math.abs(v.tilt - 54.7356) < 0.01, solution: { h: 1, k: 1, l: 1 },
        text: v => (v.valid ? `The angle between two planes is the angle between their normals: ${cosLine(v)} = ${fmt.num(v.cosT, 3)}, so θ = ${deg(v.tilt)}. ${v.is111 ? 'This is a {111} plane. KOH etches {111} far more slowly than {100} and {110}, so these planes are what remains: under a mask opening they form a V-groove with walls at arctan √2 = 54.74°.' : ''} ${v.tr.parallel ? '' : `The plane meets the surface along ${mi(v.tr.dir, '[]')}${v.is111 && v.wafer === '100' ? ', a <110> direction parallel or at right angles to the primary flat. Mask edges are therefore aligned to the flat' : ''}.`}` : 'Set at least one index.') },
      { name: 'How a wafer breaks', view: 0.5, caption: v => `${v.Wf.name} wafer: ${traceLine(v)}`, from: { h: 1, k: 1, l: 1, wafer: '100', type: 'p', dia: '100' }, set: { wafer: '111', l: -1 }, duration: 2,
        ask: { q: 'On a (100) wafer the {111} planes meet the surface along two directions at 90°, so a broken wafer leaves pieces with square corners. At what angle do the {111} traces cross on a (111) wafer?',
          options: ['90° again', '60°', '45°'], correct: 1 },
        text: v => `On a (111) wafer one {111} plane is the surface itself. The other three are tilted by ${deg(X.planeAngle([1, 1, 1], [1, 1, -1]))} and meet the surface along three <110> directions 60° apart: a (111) wafer breaks into triangles. Silicon cleaves most easily on {111}; {110} cleavage is also observed, less readily. In KOH a (111) wafer is hardly attacked, because its whole surface is the slowly etching plane.${v.Wf.assumedFlat ? ' The flat is drawn on a {110} plane, as on the (100) wafer.' : ''}` },
      { name: 'Vertical walls', view: 'right', caption: v => (v.valid ? `${mi(v.n)} on a ${v.Wf.name} wafer: ${deg(v.tilt)}` : ''), set: { h: 1, k: 1, l: 1, wafer: '110', type: 'p', dia: '100' }, duration: 1,
        task: 'On a (110) wafer KOH etches trenches with vertical walls. Find a {111} plane that stands at 90° to the (110) surface: one index must become negative.',
        goal: v => v.valid && v.wafer === '110' && v.is111 && Math.abs(v.tilt - 90) < 0.01, solution: { h: 1, k: -1, l: 1 },
        text: v => (v.valid ? `${mi(v.n)}: n·N = ${X.dot(v.n, v.Wf.N)}, θ = ${deg(v.tilt)}. Two of the four {111} planes are perpendicular to a (110) surface, ${mi([1, -1, 1])} and ${mi([-1, 1, 1])}; their traces cross at ${deg(v.ts.crossing)}, so a trench with four vertical walls is a parallelogram seen from above. The other two, (1 1 1) and ${mi([1, 1, -1])}, are tilted by ${deg(X.planeAngle([1, 1, 0], [1, 1, 1]))}; their traces are the dashed lines.` : 'Set at least one index.') },
      { name: 'Reading the flats', view: 0.5, caption: v => `${v.Wf.name} wafer, ${v.size.label}: ${flatsLine(v)}`, from: { h: 1, k: 1, l: 1, wafer: '100', type: 'p', dia: '100' }, set: { type: 'n' }, duration: 2,
        ask: { q: 'This 100 mm wafer has a long primary flat and a shorter one at 90° to it: p-type (100). Another wafer has its short flat opposite the long one. What is it?',
          options: ['n-type (100)', 'n-type (111)', 'p-type (111)'], correct: 0 },
        text: v => `The primary flat marks a crystal direction: on a (100) wafer it is a {110} plane, so the {111} traces run along it and across it. The secondary flat is a code for orientation and doping type: at 90° p-type (100), at 180° n-type (100), at 45° n-type (111), none for p-type (111). On a ${v.size.label} wafer the flats are ${v.size.primary} mm and ${v.size.secondary} mm long. From 200 mm on a small notch replaces the flats; it shows the orientation only.` },
      { name: 'Plane spacing', caption: v => (v.valid ? `${mi(v.n)}: d = ${ang3(v.d)}` : ''), set: { h: 1, k: 1, l: 1, wafer: '100', type: 'n', dia: '100' }, duration: 1,
        task: 'X-ray diffraction measures the spacing of planes, d = a/√(h² + k² + l²). Find the plane with d = 1.920 Å.',
        goal: v => v.valid && Math.abs(v.d - 1.9202) < 0.001, solution: { h: 2, k: 2, l: 0 },
        text: v => (v.valid ? `${mi(v.n)}: d = a/${root(sumsq(v.n))} = ${ang3(v.d)}; the reflection is ${v.allowed ? 'allowed' : 'forbidden'}. NIST lists the (220) spacing of an ideal silicon crystal as 1.920 155 716 Å. The diamond structure reflects only when h, k and l are all odd, or all even with a sum divisible by 4: there is no 100, 110 or 200 reflection, because atomic planes in between cancel it. Along [100] the atomic planes are a/4 = ${fmt.num(X.A_SI / 4, 3)} Å apart, which is the 400 reflection.` : 'Set at least one index.') },
      { name: 'Your turn', caption: 'Planes, wafers and flats', duration: 1,
        text: 'Switch to <b>Explore</b>. Find the angle between (111) and (110), and between two different {111} planes. Set a (3 1 1) plane and compare its atoms and bonds per area with the three bars. Then choose a 200 mm wafer and see what is left of the flats.' },
    ],
  });
}());
