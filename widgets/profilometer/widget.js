/* Stylus profilometry: on the left a diamond tip resting on a trench or a line, tip and sample on one scale; on the
   right the trace the instrument records (the height of the tip's apex against the scan position) over the true
   profile, with the height axis stretched as a profiler shows it. Topic: characterization. */
(function () {
  const { C, fmt, MAT } = MFW;
  const PR = MFW_PROF;
  const g = (x, n = 3) => String(+x.toPrecision(n)).replace('-', '−');
  const um = x => (Math.abs(x) >= 0.9995 ? `${g(x)} µm` : `${g(x * 1000)} nm`);
  const pct = x => `${g(100 * x, Math.abs(x) < 0.1 ? 2 : 3)} %`;
  const WALL = { v: 90, k: PR.WALL_111 }, CONE = { c60: 60, c90: 90 };
  const isTrench = v => v.kind === 'trench';
  const word = v => (isTrench(v) ? 'depth' : 'height');
  // a tour question is waiting for its answer (tour only): the trace is drawn only as far as the stylus has come,
  // and the numbers read from it stay hidden
  const asking = (v, w) => !!(w && w.mode === 'tour' && v.rec < 0.999);

  // ---------------------------------------------------------- layout (scene units, 16:9 frame: x ±7.11, y ±4)
  const LX0 = -6.9, LX1 = -0.7, LY0 = -2.72, LY1 = 2.6;        // cross-section, tip and sample on one scale
  const PX = 1.0, PW = 5.75, PY0 = -2.2, PH = 4.42;            // recorded trace
  const Y_HEAD = 3.68, Y_SUB = 3.3, Y_TITLE = 2.9, Y_K2 = 2.53, Y_KEY = -3.06, Y_F1 = -3.4, Y_F2 = -3.72;
  const T_TITLE = 0.23, T_KEY = 0.2, T_TICK = 0.2, T_FOOT = 0.19;
  const DASH = [0.1, 0.08];
  const BAR_LIST = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
  const Y_SPAN = 1.8;                                          // the trace plot shows 1.8 times the depth or height

  MFW.widget('#app', {
    title: 'Stylus profiler on a step',
    alt: v => {
      const m = v.m, T = v.T;
      return `Diamond stylus with a tip radius of ${um(v.r)} and a ${T.cone}° cone on a ${isTrench(v) ? `trench ${um(v.w)} wide and ${um(v.S.d)} deep` : `line ${um(v.w)} wide and ${um(v.S.d)} high`} with ${v.wall === 'v' ? 'vertical' : '54.7° sloped'} walls. `
        + (isTrench(v)
          ? (m.reached ? `The tip reaches the bottom: the recorded depth is right, and the trace lies on the bottom over ${um(m.lowMeas)} of ${um(m.lowTrue)}.` : `The tip does not reach the bottom: the recorded depth is ${um(m.dMeas)} instead of ${um(m.d)}.`)
          : `The recorded height is right; the foot of the line appears ${um(m.lowMeas)} wide instead of ${um(m.lowTrue)}.`);
    },
    source: 'Rigid tip on a rigid sample: the recorded height is that of the tip’s apex when the tip rests on the surface, i(x) = max<sub>q</sub>[s(q) − t(q − x)] (J. S. Villarrubia, <i>J. Res. Natl. Inst. Stand. Technol.</i> 102 (1997) 425, eqs. 1–5). Tip: a sphere on a cone; included angles of 60° and 90° and radii of 2, 5 and 10 µm are the standard styli (T. V. Vorburger, J. Raja, <i>Surface Finish Metrology Tutorial</i>, NISTIR 89-4088, 1990, p. 53); radii from 50 nm to 25 µm are the options of one commercial profiler (Bruker DektakXT brochure). No stylus force, no wear, no noise. Left panel: tip and sample on one scale. Right panel: the same trace with the height axis stretched.',
    freeText: v => `Explore – ${isTrench(v) ? (v.m.reached ? `the tip reaches the bottom and the recorded depth is right` : `the tip hangs on the upper corners and records ${um(v.m.dMeas)} of ${um(v.m.d)}`) : `the recorded height is right, the foot appears ${um(v.m.lowMeas - v.m.lowTrue)} too wide`}. Drag the <b>Stylus position</b> across the feature, then change the <b>Tip radius</b>, the <b>Cone angle</b> and the feature and watch what the trace keeps of it.`,

    params: {
      pos: { value: 0, min: -1, max: 1, step: 0.005, label: 'Stylus position', format: x => `${g(100 * x, 3)} %` },
      r: { value: 12.5, min: PR.R_RANGE[0], max: PR.R_RANGE[1], log: true, label: 'Tip radius <i>r</i>', format: um },
      cone: { value: 'c60', label: 'Cone angle of the tip', options: { c60: '60°', c90: '90°' } },
      kind: { value: 'trench', label: 'Feature', options: { trench: 'Trench (etched)', line: 'Line (film on the wafer)' } },
      w: { value: 20, min: 1, max: 200, log: true, label: 'Width <i>w</i> (at the top)', format: um },
      h: { value: 2, min: 0.05, max: 10, log: true, label: 'Depth or height <i>h</i>', format: um },
      wall: { value: 'v', label: 'Walls', options: { v: 'vertical', k: 'sloped 54.7° ({111} facets, KOH etch)' } },
      rec: { value: 1, min: 0, max: 1, hidden: true },
    },

    derived: v => {
      const S = PR.sample(v.kind, v.w, v.h, WALL[v.wall]), T = PR.tip(v.r, CONE[v.cone]), m = PR.measure(S, T);
      // half-width of the scan: the feature, the part of the trace the tip smears outwards, and (so that the whole
      // feature fits into the panel drawn on one scale) its depth or height
      const need = Math.max(0.9 * S.outer, 1.15 * (S.kind === 'line' ? m.lowMeas / 2 : 0), (S.kind === 'line' ? 1.3 : 1) * S.d);
      // in the middle of a trench it does not bottom: does the tip hang on the upper corners or lie on the walls?
      const onCorner = PR.contact(S, T, 0).pts.some(q => Math.abs(q[1] - S.top) < 1e-9 * (1 + S.d));
      return { S, T, m, need, onCorner, wmin: PR.minWidth(T, S.d), slope: PR.maxSlope(T) };
    },

    draw(p, v, w) {
      const S = v.S, T = v.T, m = v.m, trench = isTrench(v), quiz = asking(v, w);
      const XT = w.nice('xr', null, v.need), XR = w.smooth('xr', XT, { log: true });   // half-width of the scan (µm)
      const xs = v.pos * XR, ct = PR.contact(S, T, xs), za = ct.z;
      const tr = PR.profile(S, T, -XR, XR, 360);

      // ---------------------------------------------------------- heading: what the trace says
      const ok = m.reached;
      const head = quiz ? `Recorded ${word(v)}: after the scan`
        : trench ? (ok ? `Recorded depth ${um(m.dMeas)}: right` : `Recorded depth ${um(m.dMeas)} of ${um(m.d)}`)
          : `Recorded height ${um(m.dMeas)}: right`;
      p.text(head, LX0, Y_HEAD, { size: 0.3, bold: true, color: quiz ? C.text : ok ? C.teal : C.red });
      const sub = quiz ? 'The trace is drawn as the stylus moves.'
        : trench ? (ok ? (S.lowFlat > 0 ? `The apex touches the bottom over ${um(m.lowMeas)} of its ${um(m.lowTrue)}.` : 'The apex touches the bottom of the groove.') : `The tip rests on the ${v.onCorner ? 'upper corners' : 'walls'}, above the bottom.`)
          : `The foot of the line appears ${um(m.lowMeas)} wide; it is ${um(m.lowTrue)}.`;
      p.text(sub, LX0, Y_SUB, { size: 0.2, color: C.text });

      // ---------------------------------------------------------- left: tip and sample on one scale
      p.text('tip and sample, one scale', LX0, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      const cx = (LX0 + LX1) / 2, k = (LX1 - LX0) / (2 * XR), y0 = LY0 + (trench ? 0.62 : 0.3) * (LY1 - LY0);
      const X = x => cx + k * x, Y = z => y0 + k * z;
      const far = 1.3 * XR, deep = (y0 - LY0) / k + 0.2 * XR;
      p.clip(LX0, LY0, LX1, LY1, () => {
        const poly = S.pts.map(q => [X(q[0]), Y(q[1])]);
        if (trench) {
          p.polygon([[X(-far), Y(0)], ...poly, [X(far), Y(0)], [X(far), Y(-deep)], [X(-far), Y(-deep)]], { fill: MAT.si.fill, stroke: null, noOcc: true });
          p.path([[X(-far), Y(0)], ...poly, [X(far), Y(0)]], { color: MAT.si.stroke, width: 1.8 });
        } else {
          p.box(X(-far), Y(-deep), X(far), Y(0), { fill: MAT.si.fill, stroke: null, noOcc: true });
          p.line(X(-far), Y(0), X(far), Y(0), { color: MAT.si.stroke, width: 1.8 });
          p.polygon(poly, { fill: MAT.metal.fill, stroke: MAT.metal.stroke, width: 1.5 });
        }
        // the path of the apex so far: this is the trace, on the scale of the drawing
        const upto = quiz ? xs : XR, path = [];
        for (let i = 0; i < tr.x.length && tr.x[i] <= upto; i++) path.push([X(tr.x[i]), Y(tr.z[i])]);
        if (quiz) path.push([X(xs), Y(za)]);
        p.path(path, { color: C.teal, width: 2.2 });
        // the tip: sphere on a cone, cut off at the top of the panel
        const top = (LY1 - y0) / k + 0.1 * XR - za, uMax = PR.tipHalf(T, top);
        const uL = Math.max(-uMax, -far - xs), uR = Math.min(uMax, far - xs), us = [];
        for (let i = 0; i <= 90; i++) us.push(uL + (uR - uL) * i / 90);
        for (const u of [-T.ut, T.ut]) if (u > uL && u < uR) us.push(u);
        us.sort((a, b) => a - b);
        const tipPts = [[X(xs + uL), Y(za + top)], ...us.map(u => [X(xs + u), Y(za + PR.tipZ(T, u))]), [X(xs + uR), Y(za + top)]];
        p.polygon(tipPts, { fill: MAT.glass.fill, fillAlpha: 0.9, stroke: MAT.glass.stroke, width: 1.8 });
        for (const q of ct.pts) p.dot(X(q[0]), Y(q[1]), { color: C.yellow, r: 0.075 });
        p.dot(X(xs), Y(za), { color: C.teal, r: 0.06 });
      });
      p.box(LX0, LY0, LX1, LY1, { stroke: C.axis, width: 1.5, fill: null });
      // scale bar and material name, both in the silicon
      { const bar = BAR_LIST.filter(b => b <= 0.3 * XT).pop() || BAR_LIST[0], bx = LX0 + 0.22, by = LY0 + 0.24;
        p.line(bx, by, bx + bar * k, by, { color: C.text, width: 2.6, cap: 'butt' });
        p.text(um(bar), bx, by + 0.24, { size: T_KEY, color: C.text }); }
      p.text('Si', LX1 - 0.2, LY0 + 0.3, { size: 0.22, color: C.text, align: 'right' });
      // key
      { let x = LX0;
        const items = [[MAT.glass.fill, MAT.glass.stroke, 'diamond tip'], [MAT.si.fill, MAT.si.stroke, 'silicon']];
        if (!trench) items.push([MAT.metal.fill, MAT.metal.stroke, 'film']);
        for (const [fill, stroke, t] of items) { p.box(x, Y_KEY - 0.09, x + 0.24, Y_KEY + 0.09, { fill, stroke, width: 1.2, noOcc: true }); p.text(t, x + 0.33, Y_KEY, { size: T_KEY, color: C.text }); x += 0.33 + p.measure(t, T_KEY) + 0.36; }
        p.dot(x + 0.08, Y_KEY, { color: C.yellow, r: 0.075 }); p.text('contact', x + 0.25, Y_KEY, { size: T_KEY, color: C.text }); }
      p.text(`Tip r = ${um(v.r)}, ${T.cone}° cone; its flank rises at ${g(v.slope, 2)}°.`, LX0, Y_F1, { size: T_FOOT, color: C.text });
      p.text(S.d * k < 0.03 ? `Drawn to scale: the ${trench ? 'trench' : 'film'} is thinner than the line that draws it.` : 'Drawn to scale: one scale for width and height.', LX0, Y_F2, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- right: the recorded trace, height axis stretched
      const D = S.d, nm = D < 0.9995, yr = trench ? [-1.3, Y_SPAN - 1.3] : [1.3 - Y_SPAN, 1.3];
      p.text(`recorded trace: height (${nm ? 'nm' : 'µm'})`, PX, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      const ax = p.axes({ x: PX, y: PY0, w: PW, h: PH, xr: [-1, 1], yr, xticks: [-1, -0.5, 0, 0.5, 1], yticks: trench ? [-1, -0.5, 0] : [0, 0.5, 1], grid: true, size: T_TICK,
        xfmt: t => g(t * XT), yfmt: t => g(t * D * (nm ? 1000 : 1)), xlabel: 'scan position x (µm)' }).draw();
      // keys in a row above the plot
      { let x = PX;
        for (const [label, colr, dash, wd] of [['trace (apex of the tip)', C.teal, null, 3.2], ['true profile', C.greyB, DASH, 2]]) {
          p.line(x, Y_K2, x + 0.45, Y_K2, { color: colr, width: wd, dash, noOcc: true }); p.text(label, x + 0.57, Y_K2, { size: T_KEY, color: C.text });
          x += 0.57 + p.measure(label, T_KEY) + 0.4; } }
      const sx = xs / XR;
      p.clip(ax.x, ax.y, ax.x + ax.w, ax.y + ax.h, () => {
        const tp = [[-1.05, 0], ...S.pts.map(q => [q[0] / XR, q[1] / D]), [1.05, 0]].map(q => [ax.X(q[0]), ax.Y(q[1])]);
        p.path(tp, { color: C.greyB, width: 2, dash: DASH });
        p.line(ax.X(sx), ax.y, ax.X(sx), ax.y + 0.84 * ax.h, { color: C.yellow, width: 1.6 });
      });
      p.clip(ax.x, ax.y, quiz ? Math.max(ax.x, ax.X(sx)) : ax.x + ax.w, ax.y + ax.h, () => {
        p.path(tr.x.map((x, i) => [ax.X(x / XR), ax.Y(tr.z[i] / D)]), { color: C.teal, width: 3.2 });
      });
      ax.dot(sx, za / D, { color: C.teal, r: 0.085 });
      if (quiz) p.text('the trace follows the stylus', ax.x + ax.w / 2, ax.y + 0.93 * ax.h, { size: T_KEY, color: C.muted, align: 'center' });
      // how much the height axis is stretched against the scan axis
      { const N = (PH / (Y_SPAN * D)) / (PW / (2 * XT));
        p.text(N >= 1.15 ? `Height axis stretched ${g(N, 2)}× against the scan axis.` : N <= 0.87 ? `Height axis compressed ${g(1 / N, 2)}× against the scan axis.` : 'Height and scan axis on nearly the same scale.', PX, Y_F1, { size: T_FOOT, color: C.text });
        p.text(`Stylus at x = ${g(Math.abs(xs) < 5e-4 * XR ? 0 : xs)} µm.`, PX, Y_F2, { size: T_FOOT, color: C.muted }); }
    },

    readout: (v, w) => {
      const S = v.S, T = v.T, m = v.m, trench = isTrench(v), hide = asking(v, w), q = (row, alt) => (hide ? alt : row), later = { note: 'after the scan' };
      return MFW.chars([
        q([`recorded ${word(v)}`, 'h<sub>m</sub>', um(m.dMeas), undefined, m.reached ? { hl: true } : { hl: true, warn: true, note: 'the tip does not reach the bottom' }],
          [`recorded ${word(v)}`, 'h<sub>m</sub>', '?', undefined, { hl: true, ...later }]),
        [`true ${word(v)}`, 'h', um(S.d), undefined, S.vgroove ? { note: `the 54.7° walls meet: V-groove, w/√2` } : {}],
        q(['error', '', Math.abs(m.err) < 5e-7 ? '0 %' : pct(m.err), undefined, { f: '(h<sub>m</sub> − h)/h' }], ['error', '', '?', undefined, later]),
        q(trench ? ['bottom in the trace', '', `${um(m.lowMeas)} of ${um(m.lowTrue)}`, undefined, { split: false, f: 'width over which the apex touches the bottom' }]
          : ['foot of the line in the trace', '', `${um(m.lowMeas)} for ${um(m.lowTrue)}`, undefined, { split: false, f: 'width at the level of the wafer' }],
          [trench ? 'bottom in the trace' : 'foot of the line in the trace', '', '?', undefined, later]),
        q(['one edge in the trace', '', um(m.edge), undefined, { f: `horizontal distance between the two levels; on the sample ${m.edgeTrue < 1e-9 ? '0' : um(m.edgeTrue)}` }], ['one edge in the trace', '', '?', undefined, later]),
        ['width of the tip at the height h', '', um(v.wmin), undefined, { f: 'narrowest trench with vertical walls whose bottom it touches' }],
        ['steepest slope the tip follows', '', `${g(v.slope, 2)}°`, undefined, { split: false, f: `its own flank: 90° − ${T.cone}°/2` }],
      ]);
    },

    steps: [
      { name: 'A tip drawn across a step', caption: 'Left: tip and sample on one scale. Right: the recorded trace, height stretched',
        set: { kind: 'trench', w: 100, h: 0.5, wall: 'v', r: 12.5, cone: 'c60', pos: 0, rec: 1 }, duration: 1,
        text: v => `A stylus profiler draws a diamond tip across the wafer under a load of a few milligrams and records the height of the tip's apex. Here the tip (radius ${um(v.r)}) stands in a trench ${um(v.w)} wide and ${um(v.S.d)} deep. The left panel shows both on one scale: the tip is a broad dome, and the step is hardly visible. The right panel is what the instrument shows, with the height axis stretched. Drag the <b>Stylus position</b> to scan.` },
      { name: 'A vertical wall', caption: 'The wall in the trace is the side of the tip', from: { kind: 'trench', w: 20, h: 2, wall: 'v', r: 12.5, cone: 'c60', pos: -1, rec: 0 }, set: { pos: 1, rec: 1 }, duration: 3,
        ask: { q: 'This trench is 20 µm wide and 2 µm deep, with vertical walls. The tip has a radius of 12.5 µm. How will the walls look in the recorded trace?',
          options: ['Vertical, as they are', 'As rounded slopes: the trace shows the side of the tip', 'Vertical, but moved outwards by the tip radius'], correct: 1 },
        text: v => `The side of the tip touches the upper corner while the apex is still ${um(v.m.edge)} away from the wall. From there the tip slides over the corner, and the apex draws the tip's own outline, upside down. The recorded depth is still right, because the apex does stand on the bottom, but only over ${um(v.m.lowMeas)} of its ${um(v.m.lowTrue)}. The upper corners are where they should be; the lower corners have moved inwards.` },
      { name: 'A narrow trench', caption: v => `Trench ${um(v.w)} wide: the tip records ${um(v.m.dMeas)} of ${um(v.m.d)}`, from: { kind: 'trench', w: 5, h: 2, wall: 'v', r: 12.5, cone: 'c60', pos: -1, rec: 0 }, set: { pos: 1, rec: 1 }, duration: 3,
        ask: { q: 'Same tip, same depth of 2 µm, but the trench is now only 5 µm wide. Which depth does the profiler record?',
          options: ['2 µm', 'About 1 µm', 'About 0.25 µm'], correct: 2 },
        text: v => `The tip hangs on both upper corners and never touches the bottom. The apex sinks only as far as a sphere of ${um(v.r)} sags over a chord of ${um(v.w)}: r − √(r² − (w/2)²) = ${um(v.m.dMeas)}. The trace gives one warning: it has no flat bottom, only two arcs of the tip's outline that meet in a point. It does not tell the depth: the dip is the same for any trench of this width that is deeper than ${um(v.m.dMeas)}.` },
      { name: 'Choose a tip', caption: v => `r = ${um(v.r)}: recorded ${um(v.m.dMeas)} of ${um(v.m.d)}`, set: { kind: 'trench', w: 5, h: 2, wall: 'v', r: 12.5, cone: 'c60', pos: 0, rec: 1 }, duration: 1,
        task: 'Lower the <b>Tip radius</b> until the recorded depth of this trench (5 µm wide, 2 µm deep) is right within 1 %.',
        goal: v => isTrench(v) && v.wall === 'v' && Math.abs(v.w - 5) < 0.01 && Math.abs(v.h - 2) < 0.01 && Math.abs(v.m.err) <= 0.01, solution: { r: 2 },
        text: v => `With r = ${um(v.r)} and the ${v.T.cone}° cone the tip is ${um(v.wmin)} wide at a height of ${um(v.S.d)} above its apex. ${v.m.reached ? `That fits into the ${um(v.w)} trench, so the apex touches the bottom, over ${um(v.m.lowMeas)}` : `That does not fit into the ${um(v.w)} trench: the recorded depth is ${um(v.m.dMeas)}`}. A depth can be trusted only if the trace shows a flat bottom. Tips are offered down to r = 50 nm; the same load then rests on a much smaller contact, and the maker asks for a low-force sensor with its sub-micrometre tips.` },
      { name: 'The cone counts too', caption: v => `Same radius, ${v.T.cone}° cone: recorded ${um(v.m.dMeas)} of ${um(v.m.d)}`, from: { kind: 'trench', w: 5, h: 2, wall: 'v', r: 2, cone: 'c60', pos: -1, rec: 0 }, set: { cone: 'c90', pos: 1, rec: 1 }, duration: 3,
        ask: { q: 'The tip with r = 2 µm and a 60° cone reaches the bottom of this trench. Styli are also made with a 90° cone. Which depth does a 90° tip of the same radius record here?',
          options: ['2 µm: the radius has not changed', 'About 1.7 µm: the cone touches the corners first', 'About 0.25 µm, as the blunt tip did'], correct: 1 },
        text: v => `The rounded end of this tip is only r·(1 − sin 45°) = ${um(v.T.zt)} high; above it the tip is a cone. The ${v.T.cone}° tip is ${um(v.wmin)} wide at a height of ${um(v.S.d)}, more than the ${um(v.w)} of the trench, so its flanks rest on the corners: ${um(v.m.dMeas)}. The flank also sets the steepest slope a trace can show, ${g(v.slope, 2)}° for this tip and 60° for the 60° tip. A wall steeper than that is drawn with the slope of the flank.` },
      { name: 'Film thickness', view: 'right', caption: v => `Height ${um(v.m.dMeas)}: right. Each edge is drawn ${um(v.m.edge)} wide`, from: { kind: 'line', w: 50, h: 0.1, wall: 'v', r: 12.5, cone: 'c60', pos: -1, rec: 0 }, set: { pos: 1, rec: 1 }, duration: 3,
        ask: { q: 'A metal line 50 µm wide and 100 nm thick on a flat wafer is scanned with the 12.5 µm tip. How good is the recorded thickness?',
          options: ['Too small: the tip is far wider than the film is thick', 'Right: the apex stands on the flat film and on the flat wafer', 'Too large: the tip adds its radius'], correct: 1 },
        text: v => `The apex stands on the wafer beside the line and on the film on top of it, so the difference of the two levels is the thickness, ${um(v.m.dMeas)}, whatever the tip. Only the edges change: each is drawn ${um(v.m.edge)} wide, and the foot of the line appears ${um(v.m.lowMeas)} wide instead of ${um(v.m.lowTrue)}. This is the everyday use of the instrument: etch or lift off a step in the film and scan across it.` },
      { name: 'A KOH-etched trench', caption: v => `${v.T.cone}° cone, r = ${um(v.r)}: recorded ${um(v.m.dMeas)} of ${um(v.m.d)}`, set: { kind: 'trench', w: 20, h: 10, wall: 'k', r: 12.5, cone: 'c90', pos: 0, rec: 1 }, duration: 1.5,
        task: 'This trench was etched in KOH: {111} walls at 54.7°, 20 µm wide at the top, 10 µm deep, with a flat bottom 5.9 µm wide. Change the <b>Cone angle</b> and the <b>Tip radius</b> until the recorded depth is right within 1 % and the trace shows at least half of the flat bottom.',
        goal: v => isTrench(v) && v.wall === 'k' && Math.abs(v.w - 20) < 0.05 && Math.abs(v.h - 10) < 0.05 && Math.abs(v.m.err) <= 0.01 && v.m.lowMeas >= 0.5 * v.m.lowTrue, solution: { cone: 'c60', r: 2 },
        text: v => `The flank of the ${v.T.cone}° tip rises at ${g(v.slope, 2)}°, the wall at 54.7°. ${v.slope > PR.WALL_111 ? `The flank is steeper, so the cone stays clear of the wall and only the rounded end has to fit into the corner at the bottom: it touches the bottom over ${um(v.m.lowMeas)} of ${um(v.m.lowTrue)}${v.m.reached ? '' : ', which means not at all with this radius'}.` : `The flank is flatter than the wall, so the tip slides down over the upper corner and the trace shows the flank of the tip, not the {111} wall. ${v.m.reached ? 'This trench is wide enough for the apex to reach the bottom all the same.' : `A 90° cone is twice as wide as it is high, and this trench is ${g(v.w / v.S.d, 2)} times as wide as deep: both flanks rest on the upper corners and the apex stops ${um(v.m.d - v.m.dMeas)} above the bottom.`}`} Recorded: ${um(v.m.dMeas)} of ${um(v.m.d)}.` },
      { name: 'Your turn', caption: 'Other tips, other steps', set: { cone: 'c60', r: 2 }, duration: 1,
        text: 'Now switch to <b>Explore</b>. Make the trench 3 µm wide and 5 µm deep and check whether any tip reaches its bottom (compare “width of the tip at the height h” with the trench). Set a V-groove (sloped walls, width 10 µm, depth 10 µm) and see what any tip makes of its sharp bottom. Scan a line with sloped walls using the 90° tip and compare the two edges of the trace with the walls.' },
    ],
  });
}());
