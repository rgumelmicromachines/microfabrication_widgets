/* Electron-beam lithography: on the left the point-spread function of the beam (log–log, to scale) and a top view of
   the test pattern with the back-scatter range drawn to scale; on the right the dose that three lines of the pattern
   receive, what is left of the resist after development, and the exposure time. Topic: lithography. */
(function () {
  const { C, fmt, MAT } = MFW;
  const EB = MFW_EBEAM;
  const PLACES = EB.PLACES;                                                   // centre, edge, iso
  const NAME = { centre: 'block centre', edge: 'block edge', iso: 'isolated' }, SHORT = { centre: 'centre', edge: 'edge', iso: 'isolated' };
  const LONG = { centre: 'line in the centre of the block', edge: 'line at the edge of the block', iso: 'isolated line' };
  const COL = () => ({ centre: C.teal, edge: C.gold, iso: C.purple });
  const DASHES = { centre: null, edge: [0.2, 0.09], iso: [0.035, 0.075] };    // a second cue besides colour
  const D_FWD = [0.09, 0.07], D_BACK = [0.03, 0.07], D_REF = [0.2, 0.1];

  // ---------------------------------------------------------- formats
  const nm = x => (x >= 9999.5 ? `${fmt.sig(x / 1000, 3)} µm` : `${x < 9.95 ? fmt.num(x, 1) : fmt.num(x, 0)} nm`);
  const um = x => `${+x.toPrecision(3)} µm`;
  const pct = x => `${fmt.num(100 * x, 0)} %`, pct1 = x => `${fmt.num(100 * x, 1)} %`;
  const dz = d => (isFinite(d) ? fmt.num(d, 2) : '–');
  const doseAbs = D => `${fmt.sig(D, 3)} µC/cm²`;
  const amp = I => (I >= 999.5 ? `${fmt.sig(I / 1000, 2)} µA` : I < 1 ? `${fmt.sig(I * 1000, 2)} pA` : `${fmt.sig(I, 2)} nA`);
  const area = A => (A >= 100 ? `${fmt.sig(A / 100, 2)} cm²` : A < 0.01 ? `${fmt.sig(A * 1e6, 2)} µm²` : `${fmt.sig(A, 2)} mm²`);
  const MIN = 60, HOUR = 3600, DAY = 86400, MONTH = 30 * DAY, YEAR = 365.25 * DAY;
  const dur = t => (t < 1 ? 'less than 1 s' : t < 90 ? `${fmt.sig(t, 2)} s` : t < 90 * MIN ? `${fmt.sig(t / MIN, 2)} min` : t < 48 * HOUR ? `${fmt.sig(t / HOUR, 2)} h`
    : t < 60 * DAY ? `${fmt.sig(t / DAY, 2)} days` : t < 2 * YEAR ? `${fmt.sig(t / MONTH, 2)} months` : `${fmt.sig(t / YEAR, 2)} years`);
  const widthText = r => (r.state === 'none' ? 'not open' : r.state === 'merged' ? 'merged with its neighbours' : nm(r.width * 1e3));
  const widthShort = r => (r.state === 'merged' ? 'merged' : widthText(r));
  const thousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const stackText = v => `${v.S.V} kV on ${v.S.sub === 'Si' ? 'silicon' : 'InP'}`;
  // a tour question is waiting for its answer (tour only): 'profiles' hides what the three lines receive and how they
  // come out, 'size' only the doses that would bring each line to size (the answer of the step "The isolated line")
  const quizOf = (v, w) => (w && w.mode === 'tour' ? v.quiz : 'none');
  // the widget as draw() and readout() last saw it: the alt text is called with the values alone and has to know
  // whether a question is open, so that it does not name what the figure hides
  let live = null;
  const altText = v => `Electron beam of ${stackText(v)}, ${v.model === 'plg' ? 'power-law plus Gaussian' : `double Gaussian with α = ${nm(v.alpha)}`} point-spread function, back-scatter range ${um(v.S.beta)}, ratio η = ${fmt.num(v.S.eta, 2)}. Lines of ${nm(v.w)} at a pitch of ${nm(v.pat.p * 1e3)} in a block of ${um(v.L)}, written with ${dz(v.dose)} times the clearing dose: ${quizOf(v, live) === 'profiles' ? 'what the three lines receive and how wide they come out is not shown yet' : PLACES.map(pl => `${LONG[pl]} ${widthText(v.r[pl])}`).join(', ')}. Exposure of ${area(v.A)} with ${amp(v.I)}: ${dur(v.t)}.`;

  // ---------------------------------------------------------- the three lines: everything but the dose is kept
  let memoKey = '', memo = null;
  function patternOf(v) {
    const key = [v.set, v.model, v.model === 'plg' ? 0 : v.alpha, v.w, v.dens, v.L].join('|');
    if (key === memoKey) return memo;
    const o = { set: v.set, model: v.model, alpha: v.alpha, w: v.w, dens: v.dens, L: v.L }, S = EB.SETS[v.set];
    const w = v.w * 1e-3, p = w / v.dens, x0 = -1.5 * p, x1 = 1.5 * p;
    // sample points: an even grid, and a cluster around every written edge in the window (the edges are far steeper
    // than the grid is fine when the pitch is wide)
    const fine = (v.model === 'plg' ? S.gamma : v.alpha) * 1e-3 / 3, grid = [];
    for (let i = 0; i <= 150; i++) grid.push(x0 + (x1 - x0) * i / 150);
    for (const xc of [-p, 0, p]) for (const e of [xc - w / 2, xc + w / 2]) { grid.push(e); for (let j = 0, d = fine; j < 13; j++, d *= 1.6) grid.push(e - d, e + d); }
    const xs = Float64Array.from(grid.filter(x => x >= x0 && x <= x1).sort((a, b) => a - b));
    const out = { key, xs, p, w, x0, x1, place: {} };
    for (const pl of PLACES) {
      const g = EB.geometry(o, pl), es = Float64Array.from(xs, x => EB.energy(g, x)), size = EB.doseToSize(g);
      out.place[pl] = { g, es, peak: Math.max(...es), centre: EB.energy(g, 0), toSize: size.dose, onset: size.onset, merge: size.merge };
    }
    memoKey = key; memo = out;
    return out;
  }
  // point-spread function on a fixed grid of radii
  const R_MIN = 1e-3, R_MAX = 300, N_R = 220, PSI_MIN = 1e-8, PSI_MAX = 1e7;
  const RS = Array.from({ length: N_R + 1 }, (_, i) => R_MIN * (R_MAX / R_MIN) ** (i / N_R));
  let psfKey = '', psfMemo = null;
  function psfOf(v) {
    const key = [v.set, v.model, v.alpha].join('|');
    if (key === psfKey) return psfMemo;
    const S = EB.SETS[v.set], a = v.alpha * 1e-3;
    const two = RS.map(r => EB.psf2G(r, a, S.beta, S.eta));
    const out = { key, back: two.map(q => q.back), g2: two.map(q => q.total), fwd: two.map(q => q.fwd) };
    if (v.model === 'plg') {
      const pl = RS.map(r => EB.psfPLG(r, v.set));
      out.total = pl.map(q => q.total); out.short = pl.map(q => q.short);
      // how far the double Gaussian with this α lies under it, at most (orders of magnitude, between α and β)
      out.gap = RS.reduce((m, r, i) => (r > a && r < S.beta ? Math.max(m, Math.log10(out.total[i] / out.g2[i])) : m), 0);
    } else { out.total = out.g2; out.short = out.fwd; out.gap = 0; }
    psfKey = key; psfMemo = out;
    return out;
  }

  // ---------------------------------------------------------- layout (scene units, 16:9 frame: x ±7.11, y ±4)
  const X0 = -6.9;
  const LX = -6.05, LW = 5.45, LY0 = 0.0, LY1 = 2.95;                 // point-spread plot
  const MX0 = -6.9, MX1 = -0.6, MY0 = -3.82, MY1 = -1.4;               // map
  const XB = -5.1, XI = -1.75, YM = (MY0 + MY1) / 2 + 0.06, MAP_H = 2.1;
  const Y_MAP = MY1 + 0.25, Y_SIZE = MY1 - 0.06, MAP_TOP = MY1 - 0.22, DOT_R = 0.065;   // title, doses to size, top of the drawing
  const RX = 0.55, PX = 1.55, PW = 4.4, PY0 = 0.95, PY1 = 3.0;         // profile plot
  const ROW_Y = { centre: -0.58, edge: -0.98, iso: -1.38 }, ROW_H = 0.27;
  const TX0 = 0.8, TX1 = 6.7, TY = -2.95, T_MIN = 1, T_MAX = 100 * YEAR;
  const Y_TITLE = 3.8, Y_KEY = 3.45;
  const T_TITLE = 0.21, T_KEY = 0.19, T_TICK = 0.19, T_NOTE = 0.18;
  const DOSE_MAX = 8;
  // steps of the logarithmic sliders, counted so that the round values of the tour and the exercises lie on them: 50, 100,
  // 200 and 500 nm, 3, 10, 30 and 100 µm, α = 10, 15, 20 and 50 nm within 0.04 % (a logarithmic grid from 20 to 1000
  // cannot hold 100 exactly), and every decade of the area exactly
  const GRID = { w: Math.log10(1000 / 20) / 316, L: Math.log10(300) / 270, alpha: Math.log10(100 / 5) / 229, A: 0.02 };
  const VIEW_LIST = [5, 10, 20, 50, 100, 200, 500], BAR = { 5: 1, 10: 2, 20: 5, 50: 10, 100: 20, 200: 50, 500: 100 };
  const TICKS_T = [[1, '1 s'], [MIN, '1 min'], [HOUR, '1 h'], [DAY, '1 day'], [MONTH, ''], [YEAR, '1 year'], [100 * YEAR, '100 y']];

  // ---------------------------------------------------------- numbers of the tour, from the model
  const BASE = { set: 'si100', model: '2g', alpha: 15, w: 100, dens: 0.5, L: 100, dose: 2, I: 1, A: 1, quiz: 'none' };
  // the tour opens at 25 kV and with a dose that brings no line to its width: what the questions of steps 2 and 5 and
  // the task of step 4 ask for is then not on the screen before they are answered
  const SET_0 = 'si25', DOSE_0 = 1.5;
  const sizeAt = (o, pl) => EB.doseToSize(EB.geometry(o, pl)).dose;
  const up2 = d => Math.ceil(d * 100 - 1e-9) / 100;                           // the next slider step at or above d
  const DOSE_C = up2(sizeAt(BASE, 'centre')), DOSE_I = up2(sizeAt(BASE, 'iso'));
  const MORE = 5 * Math.round((sizeAt(BASE, 'iso') / sizeAt(BASE, 'centre') - 1) * 20);          // per cent, to the nearest 5
  const B25 = EB.SETS[SET_0].beta, B100 = EB.SETS.si100.beta, TIMES = fmt.sig(B100 / B25, 2);
  const L_SMALL = 15, A_BIG = 100, T_GOAL = HOUR;
  // beam current named by a source that brings the big pattern under the goal
  const tBig = I => EB.writeTime(DOSE_C * EB.clearingDose('si100'), A_BIG, I);
  const I_SOL = [...EB.I_GAUSS, EB.I_VSB, EB.I_MULTI].find(I => tBig(I) <= T_GOAL);

  MFW.widget('#app', {
    title: 'Electron-beam lithography: proximity effect',
    alt: v => altText(v),
    source: 'Point-spread functions, their parameters for 180 nm of AR-P 6200 (CSAR) on silicon and InP, the clearing dose and its scaling with the voltage: N. B. Hougs et al., preprint arXiv:2506.21236 (version 2, 2026), eqs. 4, 5, 9–11, Tables 1 and 2; β and η agree within 13 % with measurements of E. H. Anderson et al., <i>J. Vac. Sci. Technol. B</i> 19 (2001) 2504, and a table of G. Owen (1990). The deposited dose is the point-spread function folded with the written pattern (a sum of error functions); the resist clears where it reaches the clearing dose of a large area. α of the double Gaussian is a free parameter. Beam currents of mask writers: E. Platzgummer et al., <i>J. Micro/Nanolith. MEMS MOEMS</i> 12 (2013) 031108. Electron wavelength from the CODATA 2022 constants. Both plots, the strips of resist and the top view are to scale; the stripes inside the block and the distance to the isolated line are schematic.',
    freeText: v => `Explore – ${stackText(v)}: ${PLACES.map(pl => `${NAME[pl]} ${widthText(v.r[pl])}`).join(', ')} at ${dz(v.dose)} D₀. Change the <b>Dose</b>, the <b>Block size</b> and the <b>Pattern density</b>, then the voltage, and watch the three lines drift apart.`,

    params: {
      set: { value: BASE.set, label: 'Beam voltage and wafer', options: { si25: '25 kV on silicon (simulated)', si50: '50 kV on silicon (simulated)', si100: '100 kV on silicon (simulated)', si150: '150 kV on silicon (simulated)', si150m: '150 kV on silicon (measured)', inp150m: '150 kV on InP (measured)' } },
      dose: { value: BASE.dose, min: 1, max: DOSE_MAX, step: 0.01, label: 'Dose <i>D</i>/<i>D</i>₀', format: d => `${fmt.num(d, 2)} × D₀` },
      w: { value: BASE.w, min: 20, max: 1000, log: true, step: GRID.w, label: 'Line width <i>w</i>', format: nm },
      dens: { value: BASE.dens, min: 0.1, max: 0.9, step: 0.05, label: 'Pattern density in the block <i>w</i>/<i>p</i>', format: pct },
      L: { value: BASE.L, min: 1, max: 300, log: true, step: GRID.L, label: 'Block size <i>L</i>', format: um },
      model: { value: BASE.model, label: 'Point-spread function', options: { '2g': 'Double Gaussian', plg: 'Power law + Gaussian' } },
      alpha: { value: BASE.alpha, min: 5, max: 100, log: true, step: GRID.alpha, label: 'Short range <i>α</i> (free parameter)', format: a => `${fmt.num(a, 1)} nm`, when: v => v.model === '2g' },
      I: { value: BASE.I, min: 0.1, max: 1000, log: true, label: 'Beam current <i>I</i>', format: amp },
      A: { value: BASE.A, min: 0.001, max: 10000, log: true, step: GRID.A, label: 'Exposed area <i>A</i>', format: area },
      quiz: { value: 'none', hidden: true, options: { none: 'none', profiles: 'the three lines hidden', size: 'doses to size hidden' } },
    },

    derived: v => {
      const S = EB.SETS[v.set], pat = patternOf(v), r = {};
      for (const pl of PLACES) r[pl] = { ...pat.place[pl], ...EB.printed(pat.place[pl].g, v.dose) };
      const D0 = EB.clearingDose(v.set), D = v.dose * D0;
      return { S, pat, r, psf: psfOf(v), D0, D, t: EB.writeTime(D, v.A, v.I), lambda: EB.wavelength(S.V), N: EB.lineCount(v.L, pat.p) };
    },

    draw(p, v, w) {
      live = w;
      const S = v.S, pat = v.pat, psf = v.psf, col = COL(), quiz = quizOf(v, w), plg = v.model === 'plg';
      const key = (x, y, colr, dash, label, a = 1) => { p.alpha(a, () => { p.line(x, y, x + 0.42, y, { color: colr, width: 3, dash, noOcc: true }); p.text(label, x + 0.52, y, { size: T_KEY, color: C.text }); }); return x + 0.52 + p.measure(label, T_KEY) + 0.32; };

      // ---------------------------------------------------------- point-spread function (to scale, log–log)
      p.text('energy spread by one beam position: Ψ(r) in µm⁻²', X0, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      { let x = X0;
        x = key(x, Y_KEY, C.text, null, 'sum');
        x = key(x, Y_KEY, C.blue, D_FWD, plg ? 'short and middle range' : 'forward scatter');
        x = key(x, Y_KEY, C.red, D_BACK, 'back scatter');
        key(X0, Y_KEY - 0.3, C.greyB, D_REF, `double Gaussian, α = ${nm(v.alpha)}`, plg ? 1 : 0.001); }
      const axL = p.axes({ x: LX, y: LY0, w: LW, h: LY1 - LY0, xr: [R_MIN, R_MAX], yr: [PSI_MIN, PSI_MAX], xlog: true, ylog: true, grid: true, size: T_TICK,
        xticks: [1e-3, 1e-2, 0.1, 1, 10, 100], yticks: [1e-6, 1e-3, 1, 1e3, 1e6],
        xfmt: x => (x < 1 ? `${fmt.num(x * 1000, 0)} nm` : `${fmt.num(x, 0)} µm`), xlabel: 'distance from the beam r' }).draw();
      p.clip(axL.x, axL.y, axL.x + axL.w, axL.y + axL.h, () => {
        const short = (plg ? S.gamma : v.alpha) * 1e-3;
        const top = PSI_MAX * (PSI_MIN / PSI_MAX) ** (0.36 / (LY1 - LY0));    // the two marker lines end under their letters
        axL.vline(short, { color: C.blue, width: 1.3, dash: [0.03, 0.06], to: top });
        axL.vline(S.beta, { color: C.red, width: 1.3, dash: [0.03, 0.06], to: top });
        if (plg) axL.curve(RS, psf.g2, { color: C.greyB, width: 2, dash: D_REF });
        axL.curve(RS, psf.short, { color: C.blue, width: 2.4, dash: D_FWD });
        axL.curve(RS, psf.back, { color: C.red, width: 2.4, dash: D_BACK });
        axL.curve(RS, psf.total, { color: C.text, width: 3.2 });
      });
      p.text(plg ? 'γ' : 'α', axL.X((plg ? S.gamma : v.alpha) * 1e-3), LY1 - 0.19, { size: 0.21, color: C.blue, align: 'center', bold: true });
      p.text('β', axL.X(S.beta), LY1 - 0.19, { size: 0.21, color: C.red, align: 'center', bold: true });

      // ---------------------------------------------------------- top view of the pattern (to scale)
      p.text('top view, to scale: block, isolated line, circles of radius β', X0, Y_MAP, { size: T_TITLE, bold: true, color: C.greyA });
      // the dose that brings each line to its written width, in fixed slots: live while a slider moves, and in the half
      // of the figure that a phone shows together with the top view
      { const head = 'written width at', slot = 0.14 + p.measure('00.00 D₀', T_NOTE) + 0.24;
        let x = X0 + p.measure(head, T_NOTE) + 0.2;
        p.text(head, X0, Y_SIZE, { size: T_NOTE, color: C.text });
        for (const pl of PLACES) { const d = v.r[pl].toSize; p.circle(x, Y_SIZE, DOT_R, { fill: col[pl], stroke: null }); p.text(quiz !== 'none' ? '?' : isFinite(d) ? `${dz(d)} D₀` : 'no dose', x + 0.14, Y_SIZE, { size: T_NOTE, color: C.text }); x += slot; } }
      const viewT = w.nice('map', VIEW_LIST, Math.max(1.25 * v.L, 2.6 * S.beta)), view = w.smooth('map', viewT, { log: true });
      const k = MAP_H / view, half = v.L * k / 2, rb = S.beta * k;
      p.clip(MX0, MY0, MX1, MAP_TOP, () => {
        // the block: its outline is to scale, the stripes only say "lines" (seven of them, or as many as there are)
        const ns = Math.min(7, v.N);
        p.box(XB - half, YM - half, XB + half, YM + half, { fill: C.grey, fillAlpha: 0.22, stroke: null, noOcc: true });
        if (half > 0.12) for (let i = 0; i < ns; i++) { const x = XB - half + (i + 0.5) * 2 * half / ns; p.line(x, YM - half, x, YM + half, { color: C.greyB, width: 1.4, noOcc: true, cap: 'butt' }); }
        p.box(XB - half, YM - half, XB + half, YM + half, { fill: null, stroke: C.greyB, width: 1.5, noOcc: true });
        p.line(XI, YM - half, XI, YM + half, { color: C.greyB, width: 2, noOcc: true, cap: 'butt' });
        // break between the block and the isolated line
        for (const dx of [-0.05, 0.05]) p.line(-3.02 + dx - 0.06, YM - 0.22, -3.02 + dx + 0.06, YM + 0.22, { color: C.greyB, width: 1.6, noOcc: true });
        // where the block is a speck in this view its two dots would lie on each other: each one ends at the line
        // half-way between them, so that both colours stay in sight
        const mid = XB + half / 2, chord = Math.sqrt(Math.max(0, DOT_R * DOT_R - half * half / 4));
        const mark = (x, colr, dash, x0 = MX0, x1 = MX1) => { p.circle(x, YM, rb, { fill: null, stroke: colr, width: 2, dash: dash || [0.1, 0.07] }); p.clip(x0, MY0, x1, MAP_TOP, () => p.circle(x, YM, DOT_R, { fill: colr, stroke: C.bg, width: 1.2 })); };
        mark(XB, col.centre, null, MX0, mid); mark(XB + half, col.edge, DASHES.edge, mid, MX1); mark(XI, col.iso, DASHES.iso);
        if (chord > 0) p.line(mid, YM - chord, mid, YM + chord, { color: C.bg, width: 1.2, cap: 'butt', noOcc: true });
      });
      { const bar = BAR[viewT], y = MY0 + 0.1;
        p.line(MX0 + 0.02, y, MX0 + 0.02 + bar * k, y, { color: C.text, width: 2.6, cap: 'butt', noOcc: true });
        p.text(um(bar), MX0 + 0.02 + Math.max(bar * k, 0.2) + 0.1, y, { size: T_NOTE, color: C.text });
        // which circle is which, also where a phone shows only this half of the figure
        let x = -4.75;
        for (const pl of PLACES) { p.circle(x, y, DOT_R, { fill: col[pl], stroke: null }); p.text(NAME[pl], x + 0.14, y, { size: T_NOTE, color: C.text }); x += 0.14 + p.measure(NAME[pl], T_NOTE) + 0.3; } }

      // ---------------------------------------------------------- dose received across the three lines
      p.text('dose received across a line, as a share of the incident dose', RX, Y_TITLE, { size: T_TITLE, bold: true, color: C.greyA });
      { let x = RX; for (const pl of PLACES) x = key(x, Y_KEY, col[pl], DASHES[pl], NAME[pl]); }
      const pN = pat.p * 1e3;
      const axP = p.axes({ x: PX, y: PY0, w: PW, h: PY1 - PY0, xr: [pat.x0, pat.x1], yr: [0, 1.05], xticks: [-pat.p, 0, pat.p], yticks: [0, 0.5, 1], grid: true, size: T_TICK,
        xfmt: x => (Math.abs(x) < 1e-12 ? '0' : `${x < 0 ? '−' : ''}${nm(pN)}`), yfmt: y => pct(y), xlabel: 'position across the line' }).draw();
      const thr = 1 / v.dose;
      // the lines that exist next to the probed one (a block narrower than two pitches holds a single line)
      const linesAt = pl => { const e = EB.extent(pl, v.L, pat.p); return [-pat.p, 0, pat.p].filter(xc => xc > e.lo - pat.p / 2 && xc < e.hi + pat.p / 2); };
      p.clip(axP.x, axP.y, axP.x + axP.w, axP.y + axP.h, () => {
        // where the beam writes: this line and, in the block, its neighbours
        for (const xc of linesAt('centre')) p.box(axP.X(xc - pat.w / 2), PY0, axP.X(xc + pat.w / 2), PY1, { fill: C.grey, fillAlpha: xc === 0 ? 0.2 : 0.1, stroke: null, noOcc: true });
        if (quiz !== 'profiles') for (const pl of PLACES) axP.curve(pat.xs, v.r[pl].es, { color: col[pl], width: 2.8, dash: DASHES[pl] });
        axP.hline(thr, { color: C.text, width: 1.8, dash: [0.12, 0.08] });
      });
      // every curve under the lowest threshold the Dose slider reaches: the plot looks empty, so it says what is there
      { const top = Math.max(...PLACES.map(pl => v.r[pl].peak)), xm = PX + PW / 2, h = PY1 - PY0;
        if (quiz !== 'profiles' && top < 1 / DOSE_MAX) p.place(`all three curves stay below ${Math.ceil(100 * top)} %`, [[xm, PY0 + 0.36 * h], [xm, PY0 + 0.75 * h]], { key: 'low', size: T_NOTE, color: C.text, align: 'center', within: [PX, PY0, PX + PW, PY1] }); }
      if (quiz === 'profiles') p.text('shown after your prediction', PX + PW / 2, PY0 + 0.3 * (PY1 - PY0), { size: T_KEY, color: C.muted, align: 'center', bg: true });
      p.text('D₀/D', PX + PW + 0.1, axP.Y(thr), { size: 0.2, color: C.text, bold: true });

      // ---------------------------------------------------------- after development: the resist along the same axis
      p.text('after development: the resist is gone where a curve lies above D₀/D', RX, -0.2, { size: T_NOTE, color: C.text });
      for (const pl of PLACES) {
        const y = ROW_Y[pl], r = v.r[pl];
        p.text(SHORT[pl], RX, y, { size: T_KEY, color: col[pl], bold: true });
        p.box(PX, y - ROW_H / 2, PX + PW, y + ROW_H / 2, { fill: MAT.resist.fill, stroke: null, noOcc: true });
        if (quiz !== 'profiles') {
          for (const [a, b] of EB.clearedIntervals(pat.xs, r.es, v.dose)) if (axP.X(b) - axP.X(a) > 0.004) p.box(axP.X(a), y - ROW_H / 2, axP.X(b), y + ROW_H / 2, { fill: C.bg, stroke: null, noOcc: true });
          // written edges of the lines that exist at this place
          for (const xc of linesAt(pl)) for (const e of [xc - pat.w / 2, xc + pat.w / 2]) p.line(axP.X(e), y - ROW_H / 2 - 0.035, axP.X(e), y + ROW_H / 2 + 0.035, { color: C.text, width: 1.3, cap: 'butt', noOcc: true });
        }
        p.box(PX, y - ROW_H / 2, PX + PW, y + ROW_H / 2, { fill: null, stroke: MAT.resist.stroke, width: 1.2, noOcc: true });
        p.text(quiz === 'profiles' ? '?' : widthShort(r), PX + PW + 0.1, y, { size: T_KEY, color: C.text });
      }
      p.text('short vertical marks: the written edges', PX, -1.72, { size: T_NOTE, color: C.muted });

      // ---------------------------------------------------------- exposure time on a logarithmic ruler
      p.text('exposure time  t = D·A/I', RX, -2.2, { size: T_TITLE, bold: true, color: C.greyA });
      p.text(dur(v.t), TX1 + 0.2, -2.2, { size: 0.24, bold: true, color: C.text, align: 'right' });
      const TXv = t => TX0 + (TX1 - TX0) * Math.log(Math.min(T_MAX, Math.max(T_MIN, t)) / T_MIN) / Math.log(T_MAX / T_MIN);
      p.line(TX0, TY, TX1, TY, { color: C.axis, width: 2, cap: 'butt', noOcc: true });
      for (const [t, label] of TICKS_T) { p.line(TXv(t), TY, TXv(t), TY - 0.08, { color: C.axis, width: 1.5, noOcc: true }); if (label) p.text(label, TXv(t), TY - 0.14, { size: T_TICK, color: C.muted, align: 'center', baseline: 'top' }); }
      { const x = TXv(v.t); p.polygon([[x, TY + 0.03], [x - 0.11, TY + 0.27], [x + 0.11, TY + 0.27]], { fill: C.yellow, stroke: C.text, width: 1.2, noOcc: true }); }
      p.text(`${doseAbs(v.D)} on ${area(v.A)} with ${amp(v.I)}; exposure only`, RX, -3.72, { size: T_NOTE, color: C.muted });
    },

    readout: (v, w) => {
      live = w;
      const quiz = quizOf(v, w), S = v.S;
      // close to the threshold the curve and the dashed line lie on each other in the plot: one more digit, and which is higher
      const got = r => (Math.abs(r.centre - 1 / v.dose) < 0.02 ? `centre receives ${pct1(r.centre)}, just ${r.centre * v.dose >= 1 ? 'above' : 'under'} D₀/D = ${pct1(1 / v.dose)}` : `centre receives ${pct(r.centre)}`);
      const row = pl => {
        const r = v.r[pl];
        if (quiz === 'profiles') return [LONG[pl], 'w', '?', undefined, { note: 'predict it first', hl: pl === 'centre' }];
        const f = quiz === 'size' ? `dose for its written width: not shown yet; ${got(r)}` : isFinite(r.toSize) ? `written width at ${dz(r.toSize)} D₀; ${got(r)}` : `no dose gives the written width; ${got(r)}`;
        return [LONG[pl], 'w', widthText(r), undefined, { f, hl: pl === 'centre' }];
      };
      return MFW.chars([
        row('centre'), row('edge'), row('iso'),
        ['incident dose', 'D', doseAbs(v.D), undefined, { f: `${dz(v.dose)} × D₀; a large area clears at D₀ = ${doseAbs(v.D0)}` }],
        ['exposure time', 't', dur(v.t), undefined, { f: `D·A/I, ${area(v.A)} with ${amp(v.I)}`, split: false }],
        ['back-scatter range', 'β', um(S.beta), undefined, { f: `η = ${fmt.num(S.eta, 2)}: ${pct(S.eta / (1 + S.eta))} of the dose comes back from the wafer` }],
        ['pitch', 'p', nm(v.pat.p * 1e3), undefined, { f: `${v.N} ${v.N === 1 ? 'line' : 'lines'} in the block` }],
        ['electron wavelength', 'λ', `${fmt.num(v.lambda, 2)} pm`, undefined, { f: `at ${S.V} kV` }],
      ]);
    },

    steps: [
      { name: 'One beam, two ranges', caption: 'A point exposure reaches much further than the beam is wide', set: { ...BASE, set: SET_0, dose: DOSE_0, quiz: 'profiles' }, duration: 1,
        text: v => `An electron beam of ${v.S.V} kV is focused to a few nanometres and writes the pattern point by point into a resist film. The left plot shows where the energy of one such point ends up, on logarithmic axes. The narrow peak is the beam itself, widened by small-angle scattering in the resist: here a Gaussian of radius α = ${nm(v.alpha)}. The low, wide plateau comes from electrons that are turned around deep in the wafer and pass through the resist a second time, up to β = ${um(v.S.beta)} away. The plateau is ${fmt.num(Math.log10(v.psf.fwd[0] / v.psf.back[0]), 1)} orders of magnitude lower than the peak, but it covers so much area that it holds η = ${fmt.num(v.S.eta, 2)} times the energy of the peak, ${pct(v.S.eta / (1 + v.S.eta))} of the total. The wavelength of these electrons is ${fmt.num(v.lambda, 1)} pm, so diffraction sets no limit here.` },
      { name: 'A higher voltage', caption: v => `${v.S.V} kV: β = ${um(v.S.beta)}`, from: { set: SET_0 }, set: { set: 'si100' }, duration: 1.5,
        ask: { q: v => `At ${v.S.V} kV the back-scattered electrons return within β = ${um(v.S.beta)} of the beam. The voltage is raised to ${EB.SETS.si100.V} kV. What happens to β?`,
          options: ['It shrinks: fast electrons are deflected less', 'It stays: β belongs to the wafer material', `It grows about ${TIMES} times: the electrons turn back from deeper in the wafer`], correct: 2 },
        text: v => `Faster electrons go deeper before they are turned around, and they leave the wafer further from the beam: β = ${um(v.S.beta)} at ${v.S.V} kV against ${um(B25)} at ${EB.SETS[SET_0].V} kV. Their share of the energy hardly changes (η = ${fmt.num(EB.SETS[SET_0].eta, 2)} and ${fmt.num(v.S.eta, 2)}). The same energy is spread over ${fmt.sig((B100 / B25) ** 2, 2)} times the area, so the plateau in the plot is that much lower, and ${TIMES} times wider. A line now receives back-scatter from everything that is written within tens of micrometres of it.` },
      { name: 'Three lines, one dose', view: 'right', caption: 'The block centre receives most, the isolated line least', from: { ...BASE, dose: DOSE_0, quiz: 'profiles' }, set: { quiz: 'size' }, duration: 1,
        ask: { q: v => `Lines ${nm(v.w)} wide are written with the same dose at three places: in the centre of a block of lines and spaces ${um(v.L)} wide, at the edge of that block, and alone, far from everything else (marked in the top view, in the left half of the figure). Which line receives the most energy?`,
          options: ['The isolated line: no neighbour takes electrons away', 'All three the same: same beam, same dose', 'The line in the block centre: back-scatter from its neighbours reaches it'], correct: 2 },
        text: v => `Every line gets its own forward part, at most 1/(1+η) = ${pct(1 / (1 + v.S.eta))} of what a large exposed area would receive. The isolated line gets little else: ${pct(v.r.iso.centre)}. The line in the block centre also collects the back-scatter of the ${v.N} lines around it, which adds up to ${pct(v.r.centre.centre)}, and even the spaces between the lines receive ${pct(EB.energy(v.r.centre.g, v.pat.p / 2))}. At the block edge half of the neighbours are missing: ${pct(v.r.edge.centre)}. This dependence of the dose on the surroundings is the proximity effect.` },
      { name: 'Dose for the block', view: 'right', caption: v => `D = ${dz(v.dose)} D₀: block centre ${widthText(v.r.centre)}`, set: { ...BASE, dose: DOSE_0, quiz: 'size' }, duration: 1,
        task: v => `The resist is removed wherever it received the clearing dose D₀ of a large area: wherever a curve lies above the dashed line D₀/D. Raise the <b>Dose</b> until the line in the block centre is as wide as written, ${nm(v.w)} (± ${nm(0.03 * v.w)}).`,
        goal: v => v.r.centre.state === 'line' && Math.abs(v.r.centre.width * 1e3 - v.w) <= 0.03 * v.w, solution: { dose: DOSE_C },
        text: v => `With D = ${dz(v.dose)} D₀ the line in the block centre is ${widthText(v.r.centre)} wide. Equal lines and spaces in a large block need about twice the clearing dose, because a written edge there receives half of the incident dose. The same dose leaves the line at the block edge at ${widthText(v.r.edge)} and the isolated line at ${widthText(v.r.iso)}. No single dose brings all three lines to their written width.` },
      { name: 'The isolated line', view: 'right', caption: v => `D = ${dz(v.dose)} D₀: isolated line ${widthText(v.r.iso)}, block centre ${widthText(v.r.centre)}`, from: { ...BASE, dose: DOSE_C, quiz: 'size' }, set: { dose: DOSE_I, quiz: 'none' }, duration: 2.5,
        ask: { q: v => `At ${dz(v.dose)} D₀ the block centre is right and the isolated line is only ${widthText(v.r.iso)} wide. How much more dose does the isolated line need to reach ${nm(v.w)}?`,
          options: ['Less than 10 % more', `About ${MORE} % more`, 'About four times as much'], correct: 1 },
        text: v => `The isolated line needs ${dz(v.r.iso.toSize)} D₀, ${pct(v.r.iso.toSize / v.r.centre.toSize - 1)} more than the block centre (${dz(v.r.centre.toSize)} D₀). Deep inside a block much larger than β, with lines much wider than α, the ratio is 1 + 2η·w/p, here 1 + η = ${fmt.num(1 + v.S.eta, 2)}: in the block the back-scatter supplies the share that the isolated line has to get from its own beam. This block is only ${fmt.num(v.L / v.S.beta, 1)} β wide, which accounts for most of the difference to ${fmt.num(v.r.iso.toSize / v.r.centre.toSize, 2)}. Written with this dose, the block is overexposed: its centre lines come out ${widthText(v.r.centre)} wide. A pattern generator therefore gives each shape its own dose, less in dense areas and more for isolated shapes. This is proximity-effect correction.` },
      { name: 'A block smaller than β', caption: v => `L = ${um(v.L)}, β = ${um(v.S.beta)}: block centre at size with ${dz(v.r.centre.toSize)} D₀`, set: { ...BASE, dose: DOSE_I }, duration: 1,
        task: v => `The block centre needs ${dz(v.r.centre.toSize)} D₀ for its written width, the isolated line ${dz(v.r.iso.toSize)} D₀. Shrink the <b>Block size</b> until the block centre needs at least 90 % of the dose of the isolated line, about ${fmt.num(0.9 * v.r.iso.toSize, 1)} D₀. Watch the block and the circle in the top view.`,
        goal: v => v.r.centre.toSize >= 0.9 * v.r.iso.toSize, solution: { L: L_SMALL },
        text: v => `A block of ${um(v.L)} lies well inside the circle of radius β = ${um(v.S.beta)}. Its lines are too few to add up to much back-scatter: the centre now needs ${dz(v.r.centre.toSize)} D₀, ${pct(v.r.centre.toSize / v.r.iso.toSize)} of the dose of the isolated line. That line is as long as the block; at this length it gets a little less of its own back-scatter and needs ${dz(v.r.iso.toSize)} D₀. Patterns much smaller than β get almost no help from their own back-scatter. They need a high dose, but nearly the same one everywhere.` },
      { name: 'A third range', view: 'right', caption: v => `Power law + Gaussian: isolated line ${widthText(v.r.iso)} at ${dz(v.dose)} D₀`, from: { ...BASE, dose: DOSE_C }, set: { model: 'plg' }, duration: 1.5,
        ask: { q: v => `Between the two ranges, measured point-spread functions fall off as a power law, far more slowly than a Gaussian. Suppose the short-range part is this power law, with the same total energy. At ${dz(v.dose)} D₀ the isolated line is ${widthText(v.r.iso)} wide now. What happens to it?`,
          options: ['It gets wider: the tail adds energy', 'It gets narrower: part of its own energy lands outside the line', 'Nothing: the tail holds too little energy to matter'], correct: 1 },
        text: v => `The total energy is the same, but the power-law tail carries part of the short-range energy hundreds of nanometres away from where the beam was. The centre of the isolated line now receives ${fmt.num(100 * v.r.iso.centre, 1)} % of the incident dose, hardly more than the threshold D₀/D = ${fmt.num(100 / v.dose, 1)} %: the line is ${widthText(v.r.iso)}, and it needs ${dz(v.r.iso.toSize)} D₀ for its written width. The block centre is unchanged, because there every line receives the tails of its neighbours. In the plot of the point-spread function, in the left half of the figure, the grey dashed curve is the double Gaussian: between α and β it lies up to ${fmt.num(v.psf.gap, 1)} orders of magnitude below the power law. The double Gaussian remains a good model for the long range, β and η, and a poor one for the dose a fine line needs.` },
      { name: 'Writing time', view: 'right', caption: v => `${doseAbs(v.D)} on ${area(v.A)} with ${amp(v.I)}: ${dur(v.t)}`, set: { ...BASE, dose: DOSE_C, A: A_BIG, I: 1 }, duration: 1,
        task: v => `The beam delivers the dose as charge: dose times area is current times time. This pattern has ${area(v.A)} of exposed area and needs ${doseAbs(v.D)}; with ${amp(v.I)} the exposure alone takes ${dur(v.t)}. Raise the <b>Beam current</b> until it takes less than one hour.`,
        goal: v => v.t <= T_GOAL, solution: { I: I_SOL },
        text: v => `With ${amp(v.I)} the exposure takes ${dur(v.t)}. The single round beam behind the numbers of this page was run at ${amp(EB.I_GAUSS[0])}, and at ${amp(EB.I_GAUSS[1])} only to save time on the largest doses: fine features are written with a low current, because the spot is then smaller. A mask writer with a shaped beam averages about ${amp(EB.I_VSB)}, and a multibeam mask writer splits ${amp(EB.I_MULTI)} over ${thousands(EB.N_BEAMS)} beams. A 300 mm wafer has 707 cm². This is why electron beams write photomasks and prototypes, and light prints the wafers from the masks.` },
      { name: 'Your turn', caption: 'Other voltages, wafers and patterns', set: { I: I_SOL }, duration: 1,
        text: 'Now switch to <b>Explore</b>. Compare 25 kV and 150 kV on silicon for the same block: which needs the larger correction between centre and edge, and which the longer exposure? Switch to InP, a denser wafer, and see what β and η do. Raise the <b>Pattern density</b> to 80 % and find the dose at which no resist is left between the lines.' },
    ],
  });
}());
