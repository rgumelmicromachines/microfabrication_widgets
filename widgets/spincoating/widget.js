/* Spin coating of photoresist: an animated, configurable coating run (dispense → spread → spin-up → coating spin →
   edge bead removal → spin dry → stop) and the spin curve t = k·p²/√w. Topic: lithography. */
(function () {
  const { C, M, fmt, MAT, mix } = MFW;
  const S = MFW_SPIN;
  const um = x => (x < 1 ? `${fmt.sig(x * 1000, 3)} nm` : `${fmt.sig(x, 3)} µm`);
  const rpmS = r => `${fmt.num(r, 0)} rpm`;
  const secS = x => `${fmt.num(x, x % 1 ? 1 : 0)} s`;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const VIS_RPM = 3000;                                  // drawn rotation: rpm/3000 rev/s = 50× slower than real at 4000 rpm
  const hash = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const RECIPE_KEYS = ['rpm', 'spinTime', 'spreadRpm', 'spreadTime', 'accel', 'ebr', 'ebrRpm', 'ebrTime', 'dryRpm', 'dryTime'];
  const DEFAULTS = { rpm: 4000, spinTime: 60, spreadRpm: 500, spreadTime: 8, accel: 2000, ebr: true, ebrRpm: 500, ebrTime: 5, dryRpm: 2000, dryTime: 15 };

  // ------------------------------------------------------------ the recipe of the current parameters (memoised)
  let rKey = null, R = null;
  function recipeOf(v) {
    const key = RECIPE_KEYS.map(k => v[k]).join('|');
    if (key === rKey) return R;
    rKey = key;
    R = S.recipe(v);
    const T = R.T;
    R.stages = [
      [T.disp, 'Dispense – resist is dropped on the resting wafer'],
      ...(R.hasSpread ? [[T.spread1, `Spread at ${rpmS(v.spreadRpm)} – the puddle covers the wafer`]] : []),
      [T.spin0, `${R.warnSpread ? 'Slow-down' : 'Spin-up'} to ${rpmS(v.rpm)}`],
      [T.spin1, 'Coating spin – excess resist flies off, solvent evaporates'],
      ...(R.ebr ? [[T.ebrOff, 'Edge bead removal – a solvent jet at the wafer edge'],
        [T.stop, `Spin dry at ${rpmS(v.dryRpm)} – the solvent dries off`]] : []),
      [Infinity, R.ebr ? 'Stop – dry film with a clean edge' : 'Stop – dry film; the edge bead remains (no EBR)'],
    ].map(([t, txt], i) => [t, `${i + 1}  ${txt}`]);                // numbered in the order of this recipe
    R.stageOf = tp => R.stages.find(s => tp < s[0])[1];
    // film thinning during the coating spin (schematic): Emslie–Bonner–Peck-like 1/√(1 + t/τ) with τ ∝ 1/ω²;
    // 1 = liquid film after spreading, 0 = dry film at the end of the coating spin
    R.thinning = tp => {
      if (tp < T.wetEnd) return 1;
      const tau = 5 * (4000 / v.rpm) ** 2, s = tp - T.wetEnd;
      const u = Math.min(1, s / Math.max(1e-6, T.spin1 - T.wetEnd));
      return (1 - u) ** 0.15 / Math.sqrt(1 + s / tau);
    };
    R.ebrDone = tp => (R.ebr ? M.clamp((tp - T.ebrOn) / Math.min(2, v.ebrTime), 0, 1) : 0);   // fraction of the edge bead dissolved
    return R;
  }

  // ------------------------------------------------------------ animation clock: always starts on page load; Restart / Pause buttons
  // on the stage; a parameter change restarts the run. The animation is the content of the page, so it plays even with
  // prefers-reduced-motion – the Pause button stops it (WCAG 2.2.2).
  let clock0 = nowMs(), pausedAt = null, syncButtons = () => {};
  let angle = 0, lastD = null;                           // wafer rotation, integrated frame by frame in animation time
  const restart = () => { clock0 = nowMs(); pausedAt = null; angle = 0; lastD = null; syncButtons(); };
  const togglePause = () => {
    if (pausedAt === null) pausedAt = nowMs();
    else { clock0 += nowMs() - pausedAt; pausedAt = null; }
    syncButtons();
  };
  /** Animation time d (s since the start of this run, wraps around) and the matching process time tp. */
  const clock = Rc => {
    if (typeof window !== 'undefined' && typeof window.MFW_SPIN_TP === 'number') {               // dev: freeze at a process time
      const tp = Math.min(window.MFW_SPIN_TP, Rc.T.end - 1e-6); return { d: Rc.dispAt(tp), tp };
    }
    const D = Rc.display, d = ((((pausedAt === null ? nowMs() : pausedAt) - clock0) / 1000) % D + D) % D;
    return { d, tp: Rc.procAt(d) };
  };

  const widget = MFW.widget('#app', {
    title: 'Spin coating of photoresist',
    loop: true,                                                     // redraw every frame (cheap); the clock stops when animation is off
    alt: v => `Spin coating at ${rpmS(v.rpm)} with ${fmt.num(v.p, 0)} % solids and k = ${fmt.num(v.k, 0)}: final resist thickness ${um(v.t)} (${um(v.tBaked)} after soft bake).`,
    source: 'Final thickness from the empirical spin curve t = k·p²/√w (t in Å, k = spinner constant, p = solids content in %, w = rpm/1000) – a classroom form of the fitted law t = K·C<sup>β</sup>·η<sup>γ</sup>/ω<sup>α</sup> (M. J. Madou, CRC 2011) with the speed exponent α = ½ of D. Meyerhofer (<i>J. Appl. Phys.</i> 49 (1978) 3993) and DTU Nanolab (Litho Tool Package – Spin coating). k = 90 and the k = 80–100 band are illustrative; with t in Å they give about 1.6–2.8 µm at 2000–4000 rpm for 20 % solids. Standard spin speeds of about 2000–4000 rpm, a spread step at about 500 rpm and edge bead removal at about 500 rpm: MicroChemicals application note “Spin-coating” (pp. 6, 4 and 3). Soft bake: the coated film still holds roughly 10–35 % solvent (MicroChemicals application notes), the −25 % shown is illustrative. Edge bead: typically about as high as the film and several mm wide (DTU Nanolab), higher for thick resists. The animation is schematic. The recipe is configurable; its default (dispense, 8 s spread at 500 rpm, 60 s spin, edge bead removal with a solvent jet at 500 rpm, 15 s spin dry at 2000 rpm, both below the coating speed, ramps at 2000 rpm/s) is an example, shown as a time-lapse whose speed depends on the phase; the rotation is slowed down 50×, and the thinning during the spin only illustrates the shape of the Emslie–Bonner–Peck solution (fast at first, then slower), not its numbers.',
    freeText: v => `Explore – the coating run restarts whenever you change a parameter; open <b>Spin recipe</b> below to set every speed and time. With ${fmt.num(v.p, 0)} % solids and k = ${fmt.num(v.k, 0)}, a 1.5 µm film needs ${S.speedFor(1.5, v.p, v.k) > 10000 ? 'more than 10 000 rpm – beyond a normal spinner, choose a thinner resist' : S.speedFor(1.5, v.p, v.k) < 500 ? 'less than 500 rpm – too slow for a uniform film, choose a thicker resist' : 'about ' + rpmS(Math.round(S.speedFor(1.5, v.p, v.k) / 10) * 10)}.`,
    onInput: () => restart(),

    params: {
      rpm: { value: DEFAULTS.rpm, min: 1000, max: 8000, step: 50, label: 'Coating (final) spin speed', format: rpmS },
      p: { value: 20, min: 10, max: 35, step: 0.5, label: 'Solids content of the resist <i>p</i>', unit: '%', digits: 1 },
      k: { value: 90, min: 80, max: 100, step: 1, label: 'Spinner constant <i>k</i>', digits: 0 },
      // the rest of the recipe – in a collapsible section of the panel
      spinTime: { value: DEFAULTS.spinTime, min: 10, max: 120, step: 5, label: 'Coating time at the final speed', format: secS, group: 'Spin recipe – speeds, times, EBR' },
      spreadRpm: { value: DEFAULTS.spreadRpm, min: 0, max: 1500, step: 50, label: 'Spread speed (0 = no spread step)', format: r => (r ? rpmS(r) : 'off'), group: 'Spin recipe – speeds, times, EBR' },
      spreadTime: { value: DEFAULTS.spreadTime, min: 0, max: 20, step: 0.5, label: 'Spread time (unused when the spread speed is 0)', format: secS, group: 'Spin recipe – speeds, times, EBR' },
      accel: { value: DEFAULTS.accel, min: 500, max: 10000, step: 100, label: 'Acceleration (ramps)', format: a => `${fmt.num(a, 0)} rpm/s`, group: 'Spin recipe – speeds, times, EBR' },
      ebr: { value: DEFAULTS.ebr, label: 'Edge bead removal (solvent rinse) and spin dry', group: 'Spin recipe – speeds, times, EBR' },
      ebrRpm: { value: DEFAULTS.ebrRpm, min: 200, max: 3000, step: 50, label: 'EBR rinse speed', format: rpmS, group: 'Spin recipe – speeds, times, EBR', when: v => v.ebr },
      ebrTime: { value: DEFAULTS.ebrTime, min: 2, max: 20, step: 0.5, label: 'EBR rinse time', format: secS, group: 'Spin recipe – speeds, times, EBR', when: v => v.ebr },
      dryRpm: { value: DEFAULTS.dryRpm, min: 500, max: 5000, step: 50, label: 'Spin-dry speed (usually below the coating speed)', format: rpmS, group: 'Spin recipe – speeds, times, EBR', when: v => v.ebr },
      dryTime: { value: DEFAULTS.dryTime, min: 5, max: 60, step: 1, label: 'Spin-dry time', format: secS, group: 'Spin recipe – speeds, times, EBR', when: v => v.ebr },
      // tour only: true until the prediction about twice the speed is answered, so that the readout does not print its answer
      quiz: { value: false, hidden: true },
    },
    layers: { window: false, bake: false, bead: false, band: false },
    explore: { show: ['window', 'bake', 'bead', 'band'] },

    derived: v => S.state(v),

    tex: [
      { at: [3.8, 3.42], tex: 't = k\\,\\dfrac{p^2}{\\sqrt{w}} = {{k:0}}\\cdot\\dfrac{{{p:1}}^2}{\\sqrt{{{w:2}}}} = {{tA:0}}\\ \\text{Å} = {{t:2}}\\ \\mu\\mathrm{m}', size: 0.29 },
    ],

    draw(p, v, w) {
      const R = recipeOf(v), T = R.T, { d, tp } = clock(R), rpmNow = R.rpmAt(tp);
      // ======================================================== animated coater (oblique view, schematic)
      const cx = -3.7, cy = 0.45, Rx = 2.45, Ry = 0.68, Lx0 = -7.0, Lx1 = 0.0;
      if (lastD !== null && d >= lastD) angle += 2 * Math.PI * rpmNow / VIS_RPM * (d - lastD);   // rpm/3000 rev per animation second
      lastD = d;
      const ang = angle;
      const P = (u, q, h = 0) => [cx + u * Rx, cy + q * Ry + h];        // wafer plane (u, q in units of the radius) → scene
      const ell = (r, h, n = 72) => M.linspace(0, 2 * Math.PI, n).map(a => P(r * Math.cos(a), r * Math.sin(a), h));
      // stage title and clock
      p.text(R.stageOf(tp), Lx0 + 0.1, 2.75, { size: 0.23, color: C.text, bold: true });
      // the two status lines stay clear of the nozzle: the clock above its top, the film state right of it
      p.text(`process time ${fmt.num(tp, 1)} s · ${rpmS(Math.round(rpmNow / 10) * 10)}`, Lx0 + 0.1, 2.42, { size: 0.21, color: C.yellow });
      p.text(`time-lapse ×${fmt.num(R.lapseAt(tp), R.lapseAt(tp) % 1 ? 1 : 0)}`, Lx1 - 0.2, 2.42, { size: 0.21, align: 'right', color: C.muted });
      // chuck, shaft and motor
      p.box(cx - 0.45, cy - 1.0, cx + 0.45, cy - 0.12, { fill: C.greyD, stroke: C.greyB, width: 1.5 });
      p.ellipse(cx, cy - 1.0, 0.45, 0.12, { fill: C.greyD, stroke: C.greyB, width: 1.5 });
      p.box(cx - 0.12, cy - 1.22, cx + 0.12, cy - 1.08, { fill: C.grey, stroke: null });
      p.box(cx - 0.7, cy - 1.56, cx + 0.7, cy - 1.22, { fill: C.greyD, stroke: C.greyB, width: 1.5, radius: 0.06 });
      p.text('motor', cx, cy - 1.39, { size: 0.17, align: 'center', color: C.greyA });
      p.text('vacuum chuck', cx + 0.55, cy - 0.85, { size: 0.18, color: C.muted });
      // wafer: side band (front half) and top surface
      const FRONT = a => a.slice(36);                                          // angles π … 2π: the half nearer to the viewer
      p.polygon(FRONT(ell(1, 0)).concat(FRONT(ell(1, -0.1)).reverse()), { fill: MAT.si.stroke, stroke: null });
      p.polygon(ell(1, 0), { fill: MAT.si.fill, stroke: MAT.si.stroke, width: 1.5 });
      // rotation marks on the wafer itself (visible where it is not yet covered)
      for (let i = 0; i < 6; i++) {
        const a = ang + i * Math.PI / 3, a2 = a + 0.4;
        p.line(...P(0.2 * Math.cos(a), 0.2 * Math.sin(a)), ...P(0.9 * Math.cos(a2), 0.9 * Math.sin(a2)), { color: MAT.si.stroke, width: 1.5, alpha: 0.5, noOcc: true });
      }
      // resist: a low dome while it is a puddle, a flat film once it covers the wafer (height exaggerated)
      const vol = M.clamp(tp / T.disp, 0, 1);
      const spreadU = M.clamp((tp - T.disp) / (T.spreadEnd - T.disp), 0, 1);
      const ebr = R.ebrDone(tp);
      const rr = tp < T.disp ? 0.3 * Math.sqrt(vol) : (0.3 + 0.67 * (1 - (1 - spreadU) ** 2)) - 0.07 * ebr;   // EBR clears the outer rim
      const f = R.thinning(tp);                                           // 1 → 0 during the spin
      const hFinal = 0.025 + 0.04 * M.clamp(v.t / 4, 0, 1);                   // drawn thickness of the dry film
      const hStart = 0.06;
      const h = tp < T.disp ? 0.02 + 0.06 * vol : tp < T.wetEnd ? 0.08 - (0.08 - hStart) * spreadU : hFinal + (hStart - hFinal) * f;
      const topScale = tp < T.wetEnd ? 0.88 + 0.11 * spreadU : 0.995;           // slightly smaller top → rounded edge
      if (vol > 0) {
        const top = ell(rr * topScale, h), base = ell(rr, 0);
        p.polygon(FRONT(base).concat(FRONT(top).reverse()), { fill: mix(MAT.resist.fill, MAT.resist.stroke, 0.45), stroke: null });
        p.polygon(top, { fill: MAT.resist.fill, stroke: MAT.resist.stroke, width: 1.5 });
        // edge bead: a raised rim that builds up during the spin-off and is dissolved by the EBR jet
        const bead = M.clamp((tp - T.spin0) / 6, 0, 1) * (1 - ebr);
        if (bead > 0.01 && rr > 0.9) p.path(ell(rr * topScale - 0.012, h + 0.04 * bead), { color: MAT.resist.stroke, width: 2 + 3 * bead, closed: true, noOcc: true, alpha: Math.min(1, bead * 1.5) });
      }
      // rotation marks on the film, the same marks as on the wafer, clipped to the film radius
      const rIn = rr * topScale * 0.95;
      if (rIn > 0.22) for (let i = 0; i < 6; i++) {
        const a = ang + i * Math.PI / 3, a2 = a + 0.4 * Math.min(1, (rIn - 0.2) / 0.7);
        p.line(...P(0.2 * Math.cos(a), 0.2 * Math.sin(a), h), ...P(Math.min(0.9, rIn) * Math.cos(a2), Math.min(0.9, rIn) * Math.sin(a2), h),
          { color: C.white, width: 1.5, alpha: 0.35, noOcc: true });
      }
      // dispense nozzle and falling drops
      const nTip = 1.85;
      p.box(cx - 0.12, nTip, cx + 0.12, 2.2, { fill: C.grey, stroke: C.greyB, width: 1.5 });
      p.text('resist nozzle', cx - 0.25, 2.02, { size: 0.2, align: 'right', color: C.muted });
      if (tp < T.disp) {
        for (let j = 0; j < 5; j++) {
          const ph = ((d * 2.2 + j / 5) % 1), y = nTip - ph * (nTip - cy - h);
          p.circle(cx, y, 0.07, { fill: MAT.resist.stroke, stroke: null });
        }
      }
      // resist flung off the edge: droplets leave tangentially, faster at higher speed (schematic), with short motion trails
      const fling = (born, phi, col0, life, sp) => {              // born, life in animation seconds, sp in radii per second
        const age = d - born;
        const at = a => { const u = Math.cos(phi) + a * sp * (-Math.sin(phi) + 0.35 * Math.cos(phi)), q = Math.sin(phi) + a * sp * (Math.cos(phi) + 0.35 * Math.sin(phi)); return P(u, q, h - 0.6 * a * a); };
        const [X, Y] = at(age), [X0, Y0] = at(Math.max(0, age - 0.06));
        if (X < Lx0 || X > Lx1 + 0.5 || Y < -1.05) return;
        const al = 1 - age / life;
        p.line(X0, Y0, X, Y, { color: col0, width: 2.5, alpha: 0.6 * al, noOcc: true });
        p.circle(X, Y, 0.045, { fill: col0, stroke: null, alpha: al });
      };
      {
        const dt = 0.02, life = 0.8;
        for (let k = Math.floor((d - life) / dt); k <= Math.floor(d / dt); k++) {
          const born = k * dt, age = d - born, bp = R.procAt(Math.max(0, born));    // birth in animation time → process time
          const rpmB = R.rpmAt(bp);
          if (born < 0 || rpmB < 50 || bp < T.disp || bp > T.spin1 || age < 0 || age > life) continue;
          const f0 = R.thinning(bp), rate = bp < T.wetEnd ? 0.1 * Math.min(1, rpmB / 500) : 0.08 + 0.9 * f0 * f0;
          if (hash(k) > rate) continue;
          fling(born, 2 * Math.PI * hash(k + 0.5), MAT.resist.stroke, life, 0.5 + 2.7 * rpmB / 8000);
        }
      }
      // EBR: a second nozzle moves over the wafer edge and sprays solvent while the wafer turns slowly
      const nozIn = R.ebr ? M.clamp((tp - (T.ebrOn - 1)) / 1.0, 0, 1) * M.clamp((T.dry0 + 0.5 - tp) / 1.0, 0, 1) : 0;
      if (nozIn > 0) {
        const phE = -0.45, [Xe, Ye] = P(0.955 * Math.cos(phE), 0.955 * Math.sin(phE), h);
        const off = (1 - nozIn) * 1.6, nx = Xe + 0.05 + off, top = Ye + 0.55;
        p.clip(Lx0, -4, Lx1 + 0.38, 4, () => {                              // the arm slides in from the right – keep it out of the plots
          p.line(nx, top, nx + 1.1, top + 0.55, { color: C.greyB, width: 5, noOcc: true });
          p.line(nx, top, nx - 0.05, top - 0.1, { color: C.greyB, width: 5, noOcc: true });
          if (nozIn > 0.98) p.text('EBR solvent', nx + 0.25, top + 0.62, { size: 0.19, color: C.blue });
        });
        const spraying = tp > T.ebrOn && tp < T.ebrOff && nozIn > 0.99;
        if (spraying) {
          for (let j = 0; j < 4; j++) {
            const ph = (d * 3 + j / 4) % 1;
            p.circle(nx - 0.05 - 0.05 * ph, top - 0.12 - ph * (top - 0.12 - Ye), 0.035, { fill: C.blue, stroke: null });
          }
          p.path(M.linspace(phE - 0.25, phE + 0.25, 12).map(a => P(0.955 * Math.cos(a), 0.955 * Math.sin(a), 0.005)), { color: C.blue, width: 4, alpha: 0.7, noOcc: true });
          {
            const dt = 0.03, life = 0.6;
            for (let k = Math.floor((d - life) / dt); k <= Math.floor(d / dt); k++) {
              const born = k * dt;
              if (born < 0 || R.procAt(born) < T.ebrOn || d - born > life || d < born) continue;
              if (hash(k + 7.3) > 0.7) continue;
              fling(born, phE + 0.3 * (hash(k + 1.7) - 0.3), C.blue, life, 0.9);
            }
          }
        }
      }
      // spin dry: the wet rim left by the rinse dries off, the last solvent is flung away
      const wet = !R.ebr || tp < T.ebrOn ? 0 : tp < T.ebrOff ? 1 : M.clamp(1 - (tp - T.ebrOff) / (T.dry0 + 6 - T.ebrOff), 0, 1);
      if (wet > 0.01) {
        p.path(ell(0.955, 0.004), { color: C.blue, width: 3, alpha: 0.55 * wet, closed: true, noOcc: true });
        const dt = 0.025, life = 0.6;
        for (let k = Math.floor((d - life) / dt); k <= Math.floor(d / dt); k++) {
          const born = k * dt, bp = R.procAt(Math.max(0, born));
          if (born < 0 || bp < T.ebrOff || bp > T.dry0 + 3 || d - born > life || d < born) continue;
          if (hash(k + 3.1) > 0.5) continue;
          fling(born, 2 * Math.PI * hash(k + 9.7), C.blue, life, 0.6 + 2.7 * R.rpmAt(bp) / 8000);
        }
      }
      // stage label for the film (under the stage title)
      const gLabel = !R.ebr ? (tp >= T.spin1 ? `film: dry, ${um(v.t)}` : tp >= T.wetEnd ? 'film: liquid, thinning…' : tp >= T.disp ? 'film: liquid, spreading' : 'film: puddle')
        : tp >= T.stop ? `film: dry, ${um(v.t)}, clean edge` : tp >= T.ebrOff ? `film: ${um(v.t)}, edge drying` : tp >= T.ebrOn + 2 ? 'film: dry – edge rinsed'
          : tp >= T.ebrOn ? 'film: dry – EBR clears the edge' : tp >= T.spin1 ? `film: dry, ${um(v.t)}`
            : tp >= T.wetEnd ? 'film: liquid, thinning…' : tp >= T.disp ? 'film: liquid, spreading' : 'film: puddle';
      p.text(gLabel, Lx1 - 0.2, 2.02, { size: 0.2, align: 'right', color: tp >= T.spin1 ? C.yellow : C.text, bold: tp >= T.spin1 });

      // ======================================================== radial cross-section: film thickness to scale
      // horizontal: from the wafer centre (left) to the edge (right), not to scale; vertical: thickness to scale
      const SX0 = Lx0 + 0.15, SXe = Lx1 - 0.75, SYb = -3.5, SYs = -3.0, SYt = -1.5;
      p.text('radial cross-section, centre → edge: thickness to scale', SX0, -1.34, { size: 0.19, color: C.greyA });
      const span = w.smooth('fspan', w.nice('fspan', [1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 30, 50], 2.6 * v.t), { log: true });   // µm over the box height
      const kf = (SYt - SYs) / span;                                       // scene units per µm
      const Xr = r => SX0 + r * (SXe - SX0);
      p.material('si', SX0, SYb, SXe, SYs, { stroke: null });
      p.polygon([[SXe, SYs], [SXe + 0.12, SYs - 0.12], [SXe + 0.12, SYb + 0.12], [SXe, SYb]], { fill: MAT.si.fill, stroke: null });   // rounded wafer edge
      p.text('Si wafer', SX0 + 0.1, (SYb + SYs) / 2, { size: 0.19, color: C.text });
      // current film: a dome-shaped puddle while spreading, a thick liquid film that thins during the spin
      // (schematic, up to 2× the final value), the dry film at the end (to scale); edge bead near the edge
      const liquid = tp < T.wetEnd ? 2 : tp < T.spin1 ? 1 + f : 1;                  // leaves a free strip at the top of the box
      const beadF = M.clamp((tp - T.spin0) / 6, 0, 1) * (1 - ebr);
      const rEnd = tp < T.disp ? rr : Math.min(rr / 0.97, 1) * 0.985 - (R.ebr ? 0.07 * ebr : 0);   // film edge (EBR clears the rim)
      const yMax = SYt + 0.05;
      const thick = r => {
        if (vol <= 0 || r > rEnd) return 0;
        let th = v.t * liquid * (tp < T.wetEnd ? Math.sqrt(Math.max(0, 1 - (r / rEnd) ** 6)) : 1);
        if (beadF > 0) th += beadF * S.BEAD * v.t * Math.exp(-((((rEnd - 0.012) - r) / 0.012) ** 2));
        return th;
      };
      if (vol > 0) {
        const rs = M.linspace(0, rEnd, 160), top = rs.map(r => [Xr(r), Math.min(yMax, SYs + thick(r) * kf)]);
        p.polygon([[Xr(0), SYs], ...top, [Xr(rEnd), SYs]], { fill: MAT.resist.fill, stroke: MAT.resist.stroke, width: 1.5 });
        if (beadF > 0.05 && SYs + thick(rEnd - 0.012) * kf > yMax)
          p.place('edge bead (clipped) ↑', [[Xr(rEnd) - 0.32, yMax - 0.13, 'right'], [Xr(rEnd) - 0.5, yMax - 0.13, 'right']], { size: 0.17, color: C.text, key: 'sbead' });
      }
      // final dry thickness from the spin curve: dashed level, dimension and scale bar
      const yT = SYs + v.t * kf;
      p.line(SX0, yT, SXe, yT, { color: C.yellow, width: 2, dash: [0.1, 0.07] });
      p.layer('bake', () => p.line(SX0, SYs + S.BAKE * v.t * kf, SXe, SYs + S.BAKE * v.t * kf, { color: C.gold, width: 2, dash: [0.04, 0.06] }));
      const xd = Xr(0.42);
      p.dim(xd, SYs, xd, yT, '');
      // inside the dry-film band (the liquid film top never goes below it); hidden while the puddle edge
      // is still sweeping through the label
      if (vol <= 0 || rEnd >= 0.8)
        p.text(`dry film t = ${um(v.t)}`, xd + 0.12, SYs + 0.4 * v.t * kf, { size: 0.18, color: C.yellowA, bold: true });   // A step: the liquid resist can lie behind this label
      const sb = w.nice('sb', [0.5, 1, 2, 5, 10, 20], 0.35 / kf);
      p.line(SXe + 0.45, SYs, SXe + 0.45, SYs + sb * kf, { color: C.white, width: 3 });
      // along the bar, on its inner side: a label across its top would cross the middle of the figure, where a phone cuts the view
      p.text(um(sb), SXe + 0.29, SYs + sb * kf / 2, { size: 0.17, color: C.text, align: 'center', rotate: 90 });
      p.text('liquid film schematic · dry film to scale', SX0, SYb - 0.2, { size: 0.17, color: C.muted });
      p.text('rotation 50× slower', Lx1 - 0.1, SYb - 0.2, { size: 0.17, align: 'right', color: C.muted });
      p.layer('bead', () => {
        if (R.ebr && tp >= T.ebrOn + 2) p.place('edge cleared by EBR', [[cx + Rx - 0.2, cy + Ry + 0.35, 'right', 'bottom'], [cx + Rx, cy - Ry - 0.3, 'right', 'top']], { size: 0.19, color: C.blue, key: 'bead' });
        else if (tp >= T.spin0 + 3) p.place('edge bead: about as high as the film', [[cx + Rx - 0.2, cy + Ry + 0.35, 'right', 'bottom'], [cx + Rx, cy - Ry - 0.3, 'right', 'top']], { size: 0.19, color: C.text, key: 'bead' });
      });

      // ======================================================== recipe: spin speed vs process time
      const a1 = p.axes({ x: 1.0, y: 0.55, w: 5.7, h: 1.95, xr: [0, w.smooth('rend', w.nice('rend', null, T.end), { log: true })], yr: [0, 9000], grid: true, size: 0.19, nticks: 5,
        yticks: [0, 4000, 8000], yfmt: y => (y ? `${y / 1000}k` : '0'), xlabel: '', ylabel: 'rpm', ylabelOffset: 0.6 }).draw();
      p.text('process time (s)', a1.x + a1.w, a1.y - 0.42, { size: 0.19, align: 'right', color: C.muted });
      a1.curve(R.pts.map(q => q[0]), R.pts.map(q => q[1]), { color: C.blue, width: 3 });
      a1.vline(tp, { color: C.yellow, width: 2, dash: null });
      a1.dot(tp, rpmNow, { r: 0.08 });
      p.text('spin recipe', a1.x + 0.1, a1.y + a1.h + 0.18, { size: 0.2, color: C.greyA });

      // ======================================================== spin curve t(rpm)
      const ymax = w.smooth('ymax', w.nice('ymax', [2, 3, 4, 5, 6, 8, 10, 12, 15], S.thickness(1000, v.p, 100) * 1.45), { log: true });
      const ax = p.axes({ x: 1.0, y: -2.9, w: 5.7, h: 2.55, xr: [1000, 8000], yr: [0, ymax], grid: true, size: 0.19, nticks: 7,
        xfmt: x => String(Math.round(x)), xlabel: 'final spin speed (rpm)', ylabel: 'thickness t (µm)', ylabelOffset: 0.7 }).draw();
      p.layer('window', () => {
        p.rect(ax.X(S.STD_RPM[0]), ax.y, ax.X(S.STD_RPM[1]) - ax.X(S.STD_RPM[0]), ax.h, { fill: C.green, fillAlpha: 0.12, stroke: null, noOcc: true });
      });
      p.layer('band', () => {
        const xs = M.linspace(1000, 8000, 120);
        p.polygon(xs.map(x => [ax.X(x), ax.Y(S.thickness(x, v.p, 100))]).concat(xs.slice().reverse().map(x => [ax.X(x), ax.Y(S.thickness(x, v.p, 80))])),
          { fill: C.yellow, fillAlpha: 0.15, stroke: null, noOcc: true });
      });
      p.layer('bake', () => ax.plot(x => S.BAKE * S.thickness(x, v.p, v.k), { color: C.gold, width: 2.5, dash: [0.1, 0.07] }));
      ax.plot(x => S.thickness(x, v.p, v.k), { color: C.yellow, width: 4 });
      ax.dot(v.rpm, v.t, { r: 0.1 });
      // the two bands: a pale swatch (the hue mixed into the plate), the label in the full hue – text is never drawn at reduced alpha
      ax.legend([
        { label: `spin curve, p = ${fmt.num(v.p, 1)} %, k = ${fmt.num(v.k, 0)}`, color: C.yellow, width: 4 },
        { label: 'k = 80 … 100', color: mix(C.bg, C.yellow, 0.35), textColor: C.yellow, width: 9, alpha: p.vis('band') },
        { label: 'after soft bake (illustrative −25 %)', color: C.gold, dash: [0.1, 0.07], alpha: p.vis('bake') },
        { label: `standard speeds ${S.STD_RPM[0]}–${S.STD_RPM[1]} rpm`, color: mix(C.bg, C.green, 0.5), textColor: C.green, width: 9, alpha: p.vis('window') },
      ], { corner: 'tr', size: 0.17 });
    },

    readout: (v, w) => {
      const Rr = recipeOf(v), parts = ['dispense 3 s'], asking = !!(v.quiz && w && w.mode === 'tour');
      if (Rr.hasSpread) parts.push(`${rpmS(v.spreadRpm)} ${secS(v.spreadTime)}`);
      parts.push(`<b>${rpmS(v.rpm)} ${secS(v.spinTime)}</b>`);
      if (v.ebr) parts.push(`EBR ${rpmS(v.ebrRpm)} ${secS(v.ebrTime)}`, `dry ${rpmS(v.dryRpm)} ${secS(v.dryTime)}`);
      return MFW.chars([
        { text: `Recipe: ${parts.join(' → ')} · total ${secS(Math.round(Rr.T.stop))}` },
        Rr.warnSpread && { warn: `The spread speed (${rpmS(v.spreadRpm)}) is above the coating speed (${rpmS(v.rpm)}): the chuck slows down for the coating spin. A spread step is meant to be the slow one (about 500 rpm). The thickness shown is still the spin-curve value for ${rpmS(v.rpm)}; thinning during the faster first step is not modelled.` },
        Rr.warn && { warn: 'EBR or spin-dry speed is not below the coating speed. A film that has already set hardly thins any more, but one that is still wet would (not modelled).' },
        ['final thickness', 't', um(v.t), undefined, { hl: true, f: 'k·p²/√w', note: `${fmt.num(v.tA, 0)} Å` }],
        ['range for k = 80 … 100', '', `${um(v.tLo)} … ${um(v.tHi)}`, ''],
        ['after soft bake (illustrative −25 %)', '', um(v.tBaked)],
        ['at double the speed', '', asking ? '?' : um(v.t / Math.SQRT2), undefined, { note: asking ? 'predict it first' : '÷ √2' }],
        ['edge bead, typically', '', `≈ ${um(v.bead)}`, undefined, { note: v.ebr ? 'above the film; removed by EBR' : 'above the film' }]]);
    },

    steps: [
      { name: 'A coating run', caption: 'Dispense, spread, spin up, spin off, edge bead removal, stop', set: { ...DEFAULTS, p: 20, k: 90, quiz: true }, duration: 0.5, enter: () => restart(), hold: 26,
        text: v => `Watch one run of the spin coater. A puddle of resist is dropped on the wafer, which is held by a vacuum chuck. A short spin at about 500 rpm spreads it over the whole wafer, then the chuck accelerates to the final speed – here ${rpmS(v.rpm)} – for some tens of seconds (${secS(v.spinTime)} in this run). Most of the resist flies off into the bowl; what stays dries into a film of ${um(v.t)}. At the end the wafer slows down, a second nozzle rinses the edge with solvent (edge bead removal), and the wafer spins for a while longer to dry it – usually below the coating speed; the film has set by then, so its thickness hardly changes.` },
      { name: 'Thinning during the spin', caption: 'Fast at first, then the solvent evaporation takes over', enter: () => restart(), hold: 26,
        text: 'At the start of the high-speed spin the liquid layer is thick and thins quickly – centrifugal flow throws the excess off the edge. As it gets thinner the flow slows down, and evaporation of the solvent raises the viscosity until the film no longer moves. Most of the thinning happens in the first seconds of the high-speed spin; later the film mainly dries.' },
      // interactive tour from here on: predict (ask) and try (goal) steps – see Widget._goInteractive in assets/mfw.js
      { name: 'Faster spin, thinner film', view: 'right', caption: 't ∝ 1/√w: twice the speed gives √2 thinner, not half', from: { rpm: 4000, p: 20, k: 90, quiz: true }, set: { rpm: 8000, p: 20, k: 90, quiz: false }, duration: 1, enter: () => restart(),
        ask: { q: 'A coating spin at 4000 rpm leaves a film of 1.8 µm. The same resist is now spun at twice the speed, 8000 rpm. How thick is the film?',
          options: ['Half as thick: 0.9 µm', 'Thinner by √2: about 1.27 µm', 'A quarter as thick: 0.45 µm'], correct: 1 },
        text: v => `The empirical spin curve is t = k·p²/√w with w = rpm/1000. Doubling the speed from 4000 to 8000 rpm thins the film only by √2, to ${um(S.thickness(8000, v.p, v.k))}. Spin speed is the <b>fine</b> adjustment of thickness.` },
      { name: 'Twice the thickness', view: 'right', caption: v => `${rpmS(v.rpm)}: film ${um(v.t)}`, set: { rpm: 8000, p: 20, k: 90 }, duration: 1, enter: () => restart(),
        task: 'At 8000 rpm the film is 1.27 µm thick. Lower the <b>Coating (final) spin speed</b> until the film is twice as thick, about 2.55 µm.',
        goal: v => Math.abs(v.t - 2.55) <= 0.2, solution: { rpm: 2000 },
        text: v => `Now the film is ${um(v.t)} at ${rpmS(v.rpm)}. Because t ∝ 1/√w, speed alone doubles the thickness only at a quarter of the speed: 2000 rpm instead of 8000 rpm. The whole range of the speed slider, 1000 to 8000 rpm, changes the thickness of one resist by less than a factor of three (√8 ≈ 2.8).` },
      { name: 'Solids content', view: 'right', caption: 'p² – the resist formulation is the coarse knob', from: { rpm: 4000, p: 20, k: 90 }, set: { rpm: 4000, p: 30, k: 90 }, duration: 1, enter: () => restart(),
        ask: { q: 'Back at 4000 rpm the film is 1.8 µm thick. Now a more concentrated resist is used: 30 % solids instead of 20 %, at the same speed. How much thicker is the film?',
          options: ['1.5 times: 2.7 µm', '2.25 times: 4.05 µm', 'About 3.4 times: 6.1 µm'], correct: 1 },
        text: v => `The solids content p (and with it the viscosity) enters squared: 30 % instead of 20 % gives (30/20)² = 2.25× thicker film, ${um(S.thickness(4000, 30, v.k))}. The resist formulation is the <b>coarse</b> adjustment of thickness.` },
      { name: 'Choosing resist and speed', view: 'right', caption: v => `p = ${fmt.num(v.p, 1)} %, ${rpmS(v.rpm)}: film ${um(v.t)}`, set: { rpm: 4000, p: 30, k: 90 }, show: ['window'], duration: 1, enter: () => restart(),
        task: 'A film of 1.5 µm is wanted, spun at a speed inside the standard range of 2000–4000 rpm (shaded). Find a combination of <b>Solids content of the resist <i>p</i></b> and <b>Coating (final) spin speed</b> that gives it.',
        goal: v => Math.abs(v.t - 1.5) <= 0.08 && v.rpm >= S.STD_RPM[0] && v.rpm <= S.STD_RPM[1], solution: { p: 18, rpm: 3800 },
        text: v => `${fmt.num(v.p, 1)} % solids at ${rpmS(v.rpm)} gives ${um(v.t)}. Speed alone could not do it: the 30 % resist is still ${um(S.thickness(8000, 30, v.k))} thick at 8000 rpm, the highest speed here. That is why resists are sold in several viscosities – you choose the resist for the thickness range and fine-tune with the spin speed.` },
      { name: 'Spinner constant', view: 'right', caption: 'k is a calibration: every spinner and resist needs its own spin curve', set: { rpm: 4000, p: 20, k: 90 }, show: ['band', 'window'], duration: 1,
        text: v => `The constant k lumps together everything the formula leaves out – spin time, acceleration, solvent, exhaust, temperature. A change of k by ±11 % (80–100) alone moves the thickness between ${um(v.tLo)} and ${um(v.tHi)} (shaded band). In a real lab you measure a spin curve for each resist on your spinner and read the speed from it.` },
      { name: 'Soft bake', view: 'right', caption: 'The soft bake drives off the remaining solvent: the film thins further', show: ['bake'],
        text: v => `Before exposure a short soft bake on a hot plate or in an oven drives the remaining solvent out and densifies the resist. Right after coating the film still holds roughly 10–35 % solvent (MicroChemicals), so it thins further – here by an illustrative 25 %: ${um(v.t)} becomes about ${um(v.tBaked)} (dashed). Datasheet spin curves usually give the thickness after the soft bake.` },
      { name: 'Edge bead', caption: 'At the wafer edge the resist piles up into a ridge', show: ['bead'], enter: () => restart(),
        text: v => `Resist piles up at the wafer edge into a ridge, the edge bead – typically about as high as the film itself (≈ ${um(v.bead)} more here) and several millimetres wide, much higher for thick, viscous resists. It would keep the mask away from the resist in contact printing, so it is dissolved right after coating: the wafer turns slowly while a nozzle sprays solvent onto the outer few millimetres (EBR, watch the end of the run). Then it spins dry for a while – usually faster than the rinse but slower than the coating speed. Now switch to <b>Explore</b> and change the speed – the run starts again.` },
    ],
  });

  // ------------------------------------------------------------ Restart / Pause buttons on the stage (top left, above the animation)
  if (widget && widget.stage && typeof document !== 'undefined') {
    const [, pb] = widget.stageBar([
      { icon: '↻', label: 'Restart', title: 'Restart the coating run', onClick: () => { restart(); widget.dirty = true; } },
      { icon: '❚❚', label: 'Pause', title: 'Pause the coating run', onClick: () => { togglePause(); widget.dirty = true; } },
    ]);
    syncButtons = () => {
      const paused = pausedAt !== null;
      pb.set({ icon: paused ? '▶' : '❚❚', label: paused ? 'Play' : 'Pause', title: paused ? 'Continue the coating run' : 'Pause the coating run', pressed: paused });
    };
  }
}());
