/* Cleanroom air: on the left the ISO 14644-1 class limits (particles per m³ at and above a size, log–log), on the
   right a 150 mm wafer that lies open in that air – particles settled by gravity, dies with and without a particle,
   yield. Wafer and dies are to scale; the particles are drawn enlarged. Topic: fundamentals. */
(function () {
  const { C, fmt, MAT } = MFW;
  const M = MFW_CLEAN;

  // ---------------------------------------------------------- numbers as text
  const grp = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');          // 35200 → "35 200", as the standard prints it
  const cnt = c => (c >= 100 ? grp(Number(c.toPrecision(3))) : c >= 1 ? String(Math.round(c)) : fmt.sig(c, 2));   // a concentration, three figures at most
  const many = n => (n >= 1e6 ? fmt.sci(n, 1) : n >= 100 ? grp(Number(n.toPrecision(3))) : fmt.sig(n, n >= 10 ? 3 : 2));
  const sizeF = D => String(+D.toPrecision(2));
  const timeF = t => (t < 59.5 ? `${+t.toPrecision(2)} min` : `${+(t / 60).toPrecision(3)} h`);
  const fallF = s => (s < 5400 ? `${fmt.sig(s / 60, 2)} min` : s < 172800 ? `${fmt.sig(s / 3600, 2)} h` : `${fmt.sig(s / 86400, 2)} days`);
  const shown = y => Math.round(y * 1000) / 10;                                          // a yield as the page prints it, in %
  const pct = y => (shown(y) === 0 ? '< 0.1' : fmt.num(shown(y), 1));                    // an expected yield
  const pctN = y => (y === 0 ? '0' : y === 1 ? '100' : fmt.num(shown(y), 1));            // a counted yield: 0 of 16 dies is 0 %, not "< 0.1 %"
  const two = n => (n >= 100 ? many(n) : fmt.sig(n, 2));                                 // an expected count in a sentence
  const lamF = x => (x >= 1000 ? many(x) : fmt.sig(x, 3));                               // particles per die, a defect density: digits grouped like the counts
  const clsF = N => (Math.abs(N - Math.round(N)) < 1e-6 ? fmt.num(N, 0) : fmt.num(N, 1));

  // what the tour has uncovered so far (tour only; Explore shows everything)
  const stageOf = (v, w) => (w && w.mode === 'tour' ? v.stage : 'all');
  const measOf = (v, w) => (w && w.mode === 'tour' ? v.meas : 'none');
  const READING = { c: 10000, D: 0.5 };                     // the counter reading of the task "Classify a room"
  const BASE = { cls: 6, D: 0.5, t: 60, die: 10, seed: 1 };
  const base = M.state(BASE.cls, BASE.D, BASE.t, BASE.die, BASE.seed);
  // The sliders for size and time count positions in the lists of the model (Di, ti), so that each stop is a round
  // value; `derived` turns the positions into D (µm) and t (minutes). at() does the reverse for the tour states.
  const DS = M.SIZE_STEPS, TS = M.TIME_STEPS;
  const pos = (list, x, what) => { const i = M.stepIndex(list, x); if (i < 0) throw new Error(`cleanroom: the ${what} ${x} is not on the slider`); return i; };
  const at = ({ D, t, ...r }) => ({ ...r, ...(D === undefined ? {} : { Di: pos(DS, D, 'size') }), ...(t === undefined ? {} : { ti: pos(TS, t, 'time') }) });
  // task "How long may it lie open?": the longest time on the slider that leaves at least Y_TASK % expected
  const Y_TASK = 90, TASK = { ...BASE, cls: 7, t: 120 };
  const longest = v => [...TS].reverse().find(t => shown(M.yPoisson(M.perDie(v.cls, v.D, t, v.die))) >= Y_TASK);
  let seen = { stage: 'all', meas: 'none' };                // what draw() showed last: the alt text is called without the mode

  // ---------------------------------------------------------- layout (scene units, 16:9 frame: x ±7.11, y ±4)
  const PX = -6.05, PY = -2.75, PW = 5.05, PH = 5.75;       // plot of the class limits
  const YR = [1e-3, 1e9];
  const LX = -6.95;                                         // left edge of the texts of the left half
  const WX = 3.85, WY = 0.62, WR = 2.5, K_MM = WR / (M.WAFER_D / 2);   // wafer: centre, radius, scene units per mm
  const RX = 0.72;                                          // left edge of the texts of the right half
  const Y_HEAD = 3.72, Y_KEY = 3.36, Y_FOOT = -3.76;
  const T_HEAD = 0.235, T_KEY = 0.19, T_TICK = 0.19, T_ROW = 0.2, T_FOOT = 0.18;
  const DOTTED = [0.03, 0.08];
  const R_MARK = 0.11, LABEL_DX = R_MARK + 0.13;            // the marker of the chosen limit; class labels start clear of it
  const M_DRAW = 1500;                                      // particles drawn at most

  MFW.widget('#app', {
    title: 'Cleanroom classes, particles & yield',
    alt: v => {
      const air = `ISO class ${clsF(v.cls)} air: at most ${cnt(v.s.c)} particles of ${sizeF(v.D)} µm and larger per cubic metre`;
      if (seen.stage === 'all') return `${air}. A ${M.WAFER_D} mm wafer lies open in it for ${timeF(v.t)}: ${many(v.s.nbar)} particles are expected to settle on it by gravity, ${lamF(v.s.lam)} per die of ${fmt.num(v.die, 0)} mm edge, so ${pct(v.s.yP)} % of the dies are expected to stay free of particles. On the wafer drawn, ${v.s.map.good} of ${v.s.map.n} dies have no particle.`;
      const plot = seen.stage === 'point' ? 'The plot of the limit against the particle size shows this one point'
        : seen.stage === 'ladder' ? 'The plot shows this limit and those of the other eight integer classes at the same size, a factor of ten apart'
          : 'The plot shows the limits of the nine integer classes as lines that fall with the particle size; the line of this class is highlighted';
      const reading = seen.meas === 'a' ? ` A counter reading of ${cnt(READING.c)} particles of ${sizeF(READING.D)} µm and larger per cubic metre is marked.` : '';
      return `${air}. ${plot}.${reading} A ${M.WAFER_D} mm wafer, divided into ${v.s.map.n} dies of ${fmt.num(v.die, 0)} mm edge, is still in its box: no particle has landed on it.`;
    },
    source: 'Class limits: eq. (1) of ISO 14644-1:1999, C<sub>n</sub> = 10<sup>N</sup>·(0.1/D)<sup>2.08</sup>; dots: Table 1 of ISO 14644-1:2015 (dotted stretches: no limit in that table). Settling speed: weight against Stokes drag with the slip correction of Kim, Mulholland, Kukuck &amp; Pui, <i>J. Res. NIST</i> 110 (2005) 31, for a sphere of density 1000 kg/m³ (assumed) in still air at 23 °C. The air is taken at its class limit, every counted particle at the threshold size, and every particle that lands is counted as one dead die. Gravity is the only mechanism, so the particle counts are a lower bound: rooms that were measured collect several times more (see Model &amp; limitations). Yield: Poisson, Y = e<sup>−λ</sup>. The wafer is one random draw of that process. Wafer and dies are to scale, the particles are drawn enlarged.',
    freeText: v => `Explore – ISO ${clsF(v.cls)} at ≥ ${sizeF(v.D)} µm: at most ${cnt(v.s.c)} particles per m³. Left open for ${timeF(v.t)}, the wafer collects about ${many(v.s.nbar)} of them by gravity alone. Change the class, the size that counts, the open time and the die size; another <b>Wafer number</b> is another random draw.`,

    params: {
      cls: { value: BASE.cls, min: M.N_MIN, max: M.N_MAX, step: 1, label: 'ISO class <i>N</i>', format: x => `ISO ${clsF(x)}` },
      Di: { value: pos(DS, BASE.D, 'size'), min: 0, max: DS.length - 1, step: 1, label: 'Particle size that counts, <i>D</i>', format: i => `≥ ${sizeF(M.stepValue(DS, i))} µm` },
      ti: { value: pos(TS, BASE.t, 'time'), min: 0, max: TS.length - 1, step: 1, label: 'Wafer lies open for <i>t</i>', format: i => timeF(M.stepValue(TS, i)) },
      die: { value: BASE.die, min: 5, max: 25, step: 1, label: 'Die edge <i>a</i>', format: x => `${fmt.num(x, 0)} mm` },
      seed: { value: BASE.seed, min: 1, max: 20, step: 1, label: 'Wafer number (random draw)', format: x => `no. ${fmt.num(x, 0)}` },
      stage: { value: 'all', hidden: true, options: { point: 'one limit', ladder: 'the nine classes at one size', lines: 'all limits, wafer in its box', all: 'everything' } },
      meas: { value: 'none', hidden: true, options: { none: 'none', a: 'counter reading of the task' } },
    },

    derived: v => { const D = M.stepValue(DS, v.Di), t = M.stepValue(TS, v.ti); return { D, t, s: M.state(v.cls, D, t, v.die, v.seed) }; },

    draw(p, v, w) {
      const s = v.s, stage = stageOf(v, w), meas = measOf(v, w), Nr = Math.round(v.cls);
      const open = stage === 'all', lines = stage === 'lines' || open, ladder = stage === 'ladder';
      seen = { stage, meas };

      // ---------------------------------------------------------- left: the class limits
      p.text(`ISO ${clsF(v.cls)}: at most ${cnt(s.c)} particles ≥ ${sizeF(v.D)} µm per m³`, LX, Y_HEAD, { size: T_HEAD, bold: true, color: C.blue });
      // key (only what is drawn)
      { let x = LX;
        const item = (kind, label, on) => { const wd = 0.42 + 0.1 + p.measure(label, T_KEY) + 0.32;
          p.alpha(on ? 1 : 0.001, () => {
            if (kind === 'dot') p.circle(x + 0.21, Y_KEY, 0.06, { fill: C.greyB, stroke: null });
            else p.line(x, Y_KEY, x + 0.42, Y_KEY, { color: C.greyB, width: 2.2, dash: kind === 'dotted' ? DOTTED : null, noOcc: true });
            p.text(label, x + 0.52, Y_KEY, { size: T_KEY, color: C.text });
          }); x += wd; };
        item('line', 'formula', lines); item('dot', 'Table 1 (2015)', lines); item('dotted', 'not in that table', lines);
        if (!lines) p.text(ladder ? 'the nine integer classes at this size' : 'one class, one size: one limit', LX, Y_KEY, { size: T_KEY, color: C.muted }); }
      const yf = y => (y === 1 ? '1' : '10' + fmt.sup(Math.round(Math.log10(y))));
      const ax = p.axes({ x: PX, y: PY, w: PW, h: PH, xr: [M.D_MIN, M.D_MAX], yr: YR, xlog: true, ylog: true, xticks: M.SIZES, yticks: [1e-3, 1, 1e3, 1e6, 1e9],
        grid: true, size: T_TICK, xfmt: x => String(x), yfmt: yf, xlabel: 'particle size D (µm): counted at and above it',
        ylabel: 'particles per m³', ylabelOffset: 0.72 }).draw();
      const XY = (N, D) => [ax.X(D), ax.Y(M.limit(N, D))];
      if (lines) {
        for (let N = M.N_MIN; N <= M.N_MAX; N++) {
          const cur = N === Nr, colr = cur ? C.blue : C.grey, wd = cur ? 3.4 : 1.7, [a, b] = M.span(N);
          const seg = (d1, d2, dash) => { if (d2 > d1 * 1.0001) p.line(...XY(N, d1), ...XY(N, d2), { color: colr, width: dash ? wd * 0.8 : wd, dash, noOcc: true, cap: 'butt' }); };
          seg(M.D_MIN, a, DOTTED); seg(a, b, null); seg(b, M.D_MAX, DOTTED);
          M.SIZES.forEach((sz, i) => { if (M.TABLE_2015[N][i] !== null) p.circle(ax.X(sz), ax.Y(M.TABLE_2015[N][i]), cur ? 0.075 : 0.055, { fill: colr, stroke: null }); });
          p.text(`ISO ${N}`, PX + PW + LABEL_DX, ax.Y(M.limit(N, M.D_MAX)), { size: T_KEY, color: cur ? C.blue : C.muted, bold: cur });
        }
      } else if (ladder) {
        for (let N = M.N_MIN; N <= M.N_MAX; N++) {
          const cur = N === Nr, [x, y] = XY(N, v.D);
          if (!cur) p.circle(x, y, 0.06, { fill: C.grey, stroke: null });
          p.text(`ISO ${N}`, x + LABEL_DX, y, { size: T_KEY, color: cur ? C.blue : C.muted, bold: cur });
        }
      }
      // the chosen limit: a point with guides to both axes
      { const [x, y] = XY(v.cls, v.D);
        p.line(PX, y, x, y, { color: C.blue, width: 1.4, dash: [0.07, 0.06], noOcc: true });
        p.line(x, PY, x, y, { color: C.blue, width: 1.4, dash: [0.07, 0.06], noOcc: true });
        p.circle(x, y, R_MARK, { fill: C.blue, stroke: C.bg, width: 1.6 }); }
      // the reading of the task: a diamond
      if (meas === 'a') {
        const x = ax.X(READING.D), y = ax.Y(READING.c), r = 0.13;
        p.polygon([[x, y + r], [x + r, y], [x, y - r], [x - r, y]], { fill: C.gold, stroke: C.bg, width: 1.6, noOcc: true });
        p.polygon([[LX + 0.1, Y_FOOT + 0.09], [LX + 0.19, Y_FOOT], [LX + 0.1, Y_FOOT - 0.09], [LX + 0.01, Y_FOOT]], { fill: C.gold, stroke: null, noOcc: true });
        p.text(`counter reading of the task: ${cnt(READING.c)} particles ≥ ${sizeF(READING.D)} µm per m³`, LX + 0.3, Y_FOOT, { size: T_FOOT, color: C.text });
      } else p.text(lines ? 'dotted: no limit in Table 1 of ISO 14644-1:2015' : 'limits after ISO 14644-1', LX, Y_FOOT, { size: T_FOOT, color: C.muted });

      // ---------------------------------------------------------- right: the wafer
      p.text(open ? `150 mm wafer, open to the room air for ${timeF(v.t)}` : '150 mm wafer, still in its box', RX, Y_HEAD, { size: T_HEAD, bold: true, color: C.text });
      { let x = RX;
        const chip = (fill, fa, cross, label) => {
          p.rect(x, Y_KEY - 0.1, 0.2, 0.2, { fill, fillAlpha: fa, stroke: C.axis, width: 1, noOcc: true });
          if (cross) p.line(x, Y_KEY - 0.1, x + 0.2, Y_KEY + 0.1, { color: C.redA, width: 1.3, noOcc: true });
          p.text(label, x + 0.28, Y_KEY, { size: T_KEY, color: C.text }); x += 0.28 + p.measure(label, T_KEY) + 0.3; };
        p.alpha(open ? 1 : 0.001, () => {
          chip(C.teal, 0.42, false, 'die without a particle'); chip(C.red, 0.7, true, 'die with a particle');
          p.circle(x + 0.05, Y_KEY, 0.04, { fill: C.text, stroke: null }); p.text('particle', x + 0.17, Y_KEY, { size: T_KEY, color: C.text });
        });
        if (!open) p.text('complete dies on the wafer (to scale)', RX, Y_KEY, { size: T_KEY, color: C.muted }); }
      p.circle(WX, WY, WR, { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 2 });
      const ak = v.die * K_MM;
      for (const d of s.map.dies) {
        const x0 = WX + d.i * ak, y0 = WY + d.j * ak, dead = open && d.dead;
        p.rect(x0, y0, ak, ak, { fill: open ? (dead ? C.red : C.teal) : C.bg, fillAlpha: open ? (dead ? 0.7 : 0.42) : 0.35, stroke: C.axis, width: 1, noOcc: true });
        if (dead) p.line(x0, y0, x0 + ak, y0 + ak, { color: C.redA, width: 1.3, noOcc: true });
      }
      if (open) {
        const set = M.particleSet(v.seed), nDraw = Math.min(s.map.K, M_DRAW);
        for (let i = 0; i < nDraw; i++) p.circle(WX + set.x[i] * WR, WY + set.y[i] * WR, 0.036, { fill: C.text, stroke: null });
      }
      p.dim(WX - WR, WY - WR - 0.2, WX + WR, WY - WR - 0.2, `${M.WAFER_D} mm`, { offset: -0.2, size: T_KEY, color: C.greyB });
      const row = (i, t, colr) => p.text(t, RX, -2.74 - i * 0.34, { size: T_ROW, color: colr || C.text });
      if (open) {
        row(0, s.map.over ? `landed: about ${many(s.nbar)} particles ≥ ${sizeF(v.D)} µm` : `landed: ${grp(s.map.K)} particle${s.map.K === 1 ? '' : 's'} ≥ ${sizeF(v.D)} µm (expected ${many(s.nbar)})`);
        row(1, `this wafer: ${s.map.good} of ${s.map.n} dies without a particle (${pctN(s.map.yield)} %)`);
        row(2, `expected: e^{−λ} ${shown(s.yP) === 0 ? '<' : '='} ${fmt.num(Math.max(shown(s.yP), 0.1), 1)} % with λ = ${lamF(s.lam)} per die`, C.blue);
        row(3, s.map.K > M_DRAW ? `to scale: wafer, dies. Enlarged: particles (first ${grp(M_DRAW)} drawn)` : 'to scale: wafer and dies. Enlarged: the particles (schematic)', C.muted);
      } else {
        row(0, `${s.map.n} complete dies of ${fmt.num(v.die, 0)} mm × ${fmt.num(v.die, 0)} mm`);
        row(1, 'No particle lands while the box is closed.', C.muted);
        row(3, 'to scale: wafer and dies', C.muted);
      }
    },

    readout: (v, w) => {
      const s = v.s, stage = stageOf(v, w), open = stage === 'all', Nr = Math.round(v.cls), fed = M.fed209(Nr);
      const gapNote = s.gap === 'high' ? 'no limit in the 2015 table: too many to count' : s.gap === 'low' ? 'no limit in the 2015 table: too few to count' : '';
      return MFW.chars([
        [`class limit, ≥ ${sizeF(v.D)} µm`, 'C<sub>n</sub>', `${cnt(s.c)} m⁻³`, undefined, { hl: !open, f: `10<sup>N</sup>·(0.1 µm/D)<sup>2.08</sup>${gapNote ? '; ' + gapNote : ''}` }],
        ['FED-STD-209E class', '', fed ? grp(fed) : 'none', '', { f: 'particles ≥ 0.5 µm per cubic foot', split: false }],
        open && ['settling speed of one such particle', 'v<sub>s</sub>', `${fmt.sig(s.vs * 1e6, 3)} µm/s`, undefined, { f: `ρgD²C/(18μ); slip factor C = ${fmt.num(s.slip, 2)}` }],
        open && ['time to fall 1 m in still air', '', fallF(s.fall1m)],
        open && ['particles landing on the wafer', 'n', many(s.nbar), '', { f: `C<sub>n</sub>·v<sub>s</sub>·A·t; A = ${fmt.sig(M.WAFER_AREA / 100, 3)} cm², t = ${timeF(v.t)}; gravity only: a lower bound`, split: false }],
        open && ['defect density', 'D<sub>0</sub>', `${lamF(s.D0)} cm⁻²`, undefined, { f: 'C<sub>n</sub>·v<sub>s</sub>·t' }],
        open && ['particles per die', 'λ', lamF(s.lam), '', { f: `D<sub>0</sub>·a², a = ${fmt.num(v.die, 0)} mm`, split: false }],
        open && ['expected yield', 'Y', `${pct(s.yP)} %`, undefined, { hl: true, f: 'e<sup>−λ</sup>: share of dies without a particle' }],
        open && ['this wafer', '', `${pctN(s.map.yield)} %`, undefined, { f: `${s.map.good} of ${s.map.n} dies without a particle` }],
      ]);
    },

    steps: [
      { name: 'A class is a limit', caption: 'An ISO class limits the particles in a cubic metre of air', set: at({ ...BASE, stage: 'point', meas: 'none' }), duration: 1,
        text: v => `Cleanroom air is graded by counting particles. <b>ISO class ${clsF(v.cls)}</b> allows at most ${cnt(v.s.c)} particles of ${sizeF(v.D)} µm and larger in one cubic metre of air: the marked point in the plot. The count is cumulative, so it includes every particle above that size too. On the right a ${M.WAFER_D} mm wafer waits in its box, cut into ${v.s.map.n} dies of ${fmt.num(v.die, 0)} mm; it is opened in step 5.` },
      { name: 'One class cleaner', caption: v => `ISO ${clsF(v.cls)}: ${cnt(v.s.c)} per m³ at ≥ ${sizeF(v.D)} µm`, from: at({ ...BASE, stage: 'point', meas: 'none' }), set: { cls: BASE.cls - 1, stage: 'ladder' }, duration: 2,
        ask: { q: v => `ISO ${clsF(v.cls)} air may hold ${cnt(v.s.c)} particles ≥ ${sizeF(v.D)} µm per m³. How many may ISO ${clsF(v.cls - 1)} air hold?`,
          options: [`${cnt(base.c / 2)}: half as many`, `${cnt(M.limit(BASE.cls - 1, BASE.D))}: a tenth`, `${cnt(M.limit(BASE.cls - 2, BASE.D))}: a hundredth`], correct: 1 },
        text: v => `The class number is an exponent: C<sub>n</sub> = 10<sup>N</sup>·(0.1 µm/D)<sup>2.08</sup>. One class lower is ten times cleaner, here ${cnt(v.s.c)} particles ≥ ${sizeF(v.D)} µm per m³. The nine points are what the formula gives for the nine integer classes at this size, a decade apart, from ${cnt(M.limit(1, v.D))} per m³ (ISO 1) to ${cnt(M.limit(9, v.D))} (ISO 9). The 2013 semiconductor roadmap names ISO 4 or 5 for the rooms of a wafer fab and ISO 1 for the mini-environments that enclose the wafers.` },
      { name: 'Smaller particles count too', caption: v => `ISO ${clsF(v.cls)}: ${cnt(v.s.c)} per m³ at ≥ ${sizeF(v.D)} µm`, from: at({ ...BASE, cls: BASE.cls - 1, stage: 'ladder', meas: 'none' }), set: at({ D: 0.1, stage: 'lines' }), duration: 2.5,
        ask: { q: v => `The same ISO ${clsF(v.cls)} air, now counted from 0.1 µm instead of ${sizeF(v.D)} µm, so that everything between 0.1 and ${sizeF(v.D)} µm is counted as well. The limit for this count is …`,
          options: ['the same: a class is one number', '5 times higher, in proportion to 1/D', `about ${fmt.num((BASE.D / 0.1) ** M.EXPONENT, 0)} times higher`], correct: 2 },
        text: v => `The limit follows (0.1 µm/D)<sup>2.08</sup>: at a five times smaller size, 5<sup>2.08</sup> ≈ ${fmt.num(5 ** M.EXPONENT, 0)} times more particles are allowed, here ${cnt(v.s.c)} per m³. A class is therefore a whole line in this plot, and a room is specified by class and size together (“ISO ${clsF(v.cls)} at ≥ ${sizeF(v.D)} µm”). The dots are the entries of the standard's table. Along the dotted stretches the 2015 edition gives none: there the particles are too few for a sound count, or their concentration is too high.` },
      { name: 'Classify a room', caption: v => `Reading ${cnt(READING.c)} per m³ at ≥ ${sizeF(READING.D)} µm; ISO ${clsF(v.cls)} allows ${cnt(M.limit(v.cls, READING.D))}`, set: at({ ...BASE, cls: 8, stage: 'lines', meas: 'a' }), duration: 1,
        task: v => `A particle counter finds ${cnt(READING.c)} particles ≥ ${sizeF(READING.D)} µm per m³ (the diamond). ISO ${clsF(v.cls)} allows ${cnt(M.limit(v.cls, READING.D))}, far more. Lower the <b>ISO class</b> to the cleanest class this air still meets.`,
        goal: v => v.cls === M.classOf(READING.c, READING.D), solution: { cls: M.classOf(READING.c, READING.D) },
        text: v => `ISO ${clsF(v.cls)} allows ${cnt(M.limit(v.cls, READING.D))} particles ≥ ${sizeF(READING.D)} µm per m³, and the reading of ${cnt(READING.c)} is ${READING.c <= M.limit(v.cls, READING.D) ? 'below' : 'above'} that. ${v.cls > M.N_MIN ? `ISO ${clsF(v.cls - 1)} would allow only ${cnt(M.limit(v.cls - 1, READING.D))}${READING.c > M.limit(v.cls - 1, READING.D) ? ', less than the reading: the diamond lies between the two lines' : ''}. ` : ''}A real classification repeats the count at several places in the room and states the occupancy: “as-built” (empty), “at-rest” (equipment running, nobody inside) or “operational” (people at work).` },
      { name: 'The box opens', view: 'right', caption: v => `≥ ${sizeF(v.D)} µm: ${two(v.s.nbar)} particles expected in ${timeF(v.t)}`, from: at({ ...BASE, stage: 'all', meas: 'none' }), set: at({ D: 5 }), duration: 2.5,
        ask: { q: v => `The wafer now lies open for ${timeF(v.t)} in ISO ${clsF(v.cls)} air, face up. Gravity brings about ${two(v.s.nbar)} particles ≥ ${sizeF(v.D)} µm down on it. Now count only the large ones, ≥ 5 µm: the air may hold ${fmt.num(M.limit(v.cls, v.D) / M.limit(v.cls, 5), 0)} times fewer of them. How many of those land in the same time?`,
          options: ['somewhat fewer: the same order of magnitude', `about ${fmt.num(M.limit(BASE.cls, BASE.D) / M.limit(BASE.cls, 5), 0)} times fewer than of the small ones`, 'more than of the small ones'], correct: 0 },
        text: v => `About ${two(v.s.nbar)} particles ≥ ${sizeF(v.D)} µm are expected. A ${sizeF(v.D)} µm particle sinks at ${fmt.sig(v.s.vs * 1e6, 3)} µm/s and needs ${fallF(v.s.fall1m)} for one metre; a ${sizeF(BASE.D)} µm particle sinks ${fmt.num(v.s.vs / base.vs, 0)} times slower and needs ${fallF(base.fall1m)}. The speed grows as D² (a little less for small particles, which slip between the air molecules), while the class limit falls as D<sup>−2.08</sup>: the two nearly cancel. So the few large particles reach the wafer about as often as the many small ones. The ${two(base.nbar)} from before counted every particle as ${sizeF(BASE.D)} µm small; the large ones among them come on top, so that number is a lower bound. Both numbers are for air at its class limit, and the standard itself warns that its limits are not the size distribution of real air.` },
      { name: 'Larger dies', view: 'right', caption: v => `${fmt.num(v.die, 0)} mm dies: λ = ${lamF(v.s.lam)}, expected yield ${pct(v.s.yP)} %`, from: at({ ...BASE, stage: 'all', meas: 'none' }), set: { die: 2 * BASE.die }, duration: 2.5,
        ask: { q: v => `With ${fmt.num(v.die, 0)} mm dies, ${pct(v.s.yP)} % are expected to stay free of particles ≥ ${sizeF(v.D)} µm. The same wafer is now divided into dies of twice the edge, four times the area. What is the expected yield?`,
          options: [`${pct(base.yP)} %: the particles are the same`, `${pct(1 - 4 * (1 - base.yP))} %: four times the loss`, `${pct(base.yP ** 4)} %: the old yield to the fourth power`], correct: 2 },
        text: v => `Each die now collects four times as many particles, λ = D<sub>0</sub>·a² = ${lamF(v.s.lam)}. The particles land independently of each other, so the number on a die follows a Poisson distribution and the share of dies with none is Y = e<sup>−λ</sup> = ${pct(v.s.yP)} %: the old yield to the fourth power. On the wafer drawn, ${v.s.map.good} of ${v.s.map.n} dies are free. A die that collects two particles is still lost only once, so the yield falls more slowly than the particle count rises.` },
      { name: 'How long may it lie open?', view: 'right', caption: v => `ISO ${clsF(v.cls)}, open for ${timeF(v.t)}: expected yield ${pct(v.s.yP)} %`, set: at({ ...TASK, stage: 'all', meas: 'none' }), duration: 1,
        task: v => `An ISO ${clsF(v.cls)} room, ${fmt.num(v.die, 0)} mm dies, particles ≥ ${sizeF(v.D)} µm. After ${timeF(v.t)} in the open only ${pct(v.s.yP)} % of the dies are expected to be free of them. Shorten <b>Wafer lies open for</b> to the longest time at which at least ${Y_TASK} % of the dies are still expected to stay free.`,
        goal: v => v.t === longest(v), solution: at({ t: longest(TASK) }),
        text: v => `In ISO ${clsF(v.cls)} air at its limit, gravity alone brings ${two(v.s.J * 3600 * 1e-4)} particles ≥ ${sizeF(v.D)} µm onto every cm² per hour. After ${timeF(v.t)} that is λ = ${lamF(v.s.lam)} per die and an expected yield of ${pct(v.s.yP)} %${v.ti < TS.length - 1 ? `; the next stop of the slider, ${timeF(M.stepValue(TS, Math.floor(v.ti) + 1))}, gives ${pct(M.yPoisson(M.perDie(v.cls, v.D, M.stepValue(TS, Math.floor(v.ti) + 1), v.die)))} %` : ''}. So a wafer waits in a closed box, and where it has to lie open the air around it is kept cleaner than the room.` },
      { name: 'Your turn', view: 'right', caption: 'Other rooms, other dies, other wafers', set: at({ t: longest(TASK) }), duration: 1,
        text: 'Now switch to <b>Explore</b>. Step through the <b>Wafer number</b>: every wafer is another random draw, and the counted yield scatters around e<sup>−λ</sup>. Compare an ISO 8 room with an ISO 5 room for one hour. With ISO 6, ≥ 0.5 µm and one hour, find the largest die with an expected yield above 90 %. Then set the size to 0.1 µm in ISO 7 and read the note under the class limit in the table.' },
    ],
  });
}());
